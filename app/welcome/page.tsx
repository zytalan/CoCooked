import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { WelcomeForm } from "@/components/auth-forms";
import { currentIdentity, currentUser, INVITE_COOKIE } from "@/lib/auth";

export default async function WelcomePage() {
  const identity = await currentIdentity();
  if (!identity) redirect("/");
  if (await currentUser()) redirect("/");
  const code = (await cookies()).get(INVITE_COOKIE)?.value ?? "";
  return (
    <div className="mx-auto max-w-sm card">
      <h1 className="text-xl font-semibold">Welcome to CoCooked</h1>
      <p className="mb-4 text-sm text-muted">
        Signed in as {identity.email}. CoCooked is invite-only for now, so finish joining with your invite code.
      </p>
      <WelcomeForm code={code} />
    </div>
  );
}
