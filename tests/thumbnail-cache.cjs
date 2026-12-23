const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync(require("node:path").join(__dirname, "../src/render/portraits.js"), "utf8");
const start = source.indexOf("const THUMB_SIZE");
const end = source.indexOf("const playerPortraitCache");
let saved;
const renderedThumbnails = {signature:"", value:null};
const context = vm.createContext({
  sessionStorage:{getItem:() => saved},
  Vector2:class {},
  renderedThumbnails,
});
vm.runInContext(source.slice(start,end).replace("export function", "function"), context);
const args = {towers:["watch"], units:["ghoul"], portraits:[[1,1]]};
const signature = JSON.stringify([args.towers,args.units,args.portraits]);
const value = {towers:{watch:"data:image/png;base64,exact"},units:{ghoul:"data:image/png;base64,exact"},portraits:{1:"portrait"}};
saved = JSON.stringify({signature,value});
const world = {renderer:{getSize() {throw Error("GPU thumbnail readback");}}};
assert.deepEqual(JSON.parse(JSON.stringify(context.renderThumbnails(world,args))), value, "Reload reuses identical full-resolution PNGs without GPU access");
saved = JSON.stringify({signature:"outdated",value});
assert.throws(() => context.renderThumbnails(world,args), /GPU thumbnail readback/);
saved = JSON.stringify({signature,value:{...value,units:{}}});
assert.throws(() => context.renderThumbnails(world,args), /GPU thumbnail readback/);
saved = "invalid JSON";
assert.throws(() => context.renderThumbnails(world,args), /GPU thumbnail readback/);
renderedThumbnails.signature = signature;
renderedThumbnails.value = value;
assert.equal(context.renderThumbnails(world,args), value,
  "The bundled exact images avoid even the first thumbnail renderer");
assert.throws(() => context.renderThumbnails(world,{...args,towers:["changed"]}), /GPU thumbnail readback/);
console.log("PASS: exact session thumbnails avoid reload readbacks; changed catalogs, missing images and corrupt cache regenerate.");
