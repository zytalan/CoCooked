import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
      <p className="text-5xl" aria-hidden="true">🍳</p>
      <h1 className="text-2xl font-semibold">Nothing cooking here</h1>
      <p className="text-muted">This page doesn&apos;t exist, or it was taken down.</p>
      <div className="flex gap-2">
        <Link href="/" className="btn">All dishes</Link>
        <Link href="/search" className="btn-ghost">Search</Link>
      </div>
    </div>
  );
}
