# TwistDish tokens (WO-3)

File: `design/deliverables/tokens/tokens.css`. Source of values: brand contract v1 + v1.1 in `design/DESIGN.md`
(v1.1 wins). Values marked *new* are WO-3 additions that fill gaps the contract left open; nothing in the contract
was changed.

Components use only the **semantic** names (`--td-bg`, `--td-text`, `--td-action`, ...). They switch between day and
night by surface:

| How | Surface |
|---|---|
| default | day (paper) |
| `data-surface="night"` on `<html>` or any section | night. Use for the home hero band, the Map view panel, OG, the dark-mode page |
| `data-surface="day"` | forces day inside a night page |
| `prefers-color-scheme: dark` | night, unless `<html data-surface="day">` |

Ratios are WCAG 2.1 contrast ratios, measured with the relative-luminance formula. AA = 4.5:1 for text under 24px
(or under 18.66px bold), 3:1 for large text and for UI parts that carry meaning.

## Colour: day

| Token | Value | Role | Contrast |
|---|---|---|---|
| `--td-bg` | #FBF6EC paper | page background | n/a |
| `--td-surface` | #FFFDF8 card | cards, inputs, segmented control thumb, list panel | n/a |
| `--td-surface-sunk` | #F3EADA paper-deep | chips, list-row hover, quiet wells | n/a |
| `--td-text` | #2B211B ink | headings, body, row titles | 14.59 on paper · 15.46 on card · 13.17 on paper-deep · AA |
| `--td-text-muted` | #6B5D52 | meta lines, legend, captions (13px+) | 5.88 on paper · 6.24 on card · 5.31 on paper-deep · AA |
| `--td-hairline` | #E6DAC6 line | dividers, card borders | 1.28 (decorative: the text carries the meaning) |
| `--td-branch` | #BDAC98 | branch strokes, unlit bead ring | 2.05 on paper. Kept below 3:1 on purpose (critique 07): every branch is also written out as a text row, so the line is not the only carrier of meaning |
| `--td-progress-track` | #D8CBB8 *new* | track behind a cook-progress arc (critique 07 #4) | decorative |
| `--td-action` | #B4532A accent | primary button fill, lineage highlight, selected path, focus ring | 4.63 on paper · 4.91 on card as text (AA). **4.18 on paper-deep: not for text there.** As a focus ring / UI part ≥ 3:1 everywhere |
| `--td-on-action` | #FFFDF8 | text on a primary button | 4.91 on accent · AA |
| `--td-action-hover` | #9F4723 *new* | primary button hover / pressed | 6.08 with on-action · AA |
| `--td-link` | #8F3E1D | text links, breadcrumbs, "See all branches" | 6.78 on paper · 7.19 on card · 6.12 on paper-deep · AA |
| `--td-selected` | #F6E9DF *new* | "you are here" row in a lineage strip | ink 13.2 · muted 5.32 · link 6.14 · AA |
| `--td-row-hover` | #F3EADA | branch-list row hover/press | ink 13.17 · muted 5.31 · AA |
| `--td-changed` | #6B5D52 day · #B9AC9C night | "was …" tag on a changed ingredient (outlined pill, not accent: it is not clickable) | 5.88 on paper · 8.51 on night · AA |
| `--td-success` | #4E6B3A herb | "Logged" confirmation text | 5.59 on paper · AA |
| `--td-thread` | #BDAC98 | crane threads | decorative |

## Colour: night

| Token | Value | Role | Contrast |
|---|---|---|---|
| `--td-bg` | #14100C night | night page / panel background | n/a |
| `--td-surface` | #1E1813 night-raised | cards and rows on night | n/a |
| `--td-text` | #F4EDE2 night-ink | headings, names | 16.28 on night · 15.11 on raised · AA |
| `--td-text-muted` | #B9AC9C night-muted | meta, legend | 8.51 on night · 7.90 on raised · AA |
| `--td-hairline` | #3A2F27 night-line | dividers, panel borders | decorative |
| `--td-branch` | #5C4B3E branch-night | branch strokes, unlit bead ring | 2.28 (same reasoning as day) |
| `--td-action` | #E07A4F accent-night | primary button fill, links, focus, lineage highlight | 6.37 on night · 5.91 on raised · AA |
| `--td-on-action` | #14100C | text on the night primary button | 6.37 on accent-night · AA. (Light text on it would be 2.56: never) |
| `--td-action-hover` | #EA8E66 *new* | night button hover | 7.72 with on-action · AA |
| `--td-selected` | #2A1D16 *new* | "you are here" row on night | ink 14.04 · muted 7.34 · accent 5.50 · AA |
| `--td-row-hover` | #241D17 *new* | row hover on night | ink 14.30 · muted 7.48 · AA |
| `--td-success` | #9AAE89 *new* (herb tint) | "Logged" text on night | 7.92 · AA |
| `--td-thread` | #8A7766 | crane threads | 4.43 (decorative) |

## Light (the glow)

Never text, buttons, icons or UI chrome. One colour family. Only on version nodes (beads/bulbs) and in night panels.

| Token | Value | Role |
|---|---|---|
| `--td-light-core` | #FFF3D6 | white-hot centre of a night bulb (not used on paper) |
| `--td-light-bulb` | #FFD27A | the bulb dot |
| `--td-light-halo` | #F2B84B | radial halo, opacity `--td-light-halo-from` .55 → 0 |
| `--td-glow-day-1/2/3/top` | 6 / 10 / 14 / 20px | halo radius on paper at 1 / 2 / 3+ cooks / top-ranked |
| `--td-glow-night-1/2/3/top` | 10 / 16 / 22 / 32px | v1.1 night radii |
| `--td-glow-bloom2-scale` / `-opacity` | 2 / .12 | faint second bloom on night |
| `--td-glow-1..top` | resolves per surface | what components should read |
| `--td-bead-size`, `--td-bead-ring-width` | 7px, 1.5px | unlit bead (fill `--td-bead-fill`, ring `--td-bead-ring`) |

The bulb is not a contrast-bearing element: its state is always repeated in text ("2 cooks · needs 1 more",
"★ 4.8 · 3 cooks"). On paper the bulb gets a 1px halo-colour ring so it holds its edge (1.32:1 fill alone).

## Cranes (cook logs)

| Token | Base | Wing tint (v1.1) | Body shade |
|---|---|---|---|
| terracotta | #C8643A | #D99375 | #A85431 |
| herb | #6E8B57 | #9AAE89 | #5C7549 |
| butter | #E9B949 | #F0CE80 | #C49B3D |
| sky | #7C9BB5 | #A3B9CB | #688298 |
| rose | #D49A93 | #E1B8B3 | #B2817B |

Size `--td-crane-size-ui` 11px (day/UI, 10–12) and `--td-crane-size-hero` 15px (night hero/map/OG, 14–16);
`--td-crane-size` resolves per surface. Thread 0.75px. Max 5 per branch (then "+n"); in list rows max 3 (then "+n").
Each cook's crane colour is the colour of their cook log and is reused next to their entry in the cook log list.
Cranes are pictures of a count that is also written as text, so they are not held to 3:1; on night every
base colour is ≥ 4.81:1 anyway.

## Type

Fraunces 600 for headings (opsz auto); Source Sans 3 400/600 for body and UI. Floor: 13px. No script fonts.

| Token | Desktop | Phone (≤640) | Line height | Use |
|---|---|---|---|---|
| `--td-text-display` | 56 | 40 | 1.02 | home pitch, dish name |
| `--td-text-h1` | 44 | 32 | 1.06 | recipe title |
| `--td-text-h2` | 30 | 26 | 1.15 | Branches, Ingredients, Steps |
| `--td-text-h3` | 22 | 20 | 1.25 | country headers |
| `--td-text-lede` | 19 | 17 | 1.5 | one-line pitch, descriptions |
| `--td-text-body` | 17 | 17 | 1.55 | steps, cook notes |
| `--td-text-ui` | 15 | 15 | 1.4 | buttons, chips, row titles (600) |
| `--td-text-small` | 13 | 13 | 1.4 | meta, legend (the floor) |
| `--td-text-caps` | 13 / 600 / +0.08em | same | n/a | kickers ("DESSERT · ITALY") |

## Space, radii, elevation

- Space: 4px grid, `--td-space-1` (4) … `--td-space-24` (96). Page max 1200px, gutter 40 / 16 (phone).
- `--td-target`: 44px. Every tappable thing on a phone is at least 44×44 (rows, chips, icon buttons, toggle).
- Radii: 8 (row hover), 12 (inputs, change cards), 16 (photo cards), 24 (night panels), pill (buttons, chips, toggle),
  27% (app icon).
- Elevation: one soft card shadow on paper only. Night has no shadows: light does the work.

## Motion

| Token | Value | Use |
|---|---|---|
| `--td-ease` | cubic-bezier(.2,.7,.2,1) | light-up, bulb on, crane drop |
| `--td-ease-out` | cubic-bezier(.16,1,.3,1) | hover, press |
| `--td-dur-press` | 120ms | button/row press |
| `--td-dur-hover` | 200ms | lineage path brightens on hover/focus (accent, never light) |
| `--td-dur-bulb-on` | 240ms | bead → bulb: scale .35 → 1, opacity 0 → 1 |
| `--td-dur-glow-grow` | 600ms | glow radius steps up after a new cook |
| `--td-dur-crane-drop` | 480ms | new crane slides 12px down its thread and fades in, then joins the sway |
| `--td-dur-lightup` / `--td-stagger-lightup` | 900ms / 60ms | enter: light travels root → tips |
| `--td-dur-sway` / `--td-sway-angle` | 6000ms / ±2° | cranes, de-phased |
| `--td-dur-twinkle` | 3200ms | top tip, opacity .85 ↔ 1 |
| `--td-dur-toast` | 4000ms | "You lit …" confirmation |

Nothing else moves. Never: bounce, spin, particles, parallax on text.

### Reduced motion

`prefers-reduced-motion: reduce` sets every duration above to 0 and the sway angle to 0deg. Result: no light travel,
no sway, no twinkle, no crane drop; the final lit state is shown at once. Logging a cook still changes the state
(bead becomes bulb, crane appears, text updates) as an instant swap, and the confirmation text is announced through
an `aria-live="polite"` region, so nothing depends on seeing the animation. The renderer already honours this in its
own CSS (`@media (prefers-reduced-motion: reduce)`, verified: 0 running animations).

## Focus and states

- Focus ring: 2px `--td-focus`, 2px offset, on every interactive element (rows, chips, toggle, cranes, bulbs in the
  map). Contrast as a UI part: 4.63 (day) / 6.37 (night).
- Branch-list row: hover/press = `--td-row-hover` background + its path back to the original turns `--td-action`
  (same as the map). Selected ("you are here") = `--td-selected`.
- Twist action in rows: neutral (`--td-text-muted`) icon + label, turns `--td-action` on hover/focus (critique 07 #2).
  Phone: icon-only 44px button with `aria-label="Twist <version>"`.
