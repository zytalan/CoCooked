import { toggleFollow } from "@/app/community-actions";

export function FollowButton({ username, following }: { username: string; following: boolean }) {
  return (
    <form action={toggleFollow}>
      <input type="hidden" name="username" value={username} />
      <button className={following ? "btn-ghost px-3 py-1" : "btn px-3 py-1"} aria-pressed={following}>
        {following ? "Following" : "Follow"}
      </button>
    </form>
  );
}
