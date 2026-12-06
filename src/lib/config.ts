import { cleanLayout, type Layout } from "./layout";

export type Config = { layout?: Layout; wallpaper: string; wallpaperPortrait?: string; about?: string; captions?: Record<string, string> };
export const ABOUT_SAMPLE = "/about/sample.png";
export const DEFAULT: Config = { wallpaper: "/wallpapers/sky.jpg" };
// Never trust stored JSON: keep only wallpapers that are a local path or https URL.
const safe = (w: unknown) => (typeof w === "string" && /^(\/wallpapers\/|https:\/\/)/.test(w) ? w : undefined);
export const cfg = (x: unknown): Config => {
  const c = x as Config | null;
  const portrait = safe(c?.wallpaperPortrait);
  const about = typeof c?.about === "string" && c.about.startsWith("https://") ? c.about : undefined;
  const layout = cleanLayout(c?.layout);
  const captions = Object.fromEntries(Object.entries(c?.captions ?? {}).filter(([, v]) => typeof v === "string"));
  return { ...(Object.keys(captions).length && { captions }), ...(layout && { layout }), wallpaper: safe(c?.wallpaper) ?? DEFAULT.wallpaper, ...(portrait && { wallpaperPortrait: portrait }), ...(about && { about }) };
};
