import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { LayeredCard } from "@/components/common/layered-card";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { getTeamServer } from "@/features/team/api";
import { TeamHeader } from "@/features/team/components/team-header";
import { TeamMembers } from "@/features/team/components/team-members";
import { TeamOverview } from "@/features/team/components/team-overview";
import { TeamResources } from "@/features/team/components/team-resources";
import { TeamSettings } from "@/features/team/components/team-settings";
import type { TeamDetail } from "@/features/team/types";
import { siteConfig } from "@/lib/seo";

interface PageParams {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string }>;
}

const getRequestCookie = async (): Promise<string | null> => {
  const requestHeaders = await headers();
  return requestHeaders.get("cookie");
};

export const generateMetadata = async ({
  params,
}: PageParams): Promise<Metadata> => {
  const { slug } = await params;
  const cookie = await getRequestCookie();

  try {
    const team = await getTeamServer(slug, cookie);
    const description = team.description ?? `${team.name} team on Lensocraft`;

    return {
      alternates: {
        canonical: `${siteConfig.url}/${slug}`,
      },
      description,
      openGraph: {
        description,
        images: team.avatar_url ? [{ url: team.avatar_url }] : undefined,
        title: team.name,
        type: "profile",
        url: `${siteConfig.url}/${slug}`,
      },
      title: team.name,
    };
  } catch {
    return { title: "Team Not Found" };
  }
};

const fetchTeam = async (
  slug: string,
  cookie: string | null
): Promise<TeamDetail> => {
  try {
    return await getTeamServer(slug, cookie);
  } catch {
    notFound();
  }
};

export default async function TeamPage({ params, searchParams }: PageParams) {
  const { slug } = await params;
  const { tab } = await searchParams;
  const cookie = await getRequestCookie();
  const t = await getTranslations("team");
  const team = await fetchTeam(slug, cookie);

  const defaultTab = tab ?? "overview";
  const canEdit = team.permissions?.can_edit ?? false;

  return (
    <div className="grid-border-color container border-x py-6">
      <div className="mx-auto max-w-3xl">
        <LayeredCard>
          <TeamHeader team={team} />
          <LayeredCard.Content className="p-4 sm:p-6">
            <Tabs defaultValue={defaultTab}>
              <TabsList className="mb-6" variant="underline">
                <TabsTab value="overview">{t("tabs.overview")}</TabsTab>
                <TabsTab value="members">{t("tabs.members")}</TabsTab>
                <TabsTab value="resources">{t("tabs.resources")}</TabsTab>
                {canEdit ? (
                  <TabsTab value="settings">{t("tabs.settings")}</TabsTab>
                ) : null}
              </TabsList>

              <TabsPanel value="overview">
                <TeamOverview team={team} />
              </TabsPanel>

              <TabsPanel value="members">
                <TeamMembers
                  permissions={team.permissions}
                  teamSlug={team.slug}
                />
              </TabsPanel>

              <TabsPanel value="resources">
                <TeamResources teamSlug={team.slug} />
              </TabsPanel>

              {canEdit ? (
                <TabsPanel value="settings">
                  <TeamSettings team={team} />
                </TabsPanel>
              ) : null}
            </Tabs>
          </LayeredCard.Content>
        </LayeredCard>
      </div>
    </div>
  );
}
