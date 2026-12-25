// What makes the surroundings move, all of it in vertex shaders: nothing here
// costs the game thread more than one number a frame. A material asks for it
// with userData.sway; its hook is lost on the way to the drawing worker, which
// calls blow() again.
//   "plant"  leans with the wind, more the higher a point stands
const PLANT = `
  vec3 windAt = vec3(0.0), windWay = vec3(0.8, 0.0, 0.45);
  #ifdef USE_INSTANCING
    windAt = instanceMatrix[3].xyz;
    windWay = windWay * mat3(instanceMatrix) / dot(instanceMatrix[1], instanceMatrix[1]);
  #endif
  float windPhase = dot(windAt.xz, vec2(0.55, 0.4));
  float windHigh = max(0.0, transformed.y) / (max(0.0, transformed.y) + 0.6);
  float windGust = sin(windTime * 0.9 - windPhase) + 0.45 * sin(windTime * 2.1 - windPhase * 2.3);
  transformed += windWay * windHigh * windGust * 0.055;
  transformed.y += sin(windTime * 2.6 + position.x * 5.0 + position.z * 4.0 - windPhase) * windHigh * 0.012;`;
const blown = new WeakSet();
export function blow(material, time) {
  const kind = material.userData.sway;
  if (!kind || blown.has(material)) return;
  blown.add(material);
  const previous = material.onBeforeCompile, key = material.customProgramCacheKey.call(material);
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    shader.uniforms.windTime = time;
    shader.vertexShader = "uniform float windTime;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>" + PLANT);
  };
  material.customProgramCacheKey = () => key + "-wind-" + kind;
}
