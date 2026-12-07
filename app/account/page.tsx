import { SetPasswordForm } from "@/components/auth-forms";
import { DeleteAccountForm } from "@/components/delete-account-form";
import { DELETION_SUMMARY } from "@/lib/account-core";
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

      <h2 className="mb-1 mt-6 font-medium">Your data</h2>
      <p className="mb-2 text-sm text-muted">
        A copy of your recipes, cook logs, comments and follows as a JSON file.{" "}
        <a href="/privacy" className="link">How we use your data</a>
      </p>
      <a href="/account/export" className="btn-ghost inline-block px-3 py-1" download>
        Download your data
      </a>

      <h2 className="mb-1 mt-6 font-medium">Delete account</h2>
      {user.role === "admin" ? (
        <p className="text-sm text-muted">The site owner&apos;s account can&apos;t be deleted from here.</p>
      ) : (
        <>
          <p className="mb-1 text-sm text-muted">This can&apos;t be undone.</p>
          <ul className="mb-3 list-disc pl-5 text-sm text-muted">
            <li>Deleted: {DELETION_SUMMARY.deleted}.</li>
            <li>Kept: {DELETION_SUMMARY.kept}.</li>
          </ul>
          <DeleteAccountForm username={user.username} />
        </>
      )}
    </div>
  );
}
