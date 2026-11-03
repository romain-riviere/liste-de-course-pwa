import { getStore } from "@netlify/blobs";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export default async (req) => {
  const secret = Netlify.env.get("APP_PASSCODE");
  if (!secret) return json({ error: "APP_PASSCODE is not configured" }, 500);
  if (req.headers.get("x-passcode") !== secret) return json({ error: "unauthorized" }, 401);

  const store = getStore("courses");

  if (req.method === "GET") {
    const data = await store.get("recipes", { type: "json" });
    return json(data || { recipes: [], updatedAt: 0 });
  }

  if (req.method === "PUT") {
    let body;
    try {
      body = await req.json();
    } catch {
      return json({ error: "invalid json" }, 400);
    }
    if (!body || !Array.isArray(body.recipes)) return json({ error: "recipes must be an array" }, 400);
    const data = { recipes: body.recipes, updatedAt: Number(body.updatedAt) || Date.now() };
    await store.setJSON("recipes", data);
    return json({ ok: true, updatedAt: data.updatedAt });
  }

  return json({ error: "method not allowed" }, 405);
};

export const config = { path: "/api/recipes" };
