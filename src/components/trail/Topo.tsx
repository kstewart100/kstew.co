import React from 'react';

/** Figma Contours layer (6068:378) — real elevation lines, not procedural. */
export function Topo() {
  return (
    <img
      src="/images/trail/contours.svg"
      alt=""
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top"
      decoding="async"
    />
  );
}
