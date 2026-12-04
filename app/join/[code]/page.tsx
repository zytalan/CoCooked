import { redirect } from "next/navigation";
import { JoinForm } from "@/components/auth-forms";
import { currentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export default async function JoinPage({ params }: PageProps<"/join/[code]">) {
  const { code } = await params;
  if (await currentUser()) redirect("/");
  const db = await getDb();
  const [invite] = await db.query<{ label: string }>("select label from invites where code = $1", [code]);
  if (!invite) return <p>This invite link isn&apos;t valid. Ask whoever sent it for a new one.</p>;
  return (
    <div className="mx-auto max-w-sm card">
      <h1 className="text-xl font-semibold">Join CoCooked</h1>
      <p className="mb-4 text-sm text-muted">Invited via {invite.label}</p>
      <JoinForm code={code} />
    </div>
  );
}
