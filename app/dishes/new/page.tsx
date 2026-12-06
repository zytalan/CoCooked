import Link from "next/link";
import type { Metadata } from "next";
import { SuggestDishForm } from "@/components/suggest-dish-form";
import { requireUser } from "@/lib/auth";
import { config } from "@/lib/config";

export const metadata: Metadata = { title: "Add a dish" };

export default async function NewDishPage() {
  await requireUser("/dishes/new");
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4">
      <h1 className="text-2xl font-semibold">Add a dish</h1>
      <p className="text-sm text-muted">
        A dish is the family (“Tiramisu”); versions are the recipes inside it. Check{" "}
        <Link href="/search" className="link">search</Link> first: if the dish exists, add your version there.
        {config.dishSuggestions === "approve" && " New dishes go live once the admin approves them; you can write your version straight away."}
      </p>
      <SuggestDishForm categories={[...config.categories]} />
    </div>
  );
}
