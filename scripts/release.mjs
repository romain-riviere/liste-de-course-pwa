#!/usr/bin/env node
// Usage: npm run release -- <patch|minor|major|x.y.z> [--dry-run] [--no-push] [--any-branch]
// Bumps package.json, package-lock.json and liste-de-courses/config.yaml together, prepends the
// add-on CHANGELOG from git history, commits, tags vX.Y.Z and pushes (the tag triggers the image build).
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const bump = args.find((a) => !a.startsWith("--"));
const dry = flags.has("--dry-run");

const git = (...a) => execFileSync("git", a, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const die = (m) => { console.error("✗ " + m); process.exit(1); };
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

const PKG = "package.json", LOCK = "package-lock.json", CFG = "liste-de-courses/config.yaml", LOG = "liste-de-courses/CHANGELOG.md";
const pkg = JSON.parse(readFileSync(PKG, "utf8"));
const cfgText = readFileSync(CFG, "utf8");
const cfgVersion = cfgText.match(/^version:\s*"?([^"\n]+)"?\s*$/m)?.[1];

if (!bump) die("Usage: npm run release -- <patch|minor|major|x.y.z> [--dry-run] [--no-push] [--any-branch]");
if (!SEMVER.test(pkg.version)) die(`package.json version "${pkg.version}" is not x.y.z`);
if (cfgVersion !== pkg.version) die(`Version drift: package.json=${pkg.version}, config.yaml=${cfgVersion}`);

const [maj, min, pat] = pkg.version.split(".").map(Number);
const next = SEMVER.test(bump) ? bump
  : bump === "major" ? `${maj + 1}.0.0`
  : bump === "minor" ? `${maj}.${min + 1}.0`
  : bump === "patch" ? `${maj}.${min}.${pat + 1}`
  : die(`Unknown bump "${bump}"`);
const cmp = (a, b) => { const x = a.split(".").map(Number), y = b.split(".").map(Number); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };
if (cmp(next, pkg.version) <= 0) die(`New version ${next} must be greater than ${pkg.version}`);

const tag = `v${next}`;
if (!dry) {
  if (git("status", "--porcelain")) die("Working tree is not clean");
  if (!flags.has("--any-branch") && git("rev-parse", "--abbrev-ref", "HEAD") !== "main") die("Not on main (use --any-branch to override)");
}
if (git("tag", "--list", tag)) die(`Tag ${tag} already exists`);

let last = "";
try { last = git("describe", "--tags", "--abbrev=0", "--match", "v*"); } catch { /* first release */ }
const commits = git("log", "--no-merges", "--pretty=format:- %s (%h)", last ? `${last}..HEAD` : "HEAD")
  .split("\n").filter((l) => l && !/^- release v/i.test(l));
const date = new Date().toISOString().slice(0, 10);
const section = `## ${next} - ${date}\n\n${commits.join("\n") || "- Maintenance"}\n\n`;

console.log(`${pkg.version} → ${next} (${tag})\n\n${section}`);
if (dry) { console.log("Dry run: nothing written."); process.exit(0); }

pkg.version = next;
writeFileSync(PKG, JSON.stringify(pkg, null, 2) + "\n");
const lock = JSON.parse(readFileSync(LOCK, "utf8"));
lock.version = next;
if (lock.packages?.[""]) lock.packages[""].version = next;
writeFileSync(LOCK, JSON.stringify(lock, null, 2) + "\n");
writeFileSync(CFG, cfgText.replace(/^version:.*$/m, `version: "${next}"`));
const log = readFileSync(LOG, "utf8");
writeFileSync(LOG, log.replace(/^# Changelog\n\n?/, `# Changelog\n\n${section}`));

git("add", PKG, LOCK, CFG, LOG);
git("commit", "-m", `Release ${tag}`);
git("tag", "-a", tag, "-m", tag);
if (flags.has("--no-push")) console.log(`Committed and tagged ${tag}. Push with: git push origin HEAD ${tag}`);
else { git("push", "origin", "HEAD", tag); console.log(`✓ Pushed ${tag}: CI builds the images, then HA offers the update.`); }
