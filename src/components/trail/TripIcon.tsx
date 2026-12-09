import type { TripIconName } from './trips';
import { tripIconSrc } from './trips';

/** Shared glyph size for card section icons and story-point placards. */
export const TRAIL_ICON_PX = 18;

/** Material Symbol mask — inherits placard `text-cobalt` via `bg-current`. */
export function TripIcon({ name }: { name: TripIconName }) {
  return (
    <span
      aria-hidden="true"
      className="shrink-0 bg-current"
      style={{
        width: TRAIL_ICON_PX,
        height: TRAIL_ICON_PX,
        WebkitMask: `url(${tripIconSrc(name)}) center / contain no-repeat`,
        mask: `url(${tripIconSrc(name)}) center / contain no-repeat`,
      }}
    />
  );
}

export function TripIcons({ names }: { names: TripIconName[] }) {
  if (names.length === 0) return null;
  return (
    <span className="inline-flex shrink-0 items-start gap-1">
      {names.map((name) => (
        <TripIcon key={name} name={name} />
      ))}
    </span>
  );
}
