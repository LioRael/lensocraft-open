import { notFound } from "next/navigation";

import { fetchDocTree, fetchResource } from "@/components/docs/docs-data";
import { ResourceLayoutShell } from "@/features/resource/components/resource-layout-shell";
import { ResourceProvider } from "@/features/resource/components/resource-provider";

interface LayoutParams {
  params: Promise<{ slug: string; name: string }>;
  children: React.ReactNode;
}

export default async function ResourceLayout({
  params,
  children,
}: LayoutParams) {
  const { slug, name } = await params;
  const basePath = `/${slug}/${name}`;

  const resource = await fetchResource(slug, name);

  if (!resource) {
    notFound();
  }

  const docTree = await fetchDocTree(
    resource.id,
    basePath,
    Boolean(resource.permissions?.can_edit_docs)
  );

  return (
    <ResourceProvider resource={resource}>
      <ResourceLayoutShell basePath={basePath} docTree={docTree}>
        {children}
      </ResourceLayoutShell>
    </ResourceProvider>
  );
}
