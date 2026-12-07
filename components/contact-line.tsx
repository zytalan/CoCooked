import Link from "next/link";
import { contactEmail } from "@/lib/contact";

/** "email us at … or use the feedback form", whichever exists. */
export function ContactLine({ from }: { from: string }) {
  const email = contactEmail();
  const form = <Link href={`/feedback?from=${from}`} className="link">feedback form</Link>;
  return email ? (
    <>email <a href={`mailto:${email}`} className="link">{email}</a> or use the {form}</>
  ) : (
    <>use the {form} and leave an email address so we can reply</>
  );
}
