import {
  IconBackpack,
  IconCampfire,
  IconMap,
  IconShoe,
  type Icon,
  type IconProps,
} from '@tabler/icons-react';

import type { TrailSectionId } from './TrailScrollSpy';
import type { TrailCardData } from './cards';

/** Tabler outdoor set — Boot → Shoe (no boot glyph in Tabler). */
export const SECTION_ICONS: Record<TrailSectionId, Icon> = {
  work: IconBackpack,
  about: IconShoe,
  'side-projects': IconMap,
  community: IconCampfire,
};

export function sectionIdForCard(card: TrailCardData): TrailSectionId {
  if (card.id === 'about') return 'about';
  if (card.id === 'side') return 'side-projects';
  if (card.id === 'community') return 'community';
  return 'work';
}

export function SectionIcon({
  section,
  className = '',
  size = 18,
  stroke = 1.75,
  ...rest
}: {
  section: TrailSectionId;
  className?: string;
  size?: number;
  stroke?: number;
} & Omit<IconProps, 'ref' | 'size' | 'stroke'>) {
  const Icon = SECTION_ICONS[section];
  return (
    <Icon
      size={size}
      stroke={stroke}
      className={`shrink-0 ${className}`.trim()}
      aria-hidden="true"
      {...rest}
    />
  );
}
