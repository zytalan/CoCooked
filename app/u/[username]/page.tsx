import Link from "next/link";
import { notFound } from "next/navigation";
import { Stars } from "@/components/ui";
import { currentUser, requireUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { getFollowInfo, getMyPendingDishes, getProfile } from "@/lib/queries";
import { FollowButton } from "@/components/follow-button";
import { t } from "@/lib/strings";

export default async function ProfilePage({ params }: PageProps<"/u/[username]">) {
  if (!config.publicBrowsing) await requireUser();
  const { username } = await params;
  const data = await getProfile(username);
  if (!data) notFound();
  const { profile, recipes, logs, credit } = data;
  const me = await currentUser();
  const pending = me?.id === profile.id ? await getMyPendingDishes(me.id) : [];
  const follow = await getFollowInfo(profile.id, me?.id ?? null);
  return (
    <div className="flex flex-col gap-6">
      <header>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold">{profile.display_name}</h1>
          {me && me.id !== profile.id && profile.status !== "deleted" && <FollowButton username={profile.username} following={follow.i_follow} />}
          {!me && profile.status !== "deleted" && <Link href={`/signin?next=/u/${profile.username}`} className="btn-ghost px-3 py-1">Follow</Link>}
        </div>
        <p className="text-sm text-muted">@{profile.username} · {follow.followers} follower{follow.followers === 1 ? "" : "s"} · following {follow.following}</p>
        {profile.bio && <p className="mt-2">{profile.bio}</p>}
        {profile.status === "deleted" && <p className="mt-2 text-sm text-muted">This cook deleted their account. Their published recipes stay up.</p>}
        <p className="mt-3 text-sm">
          Their versions inspired <strong>{t.forks(credit.forks_inspired)}</strong> and{" "}
          <strong>{t.cooks(credit.cooks_inspired)}</strong> on those twists.
        </p>
      </header>
      {pending.length > 0 && (
        <section className="card text-sm">
          <h2 className="font-medium">Your dish suggestions</h2>
          <ul>
            {pending.map((d) => (
              <li key={d.slug}>
                <Link href={`/d/${d.slug}`} className="link">{d.name}</Link>
                <span className="text-muted"> · {d.status === "requested" ? "waiting for approval" : "not approved"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2 className="mb-2 text-lg font-medium">Versions ({recipes.length})</h2>
        <ul className="flex flex-col gap-1 text-sm">
          {recipes.map((r) => (
            <li key={r.id}>
              <Link href={`/r/${r.id}`} className="link">{r.title}</Link>
              <span className="text-muted"> · {r.dish_name}{r.parent_id ? " · twist" : ""}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="mb-2 text-lg font-medium">Cooked ({logs.length})</h2>
        <ul className="flex flex-col gap-1 text-sm">
          {logs.map((l) => (
            <li key={l.id}>
              <Stars value={l.rating} /> <Link href={`/r/${l.recipe_id}`} className="link">{l.title}</Link>
              <span className="text-muted"> · {l.cooked_on}</span>
            </li>
          ))}
        </ul>
      </section>
      <p className="text-xs text-muted">
        <Link href={`/report/profile/${profile.id}`} className="hover:text-accent">Report this profile</Link>
      </p>
    </div>
  );
}
