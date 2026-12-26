const assert = require("node:assert/strict");
(async () => {
  const {SceneryCache} = await import("../src/render/scenery-cache.js");
  const {DirtyRegions} = await import("../src/render/dirty-regions.js");
  const THREE = await import("../src/vendor/three/three.module.js");
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45,1,.1,100);
  camera.position.set(0,12,15); camera.lookAt(0,0,0);
  scene.background = new THREE.Color("skyblue");
  const forest = new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
  const actor = forest.clone();
  actor.castShadow = true;
  const fern = forest.clone();
  fern.material = forest.material.clone();
  fern.material.userData.sway = .1;
  scene.add(forest,actor,fern);
  const objects = new Map(); scene.traverse(n=>objects.set(n.uuid,n));
  const draws = [], copies = [];
  const gl = {getParameter:()=>4,blitFramebuffer:(...args)=>copies.push(args)};
  const renderer = {autoClear:true,shadowMap:{render(){}},state:{bindFramebuffer(){}},
    properties:{get:()=>({__webglMultisampledFramebuffer:{}})},getContext:()=>gl,
    getRenderTarget(){return this.target;},
    setRenderTarget(target){this.target=target;},setScissorTest(){},setScissor(){},
    render(){draws.push({cached:!!this.target,forest:forest.visible,actor:actor.visible,fern:fern.visible});}};
  const shadow = {render(scene,camera){renderer.render(scene,camera);},update(){}};
  const cache = new SceneryCache(renderer,shadow,new DirtyRegions());
  const background = scene.background;
  cache.render(scene,camera,objects,new Set([actor.uuid]),390,844,2);
  cache.render(scene,camera,objects,new Set([actor.uuid]),390,844,2);
  assert.equal(draws.filter(d=>d.cached).length,1);
  assert.deepEqual(draws.find(d=>d.cached),{cached:true,forest:true,actor:false,fern:false});
  assert(draws.some(d=>!d.forest&&d.actor&&d.fern));
  assert.equal(cache.target.width,780);
  assert.equal(cache.target.height,1688);
  assert.equal(cache.target.samples,4);
  assert.equal(cache.target.texture.type,THREE.UnsignedByteType,
    "Stationary display color matches the canvas precision without HDR");
  assert.equal(cache.target.isXRRenderTarget,true,"Display target retains canvas tone mapping");
  assert.equal(cache.target.texture.colorSpace,THREE.SRGBColorSpace);
  assert.equal(cache.copyMaterial.uniforms.depthBuffer.value,cache.target.depthTexture);
  assert(cache.copyMaterial.fragmentShader.includes("gl_FragDepth=depth"));
  assert.equal(cache.restoreMaterial.uniforms.colorBuffer.value,cache.target.texture);
  assert(!cache.restoreMaterial.fragmentShader.includes("NeutralToneMapping"));
  assert(cache.copyMaterial.fragmentShader.includes("NeutralToneMapping"));
  assert.equal(scene.background,background);
  assert(forest.visible&&actor.visible&&fern.visible&&renderer.autoClear);
  assert.equal(renderer.target,null);
  const mask = [], changes = [], scissors = [];
  renderer.setScissor = (...rect) => scissors.push(rect);
  renderer.state.buffers = {stencil:{
    setMask:value=>changes.push(["mask",value]),
    setClear:value=>changes.push(["clear",value]),
    setTest:value=>changes.push(["test",value]),
    setFunc(){},setOp(){},setLocked:value=>changes.push(["locked",value])
  }};
  renderer.clear = (color,depth,stencil)=>mask.push({color,depth,stencil});
  const before = draws.length;
  cache.paintShadows(scene,camera,[{x:0,y:0,width:32,height:32},{x:300,y:700,width:32,height:32}]);
  assert.equal(draws.length-before,2,"Disjoint shadows bound expensive shading to each exact patch");
  assert.equal(mask.length,0,"Disjoint scissors need no stencil clears");
  assert.equal(changes.length,0,"Never modify stencil state or restored scenery color/depth");
  assert.deepEqual(scissors.slice(-2),[[0,0,32,32],[300,700,32,32]],
    "Rasterization never includes the empty space between patches");
  forest.receiveShadow = false;
  const nonreceiverStart = draws.length;
  cache.render(scene,camera,objects,new Set([actor.uuid]),390,844,2);
  assert(draws.slice(nonreceiverStart).some(d => !d.cached && !d.forest && !d.actor && !d.fern),
    "Shadow repaint omits stationary surfaces that cannot receive a shadow");
  assert(forest.visible, "Nonreceiver visibility is restored after shadow repaint");
  camera.position.x=1;
  cache.render(scene,camera,objects,new Set([actor.uuid]),390,844,2);
  assert.equal(draws.filter(d=>d.cached).length,2);
  console.log("PASS: native-resolution multisample color/depth reuse, animated fern/actors, shadow patches, camera invalidation and state restoration.");
})().catch(error=>{console.error(error);process.exitCode=1;});
