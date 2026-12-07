import type { Metadata } from "next";
import Link from "next/link";
import { DELETION_SUMMARY } from "@/lib/account-core";
import { config } from "@/lib/config";

export const metadata: Metadata = { title: "Privacy" };

const UPDATED = "6 December 2026";

/**
 * Plain-language privacy page (roadmap item 17). Keep it in step with the
 * code: if a feature starts storing or sending something new, add it here.
 */
export default function PrivacyPage() {
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-5 text-[15px] leading-relaxed">
      <header>
        <h1 className="text-2xl font-semibold">Privacy</h1>
        <p className="text-sm text-muted">Last updated {UPDATED}</p>
      </header>

      <p>
        CoCooked is a small, non-commercial project. There are no ads, nothing is sold, and your data is used only to
        run the site. This page says what we keep, who can see it and how to delete it.
      </p>

      <section>
        <h2 className="mb-1 text-lg font-medium">What you can read without an account</h2>
        <p>Nothing about you is stored when you only browse. Your grocery list stays in your own browser.</p>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">What we keep when you sign up</h2>
        <ul className="list-disc pl-5">
          <li><strong>Your email address and password</strong>, held by our sign-in provider (Supabase). The password is stored only as a hash. Your email is never shown to other people.</li>
          <li><strong>Your profile</strong>: username, display name and bio.</li>
          <li><strong>What you post</strong>: recipes, cook logs (rating, taste tags, notes, date), photos, comments and questions, who you follow, reports and feedback.</li>
          <li><strong>Photos</strong> are re-saved as smaller images when you upload them. Hidden details such as location and camera data are removed.</li>
        </ul>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">Who can see it</h2>
        <p>
          Your profile, published recipes, cook logs, photos, comments and follows are public: anyone can read them,
          signed in or not. Published recipes are shared under{" "}
          <a href={config.recipeLicence.url} className="link" rel="license">{config.recipeLicence.label}</a>, so others
          may copy and adapt them, with credit and not for commercial use (see the{" "}
          <Link href="/terms#recipes" className="link">terms</Link>). Reports and feedback are seen only by the site admin.
        </p>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">Services that handle your data</h2>
        <ul className="list-disc pl-5">
          <li><strong>Vercel</strong> hosts the site. Its analytics count page views without cookies and without identifying you.</li>
          <li><strong>Supabase</strong> stores the database, photos, backups and sign-in, in the United States.</li>
          <li><strong>Gmail</strong> sends the sign-in and confirmation emails.</li>
          <li>
            <strong>Anthropic (Claude)</strong>: when you use &ldquo;Paste a recipe&rdquo;, the text you paste may be sent
            to Claude to sort it into ingredients and steps. We keep only a note that an import happened, not the text.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">Cookies</h2>
        <p>
          Only the ones needed to keep you signed in, plus two short-lived ones that remember an invite code or the page to
          return to after signing in. No tracking or advertising cookies.
        </p>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">Your choices</h2>
        <ul className="list-disc pl-5">
          <li>Edit or remove your recipes, comments and profile at any time.</li>
          <li><strong>Download your data</strong> from <Link href="/account" className="link">your account page</Link> as a JSON file.</li>
          <li>
            <strong>Delete your account</strong> from the same page. Deleted: {DELETION_SUMMARY.deleted}. Kept:{" "}
            {DELETION_SUMMARY.kept}.
          </li>
          <li>The site keeps daily backups for 14 days, so deleted data disappears from them within two weeks.</li>
        </ul>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">Questions</h2>
        <p>
          Use the <Link href="/feedback?from=/privacy" className="link">feedback form</Link>. If we change this page in a
          way that matters, we&apos;ll say so on the site.
        </p>
      </section>
    </article>
  );
}
