"use client";

import { Download, Package } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ResourceVersion } from "@/features/resource/types";
import { cn } from "@/lib/utils";

interface VersionListProps {
  versions: ResourceVersion[];
  className?: string;
  renderRowActions?: (version: ResourceVersion) => React.ReactNode;
  actionsHeaderLabel?: string;
}

const bytesInKilobyte = 1024;
const bytesInMegabyte = bytesInKilobyte * bytesInKilobyte;
const downloadsInThousand = 1000;
const downloadsInTenThousand = 10_000;
const downloadsInMillion = 1_000_000;
interface FileSizeUnits {
  megabyte: string;
  kilobyte: string;
  byte: string;
}

interface CompactSuffixes {
  million: string;
  thousand: string;
}

const formatFileSize = (
  bytes: number,
  locale: string,
  units: FileSizeUnits
): string => {
  const decimalFormatter = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  });
  const integerFormatter = new Intl.NumberFormat(locale);

  if (bytes >= bytesInMegabyte) {
    return `${decimalFormatter.format(bytes / bytesInMegabyte)} ${
      units.megabyte
    }`;
  }
  if (bytes >= bytesInKilobyte) {
    return `${decimalFormatter.format(bytes / bytesInKilobyte)} ${
      units.kilobyte
    }`;
  }
  return `${integerFormatter.format(bytes)} ${units.byte}`;
};

const formatDate = (dateString: string, locale: string): string => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
};

const formatCompactNumber = (
  value: number,
  divisor: number,
  suffix: string,
  locale: string
): string => {
  const compactValue = value / divisor;
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
  }).format(compactValue);

  return `${formatted}${suffix}`;
};

const formatNumber = (
  num: number,
  locale: string,
  suffixes: CompactSuffixes
): string => {
  if (num >= downloadsInMillion) {
    return formatCompactNumber(
      num,
      downloadsInMillion,
      suffixes.million,
      locale
    );
  }
  if (num >= downloadsInTenThousand) {
    return formatCompactNumber(
      num,
      downloadsInThousand,
      suffixes.thousand,
      locale
    );
  }
  return new Intl.NumberFormat(locale).format(num);
};

const releaseTypeBadgeClasses = {
  alpha: "bg-rose-500/10 text-rose-700 dark:text-rose-400",
  beta: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  release: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
} satisfies Record<ResourceVersion["release_type"], string>;

const releaseTypeIndicatorClasses = {
  alpha: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  beta: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  release: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
} satisfies Record<ResourceVersion["release_type"], string>;

export const VersionList = ({
  versions,
  className,
  renderRowActions,
  actionsHeaderLabel,
}: VersionListProps) => {
  const t = useTranslations("resource.versions");
  const locale = useLocale();
  const releaseTypeShortLabels = {
    alpha: t("releaseTypeShort.alpha"),
    beta: t("releaseTypeShort.beta"),
    release: t("releaseTypeShort.release"),
  } as const;
  const releaseTypeLabels = {
    alpha: t("releaseType.alpha"),
    beta: t("releaseType.beta"),
    release: t("releaseType.release"),
  };
  const fileSizeUnits: FileSizeUnits = {
    byte: t("fileSize.byte"),
    kilobyte: t("fileSize.kilobyte"),
    megabyte: t("fileSize.megabyte"),
  };
  const compactSuffixes: CompactSuffixes = {
    million: t("compact.million"),
    thousand: t("compact.thousand"),
  };

  if (versions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Package className="mb-4 size-12 text-muted-foreground" />
        <h3 className="mb-2 font-semibold text-lg">{t("empty.title")}</h3>
        <p className="text-muted-foreground text-sm">
          {t("empty.description")}
        </p>
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      <div className="mb-6">
        <h2 className="font-bold text-2xl">{t("title")}</h2>
        <p className="mt-2 text-muted-foreground text-sm">
          {t("count", { count: versions.length })}
        </p>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[32%]">{t("columns.name")}</TableHead>
            <TableHead className="w-[18%]">
              {t("columns.gameVersion")}
            </TableHead>
            <TableHead className="w-[14%]">{t("columns.platform")}</TableHead>
            <TableHead className="w-[16%]">
              {t("columns.publishedAt")}
            </TableHead>
            <TableHead className="w-[12%] text-right">
              {t("columns.downloads")}
            </TableHead>
            <TableHead className="w-[8%] text-right">
              <span className="sr-only">{t("columns.download")}</span>
            </TableHead>
            {renderRowActions ? (
              <TableHead className="w-[12%] text-right">
                {actionsHeaderLabel ?? t("columns.actions")}
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {versions.map((version) => (
            <TableRow key={version.id}>
              <TableCell className="whitespace-normal py-4">
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full font-semibold text-xs",
                      releaseTypeIndicatorClasses[version.release_type]
                    )}
                  >
                    <span aria-hidden="true">
                      {releaseTypeShortLabels[version.release_type]}
                    </span>
                    <span className="sr-only">
                      {releaseTypeLabels[version.release_type]}
                    </span>
                  </span>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground">
                        {version.version_number}
                      </span>
                      {version.version_name ? (
                        <span className="text-muted-foreground text-sm">
                          {version.version_name}
                        </span>
                      ) : null}
                      <Badge
                        className={cn(
                          "text-xs",
                          releaseTypeBadgeClasses[version.release_type]
                        )}
                        variant="netural"
                      >
                        {releaseTypeLabels[version.release_type]}
                      </Badge>
                    </div>
                    <div className="text-muted-foreground text-xs">
                      {t("size", {
                        size: formatFileSize(
                          version.file_size,
                          locale,
                          fileSizeUnits
                        ),
                      })}
                    </div>
                  </div>
                </div>
              </TableCell>
              <TableCell className="whitespace-normal py-4">
                {version.game_versions.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {version.game_versions.map((gameVersion) => (
                      <Badge key={gameVersion} size="sm" variant="outline">
                        {gameVersion}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <span className="text-muted-foreground text-xs">
                    {t("emptyValue")}
                  </span>
                )}
              </TableCell>
              <TableCell className="whitespace-normal py-4">
                {version.loaders.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {version.loaders.map((loader) => (
                      <Badge key={loader} size="sm" variant="netural">
                        {loader}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <span className="text-muted-foreground text-xs">
                    {t("emptyValue")}
                  </span>
                )}
              </TableCell>
              <TableCell className="py-4 text-muted-foreground">
                {formatDate(version.published_at, locale)}
              </TableCell>
              <TableCell className="py-4 text-right tabular-nums">
                {formatNumber(version.downloads, locale, compactSuffixes)}
              </TableCell>
              <TableCell className="py-4 text-right">
                <Button
                  render={
                    <a
                      aria-label={t("downloadAriaLabel", {
                        version: version.version_number,
                      })}
                      download
                      href={version.file_url}
                    >
                      <Download className="size-4" />
                      <span className="sr-only">{t("download")}</span>
                    </a>
                  }
                  size="icon-sm"
                  variant="ghost"
                />
              </TableCell>
              {renderRowActions ? (
                <TableCell className="py-4 text-right">
                  {renderRowActions(version)}
                </TableCell>
              ) : null}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
