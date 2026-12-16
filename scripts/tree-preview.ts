/** Renders sample family trees to SVG files for design review: npx tsx scripts/tree-preview.ts <outdir> */
import { writeFileSync, mkdirSync } from "node:fs";
import { layoutFamilyTree, treeArtSvg, escapeXml, stageLabel, type TreeVersion, type TreeDrawing } from "../lib/tree/family-tree";

const out = process.argv[2] ?? "/tmp/tree-preview";
mkdirSync(out, { recursive: true });

function rand(seed: number) { let a = seed; return () => ((a = (a * 1103515245 + 12345) % 2147483648) / 2147483648); }

function fake(n: number, seed: number, cooksFn?: (i: number) => number): TreeVersion[] {
  const r = rand(seed);
  const vs: TreeVersion[] = [{ id: `v${seed}-0`, parentId: null, title: "Original", cooks: cooksFn?.(0) ?? 0 }];
  for (let i = 1; i < n; i++) {
    // popular versions attract more twists
    const p = vs[Math.floor(Math.pow(r(), 1.6) * vs.length)];
    vs.push({ id: `v${seed}-${i}`, parentId: p.id, title: `Twist ${i}`, cooks: cooksFn?.(i) ?? 0 });
  }
  return vs;
}

function tags(d: TreeDrawing, max: number): string {
  // botanical-plate labels: tags sit outside the crown, joined to their tip by a fine leader line
  const tips = [...d.tips].sort((a, b) => b.size - a.size).slice(0, max).sort((a, b) => a.y - b.y);
  const xs = d.tips.map((t) => t.x);
  const minX = Math.min(...xs, d.ground.rootX - 60) - 30, maxX = Math.max(...xs, d.ground.rootX + 60) + 30;
  const lastY: Record<string, number> = { left: -1e9, right: -1e9 };
  return tips.map((t) => {
    const s = t.side === "left" ? -1 : 1;
    const label = t.title.length > 30 ? t.title.slice(0, 29) + "…" : t.title;
    const w = Math.max(label.length * 6.9, 92) + 24;
    const ty = Math.max(t.y, lastY[t.side] + 42);
    lastY[t.side] = ty;
    const rx = s > 0 ? maxX : minX - w;
    const ax = s > 0 ? rx : rx + w;
    return `<path d="M${t.x + s * 6} ${t.y}C${(t.x + ax) / 2} ${t.y} ${(t.x + ax) / 2} ${ty} ${ax} ${ty}" fill="none" stroke="#3B2A1E" stroke-width=".7" stroke-dasharray="1 2.5"/>` +
      `<circle cx="${t.x + s * 6}" cy="${t.y}" r="1.6" fill="#3B2A1E"/>` +
      `<g><rect x="${rx}" y="${ty - 15}" width="${w}" height="34" rx="6" fill="#FFFDF8" stroke="#3B2A1E" stroke-width=".9"/>` +
      `<text x="${rx + 12}" y="${ty}" font-family="Fraunces, serif" font-size="12.5" font-weight="600" fill="#2B211B">${escapeXml(label)}</text>` +
      `<text x="${rx + 12}" y="${ty + 13}" font-family="Source Sans 3, sans-serif" font-size="10.5" fill="#6B5D52">${stageLabel(t.stage, t.cooks)}</text></g>`;
  }).join("");
}

function svg(vs: TreeVersion[], name: string, label: string, maxTags: number, ghostOn?: string) {
  const d = layoutFamilyTree(vs, { ghostOn });
  const [x, y, w, h] = d.viewBox;
  const pad = 260;
  const body = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x - pad} ${y} ${w + pad * 2} ${h}" width="${w + pad * 2}" height="${h}">` +
    `<rect x="${x - pad}" y="${y}" width="${w + pad * 2}" height="${h}" fill="#FBF6EC"/>` + treeArtSvg(d, { soilLabel: label }) + tags(d, maxTags) + `</svg>`;
  writeFileSync(`${out}/${name}.svg`, body);
}

const tiramisu: TreeVersion[] = [
  { id: "2ef42520-dc4c-433a-9e2d-5b526e1388e4", parentId: null, title: "Classic tiramisu with Marsala", cooks: 0 },
  { id: "2de4f60f-789d-4284-b982-8472b073ca6b", parentId: "2ef42520-dc4c-433a-9e2d-5b526e1388e4", title: "Rum tiramisu, a bit less sweet", cooks: 0 },
  { id: "c492652e-41f3-46ce-a2e7-41547490c183", parentId: "2ef42520-dc4c-433a-9e2d-5b526e1388e4", title: "Alcohol-free tiramisu", cooks: 0 },
  { id: "4a85aeff-bb53-4d23-93b2-a50eed142906", parentId: "c492652e-41f3-46ce-a2e7-41547490c183", title: "Eggless tiramisu with whipped cream", cooks: 0 },
  { id: "abab96d0-b3dd-44f3-acb5-b77b1e610e6e", parentId: "4a85aeff-bb53-4d23-93b2-a50eed142906", title: "Matcha tiramisu", cooks: 0 },
];
svg([{ id: "bibimbap-home", parentId: null, title: "Home bibimbap", cooks: 0 }], "t1-bibimbap", "Korea · the original", 1);
svg(tiramisu, "t5-tiramisu", "Italy · the original", 5, "2de4f60f-789d-4284-b982-8472b073ca6b");
svg(tiramisu.map((v, i) => ({ ...v, cooks: [5, 1, 3, 0, 2][i] })), "t5-tiramisu-growing", "Italy · the original", 5);
svg(fake(25, 7, (i) => [0, 0, 1, 4, 0, 2][i % 6]), "t25", "the original", 8);
svg(fake(80, 11, (i) => [0, 0, 0, 1, 5][i % 5]), "t80", "the original", 8);
console.log("ok");
