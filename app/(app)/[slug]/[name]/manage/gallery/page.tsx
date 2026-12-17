import type { Metadata } from "next";

import { LayeredCard } from "@/components/common/layered-card";
import { fetchResource } from "@/components/docs/docs-data";
import { siteConfig } from "@/lib/seo";

interface PageParams {
  params: Promise<{ slug: string; name: string }>;
}

export const generateMetadata = async ({
  params,
}: PageParams): Promise<Metadata> => {
  const { slug, name } = await params;
  const resource = await fetchResource(slug, name);

  if (!resource) {
    return { title: "Not Found" };
  }

  return {
    alternates: {
      canonical: `${siteConfig.url}/${slug}/${name}/manage/gallery`,
    },
    title: `Gallery - ${resource.name}`,
  };
};

export default async function GalleryPage({ params }: PageParams) {
  const { slug, name } = await params;

  const resource = await fetchResource(slug, name);
  if (!resource) {
    return null;
  }

  return (
    <LayeredCard>
      <LayeredCard.Content className="p-4 sm:p-6 lg:p-6">
        {/* <ResourceGalleryForm resource={resource} /> */}
      </LayeredCard.Content>
    </LayeredCard>
  );
}
