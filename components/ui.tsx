import Link from "next/link";
import { t } from "@/lib/strings";

export function Stars({ value, size = "text-sm" }: { value: number | null; size?: string }) {
  if (value == null) return <span className={`${size} text-muted`}>no ratings yet</span>;
  const full = Math.round(value);
  return (
    <span className={`${size} text-accent`} aria-label={`${value.toFixed(1)} out of 5`}>
      {"★".repeat(full)}
      <span className="text-line">{"★".repeat(5 - full)}</span>
    </span>
  );
}

export function UserLink({ username, name }: { username: string; name: string }) {
  return (
    <Link href={`/u/${username}`} className="link">
      {name}
    </Link>
  );
}

export function Differences({ items }: { items: string[] | undefined }) {
  if (!items?.length) return null;
  return <p className="text-sm text-muted">{items.join(" · ")}</p>;
}

export function RecipeMeta({ servings, minutes, difficulty }: { servings: number | null; minutes: number | null; difficulty: number | null }) {
  const parts = [
    servings && `Serves ${servings}`,
    minutes && `${minutes} min`,
    difficulty && t.difficulty[difficulty],
  ].filter(Boolean);
  return <p className="text-sm text-muted">{parts.join(" · ")}</p>;
}
