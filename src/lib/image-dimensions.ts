/** Intrinsic dimensions & responsive WebP srcset helpers (prevents CLS & shrinks LCP). */
export const IMAGE_DIMENSIONS: Record<string, { width: number; height: number }> = {
  "/images/workspace.webp": { width: 1200, height: 800 },
  "/images/desk-coffee.webp": { width: 1200, height: 801 },
  "/images/ai-network.webp": { width: 1200, height: 675 },
  "/images/microchip.webp": { width: 1200, height: 800 },
  "/images/code-face.webp": { width: 1200, height: 800 },
  "/images/swiss-lake.webp": { width: 1200, height: 800 },
  "/images/italy-lake.webp": { width: 1200, height: 675 },
  "/images/patagonia.webp": { width: 1200, height: 798 },
  "/images/salad-bowls.webp": { width: 1200, height: 801 },
  "/images/smoothie-bowl.webp": { width: 1200, height: 801 },
  "/images/breakfast-bowl.webp": { width: 1200, height: 800 },
  "/images/author-elena.webp": { width: 600, height: 900 },
  "/images/author-daniel.webp": { width: 600, height: 854 },
  "/images/author-kenji.webp": { width: 600, height: 900 },
  "/images/author-theo.webp": { width: 600, height: 900 },
  "/images/author-sam.webp": { width: 600, height: 900 },
};

const RESPONSIVE_IMAGES = new Set([
  "/images/workspace.webp",
  "/images/desk-coffee.webp",
  "/images/ai-network.webp",
  "/images/microchip.webp",
  "/images/code-face.webp",
  "/images/swiss-lake.webp",
  "/images/italy-lake.webp",
  "/images/patagonia.webp",
  "/images/salad-bowls.webp",
  "/images/smoothie-bowl.webp",
  "/images/breakfast-bowl.webp",
]);

export function imageSize(src: string | null | undefined): { width: number; height: number } | undefined {
  if (!src) return undefined;
  return IMAGE_DIMENSIONS[src];
}

export function responsiveImageProps(
  src: string | null | undefined,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 420px",
): { srcSet?: string; sizes?: string } {
  if (!src || !RESPONSIVE_IMAGES.has(src)) return {};
  const base = src.replace(/\.webp$/, "");
  return {
    srcSet: `${base}-640w.webp 640w, ${base}-960w.webp 960w, ${src} 1200w`,
    sizes,
  };
}
