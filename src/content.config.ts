import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { slotId } from './lib/slots';

/**
 * Each tournament is a folder in src/content/tournaments/<slug>/ with:
 *  - fr.md: all settings (seats, days, colour…) + French text
 *  - en.md: optional English `title` / `tagline` + English text
 */
const folderId = ({ entry }: { entry: string }) => entry.split('/')[0];
const base = './src/content/tournaments';

const tournaments = defineCollection({
  loader: glob({ pattern: '*/fr.md', base, generateId: folderId }),
  schema: z.object({
    title: z.string(),
    /** Game played, shown as a subtitle under the tournament's own name (e.g. "Blood Bowl"). */
    game: z.string().optional(),
    /** Short line shown under the title on the tournament page. */
    tagline: z.string().optional(),
    /** Display order; the first 7 fill the hex map (7th = centre hex). */
    order: z.number(),
    /** Total number of seats. Omit when `slots` are set: it is then the sum of their seats. */
    seats: z.number().int().positive().optional(),
    /** Number of seats already taken (with `slots`: the sum of theirs). */
    registered: z.number().int().nonnegative().default(0),
    /**
     * Optional time slots (e.g. workshop sessions), each with its own seats and registrations.
     * Each slot's slug is `<tournament slug>-<day>-<start>`, e.g. `jeu-de-role-sam-1030`: that's the
     * `Slug` of its row in the registrations sheet's "Tournois" tab.
     */
    slots: z
      .array(
        z.object({
          day: z.enum(['ven', 'sam', 'dim']),
          /** "10:30" */
          start: z.string().regex(/^\d{2}:\d{2}$/),
          end: z.string().regex(/^\d{2}:\d{2}$/),
          seats: z.number().int().positive(),
          /** Seats already taken (fallback while the live counts load). */
          registered: z.number().int().nonnegative().default(0),
        }),
      )
      .min(1)
      .optional(),
    /** Open access (e.g. board games): seats are indicative, no registration needed. */
    openAccess: z.boolean().default(false),
    /** Age range of the participants (e.g. a kids' workshop), shown as a fact card on the page. */
    ages: z.object({ min: z.number().int().nonnegative(), max: z.number().int().positive() }).optional(),
    /** An activity (e.g. a kids' workshop) rather than a tournament: changes the page wording. */
    activity: z.boolean().default(false),
    /** Days the tournament runs. */
    days: z.array(z.enum(['ven', 'sam', 'dim'])).min(1),
    /** Hex accent colour. */
    color: z.string().default('#67d3e1'),
    /** Emoji / glyph shown when no hex artwork is provided. */
    icon: z.string().default('🎲'),
    /** Optional hex artwork, path relative to /public (e.g. /hexes/bloodbowl.png). */
    image: z.string().optional(),
    /**
     * Optional foreground elements (figures, dice…) drawn over the hex `image`, each one
     * moving on its own when the hex is hovered. Positions are in px of a 1200×1250 frame
     * that spans the hex width and is bottom-aligned on it (so y < ~200 overflows above
     * the hex). Listed back to front.
     */
    figures: z
      .array(
        z.object({
          /** Cut-out image, path relative to /public (e.g. /hexes/bloodbowl/ball.webp). */
          src: z.string(),
          /** Left and top edges, and width, in px of the 1200×1250 frame. */
          x: z.number(),
          y: z.number(),
          w: z.number().positive(),
          /** How much it follows the pointer (parallax): 0 = still, 1 = average, 2 = a lot. */
          depth: z.number().default(1),
          /** How high it rises on hover, in % of the hex width. */
          lift: z.number().default(4),
          /** Duration of its hover animation, in seconds. */
          speed: z.number().positive().default(0.45),
          /** Rotation on hover, in degrees. */
          tilt: z.number().default(0),
          /**
           * Point (px of the frame) the figure shrinks towards at rest; defaults to its own base.
           * Set it to another figure's base to keep them together (e.g. a ball and its catcher).
           */
          anchor: z.object({ x: z.number(), y: z.number() }).optional(),
        }),
      )
      .optional(),
    /** Entry fee in CHF, paid on site. 0 = free. Omit while not announced. */
    price: z.number().nonnegative().optional(),
    /**
     * Set to false while the tournament is not ready: its hex and programme entries are
     * greyed out and not clickable, and no page is generated.
     */
    ready: z.boolean().default(true),
    /** Optional external registration link. */
    registrationUrl: z.string().url().optional(),
  })
    .superRefine((d, ctx) => {
      if (!d.slots && d.seats === undefined) ctx.addIssue({ code: 'custom', path: ['seats'], message: 'seats is required (or set slots)' });
      if (d.slots && d.seats !== undefined) ctx.addIssue({ code: 'custom', path: ['seats'], message: 'omit seats when slots are set: the total is their sum' });
      const ids = d.slots?.map(slotId) ?? [];
      ids.forEach((id, i) => {
        if (ids.indexOf(id) !== i) ctx.addIssue({ code: 'custom', path: ['slots', i], message: `duplicate slot ${id}` });
      });
    })
    // With slots, the totals are the sums of the slots.
    .transform(d =>
      d.slots
        ? { ...d, seats: sum(d.slots.map(s => s.seats)), registered: sum(d.slots.map(s => s.registered)) }
        : { ...d, seats: d.seats! },
    ),
});

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** English translations: only the text, everything else comes from fr.md. */
const tournamentsEn = defineCollection({
  loader: glob({ pattern: '*/en.md', base, generateId: folderId }),
  schema: z.object({
    title: z.string().optional(),
    tagline: z.string().optional(),
  }),
});

export const collections = { tournaments, tournamentsEn };
