import Link from "next/link";
import { signOut } from "@/app/actions";
import { authMode, currentUser } from "@/lib/auth";

export async function UserMenu() {
  const user = await currentUser();
  if (!user)
    return (
      <Link href="/signin" className="btn-ghost px-3 py-1">
        Sign in
      </Link>
    );
  return (
    <div className="flex items-center gap-3 text-sm">
      <Link href={`/u/${user.username}`} className="link">
        {user.display_name}
      </Link>
      {authMode() === "supabase" && (
        <Link href="/account" className="text-muted hover:text-foreground">
          Account
        </Link>
      )}
      <form action={signOut}>
        <button className="text-muted hover:text-foreground">Sign out</button>
      </form>
    </div>
  );
}
