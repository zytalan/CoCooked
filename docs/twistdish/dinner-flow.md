# From an open fridge to dinner

[Current decisions](README.md) · [Cookbook direction](cookbook.md) · [Review plan](validation.md)

The interaction below is a **proposal** for the agreed direction. Copy, defaults, timing, quantities, labels and number of controls are examples to try. No live camera or recommendation service is implied.

## A complete example

1. **Kitchen.** “What’s in your kitchen?” The cook adds a photo and types “chicken, broccoli, rice, high protein tonight”. Accept text alone if camera access is inconvenient or unavailable. Keep a separate way to search by dish name.
2. **Intent.** Offer **Keep it easy** for fewer active steps and less cleanup, **Surprise me** for a different flavour or technique. Test allowing both together. Without either, suggest a practical dinner. Keep servings and shopping editable on one line. One serving and no shopping are proposed first-use defaults.
3. **Check only what matters.** Show the detected ingredients as editable text. A photo cannot establish quantities, appetite, hidden ingredients or every pantry staple. Ask “Is the rice already cooked?” only when the answer changes the plan. If honey and soy sauce are essential and unconfirmed, check them or choose a different dish.
4. **Recommend.** With the ingredients confirmed, offer honey-soy chicken with broccoli and rice. Show one appetizing dish, a brief reason it fits, realistic total time, active effort, and any missing ingredients. Let the cook choose **Cook this**, adjust it, or ask for **Something else**. Offer one or two relevant adjustments plus free text. Avoid a fixed flavour menu.
5. **First adjustment.** “Less oily.” Keep the chicken, broccoli, rice and glaze. Suggest steaming the broccoli and using less oil to sear the chicken. Show the revised quantity and method together. Offer **Undo**.
6. **Second adjustment.** “Something more Western, same main ingredients.” If lemon and herbs are available, offer lemon-herb chicken. Keep the lower-oil choice and the three main ingredients. Name the seasoning swap. If lemon is missing, offer a feasible alternative or ask about it. Never silently enable shopping.
7. **Cook.** Carry the chosen version into ingredients, steps, servings, timers, warnings and grocery list. Explain decisions before the point at which they matter. [Example lesson](cookbook.md#the-steak-lesson).
8. **Return.** After cooking, ask “Would you make it this way again?” Offer a private save and a separate, explicit option to share a credited version. A tap on **Cook this** alone says nothing about completion.

## What each reaction should do

| Cook's reaction | Change | Preserve |
| --- | --- | --- |
| “Less sweet” | Reduce the sweetener and adjust the method if needed. | Other accepted choices and the dish. |
| “Less oil” | Change cooking fat or technique. | The main ingredients and current flavour unless incompatible. |
| “Too much work” | Reduce prep, active steps, dishes or cleanup. | Time limit, servings, available equipment and hard restrictions. |
| “No chicken tonight” | Replace chicken with a feasible alternative. | Other constraints. This is a preference for tonight. |
| “Something else” | Offer a genuinely different meal. | Explicit requirements, available groceries and shopping permission. |
| “Undo” | Restore the previous complete suggestion. | Later corrections to ingredient availability and hard restrictions. Recheck the restored suggestion if these conflict. |
| “I want mapo tofu” | Open the dish directly and show relevant versions. | The cook's current restrictions. Avoid an intake flow. |

A constraint such as a declared allergy outranks taste and novelty. A correction such as “that’s tofu” fixes the current inventory. A reaction such as “less spicy tonight” should not become a permanent profile entry by default. Do not infer dislike of an entire cuisine from one skip.

## What the recommendation needs to remember

- **Tonight.** Track servings, time, energy, goal, shopping permission, equipment, dietary requirements, ingredients and which ones the cook has confirmed.
- **Current suggestion.** Keep the base recipe and revision if one exists, selected changes, active amounts, instructions, time, missing items and the previous state for undo.
- **Evidence.** Distinguish an existing recipe, a recorded cook, an untested AI adaptation and a newly generated dish. Never inherit a parent’s cook count or rating. Label an illustrative or original-version photo when it could mislead.
- **Later.** Only remember enduring preferences with the cook's knowledge. Treat fridge photos as private input. The photo retention policy and account sync are open decisions.

## Recipe choice and publishing

Prefer a matching version somebody has cooked when one exists. If a change is needed, look for an existing variation, then adapt a suitable recipe. If nothing fits, AI can invent a new dish. Mark generated adaptations **AI adaptation · Untested** and originals **AI recipe · Untested**. Preserve these labels in the recipe and cook view. A generated picture is not proof of a successful cook.

When the requested combination is impossible, state the specific obstacle and offer the smallest feasible change. Keep hard restrictions in force. If shopping is allowed, list missing items and amounts explicitly. If an ingredient or dietary conflict cannot be resolved, surface the uncertainty before recommending the meal.

A dinner session can move from a stir-fry to a different dish. That does not make them parent and child recipes. Keep intermediate adjustments private. On deliberate publication, credit a real source and follow the existing licence rules. Keep feedback attached to the version actually cooked. Do not publish every conversational edit or generate fictitious ancestry.

## Walkthrough checks

- Deny camera access, correct a misread ingredient, and finish via text without restarting.
- Combine easy and surprising. The meal changes flavour without extra cleanup or an unapproved shopping trip.
- Make both chicken adjustments in either order, then undo the last. Confirm quantities, steps and missing items still agree.
- Try the same flow without lemon. Show the gap after enabling shopping and remove the dependency again after disabling it.
- Search for a known dish with only one version. Open the recipe without an empty map, irrelevant comparison or forced ranking.
- Reject the first dish entirely, then request a new AI meal. Check that the untested label survives into cooking and the original recipe receives no new rating.
- Leave a lesson or skip it. The current step, servings and timer state should survive.
