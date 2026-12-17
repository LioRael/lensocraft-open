import type { Metadata } from "next";
import { headers } from "next/headers";

import { LayeredCard } from "@/components/common/layered-card";
import { fetchResource } from "@/components/docs/docs-data";
import { getResourceVersionsServer } from "@/features/resource/api";
import { ResourceVersionManager } from "@/features/resource/components/resource-version-manager";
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

  return {
    alternates: {
      canonical: `${siteConfig.url}/${slug}/${name}/manage/versions`,
    },
    title: `Versions - ${resource.name}`,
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

export default async function VersionsManagePage({ params }: PageParams) {
  const { slug, name } = await params;

  const resource = await fetchResource(slug, name);
  if (!resource) {
    return null;
  }

  const cookie = await getRequestCookie();
  const versionItems = await fetchVersions(slug, name, cookie);
  const versions = versionItems.map(mapVersionResponse);

  return (
    <LayeredCard>
      <LayeredCard.Content className="p-4 sm:p-6 lg:p-6">
        <ResourceVersionManager resource={resource} versions={versions} />
      </LayeredCard.Content>
    </LayeredCard>
  );
}
