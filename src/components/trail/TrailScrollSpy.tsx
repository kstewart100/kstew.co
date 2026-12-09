import React, { useState } from 'react';

import { useScrollTick } from './useScrollTick';

export const TRAIL_SECTIONS = [
  { id: 'work', label: 'Work' },
  { id: 'about', label: 'About' },
  { id: 'side-projects', label: 'Side projects' },
  { id: 'community', label: 'Community' },
] as const;

export type TrailSectionId = (typeof TRAIL_SECTIONS)[number]['id'];

/** Card ids that start a scrollspy section (Work spans every case-study card). */
export const TRAIL_SECTION_CARD_IDS: Record<string, TrailSectionId> = {
  'measurement-setup': 'work',
  about: 'about',
  side: 'side-projects',
  community: 'community',
};

/** Sticky nav + a little air so targets don’t sit under the bar. */
const SCROLL_MARGIN = 88;
/** Active when a section’s top has crossed this fraction of the viewport. */
const SPY_LINE = 0.32;
/**
 * Tip tracks mid-viewport, so Boat Harbour’s placard pops when its marker
 * crosses this line — reveal the spy then, not when the first card peeks in.
 */
const BOAT_REVEAL_LINE = 0.5;

type Props = {
  /** Element used to detect scroll; typically the trail page `<main>`. */
  rootRef: React.RefObject<HTMLElement | null>;
};

/**
 * Minimal fixed left-rail scrollspy for the trail homepage.
 * Highlights Work / About / Side projects / Community as each section crosses the spy line.
 */
export function TrailScrollSpy({ rootRef }: Props) {
  const [active, setActive] = useState<TrailSectionId | null>(null);
  const [visible, setVisible] = useState(false);

  useScrollTick(rootRef, (_viewportTop, viewportHeight) => {
    const trail = document.getElementById('work');
    const boat = document.querySelector<HTMLElement>('[data-trip-id="boat"]');
    const footer = rootRef.current?.querySelector('footer');
    if (!trail || !boat) {
      setVisible(false);
      setActive(null);
      return;
    }

    const boatTop = boat.getBoundingClientRect().top;
    const footerTop = footer?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY;
    // Show with Boat Harbour; hide when the footer has mostly taken the screen.
    const show =
      boatTop <= viewportHeight * BOAT_REVEAL_LINE && footerTop > viewportHeight * 0.45;
    setVisible(show);

    if (!show) {
      setActive(null);
      return;
    }

    const spyY = viewportHeight * SPY_LINE;
    // Default to Work as soon as the spy is on screen — don’t wait for the card top
    // to cross the spy line (first card hangs into the hero, so that lag feels wrong).
    let next: TrailSectionId = 'work';
    for (const section of TRAIL_SECTIONS) {
      if (section.id === 'work') continue;
      const el = document.getElementById(section.id);
      if (!el) continue;
      if (el.getBoundingClientRect().top <= spyY) {
        next = section.id;
      }
    }
    setActive(next);
  });

  return (
    <nav
      aria-label="On this page"
      aria-hidden={!visible}
      className={[
        'fixed left-3 top-1/2 z-40 hidden w-max -translate-y-1/2 flex-col gap-3 px-5 py-6 transition-opacity duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] lg:flex',
        // Soft wash behind the labels — no hard card edge.
        'before:pointer-events-none before:absolute before:inset-[-18px] before:-z-10 before:rounded-full before:bg-paper/70 before:blur-2xl before:content-[""]',
        visible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
      ].join(' ')}
    >
      {TRAIL_SECTIONS.map((section) => {
        const isActive = active === section.id;
        return (
          <a
            key={section.id}
            href={`#${section.id}`}
            tabIndex={visible ? undefined : -1}
            className={[
              'text-[15px] leading-none tracking-[-0.01em] transition-[color,font-weight] duration-200',
              isActive ? 'font-bold text-cobalt' : 'font-medium text-ink/40 hover:text-ink/75',
            ].join(' ')}
            aria-current={isActive ? 'true' : undefined}
            onClick={(event) => {
              const el = document.getElementById(section.id);
              if (!el) return;
              event.preventDefault();
              const top = window.scrollY + el.getBoundingClientRect().top - SCROLL_MARGIN;
              window.scrollTo({ top, behavior: 'smooth' });
              history.replaceState(null, '', `#${section.id}`);
            }}
          >
            {section.label}
          </a>
        );
      })}
    </nav>
  );
}
