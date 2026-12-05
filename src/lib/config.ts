export type Config = { wallpaper: string; wallpaperPortrait?: string; about?: string };
export const ABOUT_SAMPLE = "/about/sample.png";
export const DEFAULT: Config = { wallpaper: "/wallpapers/sky.jpg" };
// Never trust stored JSON: keep only wallpapers that are a local path or https URL.
const safe = (w: unknown) => (typeof w === "string" && /^(\/wallpapers\/|https:\/\/)/.test(w) ? w : undefined);
export const cfg = (x: unknown): Config => {
  const c = x as Config | null;
  const portrait = safe(c?.wallpaperPortrait);
  const about = typeof c?.about === "string" && c.about.startsWith("https://") ? c.about : undefined;
  return { wallpaper: safe(c?.wallpaper) ?? DEFAULT.wallpaper, ...(portrait && { wallpaperPortrait: portrait }), ...(about && { about }) };
};
