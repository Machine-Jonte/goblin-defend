// What makes the surroundings move, all of it in vertex shaders: nothing here
// costs the game thread more than one number a frame. A material asks for it
// with userData.sway; its hook is lost on the way to the drawing worker, which
// calls blow() again.
//   "plant"  leans with the wind, more the higher a point stands
//   "life"   flags, the boat and the gulls, told apart by the `life` attribute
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
// life: what it is (0 flag, 1 boat, 2 gull), how far it moves, its phase, and the boat's middle or the gull's speed.
const LIFE = `
  if (life.x < 0.5) {
    float wave = sin(windTime * 4.2 + life.z - life.y * 5.0) * life.y;
    transformed.z += wave * 0.16;
    transformed.y += wave * 0.05 - life.y * life.y * 0.12;
  } else if (life.x < 1.5) {
    float roll = sin(windTime * 0.8 + life.z) * 0.06;
    transformed.y += (transformed.x - life.w) * roll + sin(windTime * 1.1 + life.z) * 0.05;
  } else {
    float turn = windTime * life.w + life.z, bank = 0.35;
    transformed.y += life.y * sin(windTime * 7.0 + life.z) * smoothstep(-0.4, 0.3, sin(windTime * 0.7 + life.z)) * 0.6 + transformed.x * bank;
    float c = cos(turn), s = sin(turn);
    vec3 at = transformed + vec3(gullAt.z, 0.0, 0.0);
    transformed = vec3(c * at.x + s * at.z, at.y, -s * at.x + c * at.z) + vec3(gullAt.x, 0.0, gullAt.y);
  }`;
const blown = new WeakSet();
export function blow(material, time) {
  const kind = material.userData.sway;
  if (!kind || blown.has(material)) return;
  blown.add(material);
  const previous = material.onBeforeCompile, key = material.customProgramCacheKey.call(material);
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    shader.uniforms.windTime = time;
    shader.vertexShader = "uniform float windTime;\n" + (kind === "life" ? "attribute vec4 life;\nattribute vec3 gullAt;\n" : "") +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>" + (kind === "life" ? LIFE : PLANT));
  };
  material.customProgramCacheKey = () => key + "-wind-" + kind;
}
