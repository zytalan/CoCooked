import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { backupNow, dismissReports, markFeedbackDone, moderate, reviewDish, setBlocked } from "@/app/community-actions";
import { requireUser } from "@/lib/auth";
import { KEEP, listBackups } from "@/lib/backup";
import { REPORT_REASONS } from "@/lib/moderation";
import { getBlockedProfiles, getDishSuggestions, getFeedback, getOpenReports, getRecentActivity } from "@/lib/queries";

export const metadata: Metadata = { title: "Admin" };

function when(iso: string) {
  return new Date(iso).toLocaleString("en-CA", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function HideButton({ type, id, hidden }: { type: string; id: string; hidden: boolean }) {
  if (type === "profile") return null;
  return (
    <form action={moderate}>
      <input type="hidden" name="target_type" value={type} />
      <input type="hidden" name="target_id" value={id} />
      <input type="hidden" name="action" value={hidden ? "restore" : "hide"} />
      <button className={hidden ? "btn-ghost px-3 py-1" : "btn px-3 py-1"}>{hidden ? "Restore" : "Hide"}</button>
    </form>
  );
}

function BlockButton({ profileId, label = "Block author" }: { profileId: string; label?: string }) {
  return (
    <form action={setBlocked} className="flex items-center gap-2">
      <input type="hidden" name="profile_id" value={profileId} />
      <input type="hidden" name="block" value="1" />
      <label className="flex items-center gap-1 text-xs">
        <input type="checkbox" name="hide_all" value="1" /> hide all their posts
      </label>
      <button className="btn-ghost px-3 py-1">{label}</button>
    </form>
  );
}

export default async function AdminPage() {
  const user = await requireUser("/admin");
  if (user.role !== "admin") redirect("/");
  const [reports, activity, blocked, suggestions, feedback, backups] = await Promise.all([
    getOpenReports(), getRecentActivity(), getBlockedProfiles(), getDishSuggestions(), getFeedback(),
    listBackups().catch(() => null),
  ]);
  // One card per reported thing.
  const targets = [...new Map(reports.map((r) => [`${r.target_type}:${r.target_id}`, r])).values()];

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold">Admin</h1>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Open reports <span className="text-sm text-muted">{targets.length}</span></h2>
        {targets.length === 0 && <p className="text-sm text-muted">Nothing reported. 🎉</p>}
        {targets.map((r) => {
          const all = reports.filter((x) => x.target_type === r.target_type && x.target_id === r.target_id);
          const hidden = r.target_status === "hidden" || r.target_status === "blocked";
          return (
            <article key={r.id} className="card flex flex-col gap-2 text-sm">
              <p className="text-xs text-muted">
                {r.target_type.replace("_", " ")} by {r.author_username ? <Link href={`/u/${r.author_username}`} className="link">@{r.author_username}</Link> : "?"}
                {" · "}{r.reports_on_target} report{r.reports_on_target === 1 ? "" : "s"}
                {r.target_status && r.target_status !== "published" && r.target_status !== "visible" && r.target_status !== "active" && <> · <strong>{r.target_status}</strong></>}
              </p>
              <p className="whitespace-pre-line">{r.preview ?? "(gone)"}</p>
              {r.link && <Link href={r.link} className="link text-xs">Open</Link>}
              <ul className="text-xs text-muted">
                {all.map((x) => (
                  <li key={x.id}>
                    {REPORT_REASONS[x.reason as keyof typeof REPORT_REASONS] ?? x.reason} — @{x.reporter}, {when(x.created_at)}
                    {x.details && <>: “{x.details}”</>}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-2">
                <HideButton type={r.target_type} id={r.target_id} hidden={hidden} />
                {r.author_id && <BlockButton profileId={r.author_id} />}
                <form action={dismissReports}>
                  <input type="hidden" name="target_type" value={r.target_type} />
                  <input type="hidden" name="target_id" value={r.target_id} />
                  <button className="text-xs text-muted hover:text-accent">Dismiss</button>
                </form>
              </div>
            </article>
          );
        })}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Dish suggestions <span className="text-sm text-muted">{suggestions.length}</span></h2>
        {suggestions.length === 0 && <p className="text-sm text-muted">None waiting.</p>}
        {suggestions.map((d) => (
          <article key={d.id} className="card flex flex-col gap-2 text-sm">
            <p>
              <Link href={`/d/${d.slug}`} className="font-medium link">{d.name}</Link>
              {d.local_name && <span className="ml-2 text-muted">{d.local_name}</span>}
              <span className="text-muted"> · {d.category}{d.country ? ` · ${d.country}` : ""} · {d.versions} version{d.versions === 1 ? "" : "s"} · by @{d.username}</span>
            </p>
            <p className="text-muted">{d.description}</p>
            <div className="flex gap-2">
              {[["1", "Approve"], ["0", "Reject"]].map(([v, label]) => (
                <form key={v} action={reviewDish}>
                  <input type="hidden" name="dish_id" value={d.id} />
                  <input type="hidden" name="approve" value={v} />
                  <button className={v === "1" ? "btn px-3 py-1" : "btn-ghost px-3 py-1"}>{label}</button>
                </form>
              ))}
            </div>
          </article>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Feedback <span className="text-sm text-muted">{feedback.filter((f) => f.status === "new").length} new</span></h2>
        {feedback.length === 0 && <p className="text-sm text-muted">No feedback yet.</p>}
        {feedback.map((f) => (
          <article key={f.id} className={`card flex flex-col gap-1 text-sm ${f.status === "done" ? "opacity-60" : ""}`}>
            <p className="text-xs text-muted">
              {f.username ? `@${f.username}` : "signed out"} · {when(f.created_at)}
              {f.page && <> · on <Link href={f.page} className="link">{f.page}</Link></>}
              {f.contact && <> · reply to {f.contact}</>}
            </p>
            <p className="whitespace-pre-line">{f.body}</p>
            {f.status === "new" && (
              <form action={markFeedbackDone}>
                <input type="hidden" name="id" value={f.id} />
                <button className="text-xs text-muted hover:text-accent">Mark done</button>
              </form>
            )}
          </article>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Latest posts</h2>
        <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
          {activity.map((a) => (
            <li key={`${a.kind}:${a.id}`} className="flex flex-wrap items-center gap-2 p-3 text-sm">
              <span className="w-20 text-xs text-muted">{a.kind.replace("_", " ")}</span>
              <Link href={a.link} className="min-w-0 flex-1 truncate hover:text-accent">{a.text}</Link>
              <span className="text-xs text-muted">@{a.username} · {when(a.created_at)}</span>
              {a.status === "hidden" && <span className="text-xs font-medium">hidden</span>}
              <HideButton type={a.kind} id={a.id} hidden={a.status === "hidden"} />
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Blocked accounts</h2>
        {blocked.length === 0 && <p className="text-sm text-muted">None.</p>}
        {blocked.map((b) => (
          <form key={b.id} action={setBlocked} className="card flex items-center justify-between gap-2 text-sm">
            <span><Link href={`/u/${b.username}`} className="link">{b.display_name}</Link> · blocked {when(b.blocked_at)}</span>
            <input type="hidden" name="profile_id" value={b.id} />
            <input type="hidden" name="block" value="0" />
            <button className="btn-ghost px-3 py-1">Unblock</button>
          </form>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Backups</h2>
        <p className="text-sm text-muted">
          A copy of the whole database is saved every day in a private storage bucket; the newest {KEEP} are kept.
          Download one now and then and keep it somewhere else too (photos aren&apos;t included).
        </p>
        <form action={backupNow}><button className="btn-ghost px-3 py-1">Back up now</button></form>
        {backups === null && <p className="text-sm text-accent">Couldn&apos;t list backups. Check the storage settings in docs/deploy.md.</p>}
        {backups?.length === 0 && <p className="text-sm text-muted">No backups yet.</p>}
        {backups && backups.length > 0 && (
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface text-sm">
            {backups.map((b) => (
              <li key={b.name} className="flex items-center justify-between gap-2 p-3">
                <a href={`/admin/backups/${b.name}`} className="link" download>{b.name}</a>
                <span className="text-xs text-muted">{(b.size / 1024).toFixed(0)} KB</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
