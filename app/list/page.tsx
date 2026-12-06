import type { Metadata } from "next";
import { GroceryList } from "@/components/grocery-list";

export const metadata: Metadata = { title: "Grocery list", robots: { index: false } };

export default function ListPage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4">
      <h1 className="text-2xl font-semibold">Grocery list</h1>
      <GroceryList />
    </div>
  );
}
