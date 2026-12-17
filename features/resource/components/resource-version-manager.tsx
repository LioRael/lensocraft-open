"use client";

import type { Route } from "next";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useCallback } from "react";

import { Button } from "@/components/ui/button";
import type { Resource, ResourceVersion } from "@/features/resource/types";

import { VersionList } from "./version-list";

interface ResourceVersionManagerProps {
  resource: Resource;
  versions: ResourceVersion[];
}

export const ResourceVersionManager = ({
  resource,
  versions,
}: ResourceVersionManagerProps) => {
  const t = useTranslations("resource.versions.manage");

  const manageVersionsHref =
    `/${resource.owner.handle}/${resource.slug}/manage/versions` as Route;
  const createVersionHref = `${manageVersionsHref}/new` as Route;

  const renderRowActions = useCallback(
    (version: ResourceVersion) => {
      if (
        version.status === "published" &&
        !(
          process.env.NEXT_PUBLIC_RESOURCE_API_URL &&
          resource.status === "draft"
        )
      ) {
        return (
          <span className="text-muted-foreground text-xs">
            {t("actions.published")}
          </span>
        );
      }

      if (version.status === "archived" || version.status === "pending") {
        const statusLabel =
          version.status === "archived"
            ? t("actions.archived")
            : t("actions.pending");

        return (
          <span className="text-muted-foreground text-xs">{statusLabel}</span>
        );
      }

      const publishHref =
        `${manageVersionsHref}/${version.id}/publish` as Route;
      const actionLabel =
        version.status === "rejected"
          ? t("actions.republish")
          : t("actions.publish");

      return (
        <Link href={publishHref}>
          <Button size="sm" variant="outline">
            {actionLabel}
          </Button>
        </Link>
      );
    },
    [manageVersionsHref, t, resource.status]
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Link href={createVersionHref}>
          <Button>{t("actions.create")}</Button>
        </Link>
      </div>
      <VersionList
        actionsHeaderLabel={t("columns.actions")}
        renderRowActions={renderRowActions}
        versions={versions}
      />
    </div>
  );
};
