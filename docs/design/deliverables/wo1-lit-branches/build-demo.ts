/* Builds lit-branches.html (the WO-1 demo page) from lit-branches.ts. Run: node build-demo.ts */
import { writeFileSync } from "node:fs";
import { renderLitBranches, renderSprig, layoutLitBranches, LIT, LIT as C0, type TreeVersion, type LitOptions } from "./lit-branches.ts";

const OUT = process.argv[2] ?? "/home/user/wo1/out";

// Tiramisu: the real titles from design/v2-mockups/gen-v2.ts, demo cooks 7/3/2/1/0
const T = "2ef42520-dc4c-433a-9e2d-5b526e1388e4";
const R = "2de4f60f-789d-4284-b982-8472b073ca6b";
const AF = "c492652e-41f3-46ce-a2e7-41547490c183";
const EG = "4a85aeff-bb53-4d23-93b2-a50eed142906";
const MA = "abab96d0-b3dd-44f3-acb5-b77b1e610e6e";
const notes = [
  { color: "terracotta", label: "Sunday lunch for six. Gone in ten minutes." },
  { color: "butter", label: "Soaked the ladyfingers a touch too long; still lovely." },
  { color: "sky", label: "Used Savoiardi from the corner shop." },
  { color: "rose", label: "Made it the night before, much better." },
  { color: "herb", label: "Halved it for two." },
  { color: "terracotta", label: "Grandma approved." },
  { color: "butter", label: "Added orange zest to the cream." },
];
const tiramisu: TreeVersion[] = [
  { id: T, parentId: null, title: "Classic tiramisu with Marsala", cooks: 7, score: 4.6, tags: notes },
  { id: R, parentId: T, title: "Rum tiramisu, a bit less sweet", cooks: 3, score: 4.8, tags: [{ color: "rose", label: "Dark rum, perfect." }, { color: "herb", label: "Less sugar is right." }, { color: "sky", label: "Birthday cake." }] },
  { id: AF, parentId: T, title: "Alcohol-free tiramisu", cooks: 2, tags: [{ color: "butter", label: "Kids loved it." }, { color: "terracotta", label: "Extra espresso." }] },
  { id: EG, parentId: AF, title: "Eggless tiramisu with whipped cream", cooks: 1, tags: [{ color: "sky", label: "Light and quick." }] },
  { id: MA, parentId: EG, title: "Matcha tiramisu", cooks: 0 },
];
const today = tiramisu.map((v) => ({ ...v, cooks: 0, score: null, tags: [] }));

// 25-version stress family (deterministic)
function stress(): TreeVersion[] {
  const titles = [
    "Classic tiramisu with Marsala", "Rum tiramisu, a bit less sweet", "Alcohol-free tiramisu", "Eggless tiramisu with whipped cream",
    "Matcha tiramisu", "Limoncello tiramisu", "Strawberry tiramisu", "Vegan tiramisu with aquafaba", "Tiramisu in jars",
    "Pistachio tiramisu", "Gluten-free tiramisu", "Chai-spiced tiramisu", "Hazelnut tiramisu", "Cold-brew tiramisu",
    "Mascarpone-light tiramisu", "Amaretto tiramisu", "Mocha tiramisu", "Raspberry white chocolate", "Ube tiramisu",
    "Tiramisu ice-box cake", "Brown-butter tiramisu", "Coconut tiramisu", "Hojicha tiramisu", "Sour cherry tiramisu", "Cardamom tiramisu",
  ];
  const parents = [null, 0, 0, 2, 3, 0, 1, 2, 1, 5, 2, 3, 5, 1, 0, 9, 13, 6, 4, 8, 14, 7, 4, 6, 11];
  const cooks = [12, 6, 4, 2, 1, 3, 0, 2, 1, 0, 5, 0, 1, 3, 0, 0, 1, 0, 2, 0, 0, 1, 0, 0, 0];
  const scores = [4.5, 4.7, 4.2, null, null, 4.4, null, null, null, null, 4.9, null, null, 4.3];
  return titles.map((title, i) => ({
    id: "s" + i,
    parentId: parents[i] == null ? null : "s" + parents[i],
    title,
    cooks: cooks[i],
    score: scores[i] ?? null,
    tags: Array.from({ length: cooks[i] }, (_, k) => ({ color: ["terracotta", "herb", "butter", "sky", "rose"][(i * 3 + k) % 5], label: `Cook log ${k + 1}` })),
  }));
}
const big = stress();

// mini families for cards
const two: TreeVersion[] = [
  { id: "k0", parentId: null, title: "Kimchi jjigae", cooks: 4, score: 4.5 },
  { id: "k1", parentId: "k0", title: "Tuna kimchi jjigae", cooks: 1 },
];
const three0: TreeVersion[] = [
  { id: "p0", parentId: null, title: "Pad thai", cooks: 0 },
  { id: "p1", parentId: "p0", title: "Tofu pad thai", cooks: 0 },
  { id: "p2", parentId: "p0", title: "Shrimp pad thai", cooks: 0 },
];

const opts = (o: Partial<LitOptions> & Pick<LitOptions, "surface" | "width" | "height" | "id">): LitOptions => ({
  labels: true, animate: true, dish: "Tiramisu", originLabel: "Italy · the original", hrefFor: (id) => `#v-${id.slice(0, 6)}`, twistHref: (id) => `#twist-${id.slice(0, 6)}`, ...o,
});

const svgs = {
  hero: renderLitBranches(tiramisu, opts({ surface: "night", width: 1040, height: 600, id: "hero", twistOn: MA })),
  heroPhone: renderLitBranches(tiramisu, opts({ surface: "night", width: 358, height: 540, id: "heroPhone", twistOn: MA })),
  day: renderLitBranches(tiramisu, opts({ surface: "day", width: 1040, height: 600, id: "day", twistOn: MA, highlightId: null })),
  todayDay: renderLitBranches(today, opts({ surface: "day", width: 540, height: 520, id: "todayDay", twistOn: R, background: C0.day.card })),
  todayNight: renderLitBranches(today, opts({ surface: "night", width: 540, height: 520, id: "todayNight", twistOn: R })),
  stress: renderLitBranches(big, opts({ surface: "night", width: 1120, height: 720, id: "stress", maxLabels: 6 })),
  hiDay: renderLitBranches(tiramisu, opts({ surface: "day", width: 540, height: 520, id: "hiDay", highlightId: EG, animate: false, background: C0.day.card })),
};

// layout audits
const audit: Record<string, string[]> = {};
const auditOf = (name: string, vs: TreeVersion[], o: LitOptions) => (audit[name] = layoutLitBranches(vs, o).overlaps);
auditOf("hero", tiramisu, opts({ surface: "night", width: 1040, height: 600, id: "hero", twistOn: MA }));
auditOf("heroPhone", tiramisu, opts({ surface: "night", width: 358, height: 560, id: "heroPhone", twistOn: MA }));
auditOf("stress", big, opts({ surface: "night", width: 1120, height: 720, id: "stress" }));
auditOf("today", today, opts({ surface: "day", width: 620, height: 520, id: "todayDay", twistOn: R }));
console.log("layout overlaps:", JSON.stringify(audit));

const minis = (surface: "day" | "night") => {
  const items: [string, string, TreeVersion[]][] = [
    ["Kimchi jjigae", "2 versions · 5 cooks", two],
    ["Pad thai", "3 versions · no cooks yet", three0],
    ["Tiramisu", "5 versions · 13 cooks", tiramisu],
    ["Tiramisu (today)", "5 versions · no cooks yet", today],
    ["Big family", "25 versions · 44 cooks", big],
  ];
  return items
    .map(
      ([t, m, vs]) =>
        `<div class="card ${surface}"><div class="sprig">${renderSprig(vs, { surface })}</div><div><div class="ct">${t}</div><div class="cm">${m}</div></div></div>`,
    )
    .join("");
};

const C = LIT;
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lit branches — TwistDish WO-1</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}
html,body{margin:0}
body{font:400 16px/1.5 "Source Sans 3",system-ui,sans-serif;background:${C.day.paper};color:${C.day.ink}}
h1,h2{font-family:Fraunces,serif;font-weight:600;letter-spacing:-.01em;margin:0}
.wrap{max-width:1200px;margin:0 auto;padding:0 40px}
section{padding:72px 0}
.night{background:${C.night.night};color:${C.night.ink}}
.kicker{font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${C.day.muted};margin:0 0 10px}
.night .kicker{color:${C.night.muted}}
.lede{font-size:17px;color:${C.day.muted};margin:10px 0 0;max-width:560px}
.night .lede{color:${C.night.muted}}
.hero{padding:64px 0 56px}
.hero h1{font-size:56px;line-height:1.02}
.stage{display:flex;justify-content:center;margin-top:28px}
.hero-phone{display:none}
.replay{font:600 14px "Source Sans 3",sans-serif;color:${C.night.muted};background:none;border:1px solid ${C.night.line};border-radius:999px;padding:8px 16px;cursor:pointer;margin-top:18px}
.replay:hover,.replay:focus-visible{color:${C.night.ink};border-color:${C.night.branch};outline:none}
.day .replay{color:${C.day.muted};border-color:${C.day.line}}
.pair{display:flex;gap:24px;flex-wrap:wrap;justify-content:center;margin-top:28px}
.panel{border-radius:24px;overflow:hidden}
.panel.d{background:${C.day.card};border:1px solid ${C.day.line}}
.panel.n{background:${C.night.night};border:1px solid ${C.night.line}}
.cards{display:flex;gap:16px;flex-wrap:wrap;margin-top:20px}
.card{display:flex;align-items:center;gap:14px;padding:14px 18px 14px 14px;border-radius:16px;min-width:250px}
.card.day{background:${C.day.card};border:1px solid ${C.day.line}}
.card.night{background:${C.night.raised};border:1px solid ${C.night.line}}
.card .ct{font-weight:600;font-size:16px}
.card .cm{font-size:13px;color:${C.day.muted}}
.card.night .ct{color:${C.night.ink}}.card.night .cm{color:${C.night.muted}}
.sprig{width:48px;height:48px;flex:none}
.legend{display:flex;gap:28px;flex-wrap:wrap;margin-top:20px;font-size:14px;color:${C.day.muted}}
.night .legend{color:${C.night.muted}}
.legend span{display:inline-flex;align-items:center;gap:8px}
@media (max-width:640px){
  .wrap{padding:0 16px}
  .hero h1{font-size:40px}
  .hero-wide{display:none}.hero-phone{display:flex}
  section{padding:48px 0}
}
</style></head><body>

<section class="night hero" id="night-hero"><div class="wrap">
  <p class="kicker">Dessert · Italy</p>
  <h1>Tiramisu</h1>
  <p class="lede">5 versions, 13 cooks. Cook it to light it up.</p>
  <div class="stage hero-wide">${svgs.hero}</div>
  <div class="stage hero-phone">${svgs.heroPhone}</div>
  <button class="replay" type="button" data-replay="hero heroPhone">Replay light-up</button>
</div></section>

<section class="day-s" id="day"><div class="wrap">
  <p class="kicker">Day surface</p>
  <h2 style="font-size:36px">Same tree, on paper</h2>
  <p class="lede">The glow is a warm halo, not a lamp: no white core on paper. Hover or tab to a version to light its line back to the original.</p>
  <div class="stage">${svgs.day}</div>
  <button class="replay" type="button" data-replay="day">Replay light-up</button>
</div></section>

<section id="today" style="background:${C.day.paperDeep}"><div class="wrap">
  <p class="kicker">Today, honestly</p>
  <h2 style="font-size:36px">Nobody has cooked it yet</h2>
  <p class="lede">An unlit sketch: every version is a quiet bead waiting for its first cook.</p>
  <div class="pair"><div class="panel d">${svgs.todayDay}</div><div class="panel n">${svgs.todayNight}</div></div>
</div></section>

<section class="night" id="stress"><div class="wrap">
  <p class="kicker">Stress test</p>
  <h2 style="font-size:36px">25 versions</h2>
  <p class="lede">Names show for the six most-cooked; every version keeps its name on hover and for screen readers.</p>
  <div class="stage">${svgs.stress}</div>
</div></section>

<section id="minis"><div class="wrap">
  <p class="kicker">Card sprig · 48px · 1px strokes</p>
  <h2 style="font-size:36px">On dish cards (2+ versions only)</h2>
  <div class="cards">${minis("day")}</div>
  <div class="cards" style="background:${C.night.night};padding:16px;border-radius:20px;margin-top:20px">${minis("night")}</div>
  <div class="legend"><span>Unlit bead = no cooks yet</span><span>Day glow 6 / 10 / 14px at 1 / 2 / 3+ cooks (top 20)</span><span>Night glow 10 / 16 / 22px (top 32) + a faint second bloom</span><span>Paper crane = one cook log</span></div>
</div></section>

<section id="lineage" style="padding-top:0"><div class="wrap">
  <p class="kicker">highlightId (static, as on hover)</p>
  <div class="pair" style="justify-content:flex-start"><div class="panel d">${svgs.hiDay}</div></div>
</div></section>

<script>
// Replay: re-insert the SVG so its CSS animations start again (the graphic itself needs no JS).
document.querySelectorAll('[data-replay]').forEach(function (b) {
  b.addEventListener('click', function () {
    b.getAttribute('data-replay').split(' ').forEach(function (id) {
      var s = document.getElementById(id); if (!s) return;
      var p = s.parentNode, n = s.nextSibling; p.removeChild(s); p.insertBefore(s, n);
    });
  });
});
</script>
</body></html>`;

writeFileSync(`${OUT}/lit-branches.html`, html);
console.log("wrote", `${OUT}/lit-branches.html`, html.length);
