export type Config = { wallpaper: string };
export const DEFAULT: Config = { wallpaper: "/wallpapers/sky.jpg" };
// Never trust stored JSON: keep only a wallpaper that is a local path or https URL.
export const cfg = (x: unknown): Config => {
  const w = (x as Config | null)?.wallpaper;
  return { wallpaper: typeof w === "string" && /^(\/wallpapers\/|https:\/\/)/.test(w) ? w : DEFAULT.wallpaper };
};
