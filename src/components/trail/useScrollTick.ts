import { useEffect, useRef } from 'react';

/**
 * Calls `onTick(viewportTop, viewportHeight, scrollTop, maxScroll)` once per frame
 * while whatever scrolls this element moves or resizes. Works whether the window
 * scrolls or an ancestor does.
 */
export function useScrollTick(
  ref: React.RefObject<HTMLElement | null>,
  onTick: (
    viewportTop: number,
    viewportHeight: number,
    scrollTop: number,
    maxScroll: number,
  ) => void,
) {
  const cb = useRef(onTick);
  cb.current = onTick;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const scroller = findScrollParent(el);
    let frame = 0;

    const run = () => {
      frame = 0;
      if (scroller) {
        const r = scroller.getBoundingClientRect();
        const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
        cb.current(r.top, scroller.clientHeight, scroller.scrollTop, maxScroll);
      } else {
        const maxScroll = Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight,
        );
        cb.current(0, window.innerHeight, window.scrollY, maxScroll);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(run);
    };

    const target: HTMLElement | Window = scroller ?? window;
    target.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    run();

    return () => {
      target.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      ro.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref]);
}

function findScrollParent(el: HTMLElement): HTMLElement | null {
  let node = el.parentElement;
  while (node && node !== document.body && node !== document.documentElement) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}
