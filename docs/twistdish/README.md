# TwistDish • Start here

Product and design handoff, 27 December 2026. The GitHub repository is still named `CoCooked`. No prior chat, private drive, or specific AI account is needed to use these notes.

**Help me decide what to make, help me cook it, and teach me why it works.**

Picture the same cook on two evenings. On Tuesday they are tired enough to order takeout. On Friday they are tired of making the same chicken and rice. Both can start by showing TwistDish what they have. The most revealing moment is when the first suggestion is *almost* right. Can the cook change the part they dislike without starting over?

## Decisions to carry forward

| Decision | What it means for the experience |
| --- | --- |
| Start in the kitchen | Take a photo, type a few ingredients, or combine both. No dish name or full inventory required. Keep a direct search for cooks who already know the dish. |
| Two primary needs | Serve the tired solo cook and the regular cook looking for variety. Offer **Keep it easy** and **Surprise me** alongside input. Both are optional. |
| Guide by reactions | Recommend a concrete meal. Let the cook say “less sweet”, “less oily”, or “something Western with the same main ingredients”. Avoid an upfront quiz about protein, cuisine, flavour and mood. |
| Respect tonight's constraints | Account for diners, shopping willingness, dietary limits, available ingredients and preferences such as high protein. Honour “no shopping” across changes. |
| Allow invention | If existing recipes cannot meet the request, AI may create a meal from scratch. Show **AI recipe · Untested** before commitment. |
| Make it a teaching cookbook | Explain how technique, timing and seasoning change flavour and texture at the point of decision. Give an experienced cook a short path to the next step. |
| Refine the art direction | Keep the warm, personal feeling of **Kitchen table**. The first mockups felt generic. Use accomplished coloured-pencil drawing, thoughtful photography, purposeful handwriting and natural spacing. The proposed branch graphic can go. |

**What “twist” means now.** A cook can steer tonight’s meal privately. A published twist is a credited recipe variation that other people can cook. Keeping these separate is the proposed way to make experimentation easy while preserving useful history. The existing recipe lineage is still valuable.

## Read by task

- [Dinner flow and twist behaviour](dinner-flow.md) covers an example session, what to keep across changes, uncertain ingredients, suggested defaults, and acceptance checks.
- [Cookbook art direction and teaching](cookbook.md) covers the steak lesson, photography, page roles, reusable creative prompts and the current [illustrated brief](assets/TwistDish-Illustrated-Cookbook-Brief.pdf).
- [Existing app, open issues and next steps](validation.md) maps the code, past findings, next design review and proposed dinner trial.
- [Design research and prior work](archive/README.md) includes the critique, original boards, early plan, alternative products, articles and tools. The images in the archive are **superseded**.

## State of the project

The [application at the review baseline](https://github.com/zytalan/CoCooked/tree/5e2b8569a83529b484fc3ade3d5161005b72b248) has search, text pantry matching, recipe comparison, cooking tools, logs and credited variations. The photo-to-dinner journey, conversational adjustments, AI-created dinners and contextual lessons are **design targets**. This handoff adds documentation and assets only. Inspect the current code for later progress.

The December [Stage 1 spec](../stage-1-mvp-spec.md) and the designs in [PR 13](https://github.com/zytalan/CoCooked/pull/13), [PR 14](https://github.com/zytalan/CoCooked/pull/14) and [PR 15](https://github.com/zytalan/CoCooked/pull/15) reflect an earlier emphasis on the recipe tree. Preserve the underlying capabilities. Use the decisions above when those older plans disagree with the redesign.

## Next design session

Review a connected mobile journey from kitchen input to the first adjustment and cooking. Show the optional teaching moment on a steak example. Test a cook who is tired and one who wants variety. Review the flow before committing to page styling or application code.

To continue in another tool, give it this repository and the following brief.

> Read docs/twistdish/README.md and the linked dinner flow and cookbook notes. Check the current implementation. Tell me which decisions are settled and which are proposals. Show the next design using the chicken example and one illustrated technique lesson. Explain how a cook can correct a wrong guess, keep the ingredients they like and skip the lesson. Flag any decision that would materially change the experience. Keep the current application intact during design review.

For future handoffs, update the affected section when a decision changes. Record the date, what changed, and which earlier assumption it replaces. Keep trial results separate from proposed experiments.
