// Builds src/render/thread-bundle.txt: the drawing worker with all it imports,
// as the one text file that thread.js and camp-thread.js start their workers from.
//
//   npm run build:worker
//
// The file is not in git. npm run build, npm run dev, npm test and
// npm run to-appfold each build it first.
import { rename, writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const file = join(root, "src/render/thread-bundle.txt");
let builds = 0;

export async function buildWorker() {
  const out = await build({
    entryPoints: [join(root, "src/render/thread-worker.js")], bundle: true, format: "iife", target: "es2020",
    minify: true, write: false, logLevel: "silent",
  });
  // Moved into place whole: another tab's build may be reading the old one.
  const part = `${file}.${process.pid}-${++builds}.tmp`;
  await writeFile(part, out.outputFiles[0].contents);
  await rename(part, file);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await buildWorker();
