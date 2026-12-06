import type { Metadata } from "next";
import { FeedbackForm } from "@/components/feedback-form";

export const metadata: Metadata = { title: "Feedback" };

export default async function FeedbackPage({ searchParams }: PageProps<"/feedback">) {
  const sp = await searchParams;
  const from = typeof sp.from === "string" ? sp.from : "";
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4">
      <h1 className="text-2xl font-semibold">Tell us what&apos;s confusing</h1>
      <p className="text-sm text-muted">
        Something broken, unclear or missing? A wrong allergen label? Every message is read. You don&apos;t need an account.
      </p>
      <FeedbackForm page={from} />
    </div>
  );
}
