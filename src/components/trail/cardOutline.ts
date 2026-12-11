import { useEffect, useMemo, useRef, useState } from 'react';

/** Design-size card width (artboard units) — corner radius is 21/675 of the laid-out width. */
const CARD_W = 675;
const CORNER_R = 21;
/** Matches the hiked spine stroke (`HIKE_STROKE` in Trail / HikeMap). */
export const CARD_BORDER = 6;

/**
 * Cobalt outline halves for a card, drawn in real px from the measured box so the
 * stroke sits on the card edge at any aspect ratio. Attach `ref` to an
 * `absolute inset-0` SVG; `halves` is null until the first measure.
 */
export function useCardOutline() {
  const ref = useRef<SVGSVGElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setBox((prev) =>
        prev.w === width && prev.h === height ? prev : { w: width, h: height },
      );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const halves = useMemo(
    () => (box.w > 0 && box.h > 0 ? cardBorderHalves(box.w, box.h) : null),
    [box.w, box.h],
  );

  return { ref, halves };
}

/**
 * Two border halves from the top-edge midpoint to the bottom-edge midpoint
 * (left via top-left/left/bottom-left; right via top-right/right/bottom-right).
 * Stroke (CARD_BORDER px) is centered CARD_BORDER/2 in, so its outer edge
 * sits on the card edge.
 */
function cardBorderHalves(w: number, h: number): { left: string; right: string } {
  const i = CARD_BORDER / 2;
  const r = Math.max((CORNER_R / CARD_W) * w - i, 0);
  const L = i;
  const R = w - i;
  const T = i;
  const B = h - i;
  const midX = w / 2;

  const left = [
    `M ${midX} ${T}`,
    `L ${L + r} ${T}`,
    `A ${r} ${r} 0 0 0 ${L} ${T + r}`,
    `L ${L} ${B - r}`,
    `A ${r} ${r} 0 0 0 ${L + r} ${B}`,
    `L ${midX} ${B}`,
  ].join(' ');

  const right = [
    `M ${midX} ${T}`,
    `L ${R - r} ${T}`,
    `A ${r} ${r} 0 0 1 ${R} ${T + r}`,
    `L ${R} ${B - r}`,
    `A ${r} ${r} 0 0 1 ${R - r} ${B}`,
    `L ${midX} ${B}`,
  ].join(' ');

  return { left, right };
}
