import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine } from "@/components/contact-line";
import { DELETION_SUMMARY } from "@/lib/account-core";
import { config } from "@/lib/config";

export const metadata: Metadata = { title: "Privacy" };

const UPDATED = "7 December 2026";

/**
 * Plain-language privacy page (roadmap item 17). Keep it in step with the
 * code: if a feature starts storing or sending something new, add it here.
 * Written to cover PIPEDA, GDPR/UK GDPR (Art. 13) and Quebec Law 25 notice
 * items; not reviewed by a lawyer.
 */
export default function PrivacyPage() {
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-5 text-[15px] leading-relaxed">
      <header>
        <h1 className="text-2xl font-semibold">Privacy</h1>
        <p className="text-sm text-muted">Last updated {UPDATED}</p>
      </header>

      <p>
        TwistDish is a small, non-commercial project run by one person in Ontario, Canada, who is responsible for the
        personal information on the site. There are no ads, nothing is sold or shared for advertising, and your data
        is used only to run the site. To ask anything about your data, <ContactLine from="/privacy" />.
      </p>

      <section>
        <h2 className="mb-1 text-lg font-medium">What you can read without an account</h2>
        <p>
          Browsing stores nothing about you beyond the short-lived server logs below. Your grocery list stays in your
          own browser.
        </p>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">What we keep</h2>
        <ul className="list-disc pl-5">
          <li><strong>Your email address and password</strong>, held by our sign-in provider (Supabase). The password is stored only as a hash. Your email is never shown to other people.</li>
          <li><strong>Your profile</strong>: username, display name and bio.</li>
          <li><strong>What you post</strong>: recipes, cook logs (rating, taste tags, notes, date), photos, comments and questions, who you follow, reports and feedback.</li>
          <li><strong>Photos</strong> are re-saved as smaller images when you upload them. Hidden details such as location and camera data are removed.</li>
          <li><strong>Server logs</strong>: your IP address, browser and the pages you request, kept briefly by our host for security and troubleshooting.</li>
        </ul>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">Why we use it</h2>
        <ul className="list-disc pl-5">
          <li><strong>To run your account and show what you post</strong>, which is the service you sign up for.</li>
          <li><strong>To keep the site safe and working</strong>: limits on posting, handling reports, backups and server logs. This is our legitimate interest in running a site people can trust.</li>
          <li><strong>To answer you</strong> when you send feedback or a request.</li>
        </ul>
        <p className="mt-2">We don&apos;t use your data for advertising, profiling or automated decisions about you.</p>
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
        <p className="mb-2">
          These providers process data for us under their own data-processing terms. They are based in, or store data
          in, the United States and possibly other countries, whose privacy laws may differ from yours.
        </p>
        <ul className="list-disc pl-5">
          <li><strong>Vercel</strong> hosts the site and keeps the server logs. Its analytics count page views without cookies and without identifying you.</li>
          <li><strong>Supabase</strong> stores the database, photos, backups and sign-in, in the United States.</li>
          <li><strong>Google (Gmail)</strong> sends the sign-in and confirmation emails.</li>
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
        <h2 className="mb-1 text-lg font-medium">How long we keep it</h2>
        <ul className="list-disc pl-5">
          <li>Your account and what you post: until you delete them or your account.</li>
          <li>Daily backups: 14 days, so deleted data disappears from them within two weeks.</li>
          <li>Server logs: a short time, set by our host.</li>
          <li>Feedback sent without an account: until it has been dealt with, or sooner if you ask.</li>
        </ul>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">Your rights</h2>
        <ul className="list-disc pl-5">
          <li><strong>See and take a copy</strong>: <Link href="/account" className="link">your account page</Link> has &ldquo;Download your data&rdquo; (a JSON file).</li>
          <li><strong>Correct</strong>: edit your profile, recipes and comments at any time.</li>
          <li>
            <strong>Delete</strong>: &ldquo;Delete account&rdquo; on the same page. Deleted: {DELETION_SUMMARY.deleted}. Kept:{" "}
            {DELETION_SUMMARY.kept}.
          </li>
          <li><strong>Object to or limit a use</strong>, or anything else: contact us as above. We reply within 30 days.</li>
          <li>
            <strong>Complain</strong>: you can contact your privacy regulator, such as the Office of the Privacy
            Commissioner of Canada, or your local data protection authority in the EU or UK.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">Children</h2>
        <p>
          TwistDish isn&apos;t meant for children under 13, and they may not create an account. If we learn that one
          has, we delete it.
        </p>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">Security and changes</h2>
        <p>
          Data is sent over encrypted connections and access is limited to the site admin. If a breach puts your data at
          risk, we&apos;ll tell the people affected and, where the law requires, the regulator. If this page changes in a
          way that matters, the site will say so.
        </p>
      </section>
    </article>
  );
}
