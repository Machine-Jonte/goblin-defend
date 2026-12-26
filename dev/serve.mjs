// A tiny static server for playing Goblin Defend locally.
//
//   node dev/serve.mjs            -> http://localhost:8080
//   PORT=3000 node dev/serve.mjs
//
// It serves the repo root as-is, plus /appfold-sdk.js from dev/, so the
// unchanged index.html finds an AppFold SDK, and builds /index.js from
// index.jsx and src/ (the drawing worker first) on every request, so an edit shows on the next reload
// without a watcher (the build takes well under a second). The stand-in only supports what
// the game uses: a user name, asset reads and multiplayer rooms shared between
// tabs of the same browser (see dev/appfold-sdk.js).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { buildWorker } from "./build-worker.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.PORT) || 8080;
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".glb": "model/gltf-binary", ".mp3": "audio/mpeg",
  ".webp": "image/webp", ".png": "image/png", ".gif": "image/gif",
  ".json": "application/json", ".md": "text/markdown; charset=utf-8",
};
const routes = {
  "/appfold-sdk.js": "dev/appfold-sdk.js",
  "/appfold-rooms-worker.js": "dev/rooms-worker.js",
};

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const rel = routes[path] || (path === "/" ? "index.html" : path.slice(1));
  if (path === "/index.js") {
    // The same settings as npm run build, which match AppFold's own build.
    try {
      await buildWorker();
      const out = await build({
        entryPoints: [join(root, "index.jsx")], bundle: true, format: "iife", target: "es2020",
        jsx: "automatic", minify: true, define: { "process.env.NODE_ENV": '"production"' }, write: false, logLevel: "silent",
      });
      res.writeHead(200, { "content-type": types[".js"], "cache-control": "no-store" });
      return res.end(out.outputFiles[0].contents);
    } catch (err) {
      res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      return res.end(String(err.message));
    }
  }
  const file = normalize(join(root, rel));
  if (!file.startsWith(root)) return res.writeHead(403).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(body);
  } catch {
    res.writeHead(404).end("not found");
  }
}).listen(port, () => console.log(`Goblin Defend on http://localhost:${port}`));
