import type { Metadata } from "next";

import { LayeredCard } from "@/components/common/layered-card";
import { fetchDocContent, fetchResource } from "@/components/docs/docs-data";
import { TiptapViewer } from "@/components/docs/tiptap-viewer";
import {
  BreadcrumbJsonLd,
  SoftwareApplicationJsonLd,
} from "@/components/seo/json-ld";
import { ResourceHeader } from "@/features/resource/components/resource-header";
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

  const description = resource.summary || resource.name;
  const url = `${siteConfig.url}/${slug}/${name}`;
  const ogImage =
    resource.icon_url ||
    `${siteConfig.url}/api/og?title=${encodeURIComponent(resource.name)}&description=${encodeURIComponent(description)}`;

  return {
    alternates: { canonical: url },
    description,
    keywords: [resource.name, resource.resource_type, "Minecraft", "我的世界"],
    openGraph: {
      description,
      images: [{ alt: resource.name, height: 630, url: ogImage, width: 1200 }],
      title: resource.name,
      type: "article",
      url,
    },
    title: resource.name,
    twitter: {
      card: "summary_large_image",
      description,
      images: [ogImage],
      title: resource.name,
    },
  };
};

export default async function ResourceOverviewPage({ params }: PageParams) {
  const { slug, name } = await params;

  const resource = await fetchResource(slug, name);
  if (!resource) {
    // Layout handles notFound
    return null;
  }

  // null = overview
  const docDetail = await fetchDocContent(resource.id, null);

  const breadcrumbItems = [
    { name: "Home", url: siteConfig.url },
    {
      name: resource.resource_type,
      url: `${siteConfig.url}/${resource.resource_type}s`,
    },
    { name: resource.name, url: `${siteConfig.url}/${slug}/${name}` },
  ];

  return (
    <>
      <BreadcrumbJsonLd items={breadcrumbItems} />
      <SoftwareApplicationJsonLd
        author={resource.owner.name || resource.owner.handle}
        description={resource.summary || resource.name}
        downloadCount={resource.downloads}
        image={resource.icon_url ?? undefined}
        name={resource.name}
        url={`${siteConfig.url}/${slug}/${name}`}
      />
      <LayeredCard>
        <ResourceHeader className="p-4 sm:p-6" resource={resource} />
        <LayeredCard.Content className="p-4 sm:p-6 lg:p-6">
          <TiptapViewer content={docDetail?.content_html ?? ""} />
        </LayeredCard.Content>
      </LayeredCard>
    </>
  );
}
