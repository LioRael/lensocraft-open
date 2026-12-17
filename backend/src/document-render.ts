import { z } from "zod";

import { HttpError } from "./contracts";
interface Node {
  type: string;
  text?: string;
  content?: Node[];
  attrs?: Record<string, unknown>;
  marks?: {
    type: string;
    attrs?: Record<string, unknown>;
  }[];
}
const escape = (value: unknown) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const markSchema = z.object({
  attrs: z.record(z.string(), z.unknown()).optional(),
  type: z.enum([
    "bold",
    "italic",
    "strike",
    "code",
    "underline",
    "highlight",
    "link",
  ]),
});
const nodeSchema: z.ZodType<Node> = z.lazy(() =>
  z.object({
    attrs: z.record(z.string(), z.unknown()).optional(),
    content: z.array(nodeSchema).max(5000).optional(),
    marks: z.array(markSchema).max(12).optional(),
    text: z.string().optional(),
    type: z.enum([
      "doc",
      "text",
      "paragraph",
      "heading",
      "blockquote",
      "bulletList",
      "orderedList",
      "listItem",
      "codeBlock",
      "hardBreak",
      "horizontalRule",
      "image",
      "table",
      "tableRow",
      "tableCell",
      "tableHeader",
    ]),
  })
);
const safeUrl = (value: unknown, image = false) => {
  const url = String(value ?? "");
  if (
    (url.startsWith("/") && !url.startsWith("//")) ||
    (!image && /^#[a-z0-9_-]*$/i.test(url))
  ) {
    return escape(url);
  }
  if (
    !/^(https?:\/\/|mailto:)/i.test(url) ||
    (image && /^mailto:/i.test(url))
  ) {
    throw new HttpError(400, "Unsupported document URL");
  }
  return escape(url);
};
const wrap = (tag: string, content: string, attrs = "") =>
  `<${tag}${attrs}>${content}</${tag}>`;
const style = (attrs: Record<string, unknown> = {}) =>
  ["left", "center", "right", "justify"].includes(String(attrs.textAlign))
    ? ` style="text-align:${attrs.textAlign}"`
    : "";
const markText = (text: string, mark: NonNullable<Node["marks"]>[number]) => {
  const tags: Record<string, string> = {
    bold: "strong",
    code: "code",
    italic: "em",
    strike: "s",
    underline: "u",
  };
  if (tags[mark.type]) {
    return wrap(tags[mark.type], text);
  }
  if (mark.type === "link") {
    return wrap(
      "a",
      text,
      ` href="${safeUrl(mark.attrs?.href)}" rel="nofollow noopener noreferrer"`
    );
  }
  const color = String(mark.attrs?.color ?? "");
  return wrap(
    "mark",
    text,
    /^(#[a-f0-9]{3,8}|[a-z]{1,20})$/i.test(color)
      ? ` style="background-color:${color}"`
      : ""
  );
};
const renderLeaf = (node: Node) => {
  if (node.type === "text") {
    let text = escape(node.text);
    for (const mark of node.marks ?? []) {
      text = markText(text, mark);
    }
    return text;
  }
  if (node.type === "hardBreak") {
    return "<br>";
  }
  if (node.type === "horizontalRule") {
    return "<hr>";
  }
  return `<img src="${safeUrl(node.attrs?.src, true)}" alt="${escape(node.attrs?.alt)}" title="${escape(node.attrs?.title)}" loading="lazy">`;
};
const heading = (node: Node, body: string) => {
  const level = Number(node.attrs?.level ?? 1);
  return wrap(
    `h${Number.isInteger(level) && level >= 1 && level <= 6 ? level : 1}`,
    body,
    ` id="${escape(node.attrs?.id ?? "")}"${style(node.attrs)}`
  );
};
const renderContainer = (node: Node, body: string) => {
  const tags: Record<string, string> = {
    blockquote: "blockquote",
    bulletList: "ul",
    listItem: "li",
    orderedList: "ol",
    paragraph: "p",
    table: "table",
    tableCell: "td",
    tableHeader: "th",
    tableRow: "tr",
  };
  if (node.type === "doc") {
    return body;
  }
  if (node.type === "heading") {
    return heading(node, body);
  }
  if (node.type === "codeBlock") {
    return wrap("pre", wrap("code", body));
  }
  const span = ["tableCell", "tableHeader"].includes(node.type)
    ? ` colspan="${Math.min(100, Math.max(1, Number(node.attrs?.colspan) || 1))}" rowspan="${Math.min(100, Math.max(1, Number(node.attrs?.rowspan) || 1))}"`
    : "";
  const start =
    node.type === "orderedList"
      ? ` start="${Math.min(1_000_000, Math.max(1, Number(node.attrs?.start) || 1))}"`
      : "";
  return wrap(tags[node.type], body, `${span}${start}${style(node.attrs)}`);
};
const inspectShape = (raw: unknown) => {
  const stack = [{ depth: 0, node: raw }];
  let count = 0;
  while (stack.length) {
    const item = stack.pop();
    count += 1;
    if (!item || count > 5000 || item.depth > 32) {
      throw new HttpError(400, "Document structure is too large or deep");
    }
    const children = (item.node as Node)?.content;
    if (Array.isArray(children)) {
      stack.push(...children.map((node) => ({ depth: item.depth + 1, node })));
    }
  }
};
const renderNode = (node: Node): string =>
  ["text", "hardBreak", "horizontalRule", "image"].includes(node.type)
    ? renderLeaf(node)
    : renderContainer(node, (node.content ?? []).map(renderNode).join(""));
const parseContent = (content: string): unknown => {
  try {
    return JSON.parse(content);
  } catch {
    throw new HttpError(400, "Document must contain ProseMirror JSON");
  }
};
export const renderDocument = (content: string) => {
  if (content === "") {
    return "";
  }
  const raw = parseContent(content);
  inspectShape(raw);
  const result = nodeSchema.safeParse(raw);
  if (!result.success || result.data.type !== "doc") {
    throw new HttpError(
      400,
      "Unsupported document structure; original content was not changed"
    );
  }
  return renderNode(result.data);
};
export const initialOverview = (
  resource: {
    id: string;
    game_id: string;
    summary: string;
    description?: string | null;
    created_at: string;
  },
  userId: string
) => {
  const content = JSON.stringify({
    content: [
      {
        content:
          resource.description || resource.summary
            ? [{ text: resource.description || resource.summary, type: "text" }]
            : [],
        type: "paragraph",
      },
    ],
    type: "doc",
  });
  return {
    author_id: userId,
    content,
    content_html: renderDocument(content),
    created_at: resource.created_at,
    game_id: resource.game_id,
    id: crypto.randomUUID(),
    last_editor_id: userId,
    node_type: "fixed" as const,
    published_at: resource.created_at,
    resource_id: resource.id,
    slug: "overview",
    status: "published",
    title: "Overview",
    updated_at: resource.created_at,
  };
};
