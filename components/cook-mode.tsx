"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { GroceryLine } from "@/lib/grocery";
import { scaleLine, stepTimer } from "@/lib/scale";
import { GroceryButton } from "./grocery-button";

type Props = {
  recipeId: string;
  title: string;
  baseServings: number | null;
  initialServings: number | null;
  ingredients: { text: string; optional: boolean; grocery: GroceryLine }[];
  steps: string[];
  warnings: string[];
};

function fmt(s: number) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
}

/** Keeps the phone screen on while cooking, where the browser allows it. */
function useWakeLock() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    const get = async () => {
      try {
        if (nav.wakeLock && document.visibilityState === "visible") {
          lock = await nav.wakeLock.request("screen");
          setOn(true);
        }
      } catch {
        setOn(false);
      }
    };
    get();
    const again = () => document.visibilityState === "visible" && get();
    document.addEventListener("visibilitychange", again);
    return () => {
      document.removeEventListener("visibilitychange", again);
      lock?.release().catch(() => {});
    };
  }, []);
  return on;
}

export function CookMode({ recipeId, title, baseServings, initialServings, ingredients, steps, warnings }: Props) {
  const [servings, setServings] = useState(initialServings ?? baseServings ?? 1);
  const factor = baseServings ? servings / baseServings : 1;
  const [have, setHave] = useState<Set<number>>(new Set());
  const [step, setStep] = useState(-1); // -1 = ingredients
  const [timer, setTimer] = useState<{ left: number; label: string; running: boolean } | null>(null);
  const awake = useWakeLock();
  const beeped = useRef(false);

  useEffect(() => {
    if (!timer?.running) return;
    const t = setInterval(() => {
      setTimer((x) => (x && x.running ? { ...x, left: Math.max(0, x.left - 1), running: x.left > 1 } : x));
    }, 1000);
    return () => clearInterval(t);
  }, [timer?.running]);

  useEffect(() => {
    if (timer && timer.left === 0 && !beeped.current) {
      beeped.current = true;
      navigator.vibrate?.([300, 150, 300, 150, 300]);
      try {
        const ctx = new AudioContext();
        const o = ctx.createOscillator();
        o.connect(ctx.destination);
        o.frequency.value = 880;
        o.start();
        o.stop(ctx.currentTime + 0.8);
      } catch {}
    }
  }, [timer]);

  const t = step >= 0 ? stepTimer(steps[step]) : null;
  const toggle = (i: number) => setHave((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5 text-lg">
      <div className="flex items-center justify-between gap-2 text-sm">
        <Link href={`/r/${recipeId}`} className="link">← Exit cook mode</Link>
        <span className="text-muted">{awake ? "Screen stays on" : ""}</span>
      </div>
      <h1 className="text-2xl font-semibold">{title}</h1>

      {warnings.length > 0 && (
        <ul className="rounded-xl bg-warn-bg p-3 text-sm text-warn-fg">{warnings.map((w) => <li key={w}>⚠ {w}</li>)}</ul>
      )}

      {timer && (
        <div className={`sticky top-2 z-10 flex items-center justify-between rounded-xl p-3 text-white shadow ${timer.left === 0 ? "bg-good" : "bg-accent"}`} role="timer" aria-live="polite">
          <span className="font-mono text-3xl">{timer.left === 0 ? "Done!" : fmt(timer.left)}</span>
          <span className="flex gap-2 text-sm">
            {timer.left > 0 && (
              <button onClick={() => setTimer({ ...timer, running: !timer.running })} className="rounded-lg bg-white/20 px-3 py-1">
                {timer.running ? "Pause" : "Resume"}
              </button>
            )}
            <button onClick={() => setTimer(null)} className="rounded-lg bg-white/20 px-3 py-1">Close</button>
          </span>
        </div>
      )}

      {step === -1 ? (
        <section className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-medium">Ingredients</h2>
            {baseServings && (
              <div className="ml-auto flex items-center gap-2 text-base">
                <button aria-label="Fewer servings" onClick={() => setServings((s) => Math.max(1, s - 1))} className="btn-ghost h-10 w-10 p-0 text-xl">−</button>
                <span aria-live="polite">Serves {servings}</span>
                <button aria-label="More servings" onClick={() => setServings((s) => Math.min(100, s + 1))} className="btn-ghost h-10 w-10 p-0 text-xl">+</button>
              </div>
            )}
          </div>
          {factor !== 1 && <p className="text-sm text-muted">Amounts scaled ×{Number(factor.toFixed(2))}. Times and pan sizes may need adjusting.</p>}
          <ul className="flex flex-col gap-1">
            {ingredients.map((ing, i) => (
              <li key={i}>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg p-2 hover:bg-accent-soft">
                  <input type="checkbox" checked={have.has(i)} onChange={() => toggle(i)} className="mt-1.5 h-5 w-5 accent-[var(--accent)]" />
                  <span className={have.has(i) ? "text-muted line-through" : ""}>
                    {scaleLine(ing.text, factor)}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div>
            {/* What isn't ticked yet goes on the list, scaled to these servings. */}
            <GroceryButton title={title} lines={ingredients.filter((_, i) => !have.has(i)).map((ing) => ing.grocery)} factor={factor} />
          </div>
          <button className="btn py-3 text-lg" onClick={() => setStep(0)}>Start cooking →</button>
        </section>
      ) : (
        <section className="flex flex-col gap-4">
          <p className="text-sm text-muted">Step {step + 1} of {steps.length}</p>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
            <div className="h-full bg-accent transition-all" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
          </div>
          <p className="min-h-40 text-2xl leading-relaxed">{steps[step]}</p>
          {t && (
            <button
              className="btn-ghost self-start"
              onClick={() => {
                beeped.current = false;
                setTimer({ left: t.seconds, label: t.label, running: true });
              }}
            >
              ⏱ Start a {fmt(t.seconds)} timer
            </button>
          )}
          <div className="grid grid-cols-2 gap-3">
            <button className="btn-ghost py-3 text-lg" onClick={() => setStep(step - 1)}>
              {step === 0 ? "← Ingredients" : "← Back"}
            </button>
            {step < steps.length - 1 ? (
              <button className="btn py-3 text-lg" onClick={() => setStep(step + 1)}>Next →</button>
            ) : (
              <Link href={`/r/${recipeId}/cooked`} className="btn py-3 text-lg">Done: log it</Link>
            )}
          </div>
          <details className="text-base">
            <summary className="cursor-pointer text-muted">Ingredients</summary>
            <ul className="mt-2 flex flex-col gap-1 text-base">
              {ingredients.map((ing, i) => <li key={i}>{scaleLine(ing.text, factor)}</li>)}
            </ul>
          </details>
        </section>
      )}
    </div>
  );
}
