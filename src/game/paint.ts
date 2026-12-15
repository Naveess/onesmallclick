import { useEffect, useState } from "react";
import { PAINTS } from "../../shared/cosmetics";

// E4b part 2c part 2 (prompt 251): probe paints. One recolour for every probe, done in the browser once per picture
// and paint, then kept for the page's life: the dark outlines, the blue solar panels and windows and the engine flame
// stay; every other pixel takes the paint shade matching its lightness. Pixel for pixel, so the art stays crisp.

const cache = new Map<string, Promise<string>>();

function hex(h: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

/** Hue in degrees, lightness and saturation (HSL), each 0-1 apart from the hue. */
function hsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, l, 0];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, l, s];
}

/** Which shade (0 darkest … 4 lightest) a pixel takes, or -1 to keep it. Exported for the check. */
export function shadeFor(r: number, g: number, b: number): number {
  const [h, l, s] = hsl(r, g, b);
  if (l < 0.25) return -1; // outlines
  if (h >= 190 && h <= 260 && s > 0.2) return -1; // solar panels, windows
  if ((h <= 25 || h >= 345) && s >= 0.7 && l >= 0.4) return -1; // the engine flame (and a red nose cone)
  return l < 0.35 ? 0 : l < 0.5 ? 1 : l < 0.66 ? 2 : l < 0.82 ? 3 : 4;
}

/** The picture at `src` in `paint`, as a data URL (the original if anything fails). */
export function paintedSrc(src: string, paint: string): Promise<string> {
  const key = `${paint}|${src}`;
  let p = cache.get(key);
  if (!p) {
    const ramp = (PAINTS[paint] ?? []).map(hex);
    p = new Promise<string>((resolve) => {
      if (ramp.length !== 5) return resolve(src);
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = img.naturalWidth;
          c.height = img.naturalHeight;
          const ctx = c.getContext("2d")!;
          ctx.drawImage(img, 0, 0);
          const d = ctx.getImageData(0, 0, c.width, c.height);
          const px = d.data;
          for (let i = 0; i < px.length; i += 4) {
            if (px[i + 3] === 0) continue;
            const k = shadeFor(px[i], px[i + 1], px[i + 2]);
            if (k < 0) continue;
            [px[i], px[i + 1], px[i + 2]] = ramp[k];
          }
          ctx.putImageData(d, 0, 0);
          resolve(c.toDataURL());
        } catch {
          resolve(src);
        }
      };
      img.onerror = () => resolve(src);
      img.src = src;
    });
    cache.set(key, p);
  }
  return p;
}

/** `src` in `paint` (null = unpainted). The original shows until the painted one is ready, a frame or two. */
export function usePainted(src: string, paint: string | null): string {
  const [out, setOut] = useState<{ key: string; url: string } | null>(null);
  const key = `${paint}|${src}`;
  useEffect(() => {
    if (!paint) return;
    let live = true;
    void paintedSrc(src, paint).then((url) => live && setOut({ key, url }));
    return () => {
      live = false;
    };
  }, [src, paint, key]);
  return paint && out?.key === key ? out.url : src;
}
