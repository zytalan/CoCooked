/* Generates the v2 "thin branches" mockup boards for the design canvas. Run from the CoCooked repo: npx tsx /home/user/td-mock/gen-v2.ts */
import { writeFileSync } from "node:fs";
import { layoutFamilyTree, cleanTreeSvg, miniTreeSvg, branchListHtml, BRANCH_LIST_CSS, TWIST_ICON, lineNodeSvg, type TreeVersion } from "/home/user/CoCooked/lib/tree/family-tree";

const OUT = "/home/user/td-mock/project";
const b = (id: string) => `/_blob/${id}`;
const T = "2ef42520-dc4c-433a-9e2d-5b526e1388e4";
const R = "2de4f60f-789d-4284-b982-8472b073ca6b";
const tiramisu: TreeVersion[] = [
  { id: T, parentId: null, title: "Classic tiramisu with Marsala", cooks: 0 },
  { id: R, parentId: T, title: "Rum tiramisu, a bit less sweet", cooks: 0 },
  { id: "c492652e-41f3-46ce-a2e7-41547490c183", parentId: T, title: "Alcohol-free tiramisu", cooks: 0 },
  { id: "4a85aeff-bb53-4d23-93b2-a50eed142906", parentId: "c492652e-41f3-46ce-a2e7-41547490c183", title: "Eggless tiramisu with whipped cream", cooks: 0 },
  { id: "abab96d0-b3dd-44f3-acb5-b77b1e610e6e", parentId: "4a85aeff-bb53-4d23-93b2-a50eed142906", title: "Matcha tiramisu", cooks: 0 },
];
const notes: Record<string, string> = {
  [T]: "by Alan · the original",
  [R]: "by Alan · dark rum, 20% less sugar",
  "c492652e-41f3-46ce-a2e7-41547490c183": "by Alan · no Marsala",
  "4a85aeff-bb53-4d23-93b2-a50eed142906": "by Alan · whipped cream instead of eggs",
  "abab96d0-b3dd-44f3-acb5-b77b1e610e6e": "by Alan · matcha instead of coffee",
};

// ---------- shared pieces
const C = { paper: "#FBF6EC", card: "#FFFDF8", deep: "#F3EADA", ink: "#2B211B", muted: "#6B5D52", line: "#E6DAC6", accent: "#B4532A", link: "#8F3E1D" };
const LOGO_MARK = (s = 28) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="7.5" fill="${C.ink}"/><g fill="none" stroke="${C.paper}" stroke-width="2.3" stroke-linecap="round"><path d="M10.5 23.5V5"/><path d="M10.5 18.5c0-4.5 8-4 8-9.5"/></g><circle cx="19" cy="7.2" r="2.5" fill="#E07A4F"/></svg>`;
const LOGO = `<a href="#" style="display:flex;align-items:center;gap:8px;color:${C.ink};text-decoration:none">${LOGO_MARK()}<span style="font-family:Fraunces,serif;font-size:24px;font-weight:600;letter-spacing:-0.01em">TwistDish</span></a>`;
const ICON_SEARCH = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.5-4.5"/></svg>`;
const ICON_CLOCK = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>`;

const head = (title: string, w: number, h: number) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400..700&family=Source+Sans+3:wght@400..700&display=swap" rel="stylesheet">
<style>
body{margin:0;background:${C.paper}}
a{color:${C.link};text-decoration:none}a:hover{text-decoration:underline;text-underline-offset:3px}
.card{transition:transform 160ms ease-out,box-shadow 160ms ease-out}
.card:hover{transform:translateY(-2px);box-shadow:0 12px 28px -18px rgba(60,35,20,.35);text-decoration:none}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 20px;border-radius:999px;font-weight:600;font-size:16px;text-decoration:none}
.btn-primary{background:${C.accent};color:#fff}.btn-primary:hover{background:#9E4622;text-decoration:none}
.btn-quiet{border:1px solid ${C.line};color:${C.ink};background:${C.card}}.btn-quiet:hover{border-color:#CDBFAE;text-decoration:none}
${BRANCH_LIST_CSS}
.tdl-main:hover{text-decoration:none}
.lineage .tdl-row:last-child{background:#F3EADA}.lineage .tdl-row:last-child .tdl-curve{stroke:#B4532A}.lineage .tdl-title{font-size:15px}
</style>
</helmet>
<div style="min-height:100vh;background:${C.paper};color:${C.ink};font-family:'Source Sans 3',system-ui,sans-serif;font-size:17px;line-height:1.5" data-preview="${w}x${h}">
`;
const foot = (w: number, h: number) => `</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic { renderVals() { return {}; } }
</script>
</body>
</html>
`;

const header = (phone = false) =>
  phone
    ? `<header style="border-bottom:1px solid ${C.line}"><div style="padding:10px 16px;display:flex;align-items:center;gap:8px">${LOGO}<span style="flex:1"></span>
<button aria-label="Search" style="width:44px;height:44px;border:0;background:transparent;color:${C.ink};display:flex;align-items:center;justify-content:center">${ICON_SEARCH}</button>
<button aria-label="Menu" style="width:44px;height:44px;border:0;background:transparent;color:${C.ink};display:flex;align-items:center;justify-content:center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></div></header>`
    : `<header style="border-bottom:1px solid ${C.line}"><div style="max-width:1160px;margin:0 auto;padding:12px 32px;display:flex;align-items:center;gap:36px">${LOGO}
<nav style="display:flex;gap:26px;font-size:16px;flex:1"><a href="#" style="color:${C.ink}">Dishes</a><a href="#" style="color:${C.ink}">Challenges</a><a href="#" style="color:${C.ink}">Cook from your kitchen</a></nav>
<button aria-label="Search" style="width:44px;height:44px;border:0;background:transparent;color:${C.ink};display:flex;align-items:center;justify-content:center">${ICON_SEARCH}</button>
<a href="#" style="color:${C.ink};font-weight:600;font-size:16px">Sign in</a><a href="#" class="btn btn-primary" style="min-height:40px;padding:0 18px;font-size:15px">Sign up</a></div></header>`;

const footer = `<footer style="border-top:1px solid ${C.line};padding:28px 32px;color:${C.muted};font-size:14px"><div style="max-width:1160px;margin:0 auto;display:flex;gap:24px;flex-wrap:wrap;align-items:center">${LOGO_MARK(20)}<span style="flex:1 1 320px">Recipes are shared under CC BY-NC-SA 4.0. Every twist credits the version it grew from.</span><a href="#" style="color:${C.muted}">Terms</a><a href="#" style="color:${C.muted}">Privacy</a><a href="#" style="color:${C.muted}">Feedback</a></div></footer>`;

const eyebrow = (t: string) => `<p style="margin:0;font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:${C.muted}">${t}</p>`;

const legend = (vertical = false) => {
  const item = (svg: string, t: string, s: string) =>
    `<div style="display:flex;gap:12px;align-items:flex-start;${vertical ? "" : "flex:1 1 200px;"}min-width:0">${svg.startsWith("<svg") ? `<span style="flex:none;width:22px;height:22px;display:flex;align-items:center;justify-content:center;margin-top:2px;color:${C.ink}">${svg}</span>` : `<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" style="flex:none;margin-top:2px">${svg}</svg>`}<div><p style="margin:0;font-weight:600;font-size:15px">${t}</p><p style="margin:0;font-size:14px;color:${C.muted}">${s}</p></div></div>`;
  return `<div style="display:flex;${vertical ? "flex-direction:column;gap:14px" : "gap:28px;flex-wrap:wrap"}">` +
    item(lineNodeSvg({ x: 11, y: 11, stage: "bud", cooks: 0 }), "New version", "Needs 3 cooks to be ranked") +
    item(lineNodeSvg({ x: 11, y: 11, stage: "blossom", cooks: 1 }), "Being cooked", "The ring fills with each cook") +
    item(lineNodeSvg({ x: 11, y: 11, stage: "fruit", cooks: 3 }), "Ranked", "Sorted by cooks' ratings") +
    item(TWIST_ICON.replace('width="16" height="16"', 'width="20" height="20"'), "Twist", "Change it and start your own branch") +
    `</div>`;
};

const g22 = (svg: string) => `<svg width="18" height="18" viewBox="0 0 22 22" aria-hidden="true" style="vertical-align:-4px">${svg}</svg>`;
const miniLegend =
  `<span>${g22(lineNodeSvg({ x: 11, y: 11, stage: "bud", cooks: 0 }))} New, needs 3 cooks</span>` +
  `<span>${g22(lineNodeSvg({ x: 11, y: 11, stage: "blossom", cooks: 1 }))} Being cooked</span>` +
  `<span>${g22(lineNodeSvg({ x: 11, y: 11, stage: "fruit", cooks: 3 }))} Ranked by rating</span>` +
  `<span style="display:inline-flex;align-items:center;gap:4px;color:${C.ink}">${TWIST_ICON}<span style="color:${C.muted}">Twist: start your own branch</span></span>`;

// ---------- data for cards
const dishes = [
  { country: "Italy", local: "Italia", items: [
    { n: "Spaghetti carbonara", min: 25, img: "4e675fafc4fb029b82672362aa57c192" },
    { n: "Pizza Margherita", min: 40, img: "85428fcec92f66284c5384bde6e21677" },
    { n: "Trofie al pesto", min: 30, img: "5dcc0fd66c540fb762a48b76d3c1c383" },
    { n: "Lasagne alla bolognese", min: 210, img: "d355819246e20039af6acfa71efe9172" } ] },
  { country: "Japan", local: "日本", items: [
    { n: "Karaage", l: "唐揚げ", min: 45, img: "2dcac95753a9319e1ccfb54e12181073" },
    { n: "Gyoza", l: "餃子", min: 60, img: "6f69235f555942c6c6b9806c3cdf7e1d" },
    { n: "Oyakodon", l: "親子丼", min: 20, img: "68b5c0143e4fbbbd49326378ccfbe3b5" },
    { n: "Katsudon", l: "カツ丼", min: 40, img: "cfed63d6adcd916fe47a037611a4aff3" } ] },
  { country: "Korea", local: "한국", items: [
    { n: "Bibimbap", l: "비빔밥", min: 50, img: "ffb01d198dc1dda9a71dc5b702d72795" },
    { n: "Kimchi stew", l: "김치찌개", min: 35, img: "6a3875e867a8e80be1926dcae5e74e23" },
    { n: "Tteokbokki", l: "떡볶이", min: 25, img: "c6af8826fe6d89f053508992ffdddd80" },
    { n: "Japchae", l: "잡채", min: 45, img: "2fc873ea3a55efc9c0e9f0da45050495" } ] },
];
const card = (d: { n: string; l?: string; min: number; img: string }, phone = false) =>
  `<a href="#" class="card" style="flex:1 1 ${phone ? "150px" : "220px"};min-width:0;display:flex;flex-direction:column;color:${C.ink};border-radius:16px">` +
  `<img src="${b(d.img)}" alt="" style="width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:14px;display:block">` +
  `<div style="padding:10px 2px 4px;display:flex;flex-direction:column;gap:2px">` +
  `<p style="margin:0;font-weight:600;font-size:${phone ? 16 : 18}px;line-height:1.25">${d.n}${d.l ? ` <span style="font-weight:400;color:${C.muted};font-size:14px">${d.l}</span>` : ""}</p>` +
  `<p style="margin:0;display:flex;align-items:center;gap:6px;font-size:14px;color:${C.muted}">1 version<span aria-hidden="true">·</span>${ICON_CLOCK}${d.min} min</p>` +
  `</div></a>`;

// ---------- HOME (desktop)
{
  const d = layoutFamilyTree(tiramisu);
  const map = cleanTreeSvg(d, { dish: "Tiramisu", hrefFor: (id) => `Recipe2.dc.html#${id}`, soilLabel: "Italy · the original", id: "home-map", width: 560 });
  const body = header() +
    `<main style="max-width:1160px;margin:0 auto;padding:0 32px">` +
    `<section style="display:flex;gap:56px;align-items:center;padding:72px 0 48px;flex-wrap:wrap">` +
    `<div style="flex:1 1 440px;min-width:0;display:flex;flex-direction:column;gap:20px">` +
    eyebrow("Recipes that branch") +
    `<h1 style="margin:0;font-family:Fraunces,serif;font-weight:600;font-size:58px;line-height:1.05;letter-spacing:-0.02em">Every dish grows new branches.</h1>` +
    `<p style="margin:0;font-size:20px;color:#4A3D33;max-width:500px">Cook a version and rate it, or twist it into your own. The versions people love most rise to the top.</p>` +
    `<form style="display:flex;gap:8px;max-width:520px;background:${C.card};border:1px solid ${C.line};border-radius:999px;padding:5px 5px 5px 18px;align-items:center"><span style="display:flex;color:${C.muted}">${ICON_SEARCH}</span><input aria-label="Search dishes" placeholder="Search dishes, recipes, ingredients" style="flex:1;min-width:0;border:0;outline:none;background:transparent;font:inherit;color:${C.ink};padding:8px 0"><button class="btn btn-primary" style="border:0;font:inherit;font-weight:600">Search</button></form>` +
    `<p style="margin:0;display:flex;gap:22px;font-size:16px;font-weight:600"><a href="#">Cook from what's in your kitchen</a><a href="#">Missing a dish? Add it</a></p>` +
    `</div>` +
    `<a href="Dish2.dc.html" class="card" style="flex:1 1 480px;min-width:0;display:block;background:${C.card};border:1px solid ${C.line};border-radius:24px;padding:24px 24px 16px;color:${C.ink}">` +
    `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px">${eyebrow("Most twisted dish")}<span style="font-size:15px;font-weight:600;color:${C.link}">See all branches →</span></div>` +
    `<h2 style="margin:4px 0 0;font-family:Fraunces,serif;font-weight:600;font-size:32px">Tiramisu</h2>` +
    `<p style="margin:0;color:${C.muted};font-size:15px">5 versions, all grown from one Marsala classic</p>` +
    `<div style="display:flex;justify-content:center;margin-top:4px">${map}</div>` +
    `</a></section>` +
    `<section style="border-top:1px solid ${C.line};border-bottom:1px solid ${C.line};padding:28px 0;margin-bottom:8px">${legend()}</section>` +
    `<nav aria-label="Countries" style="display:flex;gap:8px;padding:28px 0 4px;flex-wrap:wrap">` +
    ["All dishes", "China 中国", "Japan 日本", "Korea 한국", "Italy", "France", "USA"].map((c, i) => `<a href="#" style="padding:8px 16px;border-radius:999px;font-size:15px;${i === 0 ? `background:${C.ink};color:${C.paper}` : `border:1px solid ${C.line};color:${C.ink}`}">${c}</a>`).join("") +
    `</nav>` +
    dishes.map((r) => `<section style="padding:28px 0 8px"><div style="display:flex;align-items:baseline;gap:12px;margin-bottom:14px"><h2 style="margin:0;font-family:Fraunces,serif;font-weight:600;font-size:28px">${r.country}</h2><span style="color:${C.muted}">${r.local}</span><a href="#" style="margin-left:auto;font-weight:600;font-size:15px">All 10 →</a></div><div style="display:flex;gap:24px">${r.items.map((d) => card(d)).join("")}</div></section>`).join("") +
    `<div style="height:56px"></div></main>` + footer;
  writeFileSync(`${OUT}/Home2.dc.html`, head("TwistDish home (v2)", 1280, 2150) + body + foot(1280, 2150));
}

// ---------- DISH (desktop): list default, Map toggle
const dishTop = (mapOn: boolean) =>
  `<p style="margin:24px 0 0;font-size:15px;color:${C.muted}"><a href="#">Dishes</a> <span aria-hidden="true">›</span> <a href="#">Italy</a></p>` +
  `<section style="display:flex;gap:40px;align-items:flex-end;flex-wrap:wrap;padding:16px 0 28px;border-bottom:1px solid ${C.line}">` +
  `<div style="flex:1 1 520px;min-width:0;display:flex;flex-direction:column;gap:10px">${eyebrow("Dessert · Italy")}` +
  `<h1 style="margin:0;font-family:Fraunces,serif;font-weight:600;font-size:64px;line-height:1;letter-spacing:-0.02em">Tiramisu <span style="font-weight:400;font-style:italic;font-size:30px;color:${C.muted};letter-spacing:0">Tiramisù</span></h1>` +
  `<p style="margin:0;font-size:19px;color:#4A3D33">Coffee-soaked ladyfingers layered with mascarpone cream.</p>` +
  `<p style="margin:0;font-size:15px;color:${C.muted}">5 versions · 4 twists · 0 cooks so far</p></div>` +
  `<div style="display:flex;gap:10px;flex-wrap:wrap"><a href="#" class="btn btn-primary">${TWIST_ICON}Add your own twist</a><a href="#" class="btn btn-quiet">Compare top versions</a></div>` +
  `</section>` +
  `<div style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding:24px 0 8px">` +
  `<h2 style="margin:0;font-family:Fraunces,serif;font-weight:600;font-size:26px">Branches</h2>` +
  `<div role="tablist" aria-label="View" style="display:inline-flex;padding:3px;border-radius:999px;background:${C.deep}">` +
  `<button role="tab" aria-selected="${!mapOn}" style="border:0;font:inherit;font-size:14px;font-weight:600;min-height:36px;padding:0 16px;border-radius:999px;${!mapOn ? `background:${C.card};box-shadow:0 1px 2px rgba(60,35,20,.15);color:${C.ink}` : `background:transparent;color:${C.muted}`}">List</button>` +
  `<button role="tab" aria-selected="${mapOn}" style="border:0;font:inherit;font-size:14px;font-weight:600;min-height:36px;padding:0 16px;border-radius:999px;${mapOn ? `background:${C.card};box-shadow:0 1px 2px rgba(60,35,20,.15);color:${C.ink}` : `background:transparent;color:${C.muted}`}">Map</button></div></div>`;

{
  const list = branchListHtml(tiramisu, { hrefFor: () => "Recipe2.dc.html", twistHref: () => "#", noteFor: (id) => notes[id] });
  const body = header() +
    `<main style="max-width:1160px;margin:0 auto;padding:0 32px 64px">` + dishTop(false) +
    `<div style="max-width:880px">${list}` +
    `<div style="display:flex;gap:22px;flex-wrap:wrap;align-items:center;margin-top:18px;padding-top:14px;border-top:1px solid ${C.line};font-size:14px;color:${C.muted}">${miniLegend}</div>` +
    `<p style="margin:10px 0 0;font-size:14px;color:${C.muted}">No version has 3 cooks yet, so they're in family order. Cook one and your rating decides where it lands.</p></div>` +
    `</main>` + footer;
  writeFileSync(`${OUT}/Dish2.dc.html`, head("Tiramisu (v2, list)", 1280, 1150) + body + foot(1280, 1150));
}
{
  const d = layoutFamilyTree(tiramisu, { ghostOn: R });
  const map = cleanTreeSvg(d, { dish: "Tiramisu", hrefFor: () => "Recipe2.dc.html", twistHref: () => "#", soilLabel: "Italy · the original", id: "dish-map", width: 620, showGhost: true, highlightId: "abab96d0-b3dd-44f3-acb5-b77b1e610e6e" });
  const body = header() +
    `<main style="max-width:1160px;margin:0 auto;padding:0 32px 64px">` + dishTop(true) +
    `<div style="position:relative;display:flex;justify-content:center;border:1px solid ${C.line};border-radius:24px;background:${C.card};padding:24px">${map}` +
    `<p style="position:absolute;left:24px;bottom:18px;margin:0;font-size:14px;color:${C.muted};max-width:260px">Shown: hovering Matcha tiramisu lights its line back to the original. "Twist this" appears on hover.</p></div>` +
    `</main>` + footer;
  writeFileSync(`${OUT}/DishMap2.dc.html`, head("Tiramisu (v2, map)", 1280, 1100) + body + foot(1280, 1100));
}

// ---------- RECIPE (desktop) with lineage strip
const strip = (phone = false) => {
  // Classic ● ─── ◯ Rum (you are here); Alcohol-free as a faint sibling
  const w = phone ? 340 : 420;
  return `<svg width="${w}" height="58" viewBox="0 0 ${w} 58" role="img" aria-label="Branch of Classic tiramisu with Marsala; sibling: Alcohol-free tiramisu">` +
    `<path d="M10 22H${w * 0.42}" stroke="#BDAC98" stroke-width="1.5" stroke-linecap="round"/>` +
    `<path d="M${w * 0.18} 22Q${w * 0.18 + 14} 44 ${w * 0.18 + 30} 44H${w * 0.3}" stroke="#E0D5C6" stroke-width="1.5" fill="none" stroke-linecap="round"/>` +
    lineNodeSvg({ x: 10, y: 22, stage: "bud", cooks: 0 }) +
    lineNodeSvg({ x: w * 0.3 + 6, y: 44, stage: "bud", cooks: 0 }).replace('stroke="#A3937F"', 'stroke="#D8CBB8"') +
    `<circle cx="${w * 0.42 + 6}" cy="22" r="7.5" fill="${C.card}" stroke="${C.accent}" stroke-width="2.2"/><circle cx="${w * 0.42 + 6}" cy="22" r="2.6" fill="${C.accent}"/>` +
    `<text x="22" y="14" font-size="12" fill="${C.muted}" font-family="Source Sans 3, sans-serif">Classic with Marsala</text>` +
    `<text x="${w * 0.42 + 20}" y="27" font-size="14" font-weight="600" fill="${C.ink}" font-family="Source Sans 3, sans-serif">You're here</text>` +
    `<text x="${w * 0.3 + 18}" y="48" font-size="12" fill="#9C8F84" font-family="Source Sans 3, sans-serif">Alcohol-free</text></svg>`;
};
const ingredients = [["4", "eggs, separated", 0], ["80 g", "sugar", 1], ["500 g", "mascarpone", 0], ["300 ml", "espresso, cooled", 0], ["60 ml", "dark rum", 1], ["300 g", "ladyfingers", 0], ["2 tbsp", "cocoa powder", 0]] as const;
const steps = ["Whisk the yolks with the sugar until pale.", "Beat in the mascarpone.", "Whip the whites to soft peaks and fold them in.", "Mix the espresso with the rum, dip the ladyfingers quickly and lay them in the dish.", "Layer cream and biscuits twice. Chill overnight. Dust with cocoa."];
const ingList = ingredients.map(([q, n, ch]) => `<li style="display:flex;gap:14px;padding:11px 0;border-top:1px solid ${C.line}"><span style="flex:0 0 64px;font-weight:600">${q}</span><span style="flex:1">${n}</span>${ch ? `<span style="font-size:13px;font-weight:600;color:${C.link}">changed</span>` : ""}</li>`).join("");
const stepList = steps.map((s, i) => `<li style="display:flex;gap:16px;padding:12px 0;border-top:1px solid ${C.line}"><span style="flex:none;width:28px;height:28px;border-radius:999px;border:1px solid ${C.line};display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:600">${i + 1}</span><span>${s}</span></li>`).join("");
const changes = [["60 ml marsala", "60 ml dark rum"], ["100 g sugar", "80 g sugar"], ["Chill 6 hours", "Chill overnight"]];
{
  const lineage = branchListHtml([tiramisu[0], { ...tiramisu[1] }], { hrefFor: () => "#", noteFor: (id) => (id === R ? "you're here" : "the original") });
  const body = header() +
    `<main style="max-width:1160px;margin:0 auto;padding:0 32px 64px">` +
    `<p style="margin:24px 0 8px;font-size:15px;color:${C.muted}"><a href="#">Dishes</a> › <a href="Dish2.dc.html">Tiramisu</a></p>` +
    `<section style="display:flex;gap:40px;align-items:flex-end;flex-wrap:wrap;padding:8px 0 28px;border-bottom:1px solid ${C.line}">` +
    `<div style="flex:1 1 560px;min-width:0;display:flex;flex-direction:column;gap:10px">` +
    `<h1 style="margin:0;font-family:Fraunces,serif;font-weight:600;font-size:52px;line-height:1.05;letter-spacing:-0.02em">Rum tiramisu, a bit less sweet</h1>` +
    `<p style="margin:0;font-size:19px;color:#4A3D33">Swaps Marsala for dark rum and trims the sugar.</p>` +
    `<p style="margin:0;font-size:15px;color:${C.muted}">by <a href="#">Alan</a> · 30 min + chilling · serves 8 · <a href="#">CC BY-NC-SA 4.0</a></p></div>` +
    `<div style="flex:0 1 330px;display:flex;flex-direction:column;gap:12px">` +
    `<div style="display:flex;align-items:center;gap:12px;font-size:15px"><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">${lineNodeSvg({ x: 11, y: 11, stage: "bud", cooks: 0 })}</svg><span><strong>Not ranked yet</strong> <span style="color:${C.muted}">· needs 3 cooks</span></span></div>` +
    `<div style="display:flex;gap:8px"><a href="#" class="btn btn-primary" style="flex:1">Start cooking</a><a href="#" class="btn btn-quiet" style="flex:1">I cooked it</a></div>` +
    `<a href="#" class="btn btn-quiet">${TWIST_ICON}Twist this version</a></div></section>` +
    `<section style="display:flex;gap:48px;flex-wrap:wrap;padding:28px 0;border-bottom:1px solid ${C.line}">` +
    `<div style="flex:0 1 360px;min-width:0">${eyebrow("Where it grows")}<div class="lineage" style="margin-top:8px">${lineage}</div>` +
    `<p style="margin:6px 0 0 36px;font-size:14px;color:${C.muted}">No twists of this yet · <a href="#">Be the first →</a></p></div>` +
    `<div style="flex:1 1 520px;min-width:0"><h2 style="margin:0 0 14px;font-family:Fraunces,serif;font-weight:600;font-size:24px">What changed from <a href="#" style="color:${C.ink};text-decoration:underline;text-decoration-color:#CDBFAE;text-underline-offset:4px">Classic with Marsala</a></h2>` +
    `<div style="display:flex;gap:16px;flex-wrap:wrap">${changes.map(([a, z]) => `<div style="flex:1 1 220px;border:1px solid ${C.line};border-radius:14px;padding:12px 16px;background:${C.card}"><span style="text-decoration:line-through;color:${C.muted}">${a}</span><br><strong>${z}</strong></div>`).join("")}</div></div></section>` +
    `<div style="display:flex;gap:56px;flex-wrap:wrap;padding-top:28px">` +
    `<section style="flex:1 1 320px;min-width:0"><h2 style="margin:0 0 6px;font-family:Fraunces,serif;font-weight:600;font-size:26px">Ingredients</h2><ul style="list-style:none;margin:0;padding:0">${ingList}</ul></section>` +
    `<section style="flex:1.4 1 420px;min-width:0"><h2 style="margin:0 0 6px;font-family:Fraunces,serif;font-weight:600;font-size:26px">Steps</h2><ol style="list-style:none;margin:0;padding:0">${stepList}</ol></section>` +
    `</div></main>` + footer;
  writeFileSync(`${OUT}/Recipe2.dc.html`, head("Rum tiramisu (v2)", 1280, 1350) + body + foot(1280, 1350));
}

// ---------- PHONE home + dish
{
  const d = layoutFamilyTree(tiramisu);
  const map = cleanTreeSvg(d, { dish: "Tiramisu", hrefFor: () => "#", soilLabel: "Italy · the original", id: "ph-map", compact: true, width: 330 });
  const body = header(true) +
    `<main style="padding:0 16px 40px">` +
    `<section style="padding:32px 0 24px;display:flex;flex-direction:column;gap:14px">${eyebrow("Recipes that branch")}` +
    `<h1 style="margin:0;font-family:Fraunces,serif;font-weight:600;font-size:38px;line-height:1.08;letter-spacing:-0.02em">Every dish grows new branches.</h1>` +
    `<p style="margin:0;font-size:17px;color:#4A3D33">Cook a version and rate it, or twist it into your own.</p>` +
    `<form style="display:flex;background:${C.card};border:1px solid ${C.line};border-radius:999px;padding:4px 4px 4px 14px;align-items:center;gap:6px"><span style="display:flex;color:${C.muted}">${ICON_SEARCH}</span><input aria-label="Search dishes" placeholder="Search dishes" style="flex:1;min-width:0;border:0;outline:none;background:transparent;font:inherit;padding:8px 0"><button class="btn btn-primary" style="border:0;font:inherit;font-weight:600;padding:0 16px">Go</button></form></section>` +
    `<section style="background:${C.card};border:1px solid ${C.line};border-radius:20px;padding:16px 10px 10px">` +
    `<div style="padding:0 6px">${eyebrow("Most twisted dish")}<h2 style="margin:2px 0 0;font-family:Fraunces,serif;font-weight:600;font-size:26px">Tiramisu</h2><p style="margin:0 0 6px;font-size:14px;color:${C.muted}">5 versions, all from one Marsala classic</p></div>` +
    `<div class="phone-list">${branchListHtml(tiramisu.slice(0, 3), { hrefFor: () => "#" })}</div>` +
    `<a href="PhoneDish2.dc.html" style="display:block;padding:10px 6px 2px;font-weight:600;font-size:15px">See all 5 branches →</a></section>` +
    `<nav aria-label="Countries" style="display:flex;gap:8px;overflow-x:auto;padding:24px 0 0;margin:0 -16px;padding-left:16px">` +
    ["All", "China 中国", "Japan 日本", "Korea 한국", "Italy", "France"].map((c, i) => `<a href="#" style="flex:none;padding:8px 14px;border-radius:999px;font-size:15px;${i === 0 ? `background:${C.ink};color:${C.paper}` : `border:1px solid ${C.line};color:${C.ink}`}">${c}</a>`).join("") +
    `</nav>` +
    `<section style="padding:28px 0 4px"><div style="display:flex;align-items:baseline;gap:10px;margin-bottom:12px"><h2 style="margin:0;font-family:Fraunces,serif;font-weight:600;font-size:24px">Korea</h2><span style="color:${C.muted}">한국</span><a href="#" style="margin-left:auto;font-weight:600;font-size:15px">All 10 →</a></div>` +
    `<div style="display:flex;gap:14px;flex-wrap:wrap">${dishes[2].items.map((x) => card(x, true)).join("")}</div></section>` +
    `</main>` + footer;
  writeFileSync(`${OUT}/PhoneHome2.dc.html`, head("Home (v2, phone)", 390, 1900) + body + foot(390, 1900));
}
{
  const list = branchListHtml(tiramisu, { hrefFor: () => "#", twistHref: () => "#" });
  const body = header(true) +
    `<main style="padding:0 12px 40px">` +
    `<p style="margin:16px 4px 0;font-size:14px;color:${C.muted}"><a href="#">Dishes</a> › <a href="#">Italy</a></p>` +
    `<section style="padding:8px 4px 20px;display:flex;flex-direction:column;gap:8px">${eyebrow("Dessert · Italy")}<h1 style="margin:0;font-family:Fraunces,serif;font-weight:600;font-size:42px;line-height:1">Tiramisu</h1><p style="margin:0;font-size:16px;color:#4A3D33">Coffee-soaked ladyfingers layered with mascarpone cream.</p><p style="margin:0;font-size:14px;color:${C.muted}">5 versions · 0 cooks so far</p>` +
    `<a href="#" class="btn btn-primary" style="margin-top:6px">${TWIST_ICON}Add your own twist</a></section>` +
    `<h2 style="margin:0 4px 6px;font-family:Fraunces,serif;font-weight:600;font-size:22px">Branches</h2>` +
    `<div class="phone-list">${list}</div>` +
    `<p style="margin:12px 4px 0;font-size:14px;color:${C.muted}">Tap a version to open it. The ring fills as people cook it.</p>` +
    `</main>` + footer;
  // force the phone layout of the list inside the 390px board
  writeFileSync(`${OUT}/PhoneDish2.dc.html`, (head("Tiramisu (v2, phone)", 390, 1150) + body + foot(390, 1150)).replace("</style>", ".phone-list .tdl-twist{padding:0}.phone-list .tdl-twist-label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}</style>"));
}
console.log("v2 boards written");
writeFileSync("/home/user/v2shots/logo.html", `<!doctype html><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&display=block" rel="stylesheet"><body style="margin:0;background:${C.paper}"><div id="shot" style="display:inline-flex;gap:28px;align-items:center;padding:20px">${LOGO_MARK(16)}${LOGO_MARK(24)}${LOGO_MARK(48)}<span style="display:flex;align-items:center;gap:8px">${LOGO_MARK(28)}<span style="font-family:Fraunces,serif;font-size:24px;font-weight:600">TwistDish</span></span><span style="display:flex;align-items:center;gap:6px;font-family:system-ui;font-size:14px">${LOGO_MARK(16)} TwistDish · tab</span></div></body>`);
