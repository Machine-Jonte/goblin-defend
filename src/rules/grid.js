// Board coordinates (column/row to world x/z) and the seeded random source
// that keeps every player's arena identical for the same match seed.
export const colX = r => r - 11 / 2 + .5;
export const rowZ = r => r - 15 / 2 + .5;
export const colEdge = r => r - 11 / 2;
export const rowEdge = r => r - 15 / 2;
export function seededRandom(r) {
  return () => (r = r * 16807 % 2147483647, (r - 1) / 2147483646);
}