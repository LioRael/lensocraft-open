import type { Metadata } from "next";
import { headers } from "next/headers";

import { LayeredCard } from "@/components/common/layered-card";
import { fetchResource } from "@/components/docs/docs-data";
import { getResourceVersionServer } from "@/features/resource/api";
import { ResourceVersionPublish } from "@/features/resource/components/resource-version-publish";
import { siteConfig } from "@/lib/seo";

interface PageParams {
  params: Promise<{ slug: string; name: string; versionId: string }>;
}

const getRequestCookie = async (): Promise<string | null> => {
  const requestHeaders = await headers();
  return requestHeaders.get("cookie");
};

export const generateMetadata = async ({
  params,
}: PageParams): Promise<Metadata> => {
  const { slug, name, versionId } = await params;
  const resource = await fetchResource(slug, name);

  if (!resource) {
    return { title: "Not Found" };
  }

  return {
    alternates: {
      canonical: `${siteConfig.url}/${slug}/${name}/manage/versions/${versionId}/publish`,
    },
    title: `Publish Version - ${resource.name}`,
  };
};

export default async function VersionPublishPage({ params }: PageParams) {
  const { slug, name, versionId } = await params;

  const resource = await fetchResource(slug, name);
  if (!resource) {
    return null;
  }

  const cookie = await getRequestCookie();
  const version = await getResourceVersionServer(
    slug,
    name,
    versionId,
    cookie
  ).catch(() => null);

  if (!version) {
    return null;
  }

  return (
    <LayeredCard>
      <LayeredCard.Content className="p-4 sm:p-6 lg:p-6">
        <ResourceVersionPublish resource={resource} version={version} />
      </LayeredCard.Content>
    </LayeredCard>
  );
}
