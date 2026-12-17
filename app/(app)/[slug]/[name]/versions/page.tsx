import type { Metadata } from "next";
import { headers } from "next/headers";

import { LayeredCard } from "@/components/common/layered-card";
import { fetchResource } from "@/components/docs/docs-data";
import {
  BreadcrumbJsonLd,
  SoftwareApplicationJsonLd,
} from "@/components/seo/json-ld";
import { getResourceVersionsServer } from "@/features/resource/api";
import { VersionList } from "@/features/resource/components/version-list";
import type { ResourceVersionResponse } from "@/features/resource/types";
import { mapVersionResponse } from "@/features/resource/version-utils";
import { siteConfig } from "@/lib/seo";

interface PageParams {
  params: Promise<{ slug: string; name: string }>;
}

const getRequestCookie = async (): Promise<string | null> => {
  const requestHeaders = await headers();
  return requestHeaders.get("cookie");
};

export const generateMetadata = async ({
  params,
}: PageParams): Promise<Metadata> => {
  const { slug, name } = await params;
  const resource = await fetchResource(slug, name);

  if (!resource) {
    return { title: "Not Found" };
  }

  const description = `${resource.name} 的版本历史`;
  const url = `${siteConfig.url}/${slug}/${name}/versions`;
  const ogImage =
    resource.icon_url ||
    `${siteConfig.url}/api/og?title=${encodeURIComponent(resource.name)}&description=${encodeURIComponent(description)}`;

  return {
    alternates: { canonical: url },
    description,
    keywords: [
      resource.name,
      resource.resource_type,
      "版本",
      "Minecraft",
      "我的世界",
    ],
    openGraph: {
      description,
      images: [{ alt: resource.name, height: 630, url: ogImage, width: 1200 }],
      title: `${resource.name} - 版本历史`,
      type: "article",
      url,
    },
    title: `${resource.name} - 版本历史`,
    twitter: {
      card: "summary_large_image",
      description,
      images: [ogImage],
      title: `${resource.name} - 版本历史`,
    },
  };
};

const fetchVersions = async (
  slug: string,
  name: string,
  cookie: string | null
): Promise<ResourceVersionResponse[]> => {
  try {
    const response = await getResourceVersionsServer(slug, name, cookie);
    return Array.isArray(response) ? response : (response.items ?? []);
  } catch {
    return [];
  }
};

const buildVersionBreadcrumbs = (
  resource: { name: string; resource_type: string },
  slug: string,
  name: string
) => [
  { name: "Home", url: siteConfig.url },
  {
    name: resource.resource_type,
    url: `${siteConfig.url}/${resource.resource_type}s`,
  },
  { name: resource.name, url: `${siteConfig.url}/${slug}/${name}` },
  { name: "版本历史", url: `${siteConfig.url}/${slug}/${name}/versions` },
];

export default async function ResourceVersionsPage({ params }: PageParams) {
  const { slug, name } = await params;

  const resource = await fetchResource(slug, name);
  if (!resource) {
    return null;
  }

  const cookie = await getRequestCookie();
  const versionItems = await fetchVersions(slug, name, cookie);
  const versions = versionItems.map(mapVersionResponse);
  const breadcrumbItems = buildVersionBreadcrumbs(resource, slug, name);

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
        <LayeredCard.Content className="p-4 sm:p-6 lg:p-6">
          <VersionList versions={versions} />
        </LayeredCard.Content>
      </LayeredCard>
    </>
  );
}
