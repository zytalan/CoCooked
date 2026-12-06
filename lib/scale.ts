/**
 * Servings scaling for cook mode (roadmap item 14). Scales the quantity at
 * the start of an ingredient line as written ("1 1/2 cups flour" → "3 cups
 * flour") and leaves everything else alone. Lines without a leading number
 * ("salt, to taste", "a handful of basil") stay as they are.
 */

const UNICODE: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125 };
const LEAD = /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?(?:\s*[½¼¾⅓⅔⅛])?|[½¼¾⅓⅔⅛])(\s*(?:-|–|to)\s*(\d+(?:[.,]\d+)?|\d+\/\d+))?/;

function parseNum(t: string): number {
  t = t.trim();
  const uni = t.match(/^(\d+)?\s*([½¼¾⅓⅔⅛])$/);
  if (uni) return Number(uni[1] ?? 0) + UNICODE[uni[2]];
  const mixed = t.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const frac = t.match(/^(\d+)\/(\d+)$/);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  return Number(t.replace(",", "."));
}

const NICE: [number, string][] = [[0.125, "⅛"], [0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"]];

/** Kitchen-friendly number: fractions for small amounts, whole numbers for big ones. */
export function formatQuantity(n: number): string {
  if (n <= 0 || !Number.isFinite(n)) return "0";
  if (n >= 20) return String(Math.round(n));
  if (n >= 10) return String(Math.round(n * 2) / 2).replace(".5", "½");
  const whole = Math.floor(n);
  const rest = n - whole;
  for (const [v, s] of NICE) if (Math.abs(rest - v) < 0.04) return whole ? `${whole}${s}` : s;
  if (rest < 0.04) return String(whole);
  if (rest > 0.96) return String(whole + 1);
  return String(Math.round(n * 10) / 10);
}

export function scaleLine(line: string, factor: number): string {
  if (factor === 1) return line;
  const m = line.match(LEAD);
  if (!m) return line;
  const a = formatQuantity(parseNum(m[1]) * factor);
  const b = m[3] ? `–${formatQuantity(parseNum(m[3]) * factor)}` : "";
  return `${a}${b}${line.slice(m[0].length)}`;
}

/** Minutes mentioned in a step ("simmer 10 minutes", "1 hour", "10–12 min") → seconds of the first one. */
export function stepTimer(step: string): { seconds: number; label: string } | null {
  const m = step.match(/(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:[.,]\d+)?))?\s*(hours?|hrs?|h\b|minutes?|mins?|seconds?|secs?)/i);
  if (!m) return null;
  const n = Number((m[2] ?? m[1]).replace(",", "."));
  const unit = m[3].toLowerCase();
  const seconds = unit.startsWith("h") ? n * 3600 : unit.startsWith("s") ? n : n * 60;
  if (seconds < 10 || seconds > 48 * 3600) return null;
  return { seconds, label: m[0] };
}
