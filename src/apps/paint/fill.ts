// Flood fill from (x, y). A small tolerance covers the soft edges of antialiased lines.
export function floodFill(img: ImageData, x: number, y: number, hex: string, tolerance = 48) {
  const { width: w, height: h, data } = img;
  if (x < 0 || y < 0 || x >= w || y >= h) return;
  const at = (y * w + x) * 4;
  const from = [data[at], data[at + 1], data[at + 2]];
  const to = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const seen = new Uint8Array(w * h);
  const stack = [y * w + x];
  while (stack.length) {
    const p = stack.pop()!;
    if (seen[p]) continue;
    seen[p] = 1;
    const i = p * 4;
    if (from.some((v, k) => Math.abs(data[i + k] - v) > tolerance)) continue;
    data[i] = to[0]; data[i + 1] = to[1]; data[i + 2] = to[2]; data[i + 3] = 255;
    if (p % w > 0) stack.push(p - 1);
    if (p % w < w - 1) stack.push(p + 1);
    if (p >= w) stack.push(p - w);
    if (p < w * (h - 1)) stack.push(p + w);
  }
}
