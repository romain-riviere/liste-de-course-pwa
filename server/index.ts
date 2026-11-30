// Serves the built PWA (dist/) and the shared database API.
// Replaces nginx in the Home Assistant add-on: port PORT for direct access, INGRESS_PORT for HA ingress.
import { createReadStream, statSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseShared } from "../src/state/model";
import { parseAction, type Action } from "../src/state/reducer";
import { openDb } from "./db";

const PORT = Number(process.env.PORT ?? 3000);
const INGRESS_PORT = Number(process.env.INGRESS_PORT ?? 0); // 0 = disabled
const INGRESS_PEER = process.env.INGRESS_PEER ?? "172.30.32.2"; // Home Assistant Supervisor
const STATIC_DIR = resolve(process.env.STATIC_DIR ?? fileURLToPath(new URL("../dist", import.meta.url)));
const DB_PATH = process.env.DB_PATH ?? "data/courses.db";
const MAX_BODY = 1 << 20;
const MAX_OPS = 500;

const db = openDb(DB_PATH);

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};

class HttpError extends Error {
  constructor(public status: number, msg: string) { super(msg); }
}

function json(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req as AsyncIterable<Buffer>) {
    size += c.length;
    if (size > MAX_BODY) throw new HttpError(413, "Requête trop grande");
    chunks.push(c);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "JSON invalide");
  }
}

async function handleApi(req: IncomingMessage, res: ServerResponse, path: string, query: URLSearchParams) {
  if (path === "/api/state" && req.method === "GET") {
    const snap = db.read();
    const since = query.get("since");
    if (since !== null && Number(since) === snap.version) {
      res.writeHead(204, { "Cache-Control": "no-store" });
      return res.end();
    }
    return json(res, 200, snap);
  }
  if (path === "/api/ops" && req.method === "POST") {
    const body = (await readJson(req)) as { ops?: unknown };
    if (!Array.isArray(body?.ops) || body.ops.length > MAX_OPS) throw new HttpError(400, "ops attendu");
    const ops = body.ops.map((o: { id?: unknown; action?: unknown }) => {
      const action = parseAction(o?.action);
      if (typeof o?.id !== "string" || !o.id || o.id.length > 100 || !action) throw new HttpError(400, "Action invalide");
      return { id: o.id, action: action as Action };
    });
    return json(res, 200, db.apply(ops));
  }
  if (path === "/api/import" && req.method === "POST") {
    const body = (await readJson(req)) as { state?: unknown };
    const state = parseShared(body?.state);
    if (!state) throw new HttpError(400, "state attendu");
    return json(res, 200, db.importLegacy(state));
  }
  throw new HttpError(404, "Introuvable");
}

function cacheControl(rel: string) {
  if (rel.startsWith("assets/")) return "public, max-age=31536000, immutable";
  return "no-cache"; // index.html, sw.js, workbox-*.js, registerSW.js, manifest: always revalidate
}

function serveStatic(req: IncomingMessage, res: ServerResponse, path: string) {
  if (req.method !== "GET" && req.method !== "HEAD") throw new HttpError(405, "Méthode non autorisée");
  let decoded: string;
  try { decoded = decodeURIComponent(path); } catch { throw new HttpError(400, "URL invalide"); }
  let file = normalize(join(STATIC_DIR, decoded));
  if (file !== STATIC_DIR && !file.startsWith(STATIC_DIR + sep)) throw new HttpError(404, "Introuvable");
  let st = statSync(file, { throwIfNoEntry: false });
  if (st?.isDirectory()) { file = join(file, "index.html"); st = statSync(file, { throwIfNoEntry: false }); }
  if (!st?.isFile()) {
    if (extname(path)) throw new HttpError(404, "Introuvable"); // missing asset: don't answer with the SPA
    file = join(STATIC_DIR, "index.html");
    st = statSync(file);
  }
  res.writeHead(200, {
    "Content-Type": MIME[extname(file)] ?? "application/octet-stream",
    "Content-Length": st.size,
    "Cache-Control": cacheControl(file.slice(STATIC_DIR.length + 1).split(sep).join("/")),
    "X-Content-Type-Options": "nosniff",
  });
  if (req.method === "HEAD") return res.end();
  createReadStream(file).pipe(res);
}

function handler(onlyFrom?: string) {
  return async (req: IncomingMessage, res: ServerResponse) => {
    try {
      const peer = req.socket.remoteAddress?.replace(/^::ffff:/, "");
      if (onlyFrom && peer !== onlyFrom) throw new HttpError(403, "Interdit");
      // Behind HA ingress the prefix is stripped by the Supervisor; relative URLs keep working.
      const url = new URL(req.url ?? "/", "http://x");
      if (url.pathname.startsWith("/api/")) await handleApi(req, res, url.pathname, url.searchParams);
      else serveStatic(req, res, url.pathname);
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500;
      if (status === 500) console.error(e);
      if (!res.headersSent) json(res, status, { error: e instanceof Error ? e.message : "Erreur" });
      else res.destroy();
    }
  };
}

createServer(handler()).listen(PORT, () => console.log(`Listening on :${PORT} (db: ${DB_PATH})`));
if (INGRESS_PORT) createServer(handler(INGRESS_PEER)).listen(INGRESS_PORT, () => console.log(`Ingress on :${INGRESS_PORT}`));

const stop = () => { db.close(); process.exit(0); };
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
