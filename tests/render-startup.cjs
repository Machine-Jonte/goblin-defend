const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync("src/render/thread.js","utf8");
const start = source.indexOf("export class RenderThread");
const end = source.indexOf("  resize(world)",start);
const context = {URL:{createObjectURL:()=>"worker",revokeObjectURL(){}},Blob,console,
  SceneStream:class {},setTimeout:()=>1,clearTimeout(){},
  workerCode:"",Worker:class {postMessage(message){this.initial=message;}}};
vm.createContext(context);
vm.runInContext(source.slice(start,end).replace("export class","globalThis.RenderThread = class")+"}",context);
const canvas = {transferControlToOffscreen:()=>({})};
const thread = new context.RenderThread(canvas);
thread.render = ()=>{throw Error("Hidden menu must not start drawing");};
thread.start({w:390,h:844,pixelRatio:()=>2});
thread.worker.onmessage({data:{ready:true}});
assert(thread.ready);
assert.equal(thread.busy,false);
assert.equal(canvas.width,780);
assert.equal(canvas.height,1688);
assert.equal(thread.worker.initial.width,390);
console.log("PASS: full-resolution worker startup waits for the visible current arena, not a hidden warm-up frame.");
