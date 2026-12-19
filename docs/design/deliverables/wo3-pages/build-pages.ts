/* WO-3 page mockups. Run: node /home/user/wo3/build-pages.ts  → /home/user/wo3/out/wo3-pages/*.html */
import { writeFileSync, readFileSync } from "node:fs";
import { renderLitBranches, renderSprig, layoutLitBranches, LIT, type TreeVersion } from "/home/user/wo3/wo1b/lit-branches.ts";

const OUT = "/home/user/wo3/out/wo3-pages";
const BRAND = "/mnt/project-files/design/deliverables/wo2-brand/";

// ------------------------------------------------------------------ brand assets (inline, metadata stripped)
const clean = (s: string) => s.replace(/<metadata>[\s\S]*?<\/metadata>/g, "").replace(/\s*xmlns:c2pa="[^"]*"/g, "");
const svgFile = (p: string) => clean(readFileSync(BRAND + p, "utf8"));
const lockup = (surface: "day" | "night", h = 30, idp = "") => {
  let s = svgFile(`lockup-${surface}.svg`);
  if (idp) s = s.replace(/id="([^"]+)"/g, `id="${idp}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${idp}$1)`);
  return s.replace("<svg ", `<svg height="${h}" width="${Math.round((h * 618) / 140)}" `);
};
const ICON: Record<string, string> = {};
for (const n of ["clock", "compare", "cook", "light", "list", "map", "search", "tag", "twist"])
  ICON[n] = svgFile(`icons/${n}.svg`).replace("<svg ", `<svg aria-hidden="true" class="ic" `);
const icon = (n: string, size = 20) => ICON[n].replace('width="24" height="24"', `width="${size}" height="${size}"`);
const ARROW = `<span aria-hidden="true">→</span>`;

// ------------------------------------------------------------------ data
type V = TreeVersion & { note: string; author: string; key: string };
const T = "2ef42520-dc4c-433a-9e2d-5b526e1388e4";
const R = "2de4f60f-789d-4284-b982-8472b073ca6b";
const AF = "c492652e-41f3-46ce-a2e7-41547490c183";
const EG = "4a85aeff-bb53-4d23-93b2-a50eed142906";
const MA = "abab96d0-b3dd-44f3-acb5-b77b1e610e6e";
// DEMO ("lit") data set: cooks and ratings are invented to show the lit state; titles, notes and tree are real.
const demoTags = (cs: string[], notes: string[]) => cs.map((c, i) => ({ color: c, label: notes[i] }));
const DEMO: V[] = [
  { key: "classic", id: T, parentId: null, title: "Classic tiramisu with Marsala", cooks: 7, score: 4.6, author: "Alan", note: "the original",
    tags: demoTags(["terracotta", "butter", "sky", "rose", "herb", "terracotta", "butter"], ["Sunday lunch for six.", "Soaked a touch too long; still lovely.", "Savoiardi from the corner shop.", "Better made the night before.", "Halved it for two.", "Grandma approved.", "Orange zest in the cream."]) },
  { key: "rum", id: R, parentId: T, title: "Rum tiramisu, a bit less sweet", cooks: 3, score: 4.7, author: "Mei", note: "dark rum, 20% less sugar",
    tags: demoTags(["rose", "herb", "sky"], ["Dark rum, perfect.", "Less sugar is right.", "Birthday cake."]) },
  { key: "nobooze", id: AF, parentId: T, title: "Alcohol-free tiramisu", cooks: 2, author: "Sam", note: "no Marsala",
    tags: demoTags(["butter", "terracotta"], ["Kids loved it.", "Extra espresso."]) },
  { key: "eggless", id: EG, parentId: AF, title: "Eggless tiramisu with whipped cream", cooks: 1, author: "Priya", note: "whipped cream instead of eggs",
    tags: demoTags(["sky"], ["Light and quick."]) },
  { key: "matcha", id: MA, parentId: EG, title: "Matcha tiramisu", cooks: 0, author: "Lee", note: "matcha instead of coffee" },
];
// HONEST data set: today on the live site (v2 mockups): 5 versions, all by Alan, nobody has cooked yet.
const HONEST: V[] = DEMO.map((v) => ({ ...v, cooks: 0, score: null, tags: [], author: "Alan" }));
const RANK_AT = 3;

// ------------------------------------------------------------------ helpers
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const n1 = (v: number) => (Math.round(v * 10) / 10).toString();
const PAPER = LIT.paper;
const TINT = LIT.paperTint;
function mix(hex: string, to: string, f: number) {
  const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - f) + ((b >> s) & 255) * f);
  return "#" + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1).toUpperCase();
}
/** One origami crane (same geometry as the renderer), hung at (x,y) on a thread of `thread` px. */
function crane(x: number, y: number, size: number, color: string, thread: number, flip = 1, threadColor = "var(--td-thread)") {
  const c = PAPER[color] ?? color;
  const cy = y + thread;
  const P = (u: number, v: number) => `${n1(x + flip * u * size)} ${n1(cy + v * size)}`;
  return `<path d="M${n1(x)} ${n1(y)}V${n1(cy + 0.03 * size)}" stroke="${threadColor}" stroke-width=".75" stroke-linecap="round" fill="none"/>` +
    `<path d="M${P(-0.18, 0.02)}L${P(-0.55, -0.62)}L${P(0.2, 0.02)}Z" fill="${TINT[c] ?? mix(c, "#FFFFFF", 0.26)}"/>` +
    `<path d="M${P(-0.7, -0.3)}L${P(-0.12, 0.02)}L${P(0.16, 0.02)}L${P(0.72, -0.34)}L${P(0.12, 0.3)}L${P(-0.14, 0.3)}Z" fill="${mix(c, "#000000", 0.16)}"/>`;
}
const craneIcon = (color: string, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" class="crane-ic">${crane(12, 13.5, 20, color, 0, 1, "transparent")}</svg>`;

/** Node: unlit bead or lit bulb. Glow uses the surface's radii. */
function nodeSvg(cooks: number, top: boolean, surface: "day" | "night", box = 72, extra = "") {
  const c = box / 2;
  if (!cooks)
    return `<svg class="node" width="${box}" height="${box}" viewBox="0 0 ${box} ${box}" aria-hidden="true" ${extra}><circle cx="${c}" cy="${c}" r="3.5" fill="var(--td-bead-fill)" stroke="var(--td-bead-ring)" stroke-width="1.5"/></svg>`;
  const night = surface === "night";
  const g = night ? (top ? LIT.glowNightTop : LIT.glowNight[Math.min(3, cooks)]) : top ? LIT.glowTop : LIT.glow[Math.min(3, cooks)];
  const haloR = 4 + g * (night ? 1 : 0.72);
  const id = `h${surface}`;
  return `<svg class="node lit" width="${box}" height="${box}" viewBox="0 0 ${box} ${box}" aria-hidden="true" ${extra}>` +
    (night ? `<circle cx="${c}" cy="${c}" r="${n1(4 + g * 2)}" fill="url(#${id}-b2)"/>` : "") +
    `<circle cx="${c}" cy="${c}" r="${n1(haloR)}" fill="url(#${id}-halo)"/>` +
    (night
      ? `<circle cx="${c}" cy="${c}" r="6.2" fill="${LIT.light.bulb}" opacity=".9" filter="url(#${id}-blur)"/><circle cx="${c}" cy="${c}" r="4" fill="${LIT.light.bulb}"/><circle cx="${c}" cy="${c}" r="1.7" fill="${LIT.light.core}"/>`
      : `<circle cx="${c}" cy="${c}" r="4.6" fill="${LIT.light.bulb}" opacity=".55" filter="url(#${id}-blur)"/><circle cx="${c}" cy="${c}" r="4" fill="${LIT.light.bulb}" stroke="${LIT.light.halo}" stroke-width="1"/>`) +
    `</svg>`;
}
/** Shared gradient defs for list nodes (one per page). */
const NODE_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<radialGradient id="hday-halo"><stop offset="0" stop-color="#F2B84B" stop-opacity=".55"/><stop offset=".3" stop-color="#F2B84B" stop-opacity=".4"/><stop offset=".6" stop-color="#F2B84B" stop-opacity=".16"/><stop offset=".84" stop-color="#F2B84B" stop-opacity=".06"/><stop offset="1" stop-color="#F2B84B" stop-opacity="0"/></radialGradient>
<radialGradient id="hnight-halo"><stop offset="0" stop-color="#F2B84B" stop-opacity=".55"/><stop offset=".3" stop-color="#F2B84B" stop-opacity=".46"/><stop offset=".6" stop-color="#F2B84B" stop-opacity=".2"/><stop offset=".84" stop-color="#F2B84B" stop-opacity=".06"/><stop offset="1" stop-color="#F2B84B" stop-opacity="0"/></radialGradient>
<radialGradient id="hnight-b2"><stop offset="0" stop-color="#F2B84B" stop-opacity=".12"/><stop offset=".45" stop-color="#F2B84B" stop-opacity=".066"/><stop offset="1" stop-color="#F2B84B" stop-opacity="0"/></radialGradient>
<filter id="hday-blur" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="1.4"/></filter>
<filter id="hnight-blur" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.6"/></filter>
</defs></svg>`;

function meta(v: V, opts: { author?: boolean; note?: boolean } = {}) {
  const st = v.cooks >= RANK_AT ? `<span class="rank">★ ${v.score!.toFixed(1)}</span> · ${v.cooks} cooks` : v.cooks > 0 ? `${v.cooks} cook${v.cooks > 1 ? "s" : ""} · needs ${RANK_AT - v.cooks} more` : `New · needs ${RANK_AT} cooks`;
  return [st, opts.author !== false ? `by ${v.author}` : "", opts.note !== false ? `<span class="what">${esc(v.note)}</span>` : ""].filter(Boolean).join(" · ");
}

/** Cranes at the row end: a short hairline twig with up to 3 cranes hanging, then "+n". */
function rowCranes(v: V, surface: "day" | "night", size = 11) {
  if (!v.cooks) return `<span class="cranes empty" aria-hidden="true" style="width:${10 + (size + 5) * 3 + 22}px"></span>`;
  const n = Math.min(3, v.cooks);
  const gap = size + 5;
  const w = 10 + gap * 3 + 22;
  const lens = [7, 12, 9];
  const cols = (v.tags ?? []).map((t) => t.color!) as string[];
  const tw = 10 + gap * (n - 1) + 8; // the twig is as long as its cranes need
  let s = `<path d="M2 3.5C${n1(tw * 0.35)} 2 ${n1(tw * 0.65)} 5 ${tw} 3.5" stroke="var(--td-branch)" stroke-width="1" fill="none" stroke-linecap="round"/>`;
  for (let i = 0; i < n; i++) {
    const x = 9 + i * gap;
    const y = 3.5 + Math.sin((x / tw) * Math.PI) * 0.6;
    s += crane(x, y, size, cols[i] ?? "terracotta", lens[i % 3], i % 2 ? -1 : 1);
  }
  const more = v.cooks - n;
  if (more > 0) s += `<text x="${n1(tw + 5)}" y="${n1(size + 8)}" class="more">+${more}</text>`;
  return `<span class="cranes" title="${v.cooks} cook${v.cooks > 1 ? "s" : ""}"><svg width="${w}" height="34" viewBox="0 0 ${w} 34" aria-hidden="true">${s}</svg></span>`;
}

// ------------------------------------------------------------------ branch list (the primary structure)
type Row = { v: V; depth: number; last: boolean; anc: V[]; ancLast: boolean[]; hasKids: boolean };
function orderRows(vs: V[]): Row[] {
  const kids = (id: string | null) =>
    vs.filter((v) => v.parentId === id).sort((a, b) => {
      const ra = a.cooks >= RANK_AT ? 1 : 0, rb = b.cooks >= RANK_AT ? 1 : 0;
      return rb - ra || (rb && ra ? (b.score ?? 0) - (a.score ?? 0) : 0) || vs.indexOf(a) - vs.indexOf(b);
    });
  const rows: Row[] = [];
  const walk = (v: V, depth: number, last: boolean, anc: V[], ancLast: boolean[]) => {
    const k = kids(v.id);
    rows.push({ v, depth, last, anc, ancLast, hasKids: k.length > 0 });
    k.forEach((c, i) => walk(c, depth + 1, i === k.length - 1, [...anc, v], [...ancLast, last]));
  };
  kids(null).forEach((r, i, a) => walk(r, 0, i === a.length - 1, [], []));
  return rows;
}
const IND = 22; // indent per level
const X0 = 20; // node centre x at depth 0
const NY = 25; // node centre y (middle of the title line)

const qCurve = (x: number, on: boolean, extra = "") =>
  `<svg class="ln qs${on ? " on" : ""}" style="left:${x - 1}px;top:${NY - 12}px" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M1 0A12 12 0 0 0 13 12" fill="none"${extra}/></svg>`;
function lines(row: Row, rows: Row[], hl: string | null) {
  // path of the highlighted version (for hover state): ids from root to it
  const hlRow = hl ? rows.find((r) => r.v.id === hl) : null;
  const onPath = new Set(hlRow ? [...hlRow.anc.map((a) => a.id), hlRow.v.id] : []);
  const idx = rows.indexOf(row);
  const hlIdx = hlRow ? rows.indexOf(hlRow) : -1;
  const out: string[] = [];
  const seg = (cls: string, style: string, on: boolean) => out.push(`<span class="ln ${cls}${on ? " on" : ""}" style="${style}"></span>`);
  // pass-through stems of ancestors whose later children come after this row
  for (let k = 0; k < row.depth - 1; k++) {
    const child = row.anc[k + 1]; // ancestor at depth k+1 (a child of anc[k])
    if (row.ancLast[k + 1]) continue;
    const parent = row.anc[k];
    const on = onPath.has(parent.id) && hlIdx > idx && !onPath.has(child.id);
    seg("v", `left:${X0 + IND * k}px;top:0;bottom:0`, on);
  }
  if (row.depth > 0) {
    const k = row.depth - 1;
    const parent = row.anc[k];
    const meOn = onPath.has(row.v.id);
    const laterOn = onPath.has(parent.id) && hlIdx > idx && !meOn;
    const x = X0 + IND * k;
    seg("v", `left:${x}px;top:0;height:${NY - 12}px`, meOn || laterOn);
    out.push(qCurve(x, meOn));
    seg("h", `left:${x + 12}px;top:${NY}px;width:${IND - 12 - 4}px`, meOn);
    if (!row.last) seg("v", `left:${x}px;top:${NY - 12}px;bottom:0`, laterOn);
  }
  if (row.hasKids) {
    const on = onPath.has(row.v.id) && hlRow !== row;
    seg("v", `left:${X0 + IND * row.depth}px;top:${NY + 5}px;bottom:0`, on);
  }
  return out.join("");
}

type ListOpts = { surface: "day" | "night"; hover?: string | null; phone?: boolean; showCranes?: boolean; selected?: string | null; compact?: boolean; rows?: Row[]; twist?: boolean; rowClass?: Record<string, string>; metaOverride?: Record<string, string> };
function branchList(vs: V[], o: ListOpts) {
  const rows = o.rows ?? orderRows(vs);
  const topId = [...vs].filter((v) => v.cooks >= RANK_AT).sort((a, b) => (b.score ?? 0) - (a.score ?? 0))[0]?.id;
  return `<ol class="bl${o.phone ? " phone" : ""}${o.compact ? " compact" : ""}" aria-label="Versions, as a family tree">` +
    rows.map((r) => {
      const v = r.v;
      const st = (v.id === o.hover ? " hover" : v.id === o.selected ? " selected" : "") + (o.rowClass?.[v.id] ? " " + o.rowClass[v.id] : "");
      const pad = X0 + IND * r.depth + 18;
      const node = nodeSvg(v.cooks, v.id === topId, o.surface, 72, `style="left:${X0 + IND * r.depth - 36}px;top:${NY - 36}px"`);
      const twist = o.twist === false ? "" : o.phone
        ? `<a class="twist icon" href="#" aria-label="Twist ${esc(v.title)}">${icon("twist", 20)}</a>`
        : `<a class="twist" href="#" aria-label="Twist ${esc(v.title)}">${icon("twist", 18)}<span>Twist</span></a>`;
      return `<li class="row${st}" style="padding-left:${pad}px">` + lines(r, rows, o.hover ?? o.selected ?? null) + node +
        `<a class="main" href="#"><span class="t">${esc(v.title)}</span><span class="m">${o.metaOverride?.[v.id] ?? ""}${o.metaOverride?.[v.id] ? "" : o.compact ? (v.id === o.selected ? "You're here · " : "") + meta(v, { note: !o.compact || v.id !== o.selected, author: false }) : meta(v, { author: !o.phone })}</span>${o.phone && o.showCranes !== false && v.cooks ? rowCranes(v, o.surface, 11) : ""}</a>` +
        (o.showCranes === false || o.phone ? "" : rowCranes(v, o.surface, 11)) + twist + `</li>`;
    }).join("") + `</ol>`;
}

const BL_CSS = `
.bl{list-style:none;margin:0;padding:0;position:relative}
.bl .row{position:relative;display:flex;align-items:flex-start;gap:16px;min-height:64px;padding:14px 8px 12px 0;border-radius:var(--td-radius-md)}
.bl .row.hover{background:var(--td-row-hover)}
.bl .row.selected{background:var(--td-selected)}
.bl .ln{position:absolute;display:block;pointer-events:none}
.bl .ln.v{width:0;border-left:1.5px solid var(--td-branch);margin-left:-.75px}
.bl .ln.h{height:0;border-top:1.5px solid var(--td-branch);margin-top:-.75px}
.bl .ln.q{width:12px;height:12px;border-left:1.5px solid var(--td-branch);border-bottom:1.5px solid var(--td-branch);border-bottom-left-radius:12px;margin-left:-.75px;margin-top:.75px}
.bl .ln.on{border-color:var(--td-action)!important;border-width:2px!important}
.bl .ln.qs{overflow:visible}.bl .ln.qs path{stroke:var(--td-branch);stroke-width:1.5}.bl .ln.qs.on path{stroke:var(--td-action);stroke-width:2}
.bl .node{position:absolute;pointer-events:none;overflow:visible}
.bl .main{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;color:var(--td-text);text-decoration:none}
.bl .t{font:600 16px/22px var(--td-font-sans)}
.bl .m{font:400 14px/20px var(--td-font-sans);color:var(--td-text-muted)}
.bl .m .rank{color:var(--td-text);font-weight:600}
.bl .cranes{flex:none;display:inline-flex;padding-top:6px}
.bl .cranes .more{font:400 13px var(--td-font-sans);fill:var(--td-text-muted)}
.bl .cranes.empty{width:83px}
.bl .twist{flex:none;display:inline-flex;align-items:center;gap:6px;height:44px;margin-top:-8px;padding:0 12px;border-radius:999px;color:var(--td-text-muted);font:600 14px var(--td-font-sans)}
.bl .row.hover .twist{color:var(--td-action);background:var(--td-surface)}
.bl .twist.icon{width:44px;padding:0;justify-content:center}
.bl.compact .row{min-height:56px;padding-top:12px;padding-bottom:10px}
.bl.compact .t{font-size:15px}
.bl.phone .row{gap:6px;padding-right:0}
.bl.phone .t{font-size:16px}
.bl.phone .m{font-size:13px;line-height:18px}
.bl.phone .main .cranes{padding-top:6px;margin-bottom:-10px;align-self:flex-start} /* phone: cranes hang under the meta line so titles keep the full width */
`;

// ------------------------------------------------------------------ page shell
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Source+Sans+3:ital,wght@0,400;0,600;1,400&display=swap" rel="stylesheet">`;
const BASE_CSS = `
*{box-sizing:border-box}
html,body{margin:0}
body{background:var(--td-bg);color:var(--td-text);font:400 var(--td-text-body)/var(--td-lh-body) var(--td-font-sans);-webkit-font-smoothing:antialiased}
a{color:var(--td-link);text-decoration:none}
h1,h2,h3{margin:0;font-family:var(--td-font-serif);font-weight:600;letter-spacing:var(--td-tracking-display)}
p{margin:0}
.wrap{max-width:calc(var(--td-page-max) + 2 * var(--td-page-gutter));margin:0 auto;padding:0 var(--td-page-gutter)}
.kicker{font:600 var(--td-text-caps)/1.4 var(--td-font-sans);letter-spacing:var(--td-tracking-caps);text-transform:uppercase;color:var(--td-text-muted)}
.muted{color:var(--td-text-muted)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:var(--td-target);padding:0 22px;border-radius:var(--td-radius-pill);font:600 var(--td-text-ui)/1 var(--td-font-sans);white-space:nowrap;border:0}
.btn-primary{background:var(--td-action);color:var(--td-on-action)}
.btn-quiet{background:var(--td-surface);color:var(--td-text);box-shadow:inset 0 0 0 1px var(--td-hairline)}
.btn .ic{flex:none}
.ic{display:inline-block;vertical-align:middle}
.site-h{border-bottom:1px solid var(--td-hairline)}
.site-h .in{display:flex;align-items:center;gap:40px;height:72px}
.site-h nav{display:flex;gap:28px;flex:1}
.site-h nav a{color:var(--td-text);font:400 15px var(--td-font-sans)}
.site-h nav a.cur{font-weight:600}
.site-h .tools{display:flex;align-items:center;gap:12px}
.icon-btn{width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;color:var(--td-text);border-radius:999px}
.site-h .signin{color:var(--td-text);font:600 15px var(--td-font-sans);padding:0 8px}
.site-f{border-top:1px solid var(--td-hairline);margin-top:96px}
.site-f .in{display:flex;align-items:center;gap:24px;padding-top:28px;padding-bottom:28px;font-size:14px;color:var(--td-text-muted)}
.site-f .in span{flex:1}
.site-f a{color:var(--td-text-muted)}
.crumbs{font-size:14px;color:var(--td-text-muted);display:flex;gap:8px;align-items:center}
.seg{display:inline-flex;padding:3px;border-radius:999px;background:var(--td-surface-sunk);box-shadow:inset 0 0 0 1px var(--td-hairline)}
.seg button{display:inline-flex;align-items:center;gap:7px;border:0;background:transparent;font:600 14px var(--td-font-sans);color:var(--td-text-muted);height:38px;padding:0 16px;border-radius:999px}
.seg button[aria-selected=true]{background:var(--td-surface);color:var(--td-text);box-shadow:0 1px 2px rgb(0 0 0 / .12)}
.photo{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:var(--td-radius-lg);filter:saturate(.9) sepia(.06) contrast(.98) brightness(1.01)}
${BL_CSS}`;

function page(o: { title: string; surface?: "day" | "night"; body: string; css?: string; w: number }) {
  return `<!doctype html>
<html lang="en"${o.surface === "night" ? ' data-surface="night"' : ""}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title)}</title>${FONTS}
<link rel="stylesheet" href="../tokens/tokens.css">
<style>${BASE_CSS}${o.css ?? ""}</style></head>
<body data-shot-width="${o.w}">${NODE_DEFS}${o.body}</body></html>`;
}

const header = (surface: "day" | "night", cur = "") =>
  `<header class="site-h"><div class="wrap in">` +
  `<a href="#" aria-label="TwistDish home" style="display:flex">${lockup(surface, 30, "h" + surface)}</a>` +
  `<nav aria-label="Main">${["Dishes", "Challenges", "Cook from your kitchen"].map((n) => `<a href="#"${n === cur ? ' class="cur" aria-current="page"' : ""}>${n}</a>`).join("")}</nav>` +
  `<div class="tools"><a class="icon-btn" href="#" aria-label="Search">${icon("search", 20)}</a><a class="signin" href="#">Sign in</a><a class="btn btn-primary" href="#" style="height:40px;padding:0 18px">Sign up</a></div>` +
  `</div></header>`;
const footer = () =>
  `<footer class="site-f"><div class="wrap in">${lockup("day", 20, "f")}<span>Recipes are shared under CC BY-NC-SA 4.0. Every twist credits the version it grew from.</span><a href="#">Terms</a><a href="#">Privacy</a><a href="#">Feedback</a></div></footer>`;
const footerN = () =>
  `<footer class="site-f"><div class="wrap in">${lockup("night", 20, "fn")}<span>Recipes are shared under CC BY-NC-SA 4.0. Every twist credits the version it grew from.</span><a href="#">Terms</a><a href="#">Privacy</a><a href="#">Feedback</a></div></footer>`;

const legendLine = (surface: "day" | "night") =>
  `<p class="legend">` +
  `<span>${nodeSvg(0, false, surface, 20)}Not cooked yet</span>` +
  `<span>${nodeSvg(2, false, surface, 20)}Lit by cooks, brighter with each</span>` +
  `<span><svg width="16" height="20" viewBox="0 0 16 20" aria-hidden="true">${crane(8, 1, 12, "terracotta", 9)}</svg>One cook</span>` +
  `<span>${icon("twist", 16)}Twist: grow your own</span>` +
  `<span class="muted">Ranked by rating at 3 cooks</span></p>`;
const LEGEND_CSS = `.legend{display:flex;flex-wrap:wrap;gap:6px 22px;align-items:center;font-size:14px;color:var(--td-text-muted)}
.legend span{display:inline-flex;align-items:center;gap:6px}.legend .node{position:static;overflow:visible}.legend .ic{color:var(--td-text)}`;

// ------------------------------------------------------------------ dish card data (home)
const IT = [
  { n: "Spaghetti carbonara", min: 25, img: "spaghetti-carbonara" },
  { n: "Pizza Margherita", min: 40, img: "pizza-margherita" },
  { n: "Lasagne alla bolognese", min: 210, img: "lasagne-bolognese" },
];
const JP = [
  { n: "Karaage", l: "唐揚げ", min: 45, img: "karaage" },
  { n: "Gyoza", l: "餃子", min: 60, img: "gyoza" },
  { n: "Oyakodon", l: "親子丼", min: 20, img: "oyakodon" },
  { n: "Katsudon", l: "カツ丼", min: 40, img: "katsudon" },
];
const KR = [
  { n: "Bibimbap", l: "비빔밥", min: 50, img: "bibimbap" },
  { n: "Kimchi stew", l: "김치찌개", min: 35, img: "kimchi-jjigae" },
  { n: "Tteokbokki", l: "떡볶이", min: 25, img: "tteokbokki" },
  { n: "Japchae", l: "잡채", min: 45, img: "japchae" },
];
type Dish = { n: string; l?: string; min: number; img: string };
const dishCard = (d: Dish, phone = false) =>
  `<a class="dcard" href="#"><img class="photo" src="img/${d.img}.jpg" alt="${esc(d.n)}">` +
  `<span class="dn">${esc(d.n)}${d.l ? ` <span class="loc">${d.l}</span>` : ""}</span>` +
  `<span class="dm">1 version · ${icon("clock", 15)} ${d.min} min</span></a>`;
const tiramisuCard = (vs: V[], phone = false) => {
  const w = phone ? 171 : 282;
  const h = Math.round((w * 3) / 4);
  const art = renderLitBranches(vs, { surface: "night", width: w, height: h, labels: false, animate: false, id: phone ? "cardp" : "card", craneSize: 11, dish: "Tiramisu" });
  const cooks = vs.reduce((a, v) => a + v.cooks, 0);
  return `<a class="dcard" href="#"><span class="nightart" data-surface="night">${art}</span>` +
    `<span class="dn">Tiramisu</span>` +
    `<span class="dm">${vs.length} versions · ${cooks} cooks</span><span class="dsprig">${renderSprig(vs, { surface: "day", size: phone ? 36 : 44 })}</span></a>`;
};
const CARD_CSS = `
.dcard{display:flex;flex-direction:column;gap:2px;color:var(--td-text);min-width:0}
.dcard .photo,.dcard .nightart{margin-bottom:10px}
.dcard .nightart{display:block;aspect-ratio:4/3;border-radius:var(--td-radius-lg);background:var(--td-c-night);overflow:hidden}
.dcard .nightart svg{display:block;width:100%;height:100%}
.dcard .nightart .lb-more{display:none} /* thumbnail: counts live in the meta line, and +n would scale below 13px */
.dcard .dn{font:600 17px/1.3 var(--td-font-sans)}
.dcard .loc{font-weight:400;font-size:14px;color:var(--td-text-muted)}
.dcard .dm{display:inline-flex;align-items:center;gap:6px;font-size:14px;color:var(--td-text-muted)}
.dcard{position:relative}
.dcard .dsprig{position:absolute;right:0;bottom:-2px;line-height:0}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:28px 24px}
.chips{display:flex;gap:8px;flex-wrap:wrap}
.chip{display:inline-flex;align-items:center;height:40px;padding:0 16px;border-radius:999px;font:400 15px var(--td-font-sans);color:var(--td-text);box-shadow:inset 0 0 0 1px var(--td-hairline);background:var(--td-surface)}
.chip.on{background:var(--td-text);color:var(--td-bg);box-shadow:none;font-weight:600}
.chip .loc{color:var(--td-text-muted);margin-left:5px}
.chip.on .loc{color:inherit;opacity:.75}
.country{display:flex;align-items:baseline;gap:12px;margin:56px 0 18px}
.country h2{font-size:var(--td-text-h3)}
.country .all{margin-left:auto;font:600 15px var(--td-font-sans);display:inline-flex;align-items:center;gap:4px;height:44px;margin-top:-12px;margin-bottom:-12px}
`;

// ------------------------------------------------------------------ 1. HOME desktop 1440 (demo lit)
{
  const hero = renderLitBranches(DEMO, { surface: "night", width: 700, height: 640, labels: true, animate: false, id: "hero", dish: "Tiramisu", originLabel: "Italy · the original", twistOn: MA, craneSize: 15, hrefFor: (id) => "#" + id.slice(0, 6), twistHref: () => "#twist" });
  const css = CARD_CSS + `
.band{background:var(--td-bg);color:var(--td-text)}
.band .site-h{border-bottom-color:transparent}
.hero{display:grid;grid-template-columns:1fr 700px;gap:24px;align-items:center;padding-top:8px;padding-bottom:40px}
.hero h1{font-size:64px;line-height:1.0;letter-spacing:-.02em;margin-top:18px}
.hero .lede{font-size:20px;line-height:1.5;color:var(--td-text-muted);margin-top:20px;max-width:30ch}
.search{display:flex;align-items:center;gap:8px;margin-top:36px;max-width:500px;background:var(--td-surface);border-radius:999px;padding:6px 6px 6px 20px;box-shadow:inset 0 0 0 1px var(--td-hairline)}
.search input{flex:1;min-width:0;border:0;outline:0;background:transparent;font:400 16px var(--td-font-sans);color:var(--td-text);height:40px}
.search input::placeholder{color:var(--td-text-muted)}
.search .ic{color:var(--td-text-muted)}
.hero .links{display:flex;gap:24px;margin-top:20px;font:600 15px var(--td-font-sans)}
.stage{position:relative}
.stage .cap{position:absolute;left:8px;top:40px;display:flex;flex-direction:column;gap:2px}
.stage .cap b{font:600 22px var(--td-font-serif);color:var(--td-text);letter-spacing:-.01em}
.stage .cap a{font:600 15px var(--td-font-sans);display:inline-flex;align-items:center;gap:4px;height:36px}
.day{padding-top:48px}
`;
  const body =
    `<div class="band" data-surface="night">${header("night")}` +
    `<section class="wrap hero"><div>` +
    `<p class="kicker">Recipes that branch</p>` +
    `<h1>Every recipe<br>is a branch.</h1>` +
    `<p class="lede">Cook a version to light it up, or twist it into your own.</p>` +
    `<form class="search" role="search">${icon("search", 20)}<input aria-label="Search dishes, recipes, ingredients" placeholder="Search dishes, recipes, ingredients"><button class="btn btn-primary" type="submit">Search</button></form>` +
    `<p class="links"><a href="#">Cook from what's in your kitchen</a><a href="#">Missing a dish? Add it</a></p>` +
    `</div><div class="stage">${hero}<p class="cap"><span class="kicker">Most cooked this week</span><b>Tiramisu</b><a href="#">See all 5 branches ${ARROW}</a></p></div></section></div>` +
    `<main class="wrap day">` +
    `<nav class="chips" aria-label="Countries">${[["All dishes"], ["China", "中国"], ["Japan", "日本"], ["Korea", "한국"], ["Italy", "Italia"], ["France"], ["USA"]].map(([c, l], i) => `<a class="chip${i === 0 ? " on" : ""}" href="#"${i === 0 ? ' aria-current="true"' : ""}>${c}${l ? `<span class="loc">${l}</span>` : ""}</a>`).join("")}</nav>` +
    [["Italy", "Italia", [null, ...IT]], ["Japan", "日本", JP], ["Korea", "한국", KR]].map(([c, l, ds]) =>
      `<section><div class="country"><h2>${c}</h2><span class="muted">${l}</span><a class="all" href="#">All ${c === "Italy" ? 11 : 10} ${ARROW}</a></div><div class="grid">${(ds as (Dish | null)[]).map((d) => (d ? dishCard(d) : tiramisuCard(DEMO))).join("")}</div></section>`).join("") +
    `</main>` + footer();
  writeFileSync(`${OUT}/home-desktop-1440-demo-lit.html`, page({ title: "TwistDish · home (demo lit data)", body, css, w: 1440 }));
}

// ------------------------------------------------------------------ 2. DISH desktop (list / map / honest / night)
const DISH_CSS = LEGEND_CSS + `
.dish-top{display:grid;grid-template-columns:1fr auto;gap:40px;align-items:end;padding:28px 0 36px;border-bottom:1px solid var(--td-hairline)}
.dish-top h1{font-size:var(--td-text-display);line-height:1.02;margin-top:10px}
.dish-top h1 .alt{font:italic 400 28px var(--td-font-serif);color:var(--td-text-muted);letter-spacing:0;margin-left:10px}
.dish-top .desc{font-size:var(--td-text-lede);color:var(--td-text);margin-top:14px}
.dish-top .stats{font-size:15px;color:var(--td-text-muted);margin-top:8px}
.dish-top .actions{display:flex;gap:10px}
.bhead{display:flex;align-items:center;justify-content:space-between;padding:36px 0 14px}
.bhead h2{font-size:var(--td-text-h2)}
.cols{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:56px;align-items:start}
.listfoot{margin-top:18px;padding-top:16px;border-top:1px solid var(--td-hairline);display:flex;flex-direction:column;gap:10px}
.listfoot .order{font-size:14px;color:var(--td-text-muted)}
.peek{display:block;border-radius:var(--td-radius-xl);background:var(--td-c-night);color:var(--td-c-night-ink);overflow:hidden;box-shadow:inset 0 0 0 1px var(--td-c-night-line)}
.peek svg{display:block}
.peek .pc{display:flex;align-items:center;justify-content:space-between;padding:0 22px 20px}
.peek .pc b{font:600 15px var(--td-font-sans)}
.peek .pc span{font-size:14px;color:var(--td-c-night-muted)}
.peek .pc a{display:inline-flex;align-items:center;gap:4px;height:44px;font:600 14px var(--td-font-sans);color:var(--td-c-accent-night)}
.side h3{font:600 13px var(--td-font-sans);letter-spacing:.08em;text-transform:uppercase;color:var(--td-text-muted);margin:28px 0 10px}
.top-card{display:flex;gap:12px;align-items:flex-start;padding:16px;border-radius:var(--td-radius-md);background:var(--td-surface);box-shadow:inset 0 0 0 1px var(--td-hairline)}
.top-card .node{flex:none;margin:-22px -18px -22px -22px;overflow:visible}
.top-card b{display:block;font:600 15px/1.35 var(--td-font-sans)}
.top-card span{font-size:14px;color:var(--td-text-muted)}
.mappanel{border-radius:var(--td-radius-xl);background:var(--td-c-night);box-shadow:inset 0 0 0 1px var(--td-c-night-line);padding:20px;display:flex;justify-content:center;position:relative}
.mapwrap{position:relative;width:1140px;height:700px}

.pop{position:absolute;width:300px;display:flex;gap:12px;padding:14px 16px;border-radius:var(--td-radius-md);background:var(--td-c-night-raised);box-shadow:inset 0 0 0 1px var(--td-c-night-line),0 16px 40px -12px rgb(0 0 0 / .6);color:var(--td-c-night-ink);font-size:15px;line-height:1.45}
.pop .cr{flex:none;width:40px;height:40px;border-radius:999px;background:var(--td-c-night);display:flex;align-items:center;justify-content:center}
.pop .muted{color:var(--td-c-night-muted)}
.pop .stars{color:var(--td-c-night-ink);font-size:14px;letter-spacing:1px}.pop .stars .off{color:var(--td-c-night-line)}
.pin{position:absolute;height:0;border-top:1px dashed var(--td-c-night-muted);opacity:.7}
.mappanel .replay{position:absolute;left:24px;bottom:22px;height:44px;padding:0 18px;border-radius:999px;border:1px solid var(--td-c-night-line);background:transparent;color:var(--td-c-night-muted);font:600 14px var(--td-font-sans)}
.mappanel .zoom{position:absolute;right:24px;bottom:22px;display:flex;gap:8px}
.mappanel .zoom span{width:44px;height:44px;border-radius:999px;border:1px solid var(--td-c-night-line);display:inline-flex;align-items:center;justify-content:center;color:var(--td-c-night-ink);font:400 20px var(--td-font-sans)}
`;
const seg = (map: boolean) =>
  `<div class="seg" role="tablist" aria-label="Branches view"><button role="tab" aria-selected="${!map}">${icon("list", 18)}List</button><button role="tab" aria-selected="${map}">${icon("map", 18)}Map</button></div>`;
function dishTop(vs: V[], surface: "day" | "night") {
  const cooks = vs.reduce((a, v) => a + v.cooks, 0);
  const twists = vs.length - 1;
  const top = vs.filter((v) => v.cooks >= RANK_AT).sort((a, b) => (b.score ?? 0) - (a.score ?? 0))[0];
  return `<p class="crumbs" style="padding-top:28px"><a href="#">Dishes</a><span aria-hidden="true">›</span><a href="#">Italy</a></p>` +
    `<section class="dish-top"><div><p class="kicker">Dessert · Italy</p><h1>Tiramisu<span class="alt" lang="it">Tiramisù</span></h1>` +
    `<p class="desc">Coffee-soaked ladyfingers layered with mascarpone cream.</p>` +
    `<p class="stats">${vs.length} versions · ${twists} twists · ${cooks ? `${cooks} cooks` : "0 cooks so far"}${top ? ` · top rated: ${esc(top.title.split(",")[0])} ★ ${top.score!.toFixed(1)}` : ""}</p></div>` +
    `<div class="actions"><a class="btn btn-primary" href="#">${icon("twist", 18)}Add your own twist</a><a class="btn btn-quiet" href="#">${icon("compare", 18)}Compare</a></div></section>`;
}
function peek(vs: V[], surface: "day" | "night", id: string) {
  const art = renderLitBranches(vs, { surface: "night", width: 340, height: 300, labels: false, animate: false, id, craneSize: 11, dish: "Tiramisu" });
  const cooks = vs.reduce((a, v) => a + v.cooks, 0);
  return `<div class="peek" data-surface="night">${art}<div class="pc"><span><b>Branch map</b><br><span>${cooks ? `${vs.filter((v) => v.cooks).length} of ${vs.length} versions lit` : "Unlit: cook it to light it up"}</span></span><a href="#" class="openmap">Open map ${ARROW}</a></div></div>`;
}
function dishPage(vs: V[], o: { surface: "day" | "night"; map?: boolean; hover?: string | null; file: string; title: string }) {
  const s = o.surface;
  const cooks = vs.reduce((a, v) => a + v.cooks, 0);
  const top = vs.filter((v) => v.cooks >= RANK_AT).sort((a, b) => (b.score ?? 0) - (a.score ?? 0))[0];
  let content: string;
  if (o.map) {
    const mo = { surface: "night" as const, width: 1140, height: 700, labels: true, animate: false, id: "map", dish: "Tiramisu", originLabel: "Italy · the original", twistOn: MA, craneSize: 15, hrefFor: (id: string) => "#" + id.slice(0, 6), twistHref: () => "#twist" };
    const m = renderLitBranches(vs, { ...mo, highlightId: R });
    const L = layoutLitBranches(vs, mo);
    const rb = L.bulbs.find((b) => b.id === R)!;
    const tg = L.tags.filter((t) => t.version === rb.key).sort((a, b) => b.y - a.y)[0];
    const px = tg.x, py = tg.y + tg.thread + tg.size * 0.35;
    const NOTES: Record<string, { who: string; r: number; when: string; note: string }> = {
      rose: { who: "Sam", r: 5, when: "2 days ago", note: "Dark rum, perfect. The less-sweet cream lets the coffee come through." },
      herb: { who: "Priya", r: 5, when: "Dec 9", note: "Less sugar is right. Made it in a 20 cm square dish." },
      sky: { who: "Jordan", r: 4, when: "Nov 28", note: "Birthday cake. Next time a splash more rum in the coffee." },
    };
    const ck = Object.keys(PAPER).find((k) => PAPER[k].toLowerCase() === tg.color.toLowerCase())!;
    const nt = NOTES[ck];
    const popL = 4, popW = 280;
    const pop = `<div class="pop" style="left:${popL}px;width:${popW}px;top:${n1(py - 48)}px" role="dialog" aria-label="Cook note"><span class="cr">${craneIcon(ck, 26)}</span><div><p><b>${nt.who}</b> <span class="muted">· ${nt.when}</span></p><p class="stars" aria-label="${nt.r} out of 5">${"★".repeat(nt.r)}<span class="off">${"★".repeat(5 - nt.r)}</span></p><p>${esc(nt.note)}</p></div></div>` +
      `<span class="pin" style="left:${popL + popW}px;top:${n1(py)}px;width:${n1(px - 12 - popL - popW)}px"></span>`;
    content = `<div class="mappanel" data-surface="night"><div class="mapwrap">${m}${pop}</div><button class="replay" type="button">Replay light-up</button><span class="zoom" aria-hidden="true"><span>−</span><span>+</span></span></div>` +
      `<div class="listfoot" style="border:0">${legendLine("day")}<p class="order">Shown: Rum tiramisu hovered (its line back to the original turns accent) and one of its cranes tapped, which opens that cook's note.</p></div>`;
  } else {
    content = `<div class="cols"><div>${branchList(vs, { surface: s, hover: o.hover ?? null })}` +
      `<div class="listfoot">${legendLine(s)}<p class="order">${top ? "Versions with 3 or more cooks lead their branch, best rated first. The rest follow in family order." : "No version has 3 cooks yet, so they're in family order. Cook one and your rating decides where it lands."}</p></div></div>` +
      `<aside class="side">${peek(vs, s, "peek-" + o.file)}` +
      (top
        ? `<h3>Top rated</h3><a class="top-card" href="#">${nodeSvg(top.cooks, true, s, 64)}<span><b>${esc(top.title)}</b><span>★ ${top.score!.toFixed(1)} · ${top.cooks} cooks · by ${top.author}</span></span></a>`
        : `<h3>Be the first</h3><div class="top-card">${nodeSvg(0, false, s, 64)}<span><b>Nobody has cooked this yet</b><span>Cook any version and log it: its bead lights up and your crane hangs on its branch.</span></span></div>`) +
      `</aside></div>`;
  }
  const body = header(s, "Dishes") + `<main class="wrap">${dishTop(vs, s)}<div class="bhead"><h2>Branches</h2>${seg(!!o.map)}</div>${content}</main>` + (s === "night" ? footerN() : footer());
  writeFileSync(`${OUT}/${o.file}.html`, page({ title: o.title, surface: s, body, css: DISH_CSS, w: 1440 }));
}
dishPage(DEMO, { surface: "day", file: "dish-desktop-list-demo-lit", title: "Tiramisu · list view (demo lit data)", hover: EG });
dishPage(DEMO, { surface: "day", map: true, file: "dish-desktop-map-demo-lit", title: "Tiramisu · map view (demo lit data)" });
dishPage(HONEST, { surface: "day", file: "dish-desktop-list-honest-0-cooks", title: "Tiramisu · list view (honest data: 0 cooks)" });
dishPage(DEMO, { surface: "night", file: "dish-desktop-night-demo-lit", title: "Tiramisu · dark mode (demo lit data)" });

// ------------------------------------------------------------------ 3. RECIPE desktop (Rum tiramisu, demo lit)
{
  const rum = DEMO[1];
  const classic = DEMO[0];
  const rows: Row[] = [
    { v: classic, depth: 0, last: true, anc: [], ancLast: [], hasKids: true },
    { v: rum, depth: 1, last: true, anc: [classic], ancLast: [true], hasKids: false },
  ];
  const strip = `<ol class="bl compact" aria-label="Where this version grows">` +
    branchList(DEMO, { surface: "day", rows, compact: true, selected: R, twist: false, showCranes: false }).replace(/^<ol[^>]*>/, "").replace(/<\/ol>$/, "") +
    `<li class="row ghostrow" style="padding-left:${X0 + IND * 2 + 18}px"><span class="ln v" style="left:${X0 + IND}px;top:-6px;height:${NY - 12 + 6}px;border-left-style:dashed;border-color:var(--td-action)"></span>` +
    qCurve(X0 + IND, false, ' style="stroke:var(--td-action);stroke-dasharray:2 3"') +
    `<span class="ln h" style="left:${X0 + IND + 12}px;top:${NY}px;width:${IND - 12 - 5}px;border-top-style:dashed;border-color:var(--td-action)"></span>` +
    `<svg class="node" width="72" height="72" viewBox="0 0 72 72" style="left:${X0 + IND * 2 - 36}px;top:${NY - 36}px" aria-hidden="true"><circle cx="36" cy="36" r="4.5" fill="var(--td-bg)" stroke="var(--td-action)" stroke-width="1.25" stroke-dasharray="2.2 2.2"/></svg>` +
    `<a class="main" href="#"><span class="t" style="color:var(--td-link)">No twists of this yet</span><span class="m">Change it and grow the first one ${ARROW}</span></a></li></ol>`;
  const ingredients: [string, string, string?][] = [["4", "eggs, separated"], ["80 g", "sugar", "was 100 g"], ["500 g", "mascarpone"], ["300 ml", "espresso, cooled"], ["60 ml", "dark rum", "was Marsala"], ["300 g", "ladyfingers"], ["2 tbsp", "cocoa powder"]];
  const steps = ["Whisk yolks with sugar until pale.", "Beat in mascarpone.", "Whip whites to soft peaks and fold in.", "Mix espresso with rum, dip ladyfingers quickly and layer.", "Layer cream and biscuits twice. Chill overnight. Dust with cocoa."];
  const changes = [["60 ml Marsala", "60 ml dark rum"], ["100 g sugar", "80 g sugar"], ["Chill at least 6 hours", "Chill overnight"]];
  const log = [
    { who: "Sam", c: "rose", r: 5, when: "2 days ago", note: "Dark rum, perfect. The less-sweet cream lets the coffee come through." },
    { who: "Priya", c: "herb", r: 5, when: "Dec 9", note: "Less sugar is right. Made it in a 20 cm square dish." },
    { who: "Jordan", c: "sky", r: 4, when: "Nov 28", note: "Birthday cake. Next time a splash more rum in the coffee." },
  ];
  const stars = (n: number) => `<span class="stars" aria-label="${n} out of 5">${"★".repeat(n)}<span class="off">${"★".repeat(5 - n)}</span></span>`;
  const css = `
.rtop{display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:72px;padding-top:20px;padding-bottom:48px;border-bottom:1px solid var(--td-hairline)}
.rtop h1{font-size:var(--td-text-h1);line-height:var(--td-lh-h1);margin-top:10px;max-width:18ch}
.rtop .sum{font-size:var(--td-text-lede);margin-top:14px}
.rtop .by{font-size:15px;color:var(--td-text-muted);margin-top:10px}
.status{display:flex;align-items:center;gap:6px;font-size:15px;margin:-18px 0 4px -22px}
.status .node{position:static;flex:none}
.status b{font-weight:600}
.acts{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.acts .wide{grid-column:1/-1}
.strip-h{font:600 13px var(--td-font-sans);letter-spacing:.08em;text-transform:uppercase;color:var(--td-text-muted);margin:30px 0 6px}
.ghostrow .t{font-weight:600}
.changed{margin-top:44px}
.changed h2{font-size:24px}
.changed h2 a{color:var(--td-text);text-decoration:underline;text-decoration-color:var(--td-hairline);text-decoration-thickness:2px;text-underline-offset:5px}
.cards3{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:18px}
.chg{background:var(--td-surface);border-radius:var(--td-radius-md);padding:14px 18px;box-shadow:inset 0 0 0 1px var(--td-hairline);display:flex;flex-direction:column;gap:2px}
.chg s{color:var(--td-text-muted);font-size:15px}
.chg b{font-size:17px}
.body2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:64px;padding-top:40px}
.body2 h2{font-size:var(--td-text-h2);margin-bottom:8px}
.ing,.steps,.cooklog{list-style:none;margin:0;padding:0}
.ing li{display:flex;gap:14px;padding:12px 0;border-top:1px solid var(--td-hairline)}
.ing .q{flex:0 0 72px;font-weight:600}
.ing .n{flex:1}
.ing .was{font-size:13px;font-weight:600;color:var(--td-changed);border:1px solid var(--td-hairline);border-radius:999px;padding:1px 9px;white-space:nowrap}
.steps li{display:flex;gap:16px;padding:13px 0;border-top:1px solid var(--td-hairline)}
.steps .k{flex:none;width:28px;height:28px;border-radius:999px;box-shadow:inset 0 0 0 1px var(--td-hairline);display:inline-flex;align-items:center;justify-content:center;font:600 14px var(--td-font-sans);margin-top:-1px}
.logsec{padding-top:56px}
.logsec .lh{display:flex;align-items:baseline;gap:14px;margin-bottom:8px}
.logsec .lh h2{font-size:var(--td-text-h2)}
.logsec .lh .muted{font-size:15px}
.logsec .lh .btn{margin-left:auto}
.cooklog li{display:grid;grid-template-columns:44px 1fr auto;gap:14px;padding:18px 0;border-top:1px solid var(--td-hairline);align-items:start}
.cooklog .cr{width:44px;height:44px;border-radius:999px;background:var(--td-surface-sunk);display:flex;align-items:center;justify-content:center}
.cooklog .who{font-weight:600}
.cooklog .when{color:var(--td-text-muted);font-size:14px}
.cooklog .note{margin-top:2px}
.stars{color:var(--td-text);letter-spacing:1px;font-size:15px}.stars .off{color:var(--td-hairline)}
`;
  const body = header("day", "Dishes") + `<main class="wrap">` +
    `<p class="crumbs" style="padding-top:28px"><a href="#">Dishes</a><span aria-hidden="true">›</span><a href="#">Italy</a><span aria-hidden="true">›</span><a href="#">Tiramisu</a></p>` +
    `<section class="rtop"><div><p class="kicker">A twist of Tiramisu</p><h1>${esc(rum.title)}</h1><p class="sum">Swaps Marsala for dark rum and trims the sugar.</p>` +
    `<p class="by">by <a href="#">Mei</a> · 30 min + chilling · serves 8 · <a href="#">CC BY-NC-SA 4.0</a></p>` +
    `<div class="changed"><h2>What changed from <a href="#">Classic with Marsala</a></h2><div class="cards3">${changes.map(([a, b]) => `<div class="chg"><s>${a}</s><b>${b}</b></div>`).join("")}</div></div></div>` +
    `<div><p class="status">${nodeSvg(3, true, "day", 56)}<span><b>Top rated</b> <span class="muted">· ★ 4.7 · 3 cooks</span></span></p>` +
    `<div class="acts"><a class="btn btn-primary" href="#">${icon("cook", 18)}Start cooking</a><a class="btn btn-quiet" href="#">I cooked it</a><a class="btn btn-quiet wide" href="#">${icon("twist", 18)}Twist this version</a></div>` +
    `<p class="strip-h">Where it grows</p>${strip}</div></section>` +
    `<div class="body2"><section><h2>Ingredients</h2><ul class="ing">${ingredients.map(([q, n, w]) => `<li><span class="q">${q}</span><span class="n">${n}</span>${w ? `<span class="was">${w}</span>` : ""}</li>`).join("")}</ul></section>` +
    `<section><h2>Steps</h2><ol class="steps">${steps.map((s, i) => `<li><span class="k">${i + 1}</span><span>${s}</span></li>`).join("")}</ol></section></div>` +
    `<section class="logsec"><div class="lh"><h2>Cook log</h2><span class="muted">3 cooks · each one is a crane on this branch</span><a class="btn btn-quiet" href="#">I cooked it</a></div><ul class="cooklog">` +
    log.map((l) => `<li><span class="cr">${craneIcon(l.c, 26)}</span><div><p><span class="who">${l.who}</span> <span class="when">· ${l.when}</span></p><p class="note">${esc(l.note)}</p></div>${stars(l.r)}</li>`).join("") +
    `</ul></section></main>` + footer();
  writeFileSync(`${OUT}/recipe-desktop-demo-lit.html`, page({ title: "Rum tiramisu (demo lit data)", body, css, w: 1440 }));
}

// ------------------------------------------------------------------ 4. PHONE 390: home, dish list, lit moment
const PHONE_CSS = `
.ph-h{display:flex;align-items:center;gap:4px;height:60px;padding:0 6px 0 16px;border-bottom:1px solid var(--td-hairline)}
.ph-h .sp{flex:1}
.ph main{padding:0 16px}
`;
const phHeader = (s: "day" | "night") =>
  `<header class="ph-h">${lockup(s, 26, "p" + s)}<span class="sp"></span><a class="icon-btn" href="#" aria-label="Search">${icon("search", 22)}</a><a class="icon-btn" href="#" aria-label="Menu"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></a></header>`;
{
  const css = PHONE_CSS + CARD_CSS + `
.band{background:var(--td-bg);color:var(--td-text);padding-bottom:28px}
.band .ph-h{border-bottom-color:transparent}
.band h1{font-size:40px;line-height:1.02;letter-spacing:-.02em;margin-top:12px}
.band .lede{font-size:17px;color:var(--td-text-muted);margin-top:12px}
.search{display:flex;align-items:center;gap:6px;margin-top:22px;background:var(--td-surface);border-radius:999px;padding:4px 4px 4px 16px;box-shadow:inset 0 0 0 1px var(--td-hairline)}
.search input{flex:1;min-width:0;border:0;outline:0;background:transparent;font:400 16px var(--td-font-sans);color:var(--td-text);height:44px}
.search input::placeholder{color:var(--td-text-muted)}
.search .ic{color:var(--td-text-muted)}
.feat{margin-top:28px;padding-top:20px;border-top:1px solid var(--td-hairline)}
.feat .fh{display:flex;align-items:baseline;justify-content:space-between}
.feat h2{font-size:26px;margin-top:2px}
.feat .see{display:flex;align-items:center;height:44px;font:600 15px var(--td-font-sans)}
.chips{flex-wrap:nowrap;overflow:hidden;margin:28px -16px 0;padding:0 16px}
.chip{flex:none;height:44px}
.country{margin:32px 0 14px}
.grid{grid-template-columns:1fr 1fr;gap:22px 14px}
.dcard .dn{font-size:16px}
.dcard .dm{font-size:13px}
.site-f{margin-top:56px}.site-f .in{flex-wrap:wrap;padding-top:24px;padding-bottom:24px}.site-f .in span{flex:1 1 100%}
`;
  const three = orderRows(DEMO).slice(0, 3);
  const body = `<div class="ph">` +
    `<div class="band" data-surface="night">${phHeader("night")}<main>` +
    `<p class="kicker" style="padding-top:28px">Recipes that branch</p><h1>Every recipe is a branch.</h1>` +
    `<p class="lede">Cook a version to light it up, or twist it into your own.</p>` +
    `<form class="search" role="search">${icon("search", 20)}<input aria-label="Search dishes" placeholder="Search dishes"><button class="btn btn-primary" style="padding:0 18px">Search</button></form>` +
    `<section class="feat"><div class="fh"><p class="kicker">Most cooked this week</p></div><h2>Tiramisu</h2>` +
    branchList(DEMO, { surface: "night", rows: three.map((r) => ({ ...r, last: r.v.id === AF ? true : r.last })), phone: true, twist: false }) +
    `<a class="see" href="#">See all 5 branches ${ARROW}</a></section></main></div>` +
    `<main><nav class="chips" aria-label="Countries">${[["All"], ["China", "中国"], ["Japan", "日本"], ["Korea", "한국"], ["Italy"], ["France"]].map(([c, l], i) => `<a class="chip${i === 0 ? " on" : ""}" href="#">${c}${l ? `<span class="loc">${l}</span>` : ""}</a>`).join("")}</nav>` +
    `<section><div class="country"><h2>Italy</h2><span class="muted">Italia</span><a class="all" href="#">All 11 ${ARROW}</a></div><div class="grid">${tiramisuCard(DEMO, true)}${dishCard(IT[0], true)}</div></section>` +
    `<section><div class="country"><h2>Korea</h2><span class="muted">한국</span><a class="all" href="#">All 10 ${ARROW}</a></div><div class="grid">${KR.map((d) => dishCard(d, true)).join("")}</div></section>` +
    `</main>${footer()}</div>`;
  writeFileSync(`${OUT}/phone-390-home-demo-lit.html`, page({ title: "Home · phone (demo lit data)", body, css, w: 390 }));
}
const PHDISH_CSS = PHONE_CSS + LEGEND_CSS + `
.ph-top{padding:18px 0 22px;border-bottom:1px solid var(--td-hairline)}
.ph-top h1{font-size:40px;line-height:1.02;margin-top:8px}
.ph-top .desc{font-size:17px;margin-top:10px}
.ph-top .stats{font-size:14px;color:var(--td-text-muted);margin-top:6px}
.ph-top .actions{display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:18px}
.bhead{display:flex;align-items:center;justify-content:space-between;padding:24px 0 8px}
.bhead h2{font-size:26px}
.seg button{height:44px;padding:0 14px}
.seg{padding:3px}
.legend{font-size:13px;gap:4px 14px;margin-top:14px;padding-top:14px;border-top:1px solid var(--td-hairline)}
.toast{position:absolute;left:16px;right:16px;bottom:24px;display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:16px;background:var(--td-c-ink);color:var(--td-c-night-ink);box-shadow:var(--td-shadow-pop);font-size:15px}
.toast b{font-weight:600}
.toast a{margin-left:auto;color:#F0B08F;font-weight:600;white-space:nowrap}
`;
function phoneDish(vs: V[], o: { file?: string; title?: string; hover?: string | null; extraRow?: string; toast?: string } = {}) {
  const cooks = vs.reduce((a, v) => a + v.cooks, 0);
  return `<div class="ph" style="position:relative;min-height:844px">${phHeader("day")}<main>` +
    `<p class="crumbs" style="padding-top:16px"><a href="#">Dishes</a><span aria-hidden="true">›</span><a href="#">Italy</a></p>` +
    `<section class="ph-top"><p class="kicker">Dessert · Italy</p><h1>Tiramisu</h1><p class="desc">Coffee-soaked ladyfingers layered with mascarpone cream.</p>` +
    `<p class="stats">${vs.length} versions · ${cooks} cooks</p>` +
    `<div class="actions"><a class="btn btn-primary" href="#">${icon("twist", 18)}Add your own twist</a><a class="btn btn-quiet" href="#" aria-label="Compare versions" style="width:44px;padding:0">${icon("compare", 20)}</a></div></section>` +
    `<div class="bhead"><h2>Branches</h2>${seg(false)}</div>` +
    branchList(vs, { surface: "day", phone: true, hover: o.hover ?? null }) +
    legendLine("day").replace('<span class="muted">Ranked by rating at 3 cooks</span>', "") +
    `</main>${o.toast ?? ""}</div>`;
}
{
  const body = phoneDish(DEMO) + footer().replace('class="site-f"', 'class="site-f" style="margin-top:40px"');
  writeFileSync(`${OUT}/phone-390-dish-list-demo-lit.html`, page({ title: "Tiramisu · phone list (demo lit data)", body, css: PHDISH_CSS + `.site-f .in{flex-wrap:wrap;padding-top:24px;padding-bottom:24px}.site-f .in span{flex:1 1 100%}`, w: 390 }));
}
// lit moment: three phone frames + timing note
{
  const before = DEMO; // Matcha 0 cooks
  const after = DEMO.map((v) => (v.id === MA ? { ...v, cooks: 1, tags: [{ color: "butter", label: "Your cook" }] } : v));
  const screen = (vs: V[], o: { rowClass?: Record<string, string>; metaOverride?: Record<string, string>; hover?: string | null; overlay?: string; cooks: number }) =>
    `<div class="ph scr">` +
    `<div class="sb"><b>9:41</b><svg width="26" height="12" viewBox="0 0 26 12" aria-hidden="true"><rect x=".5" y=".5" width="22" height="11" rx="3" fill="none" stroke="#2B211B" opacity=".5"/><rect x="2" y="2" width="17" height="8" rx="1.5" fill="#2B211B"/><rect x="23.5" y="4" width="1.5" height="4" rx=".75" fill="#2B211B" opacity=".5"/></svg></div>` +
    `<div class="navb"><a class="icon-btn" href="#" aria-label="Back"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a><b>Tiramisu</b><a class="icon-btn" href="#" aria-label="Map view">${icon("map", 22)}</a></div>` +
    `<div class="scroll"><main><p class="sub"><span class="kicker">Branches</span><span>5 versions · ${o.cooks} cooks</span></p>` +
    branchList(vs, { surface: "day", phone: true, hover: o.hover ?? null, rowClass: o.rowClass, metaOverride: o.metaOverride }) +
    legendLine("day").replace('<span class="muted">Ranked by rating at 3 cooks</span>', "") +
    `</main>${footer()}</div>${o.overlay ?? ""}</div>`;
  const sheet = `<div class="scrim" aria-hidden="true"></div><div class="sheet" role="dialog" aria-label="Log your cook"><span class="grab" aria-hidden="true"></span>` +
    `<p class="kicker">Log your cook</p><h3>Matcha tiramisu</h3>` +
    `<div class="fld"><span class="lbl" id="lr">Rating</span><p class="rate" role="group" aria-labelledby="lr">${[1, 2, 3, 4, 5].map((i) => `<button aria-label="${i} star${i > 1 ? "s" : ""}" aria-pressed="${i === 5}">★</button>`).join("")}</p></div>` +
    `<div class="fld"><span class="lbl" id="lc">Your crane</span><p class="pick" role="group" aria-labelledby="lc">${["terracotta", "herb", "butter", "sky", "rose"].map((c) => `<button aria-label="${c}" aria-pressed="${c === "butter"}" class="${c === "butter" ? "on" : ""}">${craneIcon(c, 26)}</button>`).join("")}</p></div>` +
    `<a class="btn btn-primary pressed" href="#">${icon("cook", 18)}Log it</a></div>`;
  const toast = `<div class="toast" role="status" aria-live="polite"><span>You lit <b>Matcha tiramisu</b>.<br><span style="color:#D9CEC0">2 more cooks will rank it.</span></span><a href="#">Undo</a></div>`;
  const f1 = screen(before, { hover: MA, overlay: sheet, cooks: 13 });
  const f2 = screen(after, { rowClass: { [MA]: "mid" }, metaOverride: { [MA]: "New · needs 3 cooks · matcha instead of coffee" }, cooks: 13 });
  const f3 = screen(after, { overlay: toast, cooks: 14 });
  const frame = (label: string, sub: string, inner: string) =>
    `<figure class="fr"><div class="screen">${inner}</div><figcaption><b>${label}</b><span>${sub}</span></figcaption></figure>`;
  const css = PHDISH_CSS + `
body{background:#EDE4D3}
.board{display:flex;gap:44px;padding:56px;align-items:flex-start}
.fr{margin:0;display:flex;flex-direction:column;gap:18px;width:390px;flex:none}
.screen{width:390px;height:844px;overflow:hidden;border-radius:48px;background:var(--td-bg);box-shadow:0 0 0 10px #2B211B,0 30px 60px -20px rgb(43 33 27 / .45);position:relative}
.scr{position:relative;height:844px}
.sb{display:flex;justify-content:space-between;align-items:center;height:48px;padding:6px 32px 0;font-size:15px}
.sb span{font-size:10px;letter-spacing:2px;color:var(--td-c-ink)}
.navb{display:flex;align-items:center;justify-content:space-between;height:52px;padding:0 6px;border-bottom:1px solid var(--td-hairline)}
.navb b{font:600 17px var(--td-font-sans)}
.scroll{position:absolute;left:0;right:0;top:100px;transform:translateY(-236px)}
.scr .sb,.scr .navb{position:relative;z-index:2;background:var(--td-bg)}
.scr .site-f{margin-top:36px}.scr .site-f .in{flex-wrap:wrap;padding-top:22px;padding-bottom:22px}.scr .site-f .in span{flex:1 1 100%}
.fld{display:flex;align-items:center;gap:8px}.fld .lbl{width:78px;flex:none;margin:0!important}
.sub{display:flex;justify-content:space-between;align-items:baseline;padding:18px 0 8px;font-size:14px;color:var(--td-text-muted)}
.legend{margin-top:10px}
figcaption{display:flex;flex-direction:column;gap:2px;padding:0 8px;font-size:15px;color:var(--td-c-muted)}
figcaption b{font:600 17px var(--td-font-sans);color:var(--td-c-ink)}
.scrim{position:absolute;z-index:3;inset:0;background:rgb(43 33 27 / .28)}
.sheet{position:absolute;z-index:3;left:0;right:0;bottom:0;background:var(--td-surface);border-radius:28px 28px 0 0;padding:8px 20px 30px;display:flex;flex-direction:column;gap:4px;box-shadow:0 -12px 40px -16px rgb(43 33 27 / .4)}
.sheet .grab{align-self:center;width:40px;height:5px;border-radius:9px;background:var(--td-hairline);margin-bottom:10px}
.sheet h3{font-size:24px;margin-bottom:4px}
.sheet .lbl{font:600 14px var(--td-font-sans);color:var(--td-text-muted);margin-top:8px}
.rate,.pick{display:flex;gap:4px}
.rate button{width:44px;height:44px;border:0;background:transparent;font-size:28px;color:var(--td-c-ink);padding:0}
.pick button{width:48px;height:48px;border-radius:999px;border:0;background:var(--td-surface-sunk);display:flex;align-items:center;justify-content:center;padding:0}
.pick button.on{box-shadow:0 0 0 2px var(--td-surface),0 0 0 4px var(--td-action)}
.sheet .btn{margin-top:12px;height:52px;font-size:17px}
.sheet .btn.pressed{background:var(--td-action-hover);transform:scale(.98)}
.toast{position:absolute;z-index:3;left:16px;right:16px;bottom:34px}
.notes{width:400px;flex:none;font-size:15px;color:var(--td-c-ink);display:flex;flex-direction:column;gap:14px}
.notes h1{font-size:34px;line-height:1.1}
.notes h2{font:600 13px var(--td-font-sans);letter-spacing:.08em;text-transform:uppercase;color:var(--td-c-muted);margin-top:10px}
.notes table{border-collapse:collapse;font-size:14px;line-height:1.45}
.notes td{padding:8px 0;border-top:1px solid #DCCFBA;vertical-align:top}
.notes td:first-child{width:92px;font-weight:600;font-variant-numeric:tabular-nums;padding-right:12px;white-space:nowrap}
.notes p{line-height:1.5}
.notes code{font:600 13px ui-monospace,Menlo,monospace;color:var(--td-text)}
/* mid-state (about 300 ms): bulb switching on (scale .8), crane half-way down its thread, row tint on */
.bl .row.mid{background:var(--td-row-hover)}
.bl .row.mid .node{opacity:.9;transform:scale(.82)}
.bl .row.mid .cranes svg{transform:translateY(-6px);opacity:.75}
`;
  const body = `<div class="board">` +
    frame("1 · Log it", "0 ms. The sheet sends the cook. Matcha is still an unlit bead; its line back to the original shows where the light will go.", f1) +
    frame("2 · The light comes on", "About 300 ms. The bead switches on as a bulb and your crane slides down its thread. The text has not changed yet.", f2) +
    frame("3 · Lit", "900 ms. The glow settles at the 1-cook step, the crane hangs and sways, the text and count update, and a toast confirms.", f3) +
    `<div class="notes"><p class="kicker" style="color:var(--td-c-muted)">Micro-interaction · log a cook · demo data</p><h1>The moment a version lights up</h1>` +
    `<p>Logging a cook is the one moment the site celebrates, and it does it with light, not confetti. Matcha tiramisu goes from 0 to 1 cook.</p>` +
    `<h2>Timing</h2><table>` +
    `<tr><td>0 ms</td><td>Log it pressed (120 ms press). Sheet slides away, 200 ms ease-out. The row gets the hover tint and its lineage turns accent.</td></tr>` +
    `<tr><td>0–240 ms</td><td>Bead to bulb: scale .35 to 1 and opacity 0 to 1, ease cubic-bezier(.2,.7,.2,1). <code>--td-dur-bulb-on</code></td></tr>` +
    `<tr><td>120–720 ms</td><td>The glow grows from 0 to its new step: 6 px on paper for 1 cook, 10 px on night. <code>--td-dur-glow-grow</code></td></tr>` +
    `<tr><td>200–680 ms</td><td>Your crane, in the paper colour you picked, fades in at the twig and slides 12 px down its thread. No bounce. <code>--td-dur-crane-drop</code></td></tr>` +
    `<tr><td>600 ms</td><td>The meta line cross-fades (120 ms) from “New · needs 3 cooks” to “1 cook · needs 2 more”, and the count goes 13 → 14.</td></tr>` +
    `<tr><td>680 ms on</td><td>The crane joins the ±2° sway, out of phase with its neighbours (6 s loop).</td></tr>` +
    `<tr><td>900 ms</td><td>The row tint fades (200 ms). The toast stays 4 s and offers Undo.</td></tr></table>` +
    `<h2>At the third cook</h2><p>Same sequence, then the bulb reaches full glow (14 px) and the row slides to its ranked place (300 ms, one reorder).</p>` +
    `<h2>Reduced motion</h2><p>One instant state change: lit bulb, hanging crane, new text, no sway. The toast is an aria-live region, so the result never depends on seeing the animation.</p></div></div>`;
  writeFileSync(`${OUT}/phone-390-lit-moment-demo.html`, page({ title: "Log a cook: the lit moment (demo data)", body, css, w: 1820 }));
}
console.log("pages written");
