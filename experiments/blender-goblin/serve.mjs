// Serves the comparison page, bundles it on request, and saves the pictures it takes to out/.
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { extname, join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, "../..");
const types = { ".js": "text/javascript", ".glb": "model/gltf-binary", ".html": "text/html", ".png": "image/png" };
createServer(async (req, res) => {
  const url = new URL(req.url, "http://x"), path = url.pathname;
  try {
    if (req.method === "POST") {
      const parts = [];
      for await (const p of req) parts.push(p);
      const name = path.slice(1).split("/").map(p => basename(p)).join("/");
      await mkdir(dirname(join(here, "out", name)), { recursive: true });
      await writeFile(join(here, "out", name), Buffer.concat(parts));
      return res.end("ok");
    }
    if (path === "/") return res.writeHead(200, { "content-type": "text/html" }).end('<!doctype html><style>body{margin:0;background:#222}</style><canvas id="c"></canvas><script src="/page.js"></script>');
    if (path === "/page.js") {
      const out = await build({ entryPoints: [join(here, "page.js")], bundle: true, format: "iife", target: "es2020", write: false, logLevel: "silent", loader: { ".txt": "text" } });
      return res.writeHead(200, { "content-type": types[".js"], "cache-control": "no-store" }).end(out.outputFiles[0].contents);
    }
    const file = path.startsWith("/assets/") ? join(root, "assets", basename(path)) : join(here, "out", basename(path));
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream", "cache-control": "no-store" }).end(body);
  } catch (e) { res.writeHead(500).end(String(e.message)); }
}).listen(Number(process.env.PORT), () => console.log("up"));
