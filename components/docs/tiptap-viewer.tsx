/* oxlint-disable react/no-danger */
import type { Content, Extensions, JSONContent } from "@tiptap/core";
import { generateHTML } from "@tiptap/core";
import { Heading } from "@tiptap/extension-heading";
import { Highlight } from "@tiptap/extension-highlight";
import { StarterKit } from "@tiptap/starter-kit";

import { highlightCode } from "@/lib/shiki";

/* ---------------------------------------------------------------------------
 * Types
 * --------------------------------------------------------------------------*/

export interface TiptapViewerProps {
  /** The content to display (HTML string or Tiptap JSON) */
  content: Content;
  /** Additional CSS classes */
  className?: string;
  /** Additional Tiptap extensions */
  extensions?: Extensions;
}

/* ---------------------------------------------------------------------------
 * Helper: Generate heading ID from text
 * --------------------------------------------------------------------------*/

const generateHeadingId = (text: string): string =>
  text
    .toLowerCase()
    .replaceAll(/[^\w\s-]/g, "")
    .replaceAll(/\s+/g, "-")
    .replaceAll(/--+/g, "-")
    .trim();

/* ---------------------------------------------------------------------------
 * Default Extensions
 * --------------------------------------------------------------------------*/

const defaultExtensions: Extensions = [
  StarterKit.configure({
    // Disable default heading, we use custom one with ID support
    codeBlock: {
      HTMLAttributes: {
        class: "not-prose",
      },
    },
    heading: false,
  }),
  // Custom heading extension that generates IDs
  Heading.configure({
    levels: [1, 2, 3, 4, 5, 6],
  }),
  Highlight.configure({
    multicolor: true,
  }),
];

/* ---------------------------------------------------------------------------
 * Helper Functions
 * --------------------------------------------------------------------------*/

interface TiptapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  text?: string;
}

const extractTextFromNode = (node: TiptapNode): string => {
  if (node.text) {
    return node.text;
  }
  if (node.content) {
    return node.content.map(extractTextFromNode).join("");
  }
  return "";
};

/**
 * Generate a unique heading ID, handling duplicates via a counter map
 */
const getUniqueHeadingId = (
  baseId: string,
  idCounts: Map<string, number>,
  fallbackSize: number
): string => {
  if (!baseId) {
    return `heading-${fallbackSize}`;
  }
  const [baseSegment] = baseId.split("-");
  const count = idCounts.get(baseSegment) ?? 0;
  const id = count > 0 ? `${baseId}-${count}` : baseId;
  idCounts.set(baseSegment, count + 1);
  return id;
};

/**
 * Process a single heading node to ensure it has an ID
 */
const processHeadingNode = (
  node: JSONContent,
  idCounts: Map<string, number>
): JSONContent => {
  const existingId = node.attrs?.id as string | undefined;
  if (existingId) {
    return node;
  }

  const text = extractTextFromNode(node as TiptapNode);
  const rawId = generateHeadingId(text);
  const id = getUniqueHeadingId(rawId, idCounts, idCounts.size);

  return {
    ...node,
    attrs: {
      ...node.attrs,
      id,
    },
  };
};

/**
 * Ensure heading nodes have IDs (use existing or generate new)
 */
const ensureHeadingIds = (content: JSONContent): JSONContent => {
  if (!content.content) {
    return content;
  }

  const idCounts = new Map<string, number>();

  const processedContent = content.content.map((node) =>
    node.type === "heading" ? processHeadingNode(node, idCounts) : node
  );

  return {
    ...content,
    content: processedContent,
  };
};

const convertContentToHTML = (
  content: Content,
  extensions: Extensions
): string => {
  // If content is already a string (HTML), return it directly
  if (typeof content === "string") {
    return content;
  }

  // If content is null or undefined, return empty string
  if (content === null || content === undefined) {
    return "";
  }

  // Convert Tiptap JSON to HTML
  try {
    // Ensure headings have IDs before generating HTML
    const contentWithIds = ensureHeadingIds(content as JSONContent);
    return generateHTML(contentWithIds, extensions);
  } catch {
    console.error("Failed to convert Tiptap JSON to HTML");
    return "";
  }
};

/**
 * Decode HTML entities in code blocks
 */
const decodeHtmlEntities = (code: string): string =>
  code
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'");

const CODE_BLOCK_REGEX =
  /<pre(?:\s+class="not-prose language-([^"]+)")?><code>(.*?)<\/code><\/pre>/gs;

/**
 * Process a single code block match and return the highlighted replacement
 */
const processCodeMatch = async (
  result: string,
  match: RegExpExecArray
): Promise<string> => {
  const [fullMatch, language, code] = match;
  const lang = language || "text";
  try {
    const highlighted = await highlightCode(decodeHtmlEntities(code), lang);
    return result.replace(fullMatch, highlighted);
  } catch {
    return result;
  }
};

/**
 * Highlight code blocks in HTML using Shiki
 */
const highlightCodeBlocks = async (html: string): Promise<string> => {
  const matches = [...html.matchAll(CODE_BLOCK_REGEX)];
  if (matches.length === 0) {
    return html;
  }

  let result = html;
  for (const match of matches) {
    result = await processCodeMatch(result, match);
  }
  return result;
};

/* ---------------------------------------------------------------------------
 * TiptapViewer Component (Server Component)
 * --------------------------------------------------------------------------*/

export const TiptapViewer = async ({
  content,
  className,
  extensions = [],
}: TiptapViewerProps) => {
  const allExtensions = [...defaultExtensions, ...extensions];
  const rawHtml = convertContentToHTML(content, allExtensions);
  const html = await highlightCodeBlocks(rawHtml);

  return (
    <div className={className}>
      <div
        className="prose prose-headings:scroll-mt-24"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
};
