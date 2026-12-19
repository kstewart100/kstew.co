import { K_GLYPH_PATH } from '../trail/kGlyph';

type KBadgeProps = {
  className?: string;
};

/** Single badge; fill/stroke follow --header-badge-* on the site header. */
export function KBadge({ className = '' }: KBadgeProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      width={36}
      height={36}
      className={`site-header__badge block h-9 w-9 ${className}`.trim()}
      aria-hidden
    >
      <circle cx="20" cy="20" r="16.67" fill="var(--header-badge-fill)" />
      <path d={K_GLYPH_PATH} fill="var(--header-badge-stroke)" />
    </svg>
  );
}
