import Link from "next/link";
import { redirect } from "next/navigation";
import { EmailSignUp, JoinForm } from "@/components/auth-forms";
import { authMode, currentIdentity, currentUser, safeNext } from "@/lib/auth";
import { config } from "@/lib/config";

export default async function SignUpPage({ searchParams }: PageProps<"/signup">) {
  const next = safeNext((await searchParams).next);
  if (await currentUser()) redirect(next);
  if (await currentIdentity()) redirect("/welcome");
  const signInHref = next === "/" ? "/signin" : `/signin?next=${encodeURIComponent(next)}`;
  return (
    <div className="mx-auto max-w-sm card">
      <h1 className="text-xl font-semibold">Create your account</h1>
      {config.inviteOnly ? (
        <p className="mt-1 text-sm text-muted">Joining needs an invite link from a founding cook.</p>
      ) : (
        <>
          <p className="mb-4 mt-1 text-sm text-muted">
            {authMode() === "supabase"
              ? "Free. We email you once to confirm your address, then you pick a username."
              : "Free, takes a minute."}
          </p>
          {authMode() === "supabase" ? (
            <EmailSignUp next={next} google={process.env.NEXT_PUBLIC_AUTH_GOOGLE === "1"} />
          ) : (
            <JoinForm />
          )}
        </>
      )}
      {!config.inviteOnly && (
        <p className="mt-3 text-xs text-muted">
          By creating an account you agree to the <Link href="/terms" className="link">Terms</Link> and{" "}
          <Link href="/privacy" className="link">Privacy</Link> notes.
        </p>
      )}
      <p className="mt-6 border-t border-line pt-4 text-sm">
        Already have an account? <Link href={signInHref} className="link">Sign in</Link>
      </p>
    </div>
  );
}
