"use client";

import type { Route } from "next";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { publishResource } from "@/features/resource/api";
import { usePublishResourceVersion } from "@/features/resource/queries";
import type {
  Resource,
  ResourceVersionResponse,
  VersionStatus,
} from "@/features/resource/types";

interface ResourceVersionPublishProps {
  resource: Resource;
  version: ResourceVersionResponse;
}

const publishableStatuses = new Set<VersionStatus>(["draft", "rejected"]);

const renderBadgeList = (items: string[], emptyLabel: string) => {
  if (items.length === 0) {
    return <span className="text-muted-foreground text-sm">{emptyLabel}</span>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <Badge key={item} size="sm" variant="outline">
          {item}
        </Badge>
      ))}
    </div>
  );
};

const usePublishLabels = () => {
  const tManage = useTranslations("resource.versions.manage");
  const tVersions = useTranslations("resource.versions");
  const tPublish = useTranslations("resource.versions.publish");

  const statusLabels: Record<VersionStatus, string> = {
    archived: tManage("actions.archived"),
    draft: tManage("actions.draft"),
    pending: tManage("actions.pending"),
    published: tManage("actions.published"),
    rejected: tManage("actions.rejected"),
  };

  const releaseTypeLabels = {
    alpha: tVersions("releaseType.alpha"),
    beta: tVersions("releaseType.beta"),
    release: tVersions("releaseType.release"),
  } as const;

  return { releaseTypeLabels, statusLabels, tManage, tPublish, tVersions };
};

const getNotice = (
  isPublishable: boolean,
  isPublished: boolean,
  statusLabel: string,
  tPublish: ReturnType<typeof useTranslations<"resource.versions.publish">>
) => {
  if (isPublishable) {
    return null;
  }
  if (isPublished) {
    return {
      description: tPublish("notice.published.description"),
      title: tPublish("notice.published.title"),
      variant: "success" as const,
    };
  }
  return {
    description: tPublish("notice.unavailable.description", {
      status: statusLabel,
    }),
    title: tPublish("notice.unavailable.title"),
    variant: "warning" as const,
  };
};

const getPrimaryActionLabel = (
  isPending: boolean,
  isPublishable: boolean,
  statusLabel: string,
  versionStatus: VersionStatus,
  tManage: ReturnType<typeof useTranslations<"resource.versions.manage">>
) => {
  if (isPending) {
    return tManage("actions.publishing");
  }
  if (!isPublishable) {
    return statusLabel;
  }
  return versionStatus === "rejected"
    ? tManage("actions.republish")
    : tManage("actions.publish");
};

const publicationState = (
  resource: Resource,
  version: ResourceVersionResponse
) => {
  const publishProject =
    Boolean(process.env.NEXT_PUBLIC_RESOURCE_API_URL) &&
    resource.status === "draft";
  return {
    isPublishable:
      publishableStatuses.has(version.status) ||
      (publishProject && version.status === "published"),
    publishProject,
  };
};

export const ResourceVersionPublish = ({
  resource,
  version,
}: ResourceVersionPublishProps) => {
  const router = useRouter();
  const { releaseTypeLabels, statusLabels, tManage, tPublish, tVersions } =
    usePublishLabels();
  const publishVersion = usePublishResourceVersion(
    resource.owner.handle,
    resource.slug
  );
  const { publishProject, isPublishable } = publicationState(resource, version);
  const statusLabel = statusLabels[version.status];
  const manageVersionsHref =
    `/${resource.owner.handle}/${resource.slug}/manage/versions` as Route;
  const notice = getNotice(
    isPublishable,
    version.status === "published",
    statusLabel,
    tPublish
  );
  const primaryActionLabel = getPrimaryActionLabel(
    publishVersion.isPending,
    isPublishable,
    statusLabel,
    version.status,
    tManage
  );

  const handlePublish = useCallback(async () => {
    if (!isPublishable) {
      return;
    }
    try {
      if (version.status !== "published") {
        await publishVersion.mutateAsync(version.id);
      }
      if (publishProject) {
        await publishResource(resource.owner.handle, resource.slug);
      }
      toastManager.add({
        description: tManage("toast.publishSuccess.description"),
        title: tManage("toast.publishSuccess.title"),
        type: "success",
      });
      router.push(manageVersionsHref);
    } catch {
      toastManager.add({
        description: tManage("toast.publishError.description"),
        title: tManage("toast.publishError.title"),
        type: "error",
      });
    }
  }, [
    isPublishable,
    publishVersion,
    version.id,
    version.status,
    publishProject,
    resource.owner.handle,
    resource.slug,
    tManage,
    router,
    manageVersionsHref,
  ]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-semibold text-2xl">{tPublish("title")}</h1>
        <p className="text-muted-foreground text-sm">
          {tPublish("description")}
        </p>
      </div>

      <div className="space-y-4 rounded-xl border border-border/60 bg-muted/20 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-lg">
            {version.version_number}
          </span>
          {version.name ? (
            <span className="text-muted-foreground text-sm">
              {version.name}
            </span>
          ) : null}
          <Badge size="sm" variant="netural">
            {releaseTypeLabels[version.version_type]}
          </Badge>
          <Badge size="sm" variant="outline">
            {statusLabel}
          </Badge>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <p className="text-muted-foreground text-xs uppercase tracking-wide">
              {tPublish("fields.gameVersions")}
            </p>
            {renderBadgeList(
              version.game_versions ?? [],
              tVersions("emptyValue")
            )}
          </div>
          <div className="space-y-2">
            <p className="text-muted-foreground text-xs uppercase tracking-wide">
              {tPublish("fields.loaders")}
            </p>
            {renderBadgeList(version.loaders ?? [], tVersions("emptyValue"))}
          </div>
        </div>
      </div>

      {notice ? (
        <Alert variant={notice.variant}>
          <AlertTitle>{notice.title}</AlertTitle>
          <AlertDescription>{notice.description}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button render={<Link href={manageVersionsHref} />} variant="outline">
          {tPublish("actions.back")}
        </Button>
        <Button
          disabled={!isPublishable || publishVersion.isPending}
          onClick={handlePublish}
        >
          {publishProject
            ? tManage("actions.publishResource")
            : primaryActionLabel}
        </Button>
      </div>
    </div>
  );
};
