// The one material of the coded units: metal, wet and glowing surfaces, read
// from the vertex colour's alpha, and a light rim that lifts them off the sand.
// Cloning a material or sending it to the drawing worker drops its compile
// hook, so world.js calls shadeUnits again for anything marked userData.unit.
const shaded = new WeakSet();
export function shadeUnits(material) {
  if (!material.userData.unit || shaded.has(material)) return;
  shaded.add(material);
  const previous = material.onBeforeCompile, key = material.customProgramCacheKey.call(material);
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        float unitKind = vColor.a;
        float unitMetal = step(.62, unitKind) * step(unitKind, .88);
        float unitGloss = step(.38, unitKind) * step(unitKind, .62);
        float unitGlow = step(unitKind, .38);
        diffuseColor.a = opacity;`)
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, .36, unitMetal);
        roughnessFactor = mix(roughnessFactor, .24, unitGloss);
        metalnessFactor = unitMetal * .3;`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * unitGlow * 1.1;
        diffuseColor.rgb *= 1.0 - unitGlow * .8;`)
      .replace("#include <opaque_fragment>", `
        vec3 unitView = normalize(vViewPosition);
        vec3 unitUp = viewMatrix[1].xyz;
        float unitRim = 1.0 - saturate(dot(normal, unitView));
        unitRim *= unitRim * unitRim;
        // There is no environment map: a bright sky band stands in for one.
        float unitSky = smoothstep(.15, .95, dot(reflect(-unitView, normal), unitUp));
        outgoingLight += (diffuseColor.rgb * .75 + .05) * vec3(1.0, .96, .86) * unitRim * (.35 + .65 * saturate(dot(normal, unitUp) + .5)) * (1.0 - unitGlow);
        outgoingLight += diffuseColor.rgb * unitSky * (unitMetal * .5 + unitGloss * .3);
        // Shade never goes black: the faces the player sees are often the unlit ones.
        outgoingLight += diffuseColor.rgb * vec3(.10, .11, .14) * (1.0 - unitGlow);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => key + "-unit-v1";
}
