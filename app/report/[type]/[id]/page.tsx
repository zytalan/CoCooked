import Link from "next/link";
import { notFound } from "next/navigation";
import { ReportForm } from "@/components/report-form";
import { requireUser } from "@/lib/auth";

const LABEL = { recipe: "recipe", cook_log: "cook log", comment: "comment", profile: "profile" } as const;

export default async function ReportPage({ params }: PageProps<"/report/[type]/[id]">) {
  const { type, id } = await params;
  if (!(type in LABEL) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  await requireUser(`/report/${type}/${id}`);
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4">
      <h1 className="text-2xl font-semibold">Report this {LABEL[type as keyof typeof LABEL]}</h1>
      <p className="text-sm text-muted">
        Only the site admin sees reports. Unsafe food advice and wrong allergen labels are checked first.
      </p>
      <ReportForm targetType={type} targetId={id} />
      <p className="text-sm"><Link href="/" className="link">Back to dishes</Link></p>
    </div>
  );
}
