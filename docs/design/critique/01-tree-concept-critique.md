# TwistDish tree redesign: critique 1 (2026-12-16)

Reviewed: live site (twistdish.vercel.app), the Kitchen notebook mockups (canvas "TwistDish redesign mockups": Tree, Home, Dish), audit screenshots from 2026-12-15. No redesign PRs are open yet.

## Verdict
The tree is the right spine for the whole site, but the mockup tree is not a tree yet. It is a set of even-width green curves with cards pinned on top, so it reads as a vine, a subway map or a circuit. To feel real it needs the rules real trees follow, a single illustration style, and a renderer that draws it from data instead of hand-placed coordinates.

## Must fix (P0)

1. **Branches must taper.** Real limbs get thinner toward the tips. Draw each branch as a filled shape (two offset curves), not a stroked line. Set its width by the "pipe rule": a parent's cross-section ≈ the sum of its children's (width^2.5 ≈ sum of child widths^2.5, Leonardo's rule). The trunk is the original recipe; every twist splits off thinner.
2. **Bark, not herb green.** Wood should be warm brown (around #6B4F3A, with a darker #4A3628 edge stroke and a faint lighter highlight on one side). Keep herb green only for leaves. All-green limbs are the main reason it reads as a vine.
3. **Versions are leaves, buds and fruit, not cards on branches.** Each version sits at a branch tip as a growth stage:
   - bud = new version, 0 cooks
   - leaf cluster/blossom = 1–2 cooks
   - fruit (terracotta/butter) = 3+ cooks, ranked
   Put the title on a small hang tag on a thread or twig beside the tip, so it doesn't cover the wood. Show the full card on hover, focus or tap. This also fixes the empty state: today every version has 0 cooks, so the tree is "in bud" and the copy can say "This tree is waiting for its first cooks".
4. **Don't encode cooks as thickness yet.** The legend says "thicker branch = more cooks", but every count is 0 while the widths still vary, so the legend contradicts the drawing. Use descendants (lineage size) for thickness and cooks for the bud→fruit stage.
5. **"+ Your twist" belongs on the tree.** It floats unattached in the top-left corner. Make it a dashed "ghost bud" at the tip of whichever branch the user is viewing, or a pale bud on every tip on hover ("twist this").
6. **Generate the layout, don't hand-place it.** The 5 nodes have fixed x/y values. 60 dishes will have trees from 1 to 50+ versions. Build one `<FamilyTree>` renderer: a tidy-tree layout (d3-hierarchy or custom), growing upward from the root, with branch angles of about 25–45° from the parent, and a slight organic wobble seeded by the version id so each tree is stable between loads. Test it with 1, 3, 8, 25 and 80 fake nodes before styling anything else. 1 node (Bibimbap today) = a seedling with two leaves, not an empty page.

## Style direction (P1)
- **One illustration language: botanical plate.** Pen-and-ink line plus a light watercolour wash, like a vintage botanical drawing. It is realistic but still hand-made, so it fits the notebook paper. Avoid 3D or photo trees, clip-art cartoon trees, and wood-grain backgrounds.
- **Drop the hard 8px offset shadow** (`box-shadow: 8px 8px 0`). It is a neo-brutalist trope and fights the organic drawing. Use a soft paper shadow or none.
- **Roots and ground.** Replace the flat line and grass tufts with a short root flare and a soil line. The root label can carry the dish's origin (e.g. "Italy, Veneto · the original").
- **Seasonal colour is optional** (a tree fills in as cooks arrive). Nice later; don't block on it.

## Tree as a site-wide system (P1): restrained, one hero per page
- **Home:** every dish card gets a tiny silhouette of its *own* tree shape (a fingerprint of how much it has been twisted). Draw it in one ink colour, about 48px.
- **Dish page:** the tree is the hero at the top, and the ranked list sits below it. Clicking a fruit scrolls to or highlights its row.
- **Recipe page:** a thin vertical "lineage twig" in the sidebar runs from the root to this version (root → Alcohol-free → Eggless). Each node links, and the step into this version shows what changed (the graft).
- **Twist button / logo:** use the same budding-twig drawing. Redraw the logo so the stem tapers and the tips are a bud and a leaf, not two dots.
- **Breadcrumbs** become a twig path. Section dividers are a fine branch line at most. Don't add leaves to every button.

## Motion, mobile, a11y (P2)
- Grow-in on first view: the trunk, then branches in depth order (stroke-dashoffset or clip-path reveal), with buds popping in last. 600–900 ms total. Turn it off under `prefers-reduced-motion`.
- Phone: keep a real tree, not a flat list. Draw it as a tall sapling with branches alternating left and right up one trunk, and tags on alternate sides. Keep the List toggle.
- Every bud/fruit is a real `<a>` with focus ring and an aria-label ("Matcha tiramisu, twist of Eggless, 0 of 3 cooks"). The SVG has role="img" with a summary. The List view stays one tab-stop away.
- Contrast: labels on tags must hit 4.5:1 against both paper and any wash behind them.

## Suggested order
Build the tree renderer first (it's the signature and every page depends on it). Post a preview with fake trees of 1, 5, 25 and 80 nodes. Then do tokens and the logo, then the pages.
