# Dishtree — Product brief (PRD v0.1)

Working name: **Dishtree** (placeholder; domain and trademark not checked).
Owner: Alan. Last updated: 2026-12-03.

## 1. One-line pitch
A recipe site where every dish is a family tree of variants: anyone can fork a recipe, change it, and the community's "I cooked it" ratings decide which versions rise for which tastes and pantries.

## 2. Problem
- Recipe sites give one "best" version per dish; real improvements live as unstructured comments ("I used rum instead of Marsala, halved the sugar").
- Pantry search tools (SuperCook, MyFridgeFood) match ingredients but know nothing about taste or substitutions, and several are barely maintained.
- AI recipe generators produce endless untested recipes; nobody knows which actually work.
- Flavor-pairing tools (Foodpairing) went B2B; there is no free, playful place to try new combinations and see whether they worked.

## 2b. Community is the product
Recipes are a commodity; the community of cooks who test, tweak and credit each other is the moat. Community features start in Stage 0 (founding group of 20–50 cooks), not as a late add-on.
- Dish kitchens: per-dish space with variant tree, discussion, top forkers, volunteer keepers.
- Lineage credit: forks credit ancestors; "your variant inspired N forks and M cooks".
- Reputation only from other people cooking and rating your recipes.
- Weekly cook-alongs / fork challenges; offline blind tastings.
- Group kitchens: private groups for families, clubs, campuses.
- Recipe Q&A answered by people who cooked that variant; taste twins to follow.
- Culture rules: credit what you fork, critique the dish not the cook, only rate what you cooked.
- Community metrics: % of active users who post or log a cook (target 20%+), 30-day retained cooks, questions answered within 24h.
- Launch inside an existing group (campus, cooking club), not the open internet.

## 3. Target users (v1)
1. **Home tinkerer** (primary): cooks a few times a week, likes tweaking recipes, wants to share variants.
2. **Constrained cook**: has specific ingredients, diet, or can't get something (no alcohol, no mascarpone).
3. **Explorer**: wants to try weird pairings and see if others succeeded.

## 4. Core loop
Find a dish (by name or by what's in my kitchen) → compare variants ranked for my taste and pantry → cook one → log "cooked it" with rating, taste tags, photo, and tweaks → fork it into my own variant → my variant joins the dish's tree and competes.

## 5. Key concepts / data model
- **Dish**: canonical concept ("Tiramisu"). Has many Recipes.
- **Recipe (variant)**: belongs to a Dish; `forked_from` another Recipe (nullable). Fields: title, author, servings, ingredients[], steps[], tags, time, difficulty, license (default CC BY-SA 4.0 for user content, to be decided).
- **Ingredient**: canonical ID (mapped to USDA FoodData Central / FoodOn where possible), aliases, category, allergens, dietary flags (alcohol, dairy, gluten, egg, nut, meat).
- **RecipeIngredient**: recipe, ingredient, quantity, unit, prep note, optional flag, original text.
- **Substitution**: from-ingredient → to-ingredient, ratio, context (dish/category/role e.g. "soaking liquid", "fat in dough"), notes, source (curated / AI / community), votes, safety notes.
- **CookLog**: user, recipe, rating 1–5, taste tags (sweeter/less sweet, boozier, lighter, richer, easier), changes made (free text + structured diff), photo, date. Only CookLogs count toward ranking.
- **Comment**: threaded, on recipe.
- **TasteProfile**: per-user vector from their CookLogs and explicit preferences.
- **PairingResult** (later): ingredient set tried, recipe link, outcome rating.

## 6. MVP features (Stage 1)
1. Accounts (email + Google).
2. Create recipe: paste free text → AI parses into structured ingredients/steps → user confirms.
3. Dish page: list of variants with rating, cook count, key differences vs most popular variant ("uses rum, no eggs, 20% less sugar").
4. Fork: copy a recipe into the editor; on save, store the diff and link to parent; show a family tree.
5. Pantry search: enter ingredients I have; results ranked by number missing (0, 1, 2); filter by dish.
6. Cook log + rating + comments.
6b. Profiles, follows, lineage credit, weekly fork challenge.
7. Seed content: ~30 dishes × 3–10 variants, written/tested by the founder and early community (no scraped content).

Out of MVP: substitution engine beyond a small curated table, taste personalization, pairing lab, mobile app, meal planning, nutrition.

## 7. Later features
- **Substitution engine**: curated rules + AI suggestions grounded in the rules + community votes; one-click "make it alcohol-free / vegan / gluten-free" creating a draft fork.
- **Taste ranking**: "for you" order using taste profile; Bayesian-averaged ratings; verified cooks weigh more than stars without a log.
- **Pairing lab**: pick 2–3 ingredients → compatibility score (recipe co-occurrence + shared flavor compounds), existing recipes using them, "be the first" challenge → result logged back.
- **Challenges**: weekly "fork this dish" themes, blind tastings for local groups.
- **Import**: from a URL the user owns or a photo of a family recipe card.

## 8. Success metrics
- North star: weekly **cooked-and-logged variants** (CookLogs with rating).
- Fork rate: % of cook logs that lead to a new fork within 14 days.
- Pantry-search success: % of searches where a user opens a result with ≤1 missing ingredient.
- Stage 0 / 1 kill criteria: see roadmap.

## 9. Constraints and rules
- Food safety first: substitutions touching raw eggs, alcohol (minors, pregnancy), allergens, preserving/canning, and meat temperatures carry warnings; AI never suggests unsafe swaps silently.
- AI-generated recipes are labelled "untested" and cannot rank until a human cooks and logs them.
- Licenses: only use data with licenses allowing the intended use (see roadmap data table). Non-commercial datasets (RecipeNLG, Recipe1M, FlavorDB2) for offline experiments only unless permission obtained.
- Cost: free tiers first (Supabase, Vercel, Claude Haiku for parsing).

## 10. Tech stack (proposed)
Next.js (TypeScript) on Vercel; Supabase (Postgres, auth, storage, row-level security); Postgres full-text + pg_trgm for search, pgvector later; Claude API (Haiku-class for parsing, Sonnet-class for substitution explanations); recipes stored as structured JSON with Cooklang export.

## 11. Open questions
- Content license for user recipes (CC BY-SA vs site license).
- Which seed cuisine/category (desserts? cocktails? one region?).
- Web only vs PWA from day one.
