export type PricePoint = { price: number; count: number };

type CurveFrame = {
  /** Full width of the drawing, in px. */
  width: number;
  /** Height of the curve; its baseline is at y = height. */
  height: number;
  /** Space left and right of the curve (e.g. the slider thumb's radius), so its ends line up with the handles. */
  inset: number;
};

const SAMPLES = 64;
// Lowest point of the curve, as a share of its height, so dips between prices stay visible.
const FLOOR = 0.15;

/**
 * Seat density over [min, max] as a closed SVG area path. Each price is a
 * Gaussian bump weighted by its seat count; the result is scaled so the highest
 * point touches the top. Empty string when there's nothing to draw.
 */
export function priceCurvePath(
  points: PricePoint[],
  min: number,
  max: number,
  { width, height, inset }: CurveFrame,
): string {
  const span = max - min;
  const usable = width - 2 * inset;
  if (span <= 0 || usable <= 0 || points.length === 0) return '';

  const bandwidth = span / Math.max(4, points.length * 1.5);
  const density = (p: number) =>
    points.reduce((sum, pt) => sum + pt.count * Math.exp(-(((p - pt.price) / bandwidth) ** 2) / 2), 0);

  const samples = Array.from({ length: SAMPLES + 1 }, (_, i) => density(min + (span * i) / SAMPLES));
  const peak = Math.max(...samples, 1e-6);
  const coords = samples.map((d, i) => {
    const x = inset + (usable * i) / SAMPLES;
    const y = height - (FLOOR + (1 - FLOOR) * (d / peak)) * height;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return `M${inset},${height} L${coords.join(' L')} L${width - inset},${height} Z`;
}
