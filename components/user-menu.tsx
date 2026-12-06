import Link from "next/link";
import { signOut } from "@/app/actions";
import { authMode, currentUser } from "@/lib/auth";
import { config } from "@/lib/config";

export async function UserMenu() {
  const user = await currentUser();
  if (!user)
    return (
      <div className="flex items-center gap-2 text-sm">
        <Link href="/signin" className="btn-ghost px-3 py-1">
          Sign in
        </Link>
        {!config.inviteOnly && (
          <Link href="/signup" className="btn px-3 py-1">
            Sign up
          </Link>
        )}
      </div>
    );
  return (
    <div className="flex items-center gap-3 text-sm">
      <Link href="/feed" className="text-muted hover:text-foreground">
        Feed
      </Link>
      <Link href={`/u/${user.username}`} className="link">
        {user.display_name}
      </Link>
      {user.role === "admin" && (
        <Link href="/admin" className="text-muted hover:text-foreground">
          Admin
        </Link>
      )}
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
