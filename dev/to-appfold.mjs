// Copies the game into a clone of its AppFold repo, ready to commit and release.
//
//   npm run to-appfold -- <the AppFold workspace>
//
// AppFold compiles the game from its own repo, so the built drawing worker
// (src/render/thread-bundle.txt) has to be committed there, unlike here. What
// AppFold keeps for itself (package.json, index.tsx, tsconfig, CLAUDE.md) stays
// as it is. New or changed files in assets/ and _assets/ are uploaded separately.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, rmSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildWorker } from "./build-worker.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const parts = ["src", "art", "tests", "tools", "index.html", "index.jsx"];
const target = process.argv[2] && resolve(process.argv[2]);
if (!target || !["index.tsx", "CLAUDE.md", ".git"].every(f => existsSync(join(target, f)))) {
  console.error("Usage: npm run to-appfold -- <a clone of the game's AppFold repo>");
  process.exit(1);
}

await buildWorker();
const files = execFileSync("git", ["ls-files", "-z", ...parts], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
for (const part of parts) rmSync(join(target, part), { recursive: true, force: true });
for (const file of [...files, "src/render/thread-bundle.txt"]) cpSync(join(root, file), join(target, file));
// A host tells a joining player with an older version than its own to reload.
const version = execFileSync("git", ["log", "-1", "--format=%ct"], { cwd: root, encoding: "utf8" }).trim();
writeFileSync(join(target, "src/version.js"), `// Written by dev/to-appfold.mjs on GitHub: when this version was last changed.\nexport const VERSION = ${version};\n`);
cpSync(join(root, "docs/design-notes.md"), join(target, "NOTES.md"));
console.log(`Copied ${files.length + 2} files to ${target}`);
