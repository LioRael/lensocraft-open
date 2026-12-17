import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CollectionPageJsonLd } from "@/components/seo/json-ld";
import { ResourceList } from "@/features/resource/components/resource-list";
import { ResourceListSkeleton } from "@/features/resource/components/resource-list-skeleton";
import { ResourceToolbar } from "@/features/resource/components/resource-toolbar";
import { resourceTypeConfig } from "@/features/resource/config";
import { DynamicFilters } from "@/features/resource/filters/dynamic-filters";
import { exploreResourcesOptions } from "@/features/resource/queries";
import type { ExploreParams, ResourceType } from "@/features/resource/types";
import { RESOURCE_TYPES } from "@/features/resource/types";
import { generatePageMetadata, siteConfig } from "@/lib/seo";

interface PageParams {
  type: string;
}

interface PageProps {
  params: Promise<PageParams>;
  searchParams: Promise<{ game_id?: string }>;
}

// URL slug to ResourceType mapping
const slugToType: Record<string, ResourceType> = {
  datapacks: "datapack",
  maps: "map",
  modpacks: "modpack",
  mods: "mod",
  plugins: "plugin",
  resourcepacks: "resourcepack",
  shaderpacks: "shaderpack",
};

const typeToSlug: Record<ResourceType, string> = {
  datapack: "datapacks",
  map: "maps",
  mod: "mods",
  modpack: "modpacks",
  plugin: "plugins",
  resourcepack: "resourcepacks",
  shaderpack: "shaderpacks",
};

const isValidResourceSlug = (slug: string): slug is keyof typeof slugToType =>
  slug in slugToType;

export const generateStaticParams = () =>
  RESOURCE_TYPES.map(({ id }) => ({
    type: typeToSlug[id],
  }));

export const generateMetadata = async ({
  params,
}: PageProps): Promise<Metadata> => {
  const { type: slug } = await params;

  if (!isValidResourceSlug(slug)) {
    return {};
  }

  const resourceType = slugToType[slug];
  const config = resourceTypeConfig[resourceType];
  const t = await getTranslations(config.translationNamespace);

  return generatePageMetadata({
    description: t(config.seo.descriptionKey),
    path: `/explore/${slug}`,
    title: t(config.seo.titleKey),
  });
};

const prepareExplore = async (
  resourceType: ResourceType,
  game: "minecraft" | "hytale"
) => {
  const config = resourceTypeConfig[resourceType];
  const queryClient = new QueryClient();

  const [tResource, tType] = await Promise.all([
    getTranslations("resource"),
    getTranslations(config.translationNamespace),
  ]);

  const defaultParams: ExploreParams = {
    game_id: game,
    limit: 20,
    order: "desc",
    status: "published",
    type: resourceType,
    visibility: "public",
  };

  await queryClient.prefetchQuery(exploreResourcesOptions(defaultParams));

  return { config, defaultParams, queryClient, tResource, tType };
};

export default async function ResourceTypePage({
  params,
  searchParams,
}: PageProps) {
  const { type: slug } = await params;

  if (!isValidResourceSlug(slug)) {
    notFound();
  }

  const search = await searchParams;
  const game = search.game_id === "hytale" ? "hytale" : "minecraft";
  const resourceType = slugToType[slug];
  const { config, defaultParams, queryClient, tResource, tType } =
    await prepareExplore(resourceType, game);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <CollectionPageJsonLd
        description={tType(config.seo.descriptionKey)}
        name={tType(config.seo.titleKey)}
        url={`${siteConfig.url}/explore/${slug}`}
      />
      <DynamicFilters resourceType={resourceType} />
      <section className="flex flex-1 flex-col pb-12">
        <ResourceToolbar
          gameLabel={tResource("filters.game")}
          resourceType={resourceType}
          gridLabel={tResource("toolbar.grid")}
          listLabel={tResource("toolbar.list")}
          searchLabel={tType("toolbar.searchLabel")}
          searchPlaceholder={tType("toolbar.searchPlaceholder")}
          sortByLabel={tResource("toolbar.sortBy")}
          sortLabels={{
            downloads: tResource("toolbar.sort.downloads"),
            followers: tResource("toolbar.sort.followers"),
            relevance: tResource("toolbar.sort.relevance"),
            updated: tResource("toolbar.sort.updated"),
          }}
          viewDensityLabel={tResource("toolbar.viewDensity")}
          viewLabel={tResource("toolbar.view")}
        />
        {/*<SectionHeader
          label={tType("section.label")}
          subtitle={tType("section.subtitle")}
        />*/}
        <Suspense fallback={<ResourceListSkeleton />}>
          <ResourceList
            baseParams={defaultParams}
            resourceType={resourceType}
          />
        </Suspense>
      </section>
    </HydrationBoundary>
  );
}
