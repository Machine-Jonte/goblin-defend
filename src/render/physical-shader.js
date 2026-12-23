import {ShaderChunk, DataTexture, FloatType, RGBAFormat, LinearFilter, DataUtils} from "../vendor/three/three.module.js";

const lookups = new WeakMap();
export function nativeLookup(source) {
  if (!source?.image?.data) return source;
  if (lookups.has(source)) return lookups.get(source);
  const {data, width, height} = source.image;
  const pixels = new Float32Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    pixels[i * 4] = DataUtils.fromHalfFloat(data[i * 2]);
    pixels[i * 4 + 1] = DataUtils.fromHalfFloat(data[i * 2 + 1]);
    pixels[i * 4 + 3] = 1;
  }
  const texture = new DataTexture(pixels, width, height, RGBAFormat, FloatType);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.wrapS = source.wrapS;
  texture.wrapT = source.wrapT;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  lookups.set(source, texture);
  return texture;
}

// Standard materials use the same view/roughness lookup for every light and
// indirect scattering. Keep the exact LUT and arithmetic, but sample once.
export function shareViewLookup(shader, floatLinear = true) {
  if (shader.uniforms?.dfgLUT) {
    const original = shader.uniforms.dfgLUT;
    shader.uniforms.arenaDFGLUT = {get value() { return floatLinear ? nativeLookup(original.value) : original.value; }};
  }
  shader.fragmentShader = "vec2 arenaViewDFG;\nfloat arenaDotNV;\n" + shader.fragmentShader;
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <lights_physical_pars_fragment>",
      ShaderChunk.lights_physical_pars_fragment
        .replace("vec2 fab = DFGApprox( normal, viewDir, roughness );",
          "vec2 fab = arenaViewDFG;")
        .replace("vec2 fab = DFGApprox( normal, viewDir, roughness );",
          "vec2 fab = arenaViewDFG;")
        .replace("vec2 dfgV = DFGApprox( vec3(0.0, 0.0, 1.0), vec3(sqrt(1.0 - dotNV * dotNV), 0.0, dotNV), material.roughness );",
          "vec2 dfgV = arenaViewDFG;")
        .replace("vec2 dfgL = DFGApprox( vec3(0.0, 0.0, 1.0), vec3(sqrt(1.0 - dotNL * dotNL), 0.0, dotNL), material.roughness );",
          "vec2 dfgL = texture2D(dfgLUT, vec2(material.roughness, dotNL)).rg;")
        .replace("void RE_Direct_Physical(", `
vec3 arenaDirectBRDF(vec3 lightDir, vec3 viewDir, vec3 normal,
    PhysicalMaterial material, float dotNL) {
  vec3 halfDir = normalize(lightDir + viewDir);
  float dotNH = saturate(dot(normal, halfDir));
  float dotVH = saturate(dot(viewDir, halfDir));
  float alpha = pow2(material.roughness);
  vec3 singleScatter = F_Schlick(material.specularColor, material.specularF90, dotVH) *
    (V_GGX_SmithCorrelated(alpha, dotNL, arenaDotNV) * D_GGX(alpha, dotNH));
  vec2 dfgL = texture2D(dfgLUT, vec2(material.roughness, dotNL)).rg;
  vec3 FssEss_V = material.specularColor * arenaViewDFG.x + material.specularF90 * arenaViewDFG.y;
  vec3 FssEss_L = material.specularColor * dfgL.x + material.specularF90 * dfgL.y;
  float Ems_V = 1.0 - (arenaViewDFG.x + arenaViewDFG.y);
  float Ems_L = 1.0 - (dfgL.x + dfgL.y);
  vec3 Favg = material.specularColor + (1.0 - material.specularColor) * 0.047619;
  vec3 Fms = FssEss_V * FssEss_L * Favg /
    (1.0 - Ems_V * Ems_L * Favg * Favg + EPSILON);
  return singleScatter + Fms * (Ems_V * Ems_L);
}
void RE_Direct_Physical(`)
        .replace("BRDF_GGX_Multiscatter( directLight.direction, geometryViewDir, geometryNormal, material )",
          "arenaDirectBRDF(directLight.direction, geometryViewDir, geometryNormal, material, dotNL)")
        .replace("vec3 irradiance = dotNL * directLight.color;",
          `vec3 irradiance = dotNL * directLight.color;
  if (dotNL == 0.0 || all(equal(directLight.color, vec3(0.0)))) return;`))
    .replaceAll("dfgLUT", "arenaDFGLUT")
    .replace("#include <lights_fragment_begin>", `
      arenaDotNV = saturate(dot(normal, normalize(vViewPosition)));
      arenaViewDFG = texture2D(arenaDFGLUT, vec2(material.roughness, arenaDotNV)).rg;
      ${ShaderChunk.lights_fragment_begin.replace(
        "( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap",
        "( directLight.visible && receiveShadow && dot(geometryNormal, directLight.direction) > 0.0 ) ? getShadow( directionalShadowMap")}`);
}
