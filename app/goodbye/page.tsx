import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Account deleted", robots: { index: false } };

export default function GoodbyePage() {
  return (
    <div className="mx-auto max-w-md card">
      <h1 className="text-xl font-semibold">Your account is deleted</h1>
      <p className="mt-2 text-sm text-muted">
        Your cook logs, photos, comments and sign-in are gone. Recipes you published stay up, credited to
        &ldquo;Former cook&rdquo;. Daily backups that still hold your data expire within 14 days.
      </p>
      <p className="mt-4 text-sm">
        <Link href="/" className="link">Back to TwistDish</Link>
      </p>
    </div>
  );
}
