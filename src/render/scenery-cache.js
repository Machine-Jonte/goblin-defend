import {WebGLRenderTarget, DepthTexture, DepthStencilFormat, UnsignedInt248Type,
  UnsignedByteType, SRGBColorSpace, AlwaysDepth, Scene, Mesh, PlaneGeometry, ShaderMaterial, OrthographicCamera} from "../vendor/three/three.module.js";

// Keep exact stationary color and depth, not a flattened background picture.
// Fresh actor shadows repaint their affected scenery before actors are drawn.
export class SceneryCache {
  constructor(renderer, shadows, regions) {
    this.renderer = renderer;
    this.shadows = shadows;
    this.regions = regions;
    this.samples = renderer.getContext().getParameter(renderer.getContext().SAMPLES);
    this.composite = new Scene();
    this.copyCamera = new OrthographicCamera(-1,1,1,-1,0,1);
    this.copyMaterial = new ShaderMaterial({
      uniforms:{colorBuffer:{value:null},depthBuffer:{value:null},toneMappingExposure:{value:renderer.toneMappingExposure ?? 1.15}},
      depthTest:true,depthWrite:true,depthFunc:AlwaysDepth,toneMapped:false,
      vertexShader:"varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.0,1.0);}",
      fragmentShader:`uniform sampler2D colorBuffer;
        uniform sampler2D depthBuffer;
        varying vec2 vUv;
        #include <tonemapping_pars_fragment>
        void main(){
          float depth=texture2D(depthBuffer,vUv).r;
          gl_FragDepth=depth;
          gl_FragColor=texture2D(colorBuffer,vUv);
          if(depth<1.0){
            gl_FragColor.rgb=NeutralToneMapping(gl_FragColor.rgb);
          }
          gl_FragColor=sRGBTransferOETF(gl_FragColor);
        }`
    });
    this.composite.add(new Mesh(new PlaneGeometry(2,2),this.copyMaterial));
    this.restoreMaterial = new ShaderMaterial({
      uniforms:this.copyMaterial.uniforms,
      depthTest:true,depthWrite:true,depthFunc:AlwaysDepth,toneMapped:false,
      vertexShader:this.copyMaterial.vertexShader,
      fragmentShader:`uniform sampler2D colorBuffer;
        uniform sampler2D depthBuffer;
        varying vec2 vUv;
        void main(){
          gl_FragDepth=texture2D(depthBuffer,vUv).r;
          gl_FragColor=texture2D(colorBuffer,vUv);
        }`
    });
  }
  render(scene, camera, objects, dynamic, width, height, ratio) {
    const renderer = this.renderer;
    const mark = this.profilePass;
    mark?.("begin");
    const animated = new Set(dynamic);
    for (const node of objects.values()) {
      if (!node.isMesh) continue;
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      if (materials.some(m => "seaWave" in m.userData || m.userData.sway || m.transparent) ||
          node.name.includes("portal-veil") || node.name.includes("ground-light")) animated.add(node.uuid);
    }
    let patches = this.regions.regions(scene,camera,objects,animated,width,height,false);
    const key = this.regions.key;
    const pixelsW = Math.round(width*ratio), pixelsH = Math.round(height*ratio);
    const saved = [...objects.values()].filter(n => n.isMesh).map(n => [n,n.visible]);
    const unseen = new Set(), background = scene.background, clear = renderer.autoClear;
    const select = moving => {
      for (const [node,visible] of saved) node.visible = visible && animated.has(node.uuid) === moving;
    };
    try {
      if (!this.target || this.key !== key) {
        if (!this.target || this.target.width !== pixelsW || this.target.height !== pixelsH) {
          this.target?.dispose();
          this.target = new WebGLRenderTarget(pixelsW,pixelsH,{stencilBuffer:true,type:UnsignedByteType});
          // Use Three's display-target path: identical tone mapping, color
          // encoding and multisample precision to the canvas, without HDR.
          this.target.isXRRenderTarget = true;
          this.target.texture.colorSpace = SRGBColorSpace;
          this.target.texture.internalFormat = "RGBA8";
          this.target.depthTexture = new DepthTexture(pixelsW,pixelsH,UnsignedInt248Type);
          this.target.depthTexture.format = DepthStencilFormat;
          this.target.samples = this.samples;
        }
        select(false);
        // What sways is drawn afresh every frame, but its shadow belongs to the
        // stationary picture: let it into this pass without leaving a mark.
        for (const [node,visible] of saved) if (node.castShadow && !Array.isArray(node.material) && node.material.userData.sway) {
          node.visible = visible;
          node.material.colorWrite = node.material.depthWrite = false;
          unseen.add(node.material);
        }
        renderer.setRenderTarget(this.target);
        renderer.autoClear = true;
        this.shadows.render(scene,camera,objects,dynamic);
        mark?.("stationary-scene");
        renderer.setRenderTarget(null);
        for (const material of unseen) material.colorWrite = material.depthWrite = true;
        this.key = key;
        patches = this.regions.regions(scene,camera,objects,animated,width,height,false);
      }
      for (const [node,visible] of saved) node.visible = visible;
      renderer.autoClear = false;
      scene.background = null;
      // Shadow programs need Three's active render state. Skip only the
      // default-framebuffer color draws during this preparation pass.
      const draw = renderer.renderBufferDirect;
      renderer.renderBufferDirect = function (...args) {
        if (renderer.getRenderTarget()) return draw.apply(this,args);
      };
      try { this.shadows.render(scene,camera,objects,dynamic); }
      finally { renderer.renderBufferDirect = draw; }
      mark?.("shadow-map");
      this.copy();
      mark?.("restore");
      const renderShadows = renderer.shadowMap.render;
      renderer.shadowMap.render = () => {};
      try {
      select(false);
      if (patches.length) {
        // Depth is already restored. Nonreceivers cannot change color when
        // an actor shadow moves, and need not run their lighting shaders again.
        for (const [node] of saved) node.visible &&= node.receiveShadow;
        this.paintShadows(scene,camera,patches);
        mark?.("shadow-repaint");
      }
      renderer.setScissorTest(false);
      select(true);
      renderer.render(scene,camera);
      mark?.("animated-scene");
      } finally { renderer.shadowMap.render = renderShadows; }
    } finally {
      renderer.setScissorTest(false);
      for (const [node,visible] of saved) node.visible = visible;
      renderer.autoClear = clear;
      scene.background = background;
      renderer.setRenderTarget(null);
    }
  }
  copy() {
    this.composite.children[0].material = this.restoreMaterial;
    this.copyMaterial.uniforms.colorBuffer.value = this.target.texture;
    this.copyMaterial.uniforms.depthBuffer.value = this.target.depthTexture;
    this.copyMaterial.uniforms.depthBuffer.value = this.target.depthTexture;
    this.renderer.render(this.composite,this.copyCamera);
  }
  paintShadows(scene,camera,patches) {
    const renderer = this.renderer;
    // The regions are disjoint. Scissors alone enforce their exact union;
    // a stencil pass adds clears and synchronization without excluding pixels.
    renderer.setScissorTest(true);
    try {
      for (const p of patches) {
        renderer.setScissor(p.x,p.y,p.width,p.height);
        renderer.render(scene,camera);
      }
    } finally {
      renderer.setScissorTest(false);
    }
  }
}
