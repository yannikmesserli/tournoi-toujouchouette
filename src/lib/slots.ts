/**
 * Time slots of a tournament / activity (`slots` in fr.md): each one takes registrations on its own,
 * under its own slug, and the tournament's totals are the sums of its slots.
 */
import { ui, type Lang } from '../i18n/ui';
import type { DayKey } from '../data/event';

export type Slot = { day: DayKey; start: string; end: string; seats: number; registered: number };

/** "sam-1030" */
export const slotId = (s: Pick<Slot, 'day' | 'start'>) => `${s.day}-${s.start.replace(':', '')}`;

/** Unique slug, used as the registration key: "jeu-de-role-sam-1030". */
export const slotSlug = (tournamentId: string, s: Pick<Slot, 'day' | 'start'>) => `${tournamentId}-${slotId(s)}`;

/** "10h30 – 12h00" / "10:30 – 12:00" */
export const slotTime = (s: Pick<Slot, 'start' | 'end'>, lang: Lang) =>
  `${ui[lang].slots.time(s.start)} – ${ui[lang].slots.time(s.end)}`;

/** "Samedi 10h30 – 12h00" */
export const slotLabel = (s: Slot, lang: Lang) => `${ui[lang].days[s.day].long} ${slotTime(s, lang)}`;

/** Space-separated slot slugs, for `data-seats-slots` (live counts are summed over them). */
export const slotSlugs = (tournamentId: string, slots: readonly Slot[] | undefined) =>
  slots?.map(s => slotSlug(tournamentId, s)).join(' ') || undefined;
