/** Renders sample family trees for design review: npx tsx scripts/tree-preview.ts <outdir>, then screenshot the .html files. */
import { writeFileSync, mkdirSync } from "node:fs";
import { layoutFamilyTree, cleanTreeSvg, miniTreeSvg, type TreeVersion } from "../lib/tree/family-tree";

const out = process.argv[2] ?? "/tmp/tree-preview";
mkdirSync(out, { recursive: true });

function rand(seed: number) {
  let a = seed;
  return () => (a = (a * 1103515245 + 12345) % 2147483648) / 2147483648;
}

function fake(n: number, seed: number, cooksFn: (i: number) => number): TreeVersion[] {
  const r = rand(seed);
  const vs: TreeVersion[] = [{ id: `v${seed}-0`, parentId: null, title: "Original", cooks: cooksFn(0) }];
  for (let i = 1; i < n; i++) {
    // popular versions attract more twists
    const p = vs[Math.floor(Math.pow(r(), 1.6) * vs.length)];
    vs.push({ id: `v${seed}-${i}`, parentId: p.id, title: `Twist ${i}`, cooks: cooksFn(i), score: 3.4 + ((i * 5) % 16) / 10 });
  }
  return vs;
}

const FONTS =
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500&family=Fraunces:opsz,wght@9..144,600&family=Source+Sans+3:wght@400;600&display=block">';

function page(vs: TreeVersion[], name: string, label: string, o: { ghostOn?: string; compact?: boolean; width?: number; showGhost?: boolean; highlightId?: string } = {}) {
  const d = layoutFamilyTree(vs, { ghostOn: o.ghostOn });
  const svg = cleanTreeSvg(d, {
    highlightId: o.highlightId,
    dish: "Tiramisu",
    hrefFor: (id) => `/r/${id}`,
    twistHref: (id) => `/r/${id}/fork`,
    soilLabel: label,
    id: name,
    compact: o.compact,
    width: o.width,
    showGhost: o.showGhost,
  });
  writeFileSync(
    `${out}/${name}.html`,
    `<!doctype html><meta charset="utf-8">${FONTS}<body style="margin:0;background:#FBF6EC;width:${o.width ? o.width + "px" : "auto"}"><div style="padding:16px 0">${svg}</div></body>`,
  );
}

const T = "2ef42520-dc4c-433a-9e2d-5b526e1388e4";
const tiramisu: TreeVersion[] = [
  { id: T, parentId: null, title: "Classic tiramisu with Marsala", cooks: 0 },
  { id: "2de4f60f-789d-4284-b982-8472b073ca6b", parentId: T, title: "Rum tiramisu, a bit less sweet", cooks: 0 },
  { id: "c492652e-41f3-46ce-a2e7-41547490c183", parentId: T, title: "Alcohol-free tiramisu", cooks: 0 },
  { id: "4a85aeff-bb53-4d23-93b2-a50eed142906", parentId: "c492652e-41f3-46ce-a2e7-41547490c183", title: "Eggless tiramisu with whipped cream", cooks: 0 },
  { id: "abab96d0-b3dd-44f3-acb5-b77b1e610e6e", parentId: "4a85aeff-bb53-4d23-93b2-a50eed142906", title: "Matcha tiramisu", cooks: 0 },
];
const growing = tiramisu.map((v, i) => ({ ...v, cooks: [5, 1, 3, 0, 2][i], score: [4.6, null, 4.2, null, null][i] }));
page([{ id: "bibimbap-home", parentId: null, title: "Home bibimbap", cooks: 0 }], "t1-bibimbap", "Korea · the original");
page(tiramisu, "t5-tiramisu", "Italy · the original", { ghostOn: "2de4f60f-789d-4284-b982-8472b073ca6b", showGhost: true });
page(growing, "t5-tiramisu-growing", "Italy · the original");
page(growing, "t5-phone-390", "Italy · the original", { compact: true, width: 390 });
page(growing, "t5-highlight", "Italy · the original", { highlightId: "abab96d0-b3dd-44f3-acb5-b77b1e610e6e" });
page(fake(12, 5, (i) => [0, 1, 4, 0, 2, 3][i % 6]), "t12", "the original");
page(fake(25, 7, (i) => [0, 0, 1, 4, 0, 2][i % 6]), "t25", "the original");
page(fake(80, 11, (i) => [0, 0, 0, 1, 5][i % 5]), "t80", "the original");
const minis = [vs1(), tiramisu, growing, fake(12, 5, (i) => [0, 1, 4][i % 3]), fake(80, 11, (i) => [0, 0, 0, 1, 5][i % 5])].map((v) => miniTreeSvg(layoutFamilyTree(v), 48)).join("&nbsp;&nbsp;");
writeFileSync(`${out}/minis.html`, `<!doctype html><body style="margin:0;background:#FBF6EC"><div style="padding:16px;display:inline-block">${minis}</div></body>`);
function vs1(): TreeVersion[] { return [{ id: "x", parentId: null, title: "x", cooks: 0 }]; }
console.log("ok");

// branch list (default view on dish pages and phones)
import { branchListHtml, BRANCH_LIST_CSS } from "../lib/tree/family-tree";
function list(vs: TreeVersion[], name: string, width: number) {
  const body = branchListHtml(vs, { hrefFor: (id) => `/r/${id}`, twistHref: (id) => `/r/${id}/fork`, noteFor: () => (width > 500 ? "by Alan" : undefined) });
  writeFileSync(
    `${out}/${name}.html`,
    `<!doctype html><meta charset="utf-8">${FONTS}<style>${BRANCH_LIST_CSS}body{margin:0;background:#FBF6EC;font-family:"Source Sans 3",system-ui,sans-serif}</style>` +
      `<div id="shot" style="width:${width}px;box-sizing:border-box;padding:16px">${body}</div>`,
  );
}
const one: TreeVersion[] = [{ id: "b", parentId: null, title: "Home bibimbap", cooks: 0 }];
for (const [w, tag] of [[720, "desk"], [390, "phone"]] as const) {
  list(one, `list1-${tag}`, w);
  list(growing, `list5-${tag}`, w);
  list(fake(25, 7, (i) => [0, 0, 1, 4, 0, 2][i % 6]), `list25-${tag}`, w);
}
console.log("lists ok");
