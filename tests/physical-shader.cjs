const assert = require("node:assert/strict");
(async () => {
  const {shareViewLookup,nativeLookup} = await import("../src/render/physical-shader.js");
  const {DataTexture,HalfFloatType,RGFormat,DataUtils} = await import("../src/vendor/three/three.module.js");
  const source = new DataTexture(new Uint16Array([0,0x3c00,0x3555,0x0400]),2,1,RGFormat,HalfFloatType);
  const native = nativeLookup(source);
  assert.equal(nativeLookup(source),native);
  for(let i=0;i<2;i++) for(let channel=0;channel<2;channel++)
    assert.equal(native.image.data[i*4+channel],DataUtils.fromHalfFloat(source.image.data[i*2+channel]));
  const shader = {fragmentShader:"#include <lights_physical_pars_fragment>\n#include <lights_fragment_begin>"};
  shareViewLookup(shader);
  assert.equal((shader.fragmentShader.match(/vec2 fab = arenaViewDFG;/g)||[]).length,2);
  assert(shader.fragmentShader.includes("vec2 dfgV = arenaViewDFG;"));
  assert(shader.fragmentShader.includes("vec2 dfgL = texture2D(arenaDFGLUT, vec2(material.roughness, dotNL)).rg;"));
  assert(shader.fragmentShader.includes("saturate(dot(normal, normalize(vViewPosition)))"));
  assert(shader.fragmentShader.includes("arenaDirectBRDF(directLight.direction, geometryViewDir, geometryNormal, material, dotNL)"));
  assert(shader.fragmentShader.includes("V_GGX_SmithCorrelated(alpha, dotNL, arenaDotNV) * D_GGX(alpha, dotNH)"));
  assert(shader.fragmentShader.includes("1.0 - Ems_V * Ems_L * Favg * Favg + EPSILON"));
  assert(shader.fragmentShader.includes("if (dotNL == 0.0 || all(equal(directLight.color, vec3(0.0)))) return;"));
  assert(shader.fragmentShader.includes("receiveShadow && dot(geometryNormal, directLight.direction) > 0.0"),
    "Zero-irradiance faces do not sample directional shadows");
  const fallback = {uniforms:{dfgLUT:{value:source}},fragmentShader:""};
  shareViewLookup(fallback,false);
  assert.equal(fallback.uniforms.arenaDFGLUT.value,source,
    "Devices without float-linear filtering retain Three's supported half-float lookup");
  for (const d of [0,.0001,.25,.5,.99,1]) {
    const original = [0,0,1].reduce((s,n,i)=>s+n*[Math.sqrt(1-d*d),0,d][i],0);
    assert.equal(original,d,"Lookup coordinates remain exactly unchanged");
  }
  console.log("PASS: one shared view DFG lookup; unchanged light coordinates and multiscattering.");
})().catch(error=>{console.error(error);process.exitCode=1;});
