import { redirect } from "next/navigation";
import { EmailSignIn, JoinForm } from "@/components/auth-forms";
import { authMode, currentIdentity, currentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export default async function JoinPage({ params }: PageProps<"/join/[code]">) {
  const { code } = await params;
  if (await currentUser()) redirect("/");
  const db = await getDb();
  const [invite] = await db.query<{ label: string }>("select label from invites where code = $1", [code]);
  if (!invite) return <p>This invite link isn&apos;t valid. Ask whoever sent it for a new one.</p>;
  const supabase = authMode() === "supabase";
  if (supabase && (await currentIdentity())) redirect("/welcome");
  return (
    <div className="mx-auto max-w-sm card">
      <h1 className="text-xl font-semibold">Join CoCooked</h1>
      <p className="mb-4 text-sm text-muted">Invited via {invite.label}</p>
      {supabase ? (
        <>
          <p className="mb-3 text-sm">Sign in first; you&apos;ll pick a username next.</p>
          <EmailSignIn invite={code} google={process.env.NEXT_PUBLIC_AUTH_GOOGLE === "1"} />
        </>
      ) : (
        <JoinForm code={code} />
      )}
    </div>
  );
}
