// The one material of the coded units: metal, wet and glowing surfaces, read
// from the vertex colour's alpha, and a light rim that lifts them off the sand.
// Cloning a material or sending it to the drawing worker drops its compile
// hook, so world.js calls shadeUnits again for anything marked userData.unit.
import { Vector4 } from "../vendor/three/three.module.js";

// What a creature suffers coats its body: ice, fire, goo and mud, each 0 or 1 in
// userData.coat. One program serves every mixture.
const COATS = `if (unitCoat.x + unitCoat.y + unitCoat.z + unitCoat.w > 0.0) {
          float coatUp = dot(normal, viewMatrix[1].xyz);
          vec3 coatAt = unitSpot * 9.0;
          float coatGrain = .5 + .5 * sin(coatAt.x * 1.3 + 1.7 * sin(coatAt.y * 1.1 + coatAt.z)) * sin(coatAt.z * 1.5 + 1.5 * sin(coatAt.x * .9 + 2.0) + coatAt.y * .7);
          // Mud up to the knees.
          float coatMud = unitCoat.w * smoothstep(.62, .5, unitSpot.y + coatGrain * .22);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .055, .02) * (.7 + coatGrain * .7), coatMud);
          roughnessFactor = mix(roughnessFactor, .35, coatMud);
          // Charred, with embers in the cracks.
          diffuseColor.rgb *= 1.0 - unitCoat.y * .6;
          totalEmissiveRadiance += unitCoat.y * mix(vec3(.16, .02, .0), vec3(1.5, .42, .05), smoothstep(.52, .86, coatGrain)) * (1.25 - unitSpot.y * .5);
          // Goo in thick runs, with a darker edge.
          float coatRun = .5 + .5 * sin(coatAt.x * 1.1 + 1.6 * sin(coatAt.z * .8 + coatAt.y * .25)) * cos(coatAt.z * .9 + 1.2 * sin(coatAt.x * .7));
          float coatGoo = unitCoat.z * smoothstep(.55, .6, coatRun);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.16, .25, .0), vec3(.56, .72, .01), smoothstep(.58, .68, coatRun)), coatGoo);
          roughnessFactor = mix(roughnessFactor, .12, coatGoo);
          totalEmissiveRadiance += coatGoo * vec3(.08, .11, .0);
          // Frozen blue all over, white where the crust lies thick.
          float coatIce = smoothstep(.35, .75, coatGrain * .6 + coatUp * .55);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * .3 + vec3(.08, .27, .46), vec3(.72, .9, 1.0), coatIce), unitCoat.x);
          roughnessFactor = mix(roughnessFactor, .16, unitCoat.x);
          totalEmissiveRadiance += unitCoat.x * vec3(.01, .06, .11);
        }`;
const shaded = new WeakSet();
export function shadeUnits(material) {
  if (!material.userData.unit || shaded.has(material)) return;
  shaded.add(material);
  const previous = material.onBeforeCompile, key = material.customProgramCacheKey.call(material);
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    shader.uniforms.unitCoat = { value: new Vector4(...(material.userData.coat || [0, 0, 0, 0])) };
    shader.vertexShader = "varying vec3 unitSpot;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nunitSpot = position;");
    shader.fragmentShader = "uniform vec4 unitCoat;\nvarying vec3 unitSpot;\n" + shader.fragmentShader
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
        diffuseColor.rgb *= 1.0 - unitGlow * .8;
        ${COATS}`)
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
  material.customProgramCacheKey = () => key + "-unit-v2";
}
