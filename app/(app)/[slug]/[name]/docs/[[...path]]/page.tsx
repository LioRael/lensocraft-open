import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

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
  params: Promise<{ slug: string; name: string; path?: string[] }>;
}

const buildDocMetadata = (
  resource: { name: string; summary?: string | null; icon_url?: string | null },
  docDetail: { title?: string } | null,
  slug: string,
  name: string,
  docPath: string | null,
  defaultDescription: string
): Metadata => {
  const title =
    docDetail && "title" in docDetail ? docDetail.title : resource.name;
  const description =
    resource.summary || `${resource.name} - ${defaultDescription}`;
  const url = docPath
    ? `${siteConfig.url}/${slug}/${name}/docs/${docPath}`
    : `${siteConfig.url}/${slug}/${name}/docs`;
  const displayTitle = docPath
    ? `${title} - ${resource.name}`
    : `${resource.name} - Docs`;

  return {
    alternates: { canonical: url },
    description,
    openGraph: {
      description,
      images: resource.icon_url ? [{ url: resource.icon_url }] : undefined,
      title: displayTitle,
      type: "article",
      url,
    },
    title: displayTitle,
  };
};

export const generateMetadata = async ({
  params,
}: PageParams): Promise<Metadata> => {
  const { slug, name, path } = await params;
  const docPath = path?.join("/") ?? null;
  const resource = await fetchResource(slug, name);

  if (!resource) {
    return { title: "Not Found" };
  }

  const docDetail = await fetchDocContent(resource.id, docPath);
  const t = await getTranslations("docs");

  return buildDocMetadata(
    resource,
    docDetail,
    slug,
    name,
    docPath,
    t("meta.defaultDescription")
  );
};

const buildBreadcrumbs = (
  resource: { name: string; resource_type: string },
  slug: string,
  name: string,
  path?: string[]
) => [
  { name: "Home", url: siteConfig.url },
  {
    name: resource.resource_type,
    url: `${siteConfig.url}/${resource.resource_type}s`,
  },
  { name: resource.name, url: `${siteConfig.url}/${slug}/${name}` },
  { name: "Docs", url: `${siteConfig.url}/${slug}/${name}/docs` },
  ...(path ?? []).map((segment, index) => ({
    name: segment,
    url: `${siteConfig.url}/${slug}/${name}/docs/${path?.slice(0, index + 1).join("/")}`,
  })),
];

const fetchDocData = async (
  slug: string,
  name: string,
  docPath: string | null
) => {
  const resource = await fetchResource(slug, name);
  if (!resource) {
    return null;
  }
  const docDetail = await fetchDocContent(resource.id, docPath);
  return { docDetail, resource };
};

export default async function DocContentPage({ params }: PageParams) {
  const { slug, name, path } = await params;
  const data = await fetchDocData(slug, name, path?.join("/") ?? null);
  if (!data) {
    return null;
  }

  const { resource, docDetail } = data;
  if (!docDetail) {
    notFound();
  }

  const isDocsHome = !path;
  const showHeader =
    ("kind" in docDetail && docDetail.kind === "overview") || isDocsHome;

  return (
    <>
      <BreadcrumbJsonLd items={buildBreadcrumbs(resource, slug, name, path)} />
      {isDocsHome ? (
        <SoftwareApplicationJsonLd
          author={resource.owner.name || resource.owner.handle}
          description={resource.summary || resource.name}
          downloadCount={resource.downloads}
          image={resource.icon_url ?? undefined}
          name={resource.name}
          url={`${siteConfig.url}/${slug}/${name}`}
        />
      ) : null}
      <LayeredCard>
        {showHeader ? (
          <ResourceHeader className="p-4 sm:p-6" resource={resource} />
        ) : null}
        <LayeredCard.Content className="p-4 sm:p-6 lg:p-6">
          <TiptapViewer content={docDetail?.content_html ?? ""} />
        </LayeredCard.Content>
      </LayeredCard>
    </>
  );
}
