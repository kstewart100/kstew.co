import { useEffect, useMemo, useRef, useState } from 'react';

import { ARTBOARD_W } from './pathData';

/** Design-size card width (artboard units) — corner radius is 21/675 of the laid-out width. */
export const CARD_W = 675;
const CORNER_R = 21;
/**
 * Card outline in artboard units — same as the hiked spine (`HIKE_STROKE`).
 * On the desktop map, convert to screen px via measuredWidth / artboardWidth.
 */
export const CARD_BORDER = 6;

/**
 * Desktop hero/footer edge stroke height — artboard `CARD_BORDER` scaled to the
 * trail’s `max-w-[1920px]` frame (same math as hike + card outlines).
 * Mobile keeps a hard 6px beside the unscaled spine (`home-trail__edge-stroke`).
 */
export const EDGE_STROKE_H_CSS = `calc(min(100vw, 1920px) * ${CARD_BORDER} / ${ARTBOARD_W})`;

export type CardOutlineOptions = {
  /**
   * When set (desktop trail cards), stroke scales with the artboard so it
   * matches the hike path. Omit on mobile / ExploreCard — those keep 6 CSS px
   * beside an unscaled spine.
   */
  artboardWidth?: number;
};

/**
 * Cobalt outline halves for a card, drawn in real px from the measured box so the
 * stroke sits on the card edge at any aspect ratio. Attach `ref` to an
 * `absolute inset-0` SVG; `halves` is null until the first measure.
 */
export function useCardOutline(options?: CardOutlineOptions) {
  const artboardWidth = options?.artboardWidth;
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

  const stroke =
    box.w > 0 && artboardWidth && artboardWidth > 0
      ? (CARD_BORDER * box.w) / artboardWidth
      : CARD_BORDER;

  const halves = useMemo(
    () => (box.w > 0 && box.h > 0 ? cardBorderHalves(box.w, box.h, stroke) : null),
    [box.w, box.h, stroke],
  );

  return { ref, halves, stroke };
}

/**
 * Two border halves from the top-edge midpoint to the bottom-edge midpoint
 * (left via top-left/left/bottom-left; right via top-right/right/bottom-right).
 * Stroke is centered stroke/2 in, so its outer edge sits on the card edge.
 */
function cardBorderHalves(
  w: number,
  h: number,
  stroke: number,
): { left: string; right: string } {
  const i = stroke / 2;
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
