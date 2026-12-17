/* ---------------------------------------------------------------------------
 * Types
 * --------------------------------------------------------------------------*/

export interface TocItem {
  id: string;
  title: string;
  level: number;
  /** Whether this anchor is currently active (in viewport) */
  isActive?: boolean;
  /** Whether this anchor was already scrolled over */
  isScrolledOver?: boolean;
  /** The index of the item on its current level (for hierarchical display) */
  itemIndex?: number;
}

/* ---------------------------------------------------------------------------
 * Types for Tiptap JSON
 * --------------------------------------------------------------------------*/

interface TiptapNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  text?: string;
}

interface TiptapDoc {
  type: "doc";
  content?: TiptapNode[];
}

/* ---------------------------------------------------------------------------
 * Utility: Extract TOC from content (Markdown)
 * --------------------------------------------------------------------------*/

const generateMarkdownHeadingId = (title: string, index: number): string => {
  const generatedId = title
    .toLowerCase()
    .replaceAll(/[^\w\s-]/g, "")
    .replaceAll(/\s+/g, "-");
  return generatedId || `heading-${index}`;
};

const MARKDOWN_HEADING_REGEX = /^(#{2,4})\s+(.+)$/gm;

const parseMarkdownHeading = (
  match: RegExpExecArray,
  index: number
): TocItem | null => {
  const [, hashes, rawTitle] = match;
  const title = rawTitle.trim();
  if (!title) {
    return null;
  }
  return {
    id: generateMarkdownHeadingId(title, index),
    level: hashes.length,
    title,
  };
};

export const extractTocFromContent = (content: string): TocItem[] => {
  const items: TocItem[] = [];
  let headingIndex = 0;

  for (const match of content.matchAll(MARKDOWN_HEADING_REGEX)) {
    const item = parseMarkdownHeading(match, headingIndex);
    headingIndex += 1;
    if (item) {
      items.push(item);
    }
  }

  return items;
};

/* ---------------------------------------------------------------------------
 * Utility: Extract TOC from HTML string
 * --------------------------------------------------------------------------*/

export const extractTocFromHtml = (html: string): TocItem[] => {
  const items: TocItem[] = [];
  // Match h2, h3, h4 tags with optional id attribute
  const headingRegex = /<h([2-4])(?:\s+id="([^"]*)")?[^>]*>([^<]*)<\/h[2-4]>/gi;

  for (const match of html.matchAll(headingRegex)) {
    const [, levelStr, existingId, rawTitle] = match;
    const level = Number.parseInt(levelStr, 10);
    const title = rawTitle.trim();

    // Use existing id or generate one from title
    const id =
      existingId ||
      title
        .toLowerCase()
        .replaceAll(/[^\w\s-]/g, "")
        .replaceAll(/\s+/g, "-");

    if (id && title) {
      items.push({ id, level, title });
    }
  }

  return items;
};

/* ---------------------------------------------------------------------------
 * Utility: Extract TOC from Tiptap JSON
 * --------------------------------------------------------------------------*/

const extractTextFromNode = (node: TiptapNode): string => {
  if (node.text) {
    return node.text;
  }
  if (node.content) {
    return node.content.map(extractTextFromNode).join("");
  }
  return "";
};

const parseTiptapDoc = (json: TiptapDoc | string): TiptapDoc | null => {
  if (typeof json === "string") {
    try {
      return JSON.parse(json) as TiptapDoc;
    } catch {
      return null;
    }
  }
  return json;
};

const generateIdFromTitle = (title: string): string =>
  title
    .toLowerCase()
    .replaceAll(/[^\w\s-]/g, "")
    .replaceAll(/\s+/g, "-")
    .replaceAll(/--+/g, "-")
    .trim();

const getUniqueId = (
  baseId: string,
  idCounts: Map<string, number>,
  fallbackIndex: number
): string => {
  if (!baseId) {
    return `heading-${fallbackIndex}`;
  }

  const [firstSegment] = baseId.split("-");
  const count = idCounts.get(firstSegment) ?? 0;
  const id = count > 0 ? `${baseId}-${count}` : baseId;
  idCounts.set(firstSegment, count + 1);
  return id;
};

const extractHeadingItem = (
  node: TiptapNode,
  idCounts: Map<string, number>
): TocItem | null => {
  const level = (node.attrs?.level as number) ?? 2;
  if (level < 1 || level > 4) {
    return null;
  }

  const title = extractTextFromNode(node).trim();
  if (!title) {
    return null;
  }

  // Use existing ID from node attrs if available (set by TableOfContents extension)
  const existingId = node.attrs?.id as string | undefined;
  const id =
    existingId ||
    getUniqueId(generateIdFromTitle(title), idCounts, idCounts.size);

  return { id, level, title };
};

const collectHeadingItems = (nodes: TiptapNode[]): TocItem[] => {
  const items: TocItem[] = [];
  const idCounts = new Map<string, number>();

  for (const node of nodes) {
    if (node.type === "heading") {
      const item = extractHeadingItem(node, idCounts);
      if (item) {
        items.push(item);
      }
    }
  }

  return items;
};

export const extractTocFromTiptapJson = (
  json: TiptapDoc | string
): TocItem[] => {
  const doc = parseTiptapDoc(json);
  if (!doc?.content) {
    return [];
  }

  return collectHeadingItems(doc.content);
};
