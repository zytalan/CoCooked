import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { WelcomeForm } from "@/components/auth-forms";
import { currentIdentity, currentUser, INVITE_COOKIE } from "@/lib/auth";
import { config } from "@/lib/config";

export default async function WelcomePage() {
  const identity = await currentIdentity();
  if (!identity) redirect("/");
  if (await currentUser()) redirect("/");
  const code = (await cookies()).get(INVITE_COOKIE)?.value ?? "";
  return (
    <div className="mx-auto max-w-sm card">
      <h1 className="text-xl font-semibold">Welcome to TwistDish</h1>
      <p className="mb-4 text-sm text-muted">
        Signed in as {identity.email}. Pick the name and username other cooks will see.
      </p>
      <WelcomeForm code={code} askCode={config.inviteOnly} />
    </div>
  );
}
