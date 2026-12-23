const assert = require("node:assert/strict");
const esbuild = require("esbuild");
const vm = require("node:vm");
const THREE = require("../src/vendor/three/three.module.js");
(async () => {
  const result = await esbuild.build({entryPoints:["src/render/shadow-cache.js"], bundle:true,
    format:"cjs", write:false, plugins:[{name:"three", setup(build) {
      build.onResolve({filter:/three\.module\.js$/}, () => ({path:"three",namespace:"test"}));
      build.onLoad({filter:/.*/,namespace:"test"}, () => ({contents:"export const {WebGLRenderTarget}=globalThis.THREE;"}));
    }}]});
  const context = {module:{exports:{}}, THREE, performance};
  vm.runInNewContext(result.outputFiles[0].text, context);
  const {ShadowCache} = context.module.exports;
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.map = new THREE.WebGLRenderTarget(2048,2048);
  const forest = new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
  const actor = forest.clone();
  forest.castShadow = actor.castShadow = true;
  scene.add(sun,sun.target,forest,actor);
  let target = null, copies = 0, draws = 0;
  const passes = [];
  // Bindings as WebGL and three keep them: FRAMEBUFFER binds both sides, but
  // three's record of the read side is left as it was.
  const bound = {}, known = {}, buffers = new Map();
  const bufferOf = value => {
    if (!buffers.has(value)) buffers.set(value,{__webglFramebuffer:{of:value}});
    return buffers.get(value);
  };
  const gl = {FRAMEBUFFER:"both",READ_FRAMEBUFFER:"read",DRAW_FRAMEBUFFER:"draw",
    bindFramebuffer(side,buffer) {
      if (side !== "draw") bound.read = buffer;
      if (side !== "read") bound.draw = buffer;
    },
    blitFramebuffer() {
      assert(bound.read && bound.read !== bound.draw, "A copy that reads the map it writes leaves old shadows behind");
      copies++;
    }};
  const state = {bindFramebuffer(side,buffer) {
    if (known[side] === buffer) return;
    gl.bindFramebuffer(side,buffer);
    known[side] = buffer;
    if (side === "draw") known.both = buffer;
    if (side === "both") known.draw = buffer;
  }};
  const renderer = {
    getRenderTarget:() => target,
    setRenderTarget:value => {target=value;state.bindFramebuffer("both",value ? bufferOf(value).__webglFramebuffer : null);},
    properties:{get:bufferOf},
    state,
    getContext:() => gl,
    clear(){},
    render(scene,camera){this.shadowMap.render([sun],scene,camera);draws++;assert(forest.castShadow&&actor.castShadow);},
    shadowMap:{autoUpdate:true,render() {
      passes.push([forest.castShadow,actor.castShadow]);
      renderer.setRenderTarget(sun.shadow.map);renderer.clear();sun.shadow.needsUpdate=false;
    }}
  };
  const cache = new ShadowCache(renderer), objects = new Map();
  scene.traverse(node=>objects.set(node.uuid,node));
  const dynamic = new Set([actor.uuid]);
  cache.render(scene,new THREE.PerspectiveCamera(),objects,dynamic);
  cache.render(scene,new THREE.PerspectiveCamera(),objects,dynamic);
  assert.deepEqual(passes,[[true,false],[false,true]]);
  assert.equal(copies,2);
  forest.geometry.attributes.position.needsUpdate = true;
  cache.render(scene,new THREE.PerspectiveCamera(),objects,dynamic);
  assert.equal(copies,2, "Identical serialized buffers must retain exact stationary shadows");
  assert.equal(draws,3);
  assert.equal(target,null);
  assert(renderer.shadowMap.autoUpdate);
  actor.position.x++;
  cache.render(scene,new THREE.PerspectiveCamera(),objects,dynamic);
  assert.deepEqual(passes.at(-1),[false,true]);
  assert.equal(copies,3);
  forest.position.x++;
  cache.render(scene,new THREE.PerspectiveCamera(),objects,dynamic);
  assert.deepEqual(passes.slice(-2),[[true,false],[false,true]]);
  scene.remove(actor);
  objects.delete(actor.uuid);
  const beforeRemoval = copies;
  cache.render(scene,new THREE.PerspectiveCamera(),objects,dynamic);
  assert.equal(copies, beforeRemoval + 1, "Removing the last actor must restore stationary shadows");
  const afterRemoval = copies;
  cache.render(scene,new THREE.PerspectiveCamera(),objects,dynamic);
  assert.equal(copies, afterRemoval, "An empty unchanged arena must retain its cleared shadow map");
  console.log("PASS: exact stationary and unchanged actor shadow reuse, fresh changed shadows, final actor removal, movement invalidation and state restoration.");
})().catch(error=>{console.error(error);process.exitCode=1;});
