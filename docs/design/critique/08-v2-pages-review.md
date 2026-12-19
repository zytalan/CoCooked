# Critique 8: v2 page mockups (2026-12-16)

Reviewed /mnt/project-files/design/v2-mockups/: Home2, Dish2, DishMap2, Recipe2, PhoneHome2 and PhoneDish2.

## Verdict
This is the first version that feels like one designed product: quiet, warm and "simple and classic", with the branch idea clear on every page. The dish page list and the recipe page's "what changed" section are the strongest parts. Fix the items below and it's ready for tokens and code.

## P0
1. **Home cards: 60 identical lollipops.** Every dish has 1 version today, so every card shows the same single-stick mini. It adds noise and carries no information. Show the mini only from **2 or more versions**. With 1 version, show just the text "1 version · 25 min" with no icon.
2. **The recipe lineage strip goes the wrong direction.** It runs left to right, with Alcohol-free as a faded side branch, while the list grows downward and the map grows upward. Its labels are also tiny (about 11px) and pale.
   - Reuse the **branch list rows** in compact form: the parent row (Classic with Marsala), then this version highlighted with the accent path, then "2 twists of this →" if it has any. Use 13px or larger text.
   - Put it in the right column under the actions, or above "What changed". The same component everywhere teaches one pattern.
3. **The logo mark reads as a letter.** At 24px next to "TwistDish" the stem-with-arm looks like a lowercase "r" or a stray glyph, so it reads as "r TwistDish".
   - Make the arm sweep further out and up, so it clearly splits into two branches, with the dot at the arm tip.
   - Or put the mark in a 28px rounded square (paper-deep fill) so it reads as an icon.
   - Check it as a 16px favicon.
4. **"Twist this" collides on the map.** In DishMap2 the ghost label sits on the highlighted line next to Alcohol-free. Place the ghost to the side away from the branch lines, using the same collision check as the labels.

## P1
5. **The home hero map card is lopsided.** The left half of the card is empty and Rum's label is squeezed. Centre the map in the card, or make the card narrower and the map taller. Today all dots are hollow, so the hero is very faint. That's honest, and fine, but give it more size so the shape itself carries it.
6. **"How to read it" appears twice and is heavy.** It is on Home (as a strip) and on Dish (as a full side panel taking about a third of the width). On the dish page, shrink it to a single line under the list ("○ new · ◔ being cooked · ● ranked"), or put it behind a small "?" button. Give the width back to the list. Later, that column can hold "Top ranked" or "Compare".
7. **The phone home hero is too tall.** The map card is about 440px and pushes every dish below the fold, and its labels are about 10px.
   - On phones, show the featured dish as **3 compact branch-list rows** plus "See all branches →" instead of the map. Never put text under 13px.
   - The country chips are missing on phone, and it jumps straight to Korea. Add the horizontally scrolling chips back.
8. **Photos.** The photos still vary a lot in light and colour (warm wood versus cold blue tablecloth versus a flash-lit bowl). The phase 3 photo treatment (one crop, a light warm grade, the same corner radius) is what will make the grid feel calm. Don't skip it.

## Keep as is
- The dish page **branch list** with a "what changed" note on each row ("matcha instead of coffee"). This is the best feature on the site, so keep it visible.
- The **What changed** cards on the recipe page (old value struck through, new value bold) and the "changed" tags in the ingredient list.
- The type scale, the restrained terracotta, the hairline dividers, and the copy "No version has 3 cooks yet, so they're shown in family order".

## Next
Fix 1–4, re-render Home2, Recipe2 and the logo at 16, 24 and 48px, then start phase 1 (tokens) in code. Please post the PR with a preview link and I'll review it there.
