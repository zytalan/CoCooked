import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const db = await getDb();
  const dishes = await db.query<{ slug: string; updated: string }>(
    `select d.slug, coalesce(max(r.updated_at), d.created_at) as updated
       from dishes d left join recipes r on r.dish_id = d.id and r.status = 'published'
      where d.status = 'active' group by d.id`,
  );
  const recipes = await db.query<{ id: string; updated_at: string }>(
    `select r.id, r.updated_at from recipes r join dishes d on d.id = r.dish_id
      where r.status = 'published' and d.status = 'active'`,
  );
  const challenges = await db.query<{ slug: string }>("select slug from challenges");
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/pantry`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/challenges`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.2 },
    ...challenges.map((c) => ({ url: `${base}/challenges/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.5 })),
    ...dishes.map((d) => ({ url: `${base}/d/${d.slug}`, lastModified: new Date(d.updated), changeFrequency: "weekly" as const, priority: 0.8 })),
    ...recipes.map((r) => ({ url: `${base}/r/${r.id}`, lastModified: new Date(r.updated_at), changeFrequency: "weekly" as const, priority: 0.7 })),
  ];
}
