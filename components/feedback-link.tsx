"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Footer link that remembers which page the feedback is about. */
export function FeedbackLink() {
  const path = usePathname();
  return (
    <Link href={path === "/feedback" ? "/feedback" : `/feedback?from=${encodeURIComponent(path)}`} className="link">
      Feedback
    </Link>
  );
}
