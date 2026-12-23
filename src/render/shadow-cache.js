import {WebGLRenderTarget} from "../vendor/three/three.module.js";

function casterState(node, revision) {
  let visible = true;
  for (let parent = node; parent; parent = parent.parent) visible &&= parent.visible;
  return [node.uuid, visible, node.matrixWorld.elements, node.count,
    revision(node.uuid + ":instances", node.instanceMatrix),
    revision(node.geometry.uuid + ":position", node.geometry?.attributes.position),
    node.morphTargetInfluences,
    node.skeleton?.bones.map(bone => bone.matrixWorld.elements),
    (Array.isArray(node.material) ? node.material : [node.material]).map(material =>
      [material?.visible, material?.side, material?.shadowSide, material?.alphaTest,
        material?.opacity, material?.map?.version, material?.alphaMap?.version])];
}

// Preserve the exact packed-depth and depth buffers of stationary casters.
// Moving actors still cast fresh shadows into the same full-resolution map.
export class ShadowCache {
  constructor(renderer) {
    this.renderer = renderer;
    this.buffers = new Map();
  }
  revision(key, attribute) {
    if (!attribute) return 0;
    const previous = this.buffers.get(key);
    if (previous?.attribute === attribute && previous.version === attribute.version) return previous.revision;
    const array = attribute.array;
    const changed = !previous || array.length !== previous.array.length ||
      array.some((value, i) => value !== previous.array[i]);
    const revision = (previous?.revision || 0) + (changed ? 1 : 0);
    this.buffers.set(key, {attribute, version: attribute.version,
      array: changed ? array.slice() : previous.array, revision});
    return revision;
  }
  render(scene, camera, objects, dynamic) {
    const renderer = this.renderer;
    const renderShadows = renderer.shadowMap.render;
    renderer.shadowMap.render = (lights, shadowScene, shadowCamera) =>
      this.update(shadowScene, shadowCamera, objects, dynamic, renderShadows);
    try { renderer.render(scene, camera); }
    finally { renderer.shadowMap.render = renderShadows; }
  }
  update(scene, camera, objects, dynamic, renderShadows) {
    const started = performance.now();
    const renderer = this.renderer;
    const lights = [];
    const stationary = [], moving = [];
    scene.updateMatrixWorld(true);
    for (const node of objects.values()) {
      if (node.isLight && node.castShadow) lights.push(node);
      if (!node.isMesh || !node.castShadow) continue;
      (dynamic.has(node.uuid) ? moving : stationary).push(node);
    }
    if (lights.length !== 1) return renderShadows.call(renderer.shadowMap, lights, scene, camera);
    const light = lights[0], shadow = light.shadow;
    const signature = JSON.stringify([
      light.matrixWorld.elements, light.target.matrixWorld.elements,
      shadow.camera.projectionMatrix.elements, shadow.mapSize.toArray(),
      ...stationary.map(node => casterState(node, this.revision.bind(this)))
    ]);
    const dynamicSignature = JSON.stringify(moving.map(node => casterState(node, this.revision.bind(this))));
    if (this.target && signature === this.signature &&
        dynamicSignature === this.dynamicSignature) {
      shadow.needsUpdate = false;
      this.lastMs = performance.now() - started;
      return;
    }
    const previousTarget = renderer.getRenderTarget();
    if (!this.target || signature !== this.signature) {
      for (const node of moving) node.castShadow = false;
      try {
        shadow.needsUpdate = true;
        renderShadows.call(renderer.shadowMap, lights, scene, camera);
        this.target?.dispose();
        this.target = new WebGLRenderTarget(shadow.map.width, shadow.map.height);
        renderer.setRenderTarget(this.target);
        this.copy(shadow.map, this.target);
        this.signature = signature;
      } finally {
        for (const node of moving) node.castShadow = true;
        renderer.setRenderTarget(previousTarget);
      }
    }
    const clear = renderer.clear;
    for (const node of stationary) node.castShadow = false;
    renderer.clear = (...args) => {
      if (renderer.getRenderTarget() === shadow.map) this.copy(this.target, shadow.map);
      else clear.apply(renderer, args);
    };
    try {
      // A changed signature includes removal of the final moving caster.
      // Restore stationary depth even when there are no actors left to draw.
      shadow.needsUpdate = true;
      renderShadows.call(renderer.shadowMap, lights, scene, camera);
    } finally {
      renderer.clear = clear;
      for (const node of stationary) node.castShadow = true;
      renderer.setRenderTarget(previousTarget);
    }
    this.dynamicSignature = dynamicSignature;
    this.lastMs = performance.now() - started;
  }
  copy(source, target) {
    const renderer = this.renderer, gl = renderer.getContext();
    const from = renderer.properties.get(source).__webglFramebuffer;
    const to = renderer.properties.get(target).__webglFramebuffer;
    // Binding any render target rebinds the read side too, but three's state
    // still remembers the last one and would skip this bind: the copy would
    // read the shadow map itself, fail, and leave old shadows on the board.
    renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
    renderer.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to);
    gl.blitFramebuffer(0, 0, source.width, source.height, 0, 0, target.width, target.height,
      gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    renderer.state.bindFramebuffer(gl.FRAMEBUFFER, to);
  }
}
