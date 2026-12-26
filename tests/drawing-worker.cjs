const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const esbuild = require("esbuild");
const THREE = require("../src/vendor/three/three.module.js");
const {SceneStream} = require("../src/render/scene-stream.js");

(async () => {
  let draws = 0, injections = 0, compiles = 0, frameCallbacks = 0, submissions = 0, dimensions, lastScene;
  class Renderer {
    constructor({canvas}) { this.debug = {}; this.shadowMap = {}; this.domElement = canvas; this.info = {render:{calls:1,triangles:12}}; this.extensions = {has: () => false}; }
    setPixelRatio(ratio) { this.ratio = ratio; }
    getPixelRatio() { return this.ratio || 1; }
    setSize(width, height) { dimensions = [width, height, this.ratio]; }
    clear() {}
    setOpaqueSort(sort) { this.opaqueSort = sort; }
    setScissor() {}
    setScissorTest() {}
    setClearColor() {}
    getDrawingBufferSize(size) { return size.set(dimensions[0]*dimensions[2], dimensions[1]*dimensions[2]); }
    getRenderTarget() { return this.target || null; }
    setRenderTarget(target) { this.target = target; }
    async compileAsync() { compiles++; }
    render(scene) {
      lastScene = scene;
      assert.equal(this.debug.checkShaderErrors, false,
        "Production drawing must not synchronously request shader diagnostics");
      scene.traverse(node => {
        if (node.isDirectionalLight) assert(node.target.matrixWorld, "Lights with detached default targets retain valid objects");
        if (node.isMesh) assert.equal(node.material.clippingPlanes[0].constant, 8, "Portal clipping survives explicit material transport");
        if (node.isSkinnedMesh) assert(node.skeleton.bones.every(bone => bone.parent));
        if (node.isInstancedMesh) assert.equal(node.visible, node.count > 0,
          "Empty batches must not initialize shaders, and populated batches must reappear");
      });
      draws++;
    }
    getContext() { return {SYNC_GPU_COMMANDS_COMPLETE:1, TIMEOUT_EXPIRED:2, SYNC_FLUSH_COMMANDS_BIT:1,
      getExtension:()=>null, getParameter:()=>"test renderer",
      fenceSync:() => ({}), flush() { submissions++; },
      clientWaitSync(_fence, flags, timeout) {
        assert.equal(flags, 0, "Fence work was already explicitly submitted without blocking");
        assert.equal(timeout, 0);
        return 0;
      }, deleteSync() {}}; }
  }
  const result = await esbuild.build({
    entryPoints: ["src/render/thread-worker.js"], bundle: true, write: false, format: "iife",
    plugins: [{
      name: "drawing-test",
      setup(build) {
        // The menus' camp and the live faces share the worker but not the arena this test draws.
        build.onResolve({filter: /camp-worker\.js$/}, () => ({path:"camp",namespace:"camp"}));
        build.onLoad({filter:/.*/,namespace:"camp"}, () => ({contents:"export const campMessage=()=>{};"}));
        build.onResolve({filter: /face-worker\.js$/}, () => ({path:"face",namespace:"face"}));
        build.onLoad({filter:/.*/,namespace:"face"}, () => ({contents:"export const faceMessage=()=>{};"}));
        build.onResolve({filter: /scenery-cache\.js$/}, () => ({path:"scenery",namespace:"scenery"}));
        build.onLoad({filter:/.*/,namespace:"scenery"}, () => ({contents:
          "export class SceneryCache {constructor(renderer){this.renderer=renderer;this.regions={buffers:new Map()}} render(scene,camera){this.renderer.render(scene,camera)}}"}));
        build.onResolve({filter: /three\.module\.js$/}, () => ({path: "three", namespace: "test"}));
        build.onLoad({filter: /.*/, namespace: "test"}, () => ({contents:
      "const t=globalThis.THREE; export const WebGLRenderer=globalThis.Renderer; export const {ObjectLoader,Object3D,Plane,Source,PerspectiveCamera,MeshStandardMaterial,SRGBColorSpace,NeutralToneMapping,ShaderChunk,WebGLRenderTarget,Box3,Vector3,Matrix4,MeshDepthMaterial,BasicDepthPacking,DepthTexture,UnsignedIntType,Vector2,DataTexture,FloatType,RGBAFormat,LinearFilter,DataUtils}=t;"}));
        build.onResolve({filter: /world\.js$/}, () => ({path: "world", namespace: "world"}));
        build.onLoad({filter: /.*/, namespace: "world"}, () => ({contents:
          "export const World=globalThis.World;"}));
      }
    }]
  });
  const source = fs.readFileSync("src/render/world.js", "utf8");
  const method = source.slice(source.indexOf("  lightPortalMaterials(root) {"), source.indexOf("  resize() {"));
  const World = vm.runInNewContext(`(class {${method}})`, {shadeUnits() {}});
  const original = World.prototype.lightPortalMaterials;
  World.prototype.lightPortalMaterials = function(scene) {
    original.call(this, scene);
    scene.traverse(node => {
      if (!node.isMesh) return;
      const shader = {uniforms:{},vertexShader:"#include <project_vertex>",
        fragmentShader:"uniform float roughness;\nuniform float metalness;\n#include <lights_physical_fragment>\n#include <opaque_fragment>"};
      node.material.onBeforeCompile(shader, {});
      assert.equal(shader.vertexShader.split("varying vec3 portalBounce;").length, 2);
      assert(shader.fragmentShader.includes("const float roughness = 1.0;"));
      assert(shader.fragmentShader.includes("uniform float metalness;"),
        "Metalness stays a uniform so different scenery materials share programs");
      assert(shader.fragmentShader.includes("float geometryRoughness = 0.0;"));
      assert(!shader.fragmentShader.includes("dFdx( nonPerturbedNormal )"));
      injections++;
    });
  };
  const output = [];
  const self = {postMessage: message => output.push(message),
    requestAnimationFrame(callback) { frameCallbacks++; callback(performance.now()); }};
  class OffscreenCanvas {
    transferToImageBitmap() { return {}; }
  }
  vm.runInNewContext(result.outputFiles[0].text, {THREE, Renderer, World, self, performance, OffscreenCanvas});
  const scene = new THREE.Scene();
  scene.add(new THREE.DirectionalLight());
  const geometry = new THREE.BoxGeometry().translate(4, 2, 1);
  const exact = new THREE.BufferGeometry().copy(geometry);
  exact.uuid = geometry.uuid;
  const material = new THREE.MeshStandardMaterial();
  material.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 0, 1), 8)];
  material.roughness = 1;
  material.userData.portalLight = true;
  const mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);
  const bone = new THREE.Bone();
  const skeleton = new THREE.Skeleton([bone]);
  const skin = new THREE.SkinnedMesh(geometry, material);
  skin.add(bone);
  skin.bind(skeleton);
  scene.add(skin);
  const batch = new THREE.InstancedMesh(geometry, material, 8);
  batch.count = 0;
  scene.add(batch);
  const stream = new SceneStream(scene), world = {};
  const state = stream.capture(null, world);
  const packet = {...await stream.events(), ...state, camera:new THREE.PerspectiveCamera().toJSON().object,
    width:390,height:844,ratio:2,exitZ:8};
  await self.onmessage({data:{canvas:{},width:390,height:844,ratio:2}});
  await self.onmessage({data:packet});
  batch.count = 1;
  await self.onmessage({data:{...packet, ...stream.capture(state.buffer, world), ...await stream.events()}});
  scene.remove(skin);
  await self.onmessage({data:{...packet, ...stream.capture(state.buffer, world), ...await stream.events()}});
  const retired = output.at(-1).retired;
  assert(retired.some(([kind, id]) => kind === "skeletons" && id === skeleton.uuid));
  stream.forget(retired);
  scene.add(skin);
  const reuse = {...packet, ...stream.capture(state.buffer, world), ...await stream.events()};
  assert.equal(reuse.resources.skeletons.length, 1, "Retired pooled skeleton resources are resent");
  await self.onmessage({data: reuse});
  const actorRoot = new THREE.Group();
  scene.add(actorRoot);
  world.actorView = {root: actorRoot};
  const projectile = new THREE.Mesh(geometry, material);
  const send = async () => {
    await self.onmessage({data:{...packet, ...stream.capture(state.buffer, world), ...await stream.events()}});
    assert(!output.at(-1).error, output.at(-1).error);
  };
  actorRoot.add(projectile);
  await send();
  let previousId = lastScene.getObjectByProperty("uuid", projectile.uuid).userData.streamId;
  const beforeReuseDraws = draws;
  for (let i = 0; i < 10; i++) {
    actorRoot.remove(projectile);
    actorRoot.add(projectile);
    projectile.position.x = i;
    await send();
    const nodes = [];
    lastScene.traverse(node => { if (node.uuid === projectile.uuid) nodes.push(node); });
    assert.equal(nodes.length, 1, "A remove/re-add packet must not duplicate pooled projectile meshes");
    assert(nodes[0].userData.streamId > previousId, "Old numeric IDs retire before replacement spawns");
    assert.equal(nodes[0].position.x, i, "Only the new stream ID receives transforms");
    previousId = nodes[0].userData.streamId;
    actorRoot.remove(projectile);
    await send();
    assert.equal(lastScene.getObjectByProperty("uuid", projectile.uuid), undefined,
      "Impact/despawn leaves no worker projectile mesh");
    actorRoot.add(projectile);
    await send();
    previousId = lastScene.getObjectByProperty("uuid", projectile.uuid).userData.streamId;
  }
  actorRoot.remove(projectile);
  await send();
  const reuseDraws = draws - beforeReuseDraws + 1;
  await self.onmessage({data:{resize:true,width:1280,height:800,ratio:2,camera:packet.camera}});
  assert(output.every(message => !message.error), JSON.stringify(output));
  assert.equal(draws, 5 + reuseDraws);
  assert(injections >= 8);
  assert.equal(compiles, 0, "Unsupported parallel compilation must not delay the first arena");
  assert.equal(submissions, 0, "Never force GPU completion or poll fences");
  assert.equal(frameCallbacks, 0, "Completed canvases do not wait for a second, potentially throttled animation loop");
  assert.deepEqual(dimensions, [1280, 800, 2]);
  console.log("PASS: exact geometry, single portal injection, rebuilt/removed skeletons and full-resolution resize redraw.");
})().catch(error => {console.error(error);process.exitCode=1;});
