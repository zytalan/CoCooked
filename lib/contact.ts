/**
 * Privacy / legal contact shown on /privacy and /terms. GDPR (Art. 13) and
 * Quebec's Law 25 expect a way to reach whoever is responsible for the data;
 * set CONTACT_EMAIL in Vercel. Without it the pages point at the feedback form.
 */
export function contactEmail(): string | null {
  const e = process.env.CONTACT_EMAIL?.trim();
  return e && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}
