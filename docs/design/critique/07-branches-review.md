# Critique 7: conceptual branches review (2026-12-16)

Reviewed /mnt/project-files/design/branches-preview/: list1, list5 and list25 (desktop and phone), the t5 / t12 / t25 / t80 maps, and the minis.

## Verdict
The **branch list is exactly what Alan described**: thin lines, soft splits, every version one tap away, and it is instantly readable as branches. Make it the default on dish pages. The map at t5 is also right. The remaining work is a few bugs, the tap affordance, and the big-map fan.
On the line colour: I agree with #BDAC98. Readers get the same information from the text, so the lines don't have to hit 3:1 contrast, and the darker shade reads better on paper.

## Branch list
1. **Bug: gap in the stem on the phone.** In list5-phone, the left stem breaks next to the two-line "Eggless tiramisu with whipped cream" row. Draw each row's connector with CSS (`top: 0; bottom: 0` on the row) so the lines stretch with the row height and never use fixed pixel lengths.
2. **Too many terracotta "Twist" labels.** With 25 rows that is 25 orange words, and they compete with the ranked dots, which are the only thing that should be accent-coloured.
   - Make the Twist action neutral grey (icon plus label) that turns accent on hover or focus.
   - On the phone, use an icon-only 44px button with aria-label="Twist Matcha tiramisu".
3. **Show that a row can be tapped.** Add a hover/press state: a rounded paper-deep (#F3EADA) background across the row, and the row's path back to the original turns accent, the same as the map highlight. Then the list and the map behave the same way.
4. **Progress arcs at 1 cook are faint.** The 1/3 arc on the light track (Twist 14, Twist 20, Rum) almost disappears. Darken the track to about #D8CBB8, or thicken the ring stroke to 2px.
5. **Long families (P2).** At 25 or more versions, collapse subtrees under unranked versions by default ("+3 twists" in grey, tap to expand). Ranked paths stay open. That keeps the page short.

## Branch map
6. **The original should be the root dot, not a separate dot.** On t5, "Classic tiramisu with Marsala" (the original) hangs off a short spur next to the stem, while a separate grey seed dot at the bottom says "Italy · The original". That draws one recipe twice and confuses the root. Make the bottom dot *be* Classic (title plus "Italy · the original" in small caps under it). The list already gets this right with Original at the top.
7. **Put each version's dot at its split point.** Alcohol-free sits on a stub off the line. In this conceptual style, a version is the point where its twists branch off, so put its dot on the line at the fork. Tips stay at the ends.
8. **The fan is still there on t25, t12 and t80.** About 7 lines leave the base almost together and run side by side like a bundle of wires. The stretch-of-stem fix is still needed: lengthen the main stem and attach the children one by one at staggered heights, alternating sides. With 1.5px lines, near-parallel runs look like errors, so keep at least 12px between neighbouring lines.
9. **Splits.** The map's cubic curves read fine at t5. Switching to strict quarter-curves isn't required; just keep the curve tension the same everywhere so the map and the list look like one family.

## Minis and icon
10. The 1- and 5-version minis are good. The 80-version mini becomes a bush of short spikes. In mini mode, draw only the first two levels of lines, with at most 12 dots.
11. **Twist icon:** the current Y is symmetric, so it reads as a letter. Make the right arm leave with the same soft quarter-curve as the list connectors, so the icon matches the system.

## Page placement (for the v2 mockups)
- Dish page: the branch list is the main content. On desktop, offer a "Map" toggle next to it for the overview.
- Home: put a t5-style map in the hero for the featured dish, and a mini on each dish card.
- Recipe page: a lineage strip (a vertical line plus dots from the original down to this version) next to the title.

## Next
Fix 1–4 and 6–7, re-render list5 on phone and desktop plus t5, then move on to the v2 page mockups. Fix 8 alongside.
