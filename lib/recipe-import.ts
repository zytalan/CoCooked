/**
 * Paste a recipe (roadmap: "paste-a-recipe AI"). Turns text someone typed or kept
 * in their notes into the editor's fields. Rules first (works with no API key);
 * Claude cleans up messy text when ANTHROPIC_API_KEY is set. Either way the cook
 * checks every line in the editor before publishing.
 */

export type ImportedRecipe = {
  title: string;
  summary: string;
  servings: number | null;
  totalMinutes: number | null;
  ingredients: string[];
  steps: string[];
  by: "rules" | "ai";
};

export const IMPORT_MAX_CHARS = 15_000;

const ING_HEAD = /^(?:#+\s*)?(ingredients?|you(?:'|’)?ll need|you will need|what you need|shopping list)\b[^a-z]*$/i;
const STEP_HEAD = /^(?:#+\s*)?(method|instructions?|directions?|steps?|preparation|how to make(?: it)?|to make)\b[^a-z]*$/i;
const NOTE_HEAD = /^(?:#+\s*)?(notes?|tips?|storage|nutrition|variations?)\b[^a-z]*$/i;
const BULLET = /^\s*(?:[-–•*·▢□☐◦]|\d+[.)]\s|step\s*\d+\s*[:.)-]?)\s*/i;
const QTY_START = /^(?:\d|[½¼¾⅓⅔⅛]|a\s+(?:pinch|handful|few|little|splash|dash)|one\b|two\b|three\b|half\b|some\b)/i;
const UNIT_WORD = /\b(?:g|kg|ml|l|tsp|tbsp|teaspoons?|tablespoons?|cups?|oz|lbs?|pounds?|grams?|cloves?|pinch|handful|cans?|sticks?|slices?)\b/i;

const clean = (l: string) => l.replace(BULLET, "").replace(/\s+/g, " ").trim();

function meta(text: string) {
  const servings = text.match(/\b(?:serves|servings|makes|yield|portions?)\s*[:\-]?\s*(\d{1,3})\b/i);
  const total = text.match(/\btotal(?:\s+time)?\s*[:\-]?\s*(?:(\d+)\s*h(?:ours?|rs?)?\s*)?(?:(\d+)\s*m(?:in(?:ute)?s?)?)?/i);
  let minutes: number | null = null;
  if (total && (total[1] || total[2])) minutes = Number(total[1] ?? 0) * 60 + Number(total[2] ?? 0);
  else {
    const parts = [...text.matchAll(/\b(?:prep|cook|bake|chill|rest)(?:ing)?(?:\s+time)?\s*[:\-]\s*(?:(\d+)\s*h(?:ours?|rs?)?\s*)?(?:(\d+)\s*m(?:in(?:ute)?s?)?)?/gi)];
    const sum = parts.reduce((n, m) => n + Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0), 0);
    if (sum > 0) minutes = sum;
  }
  return { servings: servings ? Number(servings[1]) : null, minutes };
}

const isMeta = (l: string) => /^(?:serves|servings|makes|yield|prep|cook|total|bake|chill|difficulty|course|cuisine|author|source)\b.*[:\d]/i.test(l);

function looksLikeIngredient(l: string) {
  return l.length <= 90 && (QTY_START.test(l) || (UNIT_WORD.test(l) && l.split(" ").length <= 10)) && !/[.!?]\s+\S/.test(l);
}

/** No-AI parse: headings when there are any, otherwise line shapes. */
export function parseByRules(text: string): ImportedRecipe {
  const raw = text.replace(/\r/g, "").split("\n").map((l) => l.trim());
  const lines = raw.filter(Boolean);
  const { servings, minutes } = meta(text);
  const ingredients: string[] = [];
  const steps: string[] = [];
  const intro: string[] = [];
  let title = "";

  const ingAt = lines.findIndex((l) => ING_HEAD.test(l));
  const stepAt = lines.findIndex((l) => STEP_HEAD.test(l));
  let section: "intro" | "ing" | "steps" | "notes" = "intro";

  for (const [i, line] of lines.entries()) {
    if (ING_HEAD.test(line)) { section = "ing"; continue; }
    if (STEP_HEAD.test(line)) { section = "steps"; continue; }
    if (NOTE_HEAD.test(line)) { section = "notes"; continue; }
    if (isMeta(line)) continue;
    const c = clean(line);
    if (!c) continue;
    if (!title && i === 0 && !looksLikeIngredient(line) && c.length <= 120) { title = c.replace(/[:#]+$/, ""); continue; }
    if (section === "notes") continue;
    if (ingAt >= 0 && stepAt >= 0) {
      if (section === "ing") ingredients.push(c);
      else if (section === "steps") steps.push(c);
      else intro.push(c);
      continue;
    }
    // Missing headings: decide line by line.
    if (section === "ing" && !looksLikeIngredient(line) && c.split(" ").length > 8) section = "steps";
    if (section === "steps" || (section === "intro" && !looksLikeIngredient(line) && ingredients.length > 0)) steps.push(c);
    else if (section === "ing" || looksLikeIngredient(line)) ingredients.push(c);
    else intro.push(c);
  }

  // One paragraph of method → split into sentences so cook mode gets steps.
  const outSteps = steps.length === 1 && steps[0].length > 200 ? steps[0].split(/(?<=[.!?])\s+(?=[A-Z])/) : steps;
  return {
    title: title.slice(0, 120),
    summary: intro.join(" ").slice(0, 500),
    servings: servings && servings <= 100 ? servings : null,
    totalMinutes: minutes && minutes <= 10000 ? minutes : null,
    ingredients: ingredients.slice(0, 80),
    steps: outSteps.slice(0, 60),
    by: "rules",
  };
}
