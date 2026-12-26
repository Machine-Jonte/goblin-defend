// Waits until the GPU has really drawn what it was given, shaders compiled and
// textures in. Reading a pixel back is what every browser honours; finish() is not.
export function settle(gl) {
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
}
