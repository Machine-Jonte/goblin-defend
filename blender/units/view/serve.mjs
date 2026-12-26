// Units in the game's own renderer: PORT=5120 node view/serve.mjs. Pictures go to out/.
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { extname, join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, "../../.."), out = join(here, "../out");
const types = { ".js": "text/javascript", ".glb": "model/gltf-binary", ".html": "text/html", ".png": "image/png" };
createServer(async (req, res) => {
  const path = new URL(req.url, "http://x").pathname;
  try {
    if (req.method === "POST") {
      const parts = [];
      for await (const p of req) parts.push(p);
      await writeFile(join(out, basename(path)), Buffer.concat(parts));
      return res.end("ok");
    }
    if (path === "/") return res.writeHead(200, { "content-type": "text/html" }).end('<!doctype html><style>body{margin:0;background:#222}</style><canvas id="c"></canvas><script src="/page.js"></script>');
    if (path === "/page.js") {
      const made = await build({ entryPoints: [join(here, "page.js")], bundle: true, format: "iife", target: "es2020", write: false, logLevel: "silent", loader: { ".txt": "text" } });
      return res.writeHead(200, { "content-type": types[".js"], "cache-control": "no-store" }).end(made.outputFiles[0].contents);
    }
    const file = join(path.startsWith("/assets/") ? join(root, "assets") : out, basename(path));
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream", "cache-control": "no-store" }).end(await readFile(file));
  } catch (e) { res.writeHead(500).end(String(e.message)); }
}).listen(Number(process.env.PORT), () => console.log("up"));
