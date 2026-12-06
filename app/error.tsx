"use client";

import Link from "next/link";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
      <p className="text-5xl" aria-hidden="true">🔥</p>
      <h1 className="text-2xl font-semibold">Something burnt</h1>
      <p className="text-muted">That didn&apos;t work. Try again, and if it keeps happening, tell us what you were doing.</p>
      <div className="flex gap-2">
        <button onClick={reset} className="btn">Try again</button>
        <Link href="/feedback" className="btn-ghost">Send feedback</Link>
      </div>
    </div>
  );
}
