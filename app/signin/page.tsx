import { redirect } from "next/navigation";
import { EmailSignIn, JoinForm, SignInForm } from "@/components/auth-forms";
import { authMode, currentIdentity, currentUser, safeNext } from "@/lib/auth";
import { config } from "@/lib/config";

const REASONS: [RegExp, string][] = [
  [/\/cooked$/, "Sign in to log a cook."],
  [/\/fork$/, "Sign in to fork this recipe."],
  [/\/edit$/, "Sign in to edit your recipe."],
];

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  const next = safeNext((await searchParams).next);
  if (await currentUser()) redirect(next);
  if (await currentIdentity()) redirect("/welcome");
  const reason = REASONS.find(([re]) => re.test(next))?.[1];
  return (
    <div className="mx-auto max-w-sm card">
      <h1 className="text-xl font-semibold">Sign in or sign up</h1>
      {reason && <p className="mt-1 text-sm">{reason}</p>}
      {authMode() === "supabase" ? (
        <>
          <p className="mb-4 mt-1 text-sm text-muted">
            {config.inviteOnly
              ? "New here? Joining needs an invite link from a founding cook."
              : "New here? Enter your email, pick a password and press Create account. We email you once to confirm."}
          </p>
          <EmailSignIn next={next} google={process.env.NEXT_PUBLIC_AUTH_GOOGLE === "1"} />
        </>
      ) : (
        <>
          <div className="mt-3"><SignInForm next={next} /></div>
          {!config.inviteOnly && (
            <div className="mt-6 border-t border-line pt-4">
              <h2 className="mb-3 font-medium">New here? Create an account</h2>
              <JoinForm />
            </div>
          )}
        </>
      )}
    </div>
  );
}
