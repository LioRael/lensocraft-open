import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

interface ResourceListSkeletonProps {
  count?: number;
}

interface ResourceGridSkeletonProps {
  count?: number;
}

const createSkeletonKeys = (count: number): string[] => {
  const keys: string[] = [];
  for (let index = 0; index < count; index += 1) {
    keys.push(`skeleton-${index + 1}`);
  }
  return keys;
};

const ListSkeleton = () => (
  <div className="grid-border-color border-b px-4 py-5 lg:px-6">
    <div className="flex gap-4">
      <Skeleton className="size-16 shrink-0 rounded-xl" />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-48 shrink-0" />
              <Badge size="sm" variant="outline">
                <Skeleton className="h-3 w-12" />
              </Badge>
              <Badge
                className="hidden shrink-0 sm:inline-flex"
                size="sm"
                variant="secondary"
              >
                <Skeleton className="h-3 w-16" />
              </Badge>
            </div>
            <Skeleton className="mt-1 h-4 w-3/4" />
          </div>

          <Skeleton className="size-8 shrink-0 rounded-md" />
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground text-xs">
          <Skeleton className="h-3.5 w-24" />

          <span className="text-border">•</span>

          <Skeleton className="h-3.5 w-12" />

          <Skeleton className="h-3.5 w-10" />

          <Skeleton className="h-3.5 w-14" />
        </div>
      </div>
    </div>
  </div>
);

const GridSkeleton = () => (
  <div className="grid-border-color border-r border-b p-4 lg:p-5">
    <div className="flex h-full flex-col gap-3">
      <div className="flex items-start gap-3">
        <Skeleton className="size-12 shrink-0 rounded-lg" />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-32 shrink-0" />
            <Badge size="sm" variant="outline">
              <Skeleton className="h-3 w-12" />
            </Badge>
          </div>
          <Skeleton className="mt-0.5 h-3 w-24" />
        </div>
      </div>

      <div className="flex-1">
        <Skeleton className="h-4" />
        <Skeleton className="mt-1 h-4 w-4/5" />
      </div>

      <div className="flex items-center justify-between border-border/50 border-t pt-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-3.5 w-10" />

          <Skeleton className="h-3.5 w-8" />
        </div>

        <Skeleton className="size-7 rounded-md" />
      </div>
    </div>
  </div>
);

export const ResourceListSkeleton = ({
  count = 4,
}: ResourceListSkeletonProps) => {
  const skeletonKeys = createSkeletonKeys(count);

  return (
    <div className="grid">
      {skeletonKeys.map((key) => (
        <ListSkeleton key={key} />
      ))}
    </div>
  );
};

export const ResourceGridSkeleton = ({
  count = 4,
}: ResourceGridSkeletonProps) => {
  const skeletonKeys = createSkeletonKeys(count);

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3">
      {skeletonKeys.map((key) => (
        <GridSkeleton key={key} />
      ))}
    </div>
  );
};
