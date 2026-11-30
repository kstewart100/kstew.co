import type { TripIconName } from './trips';
import { tripIconSrc } from './trips';

/** Material Symbol mask — inherits placard `text-cobalt` via `bg-current`. */
export function TripIcon({ name }: { name: TripIconName }) {
  return (
    <span
      aria-hidden="true"
      className="mt-0.5 size-[18px] shrink-0 bg-current"
      style={{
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
