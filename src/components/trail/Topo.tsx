import React from 'react';

import { ARTBOARD_VIEW_H, ARTBOARD_Y_MIN } from './pathData';

type TopoProps = {
  /**
   * Artboard Y at the top of the parent box. Defaults to the full hike frame
   * (HikeMap). Pass a crop min (e.g. TRAIL_CROP_Y_MIN) to show a slice.
   */
  yMin?: number;
  /** Artboard height of the parent box. Defaults to the full hike frame. */
  viewH?: number;
};

/**
 * Geographic topo stack — must live inside the same artboard box as the GPS
 * path. When the parent is a vertical crop of the full map, pass `yMin`/`viewH`
 * so contours + water stay locked (object-fill on a shorter box would squash).
 */
export function Topo({
  yMin = ARTBOARD_Y_MIN,
  viewH = ARTBOARD_VIEW_H,
}: TopoProps) {
  const topPct = ((ARTBOARD_Y_MIN - yMin) / viewH) * 100;
  const heightPct = (ARTBOARD_VIEW_H / viewH) * 100;
  const layerStyle: React.CSSProperties = {
    top: `${topPct}%`,
    height: `${heightPct}%`,
    left: 0,
    width: '100%',
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      <img
        src="/images/trail/contours-geo.svg?v=21"
        alt=""
        className="absolute max-w-none"
        style={layerStyle}
        decoding="async"
      />
      <img
        src="/images/trail/water.svg?v=15"
        alt=""
        className="absolute max-w-none"
        style={layerStyle}
        decoding="async"
      />
    </div>
  );
}
