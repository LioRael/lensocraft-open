import type { MetadataRoute } from "next";

import { siteConfig } from "@/lib/seo";

export const dynamic = "force-dynamic";

const buildStaticPages = (): MetadataRoute.Sitemap => {
  const explorePaths = [
    "mods",
    "plugins",
    "maps",
    "resourcepacks",
    "shaderpacks",
    "datapacks",
    "modpacks",
  ];

  const explorePages: MetadataRoute.Sitemap = explorePaths.map((path) => ({
    changeFrequency: "daily",
    lastModified: new Date(),
    priority: 0.9,
    url: `${siteConfig.url}/explore/${path}`,
  }));

  return [
    {
      changeFrequency: "daily",
      lastModified: new Date(),
      priority: 1,
      url: siteConfig.url,
    },
    ...explorePages,
    {
      changeFrequency: "monthly",
      lastModified: new Date(),
      priority: 0.3,
      url: `${siteConfig.url}/privacy`,
    },
    {
      changeFrequency: "monthly",
      lastModified: new Date(),
      priority: 0.3,
      url: `${siteConfig.url}/terms`,
    },
  ];
};

const resourceBatch = async (cursor: string) => {
  const response = await fetch(
    new URL(
      `catalog/sitemap?after=${encodeURIComponent(cursor)}`,
      `${process.env.NEXT_PUBLIC_RESOURCE_API_URL ?? process.env.NEXT_PUBLIC_API_URL}/`
    ),
    { cache: "no-store" }
  );
  if (!response.ok) {
    throw new Error(`Resource sitemap unavailable (${response.status})`);
  }
  const data = (await response.json()) as {
    items: { handle: string; slug: string; updated_at: string }[];
    next_cursor: string | null;
  };
  return data;
};
const nextCursor = (value: string, previous: string) => {
  if (value === previous) {
    throw new Error("Resource sitemap cursor did not advance");
  }
  return value;
};
const fetchResourcePages = async (): Promise<MetadataRoute.Sitemap> => {
  const pages: MetadataRoute.Sitemap = [];
  let cursor = "";
  for (let page = 0; page < 100; page += 1) {
    const data = await resourceBatch(cursor);
    pages.push(
      ...data.items.map((resource) => ({
        changeFrequency: "weekly" as const,
        lastModified: new Date(resource.updated_at),
        priority: 0.8,
        url: `${siteConfig.url}/${resource.handle}/${resource.slug}`,
      }))
    );
    if (!data.next_cursor) {
      return pages;
    }
    cursor = nextCursor(data.next_cursor, cursor);
  }
  throw new Error("Resource sitemap requires splitting beyond 50,000 entries");
};
const sitemap = async (): Promise<MetadataRoute.Sitemap> => [
  ...buildStaticPages(),
  ...(await fetchResourcePages()),
];
export default sitemap;
