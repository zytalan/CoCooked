"use client";

import { useRef, useState } from "react";

export type PeekInfo = { title: string; meta: string; photo: string | null };

/**
 * The night branch map (server-rendered SVG from lib/tree/lit-branches) plus a small card that shows a
 * version's photo when you hover or focus its light.
 */
export function BranchMap({ svg, svgPhone, peek, label }: { svg: string; svgPhone?: string; peek: Record<string, PeekInfo>; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [card, setCard] = useState<{ id: string; x: number; y: number; w: number } | null>(null);

  function show(target: EventTarget | null) {
    const a = (target as Element | null)?.closest?.("a[href^='/r/']");
    const root = box.current;
    if (!a || !root) return setCard(null);
    const id = a.getAttribute("href")!.slice(3).split(/[/?#]/)[0];
    if (!peek[id]) return setCard(null);
    const dot = (a.querySelector("circle") ?? a).getBoundingClientRect();
    const r = root.getBoundingClientRect();
    setCard({ id, x: dot.left + dot.width / 2 - r.left, y: dot.top + dot.height / 2 - r.top, w: r.width });
  }

  const info = card ? peek[card.id] : null;
  return (
    <div
      ref={box}
      className="relative"
      role="group"
      aria-label={label}
      onMouseOver={(e) => show(e.target)}
      onMouseLeave={() => setCard(null)}
      onFocus={(e) => show(e.target)}
      onBlur={() => setCard(null)}
    >
      <div className={`[&>svg]:h-auto [&>svg]:w-full ${svgPhone ? "hidden md:block" : ""}`} dangerouslySetInnerHTML={{ __html: svg }} />
      {svgPhone && <div className="[&>svg]:mx-auto [&>svg]:h-auto [&>svg]:w-full [&>svg]:max-w-[360px] md:hidden" dangerouslySetInnerHTML={{ __html: svgPhone }} />}
      {card && info && (
        <div
          className="pointer-events-none absolute z-10 w-56 overflow-hidden rounded-2xl border border-[var(--td-c-night-line)] bg-[var(--td-c-night-raised)] text-[var(--td-c-night-ink)] shadow-2xl"
          style={{ top: card.y - 22, left: Math.min(Math.max(card.x, 120), card.w - 120), transform: "translate(-50%, -100%)" }}
          aria-hidden="true"
        >
          {info.photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={info.photo} alt="" className="aspect-[4/3] w-full object-cover" />
          )}
          <div className="px-3 py-2">
            <p className="text-[15px] font-semibold leading-snug">{info.title}</p>
            <p className="text-[13px] text-[var(--td-c-night-muted)]">{info.meta}</p>
          </div>
        </div>
      )}
    </div>
  );
}
