import Link from "next/link";
import { redirect } from "next/navigation";
import { EmailSignIn, SignInForm } from "@/components/auth-forms";
import { authMode, currentIdentity, currentUser, safeNext } from "@/lib/auth";
import { config } from "@/lib/config";

const REASONS: [RegExp, string][] = [
  [/\/cooked$/, "Sign in to log a cook."],
  [/\/fork$/, "Sign in to twist this recipe."],
  [/\/edit$/, "Sign in to edit your recipe."],
];

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  const next = safeNext((await searchParams).next);
  if (await currentUser()) redirect(next);
  if (await currentIdentity()) redirect("/welcome");
  const reason = REASONS.find(([re]) => re.test(next))?.[1];
  const withNext = (path: string) => (next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`);
  return (
    <div className="mx-auto max-w-sm card">
      <h1 className="text-xl font-semibold">Sign in</h1>
      {reason && <p className="mt-1 text-sm">{reason}</p>}
      <div className="mt-4">
        {authMode() === "supabase" ? (
          <EmailSignIn next={next} google={process.env.NEXT_PUBLIC_AUTH_GOOGLE === "1"} />
        ) : (
          <SignInForm next={next} />
        )}
      </div>
      <p className="mt-6 border-t border-line pt-4 text-sm">
        {config.inviteOnly ? (
          <span className="text-muted">New here? Joining needs an invite link from a founding cook.</span>
        ) : (
          <>
            Don&apos;t have an account?{" "}
            <Link href={withNext("/signup")} className="link">Sign up</Link>
          </>
        )}
      </p>
    </div>
  );
}
