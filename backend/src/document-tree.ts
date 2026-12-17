import { fixedKinds } from "./document-input";
import type { DocumentNode } from "./document-store";
interface FolderTree {
  id: string;
  slug: string;
  title: string;
  position: number;
  children: FolderTree[];
  documents: ReturnType<typeof summary>[];
}
const summary = ({ id, slug, title, position }: DocumentNode) => ({
  id,
  position,
  slug,
  title,
});
export const documentTree = (nodes: DocumentNode[], drafts: boolean) => {
  const visible = nodes.filter(
    (node) =>
      node.node_type !== "folder" && (drafts || node.status === "published")
  );
  const children = (parent: string | null): FolderTree[] =>
    nodes
      .filter(
        (node) =>
          node.node_type === "folder" && node.parent_folder_id === parent
      )
      .map((node) => ({
        ...summary(node),
        children: children(node.id),
        documents: visible
          .filter(
            (doc) =>
              doc.node_type === "regular" && doc.parent_folder_id === node.id
          )
          .map(summary),
      }))
      .filter(
        (node) =>
          drafts || node.documents.length > 0 || node.children.length > 0
      );
  return {
    fixed_documents: fixedKinds.map((kind) => {
      const node = visible.find(
        (doc) => doc.node_type === "fixed" && doc.slug === kind
      );
      return {
        exists: Boolean(node),
        is_required: kind === "overview",
        kind,
        status: node?.status ?? "draft",
      };
    }),
    folders: children(null),
    root_documents: visible
      .filter((node) => node.node_type === "regular" && !node.parent_folder_id)
      .map(summary),
    total_count: visible.filter((node) => node.node_type === "regular").length,
  };
};
