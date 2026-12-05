// Filters and effects are drawn onto the canvas itself, so the preview, the photo and Safari all match.
export const FILTERS = ["Normal", "Rosy", "Mono", "Dreamy"] as const;
export const EFFECTS = ["None", "Mirror", "Hearts", "Sparkle"] as const;
export type Filter = (typeof FILTERS)[number];
export type Effect = (typeof EFFECTS)[number];

const TINT: Record<Filter, [GlobalCompositeOperation, string] | null> = {
  Normal: null,
  Rosy: ["soft-light", "#ff4f9a"],
  Mono: ["saturation", "#808080"],
  Dreamy: ["screen", "#4a2a48"],
};
// x, y (fractions of the picture) and size
const SPOTS = [[.1, .14, 1], [.88, .1, .7], [.8, .34, 1.1], [.16, .48, .6], [.92, .72, .8], [.08, .82, 1.2], [.5, .08, .6]];

export function paint(canvas: HTMLCanvasElement, video: HTMLVideoElement, filter: Filter, effect: Effect, width: number) {
  if (!video.videoWidth) return false;
  const W = width, H = Math.round((width * video.videoHeight) / video.videoWidth);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const g = canvas.getContext("2d")!;
  g.save();
  g.translate(W, 0); g.scale(-1, 1); // mirrored, like a mirror
  g.drawImage(video, 0, 0, W, H);
  g.restore();
  if (effect === "Mirror") {
    g.save();
    g.translate(W, 0); g.scale(-1, 1);
    g.drawImage(canvas, 0, 0, W / 2, H, 0, 0, W / 2, H);
    g.restore();
  }
  const tint = TINT[filter];
  if (tint) {
    g.save();
    g.globalCompositeOperation = tint[0];
    g.fillStyle = tint[1];
    g.fillRect(0, 0, W, H);
    g.restore();
  }
  if (effect === "Hearts" || effect === "Sparkle") {
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = effect === "Hearts" ? "#ff6fae" : "#fff";
    g.shadowColor = effect === "Hearts" ? "#fff" : "#ff9cc4";
    g.shadowBlur = W / 60;
    for (const [x, y, s] of SPOTS) {
      g.font = `${Math.round(W * .08 * s)}px sans-serif`;
      g.fillText(effect === "Hearts" ? "\u2665" : "\u2726", x * W, y * H);
    }
    g.shadowBlur = 0;
  }
  return true;
}
