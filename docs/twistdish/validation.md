# Existing app and next design review

[Start here](README.md) · [Example session](dinner-flow.md) · [Illustrated lesson](cookbook.md) · [Historical UX review](archive/TwistDish-Product-and-UX-Review.pdf)

## What is already there

Checked against [5e2b856](https://github.com/zytalan/CoCooked/commit/5e2b8569a83529b484fc3ade3d5161005b72b248). Check the current branch before estimating work. No app changes or new user tests are part of this documentation update.

| Area | Existing starting points | Gap to address |
| --- | --- | --- |
| Entry | [Home](../../app/page.tsx), [search](../../app/search/page.tsx) and [pantry](../../app/pantry/page.tsx) | Home leads with dishes. Pantry accepts typed items and can include assumed basics and missing items. A strict no-shopping result needs more than the current filter. |
| Matching | [Queries](../../lib/queries.ts), [ingredient parser](../../lib/ingredient-parser.ts), [substitutions](../../lib/substitutions.ts) | Match against confirmed quantities and explicit restrictions. Photo recognition, correction and session-based steering are new work. |
| AI | [Recipe import](../../lib/recipe-import-ai.ts) | The existing AI helper parses supplied recipe text. Dinner invention, confidence handling and multi-turn edits need a separate design. |
| Versions | [Differences](../../lib/diff.ts), [lineage](../../lib/lineage.ts), [fork page](../../app/r/%5Bid%5D/fork/page.tsx) | Existing curated swaps open drafts. A cook should be able to experiment without creating public descendants. |
| Cooking | [Recipe](../../app/r/%5Bid%5D/page.tsx), [cook mode](../../components/cook-mode.tsx), [scaling](../../lib/scale.ts), [grocery list](../../lib/grocery.ts), [warnings](../../lib/safety.ts) | Carry one consistent chosen version through servings, method, warnings and the list. Preserve progress when opening a lesson. |
| Feedback | [Cook form](../../components/cook-log-form.tsx), [writes](../../lib/write.ts), [ranking](../../lib/ranking.ts), [defaults](../../lib/config.ts) | The form requires a rating and can store a change note against the source recipe revision. A note alone cannot identify a distinct variation. Decide how to record a private adaptation before attributing a rating. |

## Findings to recheck before a trial

The [27 December 2026 review](archive/TwistDish-Product-and-UX-Review.pdf) is a snapshot. Its branch-first design recommendation has been superseded. Treat these findings as checks to repeat, not claims about today's service.

- **Access.** The earlier signed-out home, dish and search check showed an error page even when HTTP succeeded. Verify visible recipe content on each route. Confirm a recent backup and recovery procedure before inviting real cooks.
- **Sparse content.** The review counted one version for 60 of 63 starter dishes. A single recipe should be useful on its own. Do not treat seed photos, ratings or logs as evidence from real users.
- **Trust.** Revisit Matcha tiramisu's egg label versus its ingredient warning and the six-hour chill missing from the summary. Resolve conflicting claims and separate preparation, waiting and total elapsed time.
- **Comparison.** Preserve a filter such as “No alcohol” and the selected pair as the cook changes views. Label the baseline of a comparison. Explain changes against the actual parent when showing lineage.
- **Ranking.** Count the latest eligible visible rating from each non-author per recipe. Three logs by one person provide one eligible rating. Keep total cook activity distinct from the threshold of three eligible ratings. Never transfer those counts to a new AI version.

## Suggested work order

1. Sketch home, recommendation, adjustment and the first cooking step as one connected mobile journey. Use one supplied photo, text-only entry and a wrong ingredient guess. Show direct dish search as a second path.
2. Review the chicken session and the steak teaching moment with the owner. Compare compositions and original art treatments against actual kitchen decisions. Keep a record of the chosen details before producing a full component set.
3. Establish type, spacing, colour, photos, handwriting, icons and motion on those screens. Check missing photos, long names, keyboard access, larger text, focus visibility and reduced motion. Suggested phone widths are 320 and 390 px, then check desktop.
4. Connect the dish, recipe, cook and feedback states. Walk through changed quantities, a rejected suggestion, missing ingredients, no feasible meal and an untested AI result. Keep feed, challenges and complex maps out of the essential dinner path.
5. Run the small pilot below. Once the design is settled, implement one coherent path on a preview and test it before extending the visual system. See [local setup and checks](../../README.md#run-it).

### Proposed pilot, no results yet

First give someone five seconds with home and ask what they can do. They should see how to start without naming a dish. Then ask whether steering a near miss gets more people to a meal they actually make than replacing it does.

- Invite 12 cooks across the two situations. Try two weeknights per person, alternating which experience comes first. A facilitator can use a small menu of checked dishes before investing in automation.
- Use the same first-suggestion process on both nights. Ask “Would you cook this as shown?” before revealing controls. Record a “no” as a first rejection. Report first-try successes separately.
- After rejection, one experience offers another meal. The other also allows edits. Count each new or adjusted proposal once. Exclude undo, corrections and opening details.
- After at most two further suggestions, follow up that evening to ask what was actually cooked. Count abandonments and report missing follow-ups separately. Measure time to choose, recording facilitator delays separately. Check voluntary return the following week.
- Compare paired evenings with two first rejections. With fewer than six complete pairs, collect more observations. Look for more cooked dinners without a longer median decision time. This is a proposed design signal, not evidence of demand.

## Decisions still open

Confirm first-use serving and shopping defaults, how to handle a cook who supplies no ingredients, pantry photo retention and account sync, how to record private variations, when an AI version earns a different evidence label, and the final visual system. No provider, budget or launch date is settled by this handoff.
