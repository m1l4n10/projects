type Color = { r: number; g: number; b: number };
const fallback: Color = { r: 101, g: 75, b: 142 };
const cache = new Map<string, Promise<Color>>();

export function coverColor(url?: string): Promise<Color> {
  if (!url) return Promise.resolve(fallback);
  const cached = cache.get(url);
  if (cached) return cached;
  const result = new Promise<Color>(resolve => {
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 40;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) { resolve(fallback); return; }
        ctx.drawImage(image, 0, 0, 40, 40);
        const pixels = ctx.getImageData(0, 0, 40, 40).data;
        const bins = new Map<string, { r: number; g: number; b: number; weight: number; count: number }>();
        for (let i = 0; i < pixels.length; i += 4) {
          const [r, g, b, alpha] = pixels.slice(i, i + 4);
          const max = Math.max(r, g, b), min = Math.min(r, g, b);
          if (alpha < 180 || max < 35 || min > 225) continue;
          const key = [r, g, b].map(v => Math.floor(v / 32)).join(",");
          const bin = bins.get(key) ?? { r: 0, g: 0, b: 0, weight: 0, count: 0 };
          bin.r += r; bin.g += g; bin.b += b; bin.count++;
          bin.weight += 1 + (max - min) / 255;
          bins.set(key, bin);
        }
        const best = [...bins.values()].sort((a, b) => b.weight - a.weight)[0];
        if (!best) { resolve(fallback); return; }
        // Blend toward a neutral dark surface to keep white text readable.
        resolve({ r: Math.round(best.r / best.count * .58 + 20 * .42),
          g: Math.round(best.g / best.count * .58 + 17 * .42),
          b: Math.round(best.b / best.count * .58 + 29 * .42) });
      } catch { resolve(fallback); }
    };
    image.onerror = () => resolve(fallback);
    image.src = url;
  });
  cache.set(url, result);
  return result;
}
