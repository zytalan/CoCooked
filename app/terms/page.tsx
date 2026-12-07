import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine } from "@/components/contact-line";
import { config } from "@/lib/config";

export const metadata: Metadata = { title: "Terms" };

const UPDATED = "7 December 2026";

/**
 * Plain-language terms (roadmap item 17). The licence comes from
 * config.recipeLicence (D1, decided 2026-12-07: CC BY-NC-SA 4.0).
 */
export default function TermsPage() {
  const lic = config.recipeLicence;
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-5 text-[15px] leading-relaxed">
      <header>
        <h1 className="text-2xl font-semibold">Terms</h1>
        <p className="text-sm text-muted">Last updated {UPDATED}</p>
      </header>

      <section>
        <h2 className="mb-1 text-lg font-medium">The short version</h2>
        <p>
          TwistDish is a small, non-commercial place to share versions of dishes and say how they turned out. Post
          your own recipes, credit where ideas came from, be kind, and check ingredients yourself if you have allergies.
        </p>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">Your account</h2>
        <ul className="list-disc pl-5">
          <li>
            You need to be at least 13 to have an account, or older if the law where you live sets a higher age for
            using a service like this without a parent&apos;s permission.
          </li>
          <li>One person per account. Keep your password to yourself; you&apos;re responsible for what your account posts.</li>
          <li>
            You can download your data or delete your account at any time from{" "}
            <Link href="/account" className="link">your account page</Link>. See{" "}
            <Link href="/privacy" className="link">Privacy</Link> for what that removes.
          </li>
        </ul>
      </section>

      <section id="recipes">
        <h2 className="mb-1 text-lg font-medium">Recipes you publish</h2>
        <p>
          Every recipe published on TwistDish is shared under{" "}
          <a href={lic.url} className="link" rel="license">{lic.label}</a>. That means anyone, including TwistDish,
          may copy and adapt it, as long as they credit the cook, don&apos;t use it commercially, and share their
          version under the same licence.
        </p>
        <ul className="mt-2 list-disc pl-5">
          <li>A twist keeps the licence of the version it came from, and credits it automatically.</li>
          <li>Recipes published under CC BY-SA 4.0 before {UPDATED} keep that licence. Each recipe page shows its own.</li>
          <li>
            Only publish recipes you wrote or adapted yourself. If you started from a book, site or relative, say so
            in the source note. Don&apos;t paste someone else&apos;s published recipe text or photos word for word.
          </li>
        </ul>
      </section>

      <section id="copyright">
        <h2 className="mb-1 text-lg font-medium">If something here copies your work</h2>
        <p>
          Use the Report link on it and pick &ldquo;Copied without permission&rdquo;, or <ContactLine from="/terms" />. Say what was
          copied and where your original is. We remove material that infringes, and repeat infringers lose their accounts.
        </p>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">Photos, cook logs and comments</h2>
        <p>
          You keep the rights to these. By posting them you let TwistDish show them on the site, in link previews and in
          its backups. If you delete them, or your account, they stop being shown.
        </p>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">House rules</h2>
        <ul className="list-disc pl-5">
          <li>Be kind. No harassment, hate, or personal attacks.</li>
          <li>No spam, ads or links posted only to promote something.</li>
          <li>Don&apos;t post advice you know is unsafe, and flag real risks (raw egg, alcohol, common allergens).</li>
          <li>Rate what you actually cooked. Cook logs are what rank versions, so don&apos;t fake them.</li>
        </ul>
        <p className="mt-2">
          Anyone can report a post. The admin reviews reports and may hide posts or stop an account from posting.
        </p>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">Food safety</h2>
        <p>
          Recipes come from home cooks and aren&apos;t tested by TwistDish. Allergen, alcohol and diet labels are worked
          out automatically from the ingredient list, so they can be wrong or incomplete, and suggested swaps are
          untested until someone cooks them. Read the ingredients yourself, especially when cooking for someone with
          an allergy. You cook at your own risk.
        </p>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">The site itself</h2>
        <p>
          TwistDish is provided as it is, without guarantees, by a single volunteer. Features may change, and the site
          may pause or close; if it closes for good, you&apos;ll get notice and time to download your data. As far as
          the law allows, TwistDish isn&apos;t liable for losses from using the site or its recipes.
        </p>
      </section>

      <section>
        <h2 className="mb-1 text-lg font-medium">Law, changes and questions</h2>
        <p>
          These terms are governed by the laws of Ontario, Canada. That doesn&apos;t take away any protection the law
          where you live gives you that can&apos;t be waived. If these terms change in a way that matters, the site will
          say so before the change applies. For questions, <ContactLine from="/terms" />.
        </p>
      </section>
    </article>
  );
}
