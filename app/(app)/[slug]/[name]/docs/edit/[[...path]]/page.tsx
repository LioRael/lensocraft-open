import type { Metadata } from "next";

import { fetchResource } from "@/components/docs/docs-data";
import { DocsEditContent } from "@/components/docs/docs-edit-content";
import { siteConfig } from "@/lib/seo";

interface PageParams {
  params: Promise<{ slug: string; name: string; path?: string[] }>;
}

export const generateMetadata = async ({
  params,
}: PageParams): Promise<Metadata> => {
  const { slug, name, path } = await params;
  const docPath = path?.join("/");
  const resource = await fetchResource(slug, name);

  if (!resource) {
    return { title: "Not Found" };
  }

  const title = docPath ? `Edit ${docPath}` : "Edit Docs";
  const canonical = docPath
    ? `${siteConfig.url}/${slug}/${name}/docs/edit/${docPath}`
    : `${siteConfig.url}/${slug}/${name}/docs/edit`;

  return {
    alternates: { canonical },
    title: `${title} - ${resource.name}`,
  };
};

export default async function DocsEditPage({ params }: PageParams) {
  const { slug, name } = await params;

  const resource = await fetchResource(slug, name);
  if (!resource) {
    // Layout handles notFound.
    return null;
  }

  return <DocsEditContent resourceId={resource.id} />;
}
