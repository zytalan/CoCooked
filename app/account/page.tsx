import { SetPasswordForm } from "@/components/auth-forms";
import { authMode, currentIdentity, requireUser } from "@/lib/auth";

export default async function AccountPage() {
  const user = await requireUser("/account");
  const identity = await currentIdentity();
  return (
    <div className="mx-auto max-w-sm card">
      <h1 className="text-xl font-semibold">Your account</h1>
      <p className="mb-4 mt-1 text-sm text-muted">
        {user.display_name} (@{user.username}){identity?.email ? `, signed in as ${identity.email}` : ""}
      </p>
      {authMode() === "supabase" ? (
        <>
          <h2 className="mb-1 font-medium">Password</h2>
          <p className="mb-3 text-sm text-muted">
            Set a password so you can sign in without waiting for an email. If you already have one, this replaces it.
          </p>
          <SetPasswordForm />
        </>
      ) : (
        <p className="text-sm text-muted">Local development sign-in has no passwords.</p>
      )}
    </div>
  );
}
