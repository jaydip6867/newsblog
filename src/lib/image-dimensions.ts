/** Intrinsic dimensions for bundled WebP assets (used to prevent CLS). */
export const IMAGE_DIMENSIONS: Record<string, { width: number; height: number }> = {
  "/images/workspace.webp": { width: 1400, height: 933 },
  "/images/desk-coffee.webp": { width: 1400, height: 935 },
  "/images/ai-network.webp": { width: 1400, height: 788 },
  "/images/microchip.webp": { width: 1400, height: 933 },
  "/images/code-face.webp": { width: 1400, height: 933 },
  "/images/swiss-lake.webp": { width: 1400, height: 933 },
  "/images/italy-lake.webp": { width: 1400, height: 787 },
  "/images/patagonia.webp": { width: 1400, height: 931 },
  "/images/salad-bowls.webp": { width: 1400, height: 934 },
  "/images/smoothie-bowl.webp": { width: 1400, height: 934 },
  "/images/breakfast-bowl.webp": { width: 1400, height: 933 },
  "/images/author-elena.webp": { width: 600, height: 900 },
  "/images/author-daniel.webp": { width: 600, height: 854 },
  "/images/author-kenji.webp": { width: 600, height: 900 },
  "/images/author-theo.webp": { width: 600, height: 900 },
  "/images/author-sam.webp": { width: 600, height: 900 },
};

export function imageSize(src: string | null | undefined): { width: number; height: number } | undefined {
  if (!src) return undefined;
  return IMAGE_DIMENSIONS[src];
}
