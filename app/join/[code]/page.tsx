import Link from "next/link";
import { redirect } from "next/navigation";
import { EmailSignIn, EmailSignUp, JoinForm } from "@/components/auth-forms";
import { authMode, currentIdentity, currentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export default async function JoinPage({ params, searchParams }: PageProps<"/join/[code]">) {
  const { code } = await params;
  const haveAccount = (await searchParams).signin === "1";
  if (await currentUser()) redirect("/");
  const db = await getDb();
  const [invite] = await db.query<{ label: string }>("select label from invites where code = $1", [code]);
  if (!invite) return <p>This invite link isn&apos;t valid. Ask whoever sent it for a new one.</p>;
  const supabase = authMode() === "supabase";
  if (supabase && (await currentIdentity())) redirect("/welcome");
  const google = process.env.NEXT_PUBLIC_AUTH_GOOGLE === "1";
  return (
    <div className="mx-auto max-w-sm card">
      <h1 className="text-xl font-semibold">Join TwistDish</h1>
      <p className="mb-4 text-sm text-muted">Invited via {invite.label}</p>
      {!supabase ? (
        <JoinForm code={code} />
      ) : haveAccount ? (
        <>
          <EmailSignIn invite={code} google={google} />
          <p className="mt-6 border-t border-line pt-4 text-sm">
            Don&apos;t have an account? <Link href={`/join/${code}`} className="link">Sign up</Link>
          </p>
        </>
      ) : (
        <>
          <p className="mb-3 text-sm">Create your account; you&apos;ll pick a username next.</p>
          <EmailSignUp invite={code} google={google} />
          <p className="mt-6 border-t border-line pt-4 text-sm">
            Already have an account? <Link href={`/join/${code}?signin=1`} className="link">Sign in</Link>
          </p>
        </>
      )}
    </div>
  );
}
