# design/

Work orders for the website's UI/UX, run by the design-director skill. The brief, brand contract, design board and decisions live in `../DESIGN.md`.

- `work-orders/WO-<n>.md` — one per deliverable, self-contained, with the brand contract copied in. Any agent (Claude, Codex, ChatGPT) can take one.
- `deliverables/` — screenshots and stills each work order returns for review.

Every work order ends with this block, which the director reviews before anything merges:

```
RETURN WO-<n> — <deliverable>
Files: <paths, one per line>
Acceptance: <each check from the work order: ✔ / ✘ + one line>
Contract deviations: none | <value used> instead of <contract value>, why
Looked at: <how the result was checked: screenshots at which widths, light/dark, stills>
Open questions for the director: <or none>
Suggested next: <one line>
```
