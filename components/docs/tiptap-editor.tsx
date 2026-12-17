/* eslint-disable react/no-danger */
"use client";

import type { Content, Extensions, JSONContent } from "@tiptap/core";
import HighlightExtension from "@tiptap/extension-highlight";
import ImageExtension from "@tiptap/extension-image";
import LinkExtension from "@tiptap/extension-link";
import PlaceholderExtension from "@tiptap/extension-placeholder";
import {
  Table,
  TableCell,
  TableHeader,
  TableRow,
} from "@tiptap/extension-table";
import TableOfContentsExtension from "@tiptap/extension-table-of-contents";
import TextAlignExtension from "@tiptap/extension-text-align";
import TypographyExtension from "@tiptap/extension-typography";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKitExtension from "@tiptap/starter-kit";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  ImageIcon,
  Italic,
  List,
  ListOrdered,
  Quote,
  Redo,
  Strikethrough,
  Save,
  TableIcon,
  Undo,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type React from "react";
import { useCallback, useEffect, useMemo } from "react";
import CodeBlockShikiExtension from "tiptap-extension-code-block-shiki";

import { FloatingMenu } from "@/components/docs/floating-menu";
import {
  SlashCommand,
  createSlashCommandSuggestion,
} from "@/components/docs/slash-command";
import { buttonVariants } from "@/components/ui/button";
import {
  Toolbar,
  ToolbarButton as UIToolbarButton,
  ToolbarGroup,
  ToolbarSeparator,
} from "@/components/ui/toolbar";
import { cn } from "@/lib/utils";

import type { TocItem } from "./toc-utils";

/* ---------------------------------------------------------------------------
 * Types
 * --------------------------------------------------------------------------*/

export interface TiptapEditorProps {
  /** The initial content (HTML string or Tiptap JSON) */
  content?: Content;
  /** Callback when content changes */
  onChange?: (content: JSONContent) => void;
  /** Callback when user clicks Save in toolbar */
  onSave?: () => void;
  /** Label to display on the Save button */
  saveLabel?: string;
  /** Whether the Save button is disabled */
  saveDisabled?: boolean;
  /** Callback when HTML content changes */
  onHtmlChange?: (html: string) => void;
  /** Callback when TOC items change */
  onTocChange?: (items: TocItem[]) => void;
  /** Additional CSS classes for the container */
  className?: string;
  /** Additional CSS classes for the editor */
  editorClassName?: string;
  /** Whether the editor is editable */
  editable?: boolean;
  /** Whether to auto-focus the editor */
  autoFocus?: boolean;
  /** Additional Tiptap extensions */
  extensions?: Extensions;
  /** Whether to show the toolbar (default: true) */
  showToolbar?: boolean;
}

/* ---------------------------------------------------------------------------
 * Create Default Extensions
 * --------------------------------------------------------------------------*/

interface EditorTranslations {
  placeholder: string;
  headingPlaceholder: (level: number) => string;
  getSlashCommandTranslation: () => (key: string) => string;
}

interface TiptapAnchor {
  id: string;
  isActive: boolean;
  isScrolledOver: boolean;
  itemIndex: number;
  level: number;
  originalLevel: number;
  pos: number;
  textContent: string;
}

const generateHeadingId = (content: string): string => {
  const slug = content
    .toLowerCase()
    .replaceAll(/[^\w\s-]/g, "")
    .replaceAll(/\s+/g, "-")
    .replaceAll(/--+/g, "-")
    .trim();
  const hash = Math.random().toString(36).slice(2, 6);
  return slug ? `${slug}-${hash}` : `heading-${hash}`;
};

const createDefaultExtensions = (
  translations: EditorTranslations,
  onTocChange?: (items: TocItem[]) => void
): Extensions => [
  StarterKitExtension.configure({
    codeBlock: false,
    heading: {
      levels: [1, 2, 3, 4, 5, 6],
    },
  }),
  CodeBlockShikiExtension.configure({
    themes: {
      dark: "catppuccin-macchiato",
      light: "catppuccin-latte",
    },
  }),
  HighlightExtension.configure({
    multicolor: true,
  }),
  TextAlignExtension.configure({
    types: ["heading", "paragraph"],
  }),
  TypographyExtension,
  ImageExtension.configure({
    HTMLAttributes: {
      class: "rounded-lg border",
    },
  }),
  LinkExtension.configure({
    HTMLAttributes: {
      class: "text-primary underline underline-offset-4",
    },
    openOnClick: false,
  }),
  Table.configure({
    HTMLAttributes: {
      class: "not-prose",
    },
    resizable: true,
  }),
  TableRow,
  TableHeader,
  TableCell,
  SlashCommand.configure({
    suggestion: createSlashCommandSuggestion(
      translations.getSlashCommandTranslation
    ),
  }),
  PlaceholderExtension.configure({
    includeChildren: true,
    placeholder: ({ node }) => {
      if (node.type.name === "heading") {
        return translations.headingPlaceholder(node.attrs.level as number);
      }
      return translations.placeholder;
    },
    showOnlyCurrent: true,
  }),
  TableOfContentsExtension.configure({
    getId: generateHeadingId,
    onUpdate: (anchors: TiptapAnchor[]) => {
      if (onTocChange) {
        const items: TocItem[] = anchors
          .filter((anchor) => anchor.level >= 1 && anchor.level <= 4)
          .map((anchor) => ({
            id: anchor.id,
            isActive: anchor.isActive,
            isScrolledOver: anchor.isScrolledOver,
            itemIndex: anchor.itemIndex,
            level: anchor.level,
            title: anchor.textContent,
          }));
        onTocChange(items);
      }
    },
  }),
];

/* ---------------------------------------------------------------------------
 * Prose Styles
 * --------------------------------------------------------------------------*/

const proseStyles = cn(
  "prose prose-neutral dark:prose-invert max-w-none",
  "prose-headings:scroll-mt-20",
  "prose-a:text-primary prose-a:no-underline hover:prose-a:underline",
  "prose-code:before:content-none prose-code:after:content-none",
  "prose-code:rounded prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:font-mono prose-code:text-sm",
  "prose-pre:bg-muted prose-pre:border prose-pre:rounded-lg",
  "prose-img:rounded-lg prose-img:border",
  "prose-table:border-collapse prose-table:w-full",
  "prose-th:border prose-th:border-border prose-th:bg-muted prose-th:px-3 prose-th:py-2 prose-th:text-left prose-th:font-semibold",
  "prose-td:border prose-td:border-border prose-td:px-3 prose-td:py-2",
  "min-h-[200px] focus:outline-none",
  // Placeholder styles - show on current empty node
  "[&_.is-empty]:before:content-[attr(data-placeholder)]",
  "[&_.is-empty]:before:text-muted-foreground/50",
  "[&_.is-empty]:before:float-left",
  "[&_.is-empty]:before:h-0",
  "[&_.is-empty]:before:pointer-events-none",
  // First empty node (editor empty) - full opacity
  "[&_.is-editor-empty.is-empty:first-child]:before:text-muted-foreground"
);

/* ---------------------------------------------------------------------------
 * Editor Toolbar Component
 * --------------------------------------------------------------------------*/

interface EditorToolbarProps {
  editor: NonNullable<ReturnType<typeof useEditor>>;
  onSave?: () => void;
  saveLabel?: string;
  saveDisabled?: boolean;
}

interface ToolbarActions {
  handleAlignCenter: () => void;
  handleAlignJustify: () => void;
  handleAlignLeft: () => void;
  handleAlignRight: () => void;
  handleBlockquote: () => void;
  handleBold: () => void;
  handleBulletList: () => void;
  handleCode: () => void;
  handleHeading1: () => void;
  handleHeading2: () => void;
  handleHeading3: () => void;
  handleHighlight: () => void;
  handleInsertTable: () => void;
  handleItalic: () => void;
  handleOrderedList: () => void;
  handleRedo: () => void;
  handleStrike: () => void;
  handleUndo: () => void;
}

const createToolbarActions = (
  editor: NonNullable<ReturnType<typeof useEditor>>
): ToolbarActions => ({
  handleAlignCenter: () => {
    editor.chain().focus().setTextAlign("center").run();
  },
  handleAlignJustify: () => {
    editor.chain().focus().setTextAlign("justify").run();
  },
  handleAlignLeft: () => {
    editor.chain().focus().setTextAlign("left").run();
  },
  handleAlignRight: () => {
    editor.chain().focus().setTextAlign("right").run();
  },
  handleBlockquote: () => {
    editor.chain().focus().toggleBlockquote().run();
  },
  handleBold: () => {
    editor.chain().focus().toggleBold().run();
  },
  handleBulletList: () => {
    editor.chain().focus().toggleBulletList().run();
  },
  handleCode: () => {
    editor.chain().focus().toggleCode().run();
  },
  handleHeading1: () => {
    editor.chain().focus().toggleHeading({ level: 1 }).run();
  },
  handleHeading2: () => {
    editor.chain().focus().toggleHeading({ level: 2 }).run();
  },
  handleHeading3: () => {
    editor.chain().focus().toggleHeading({ level: 3 }).run();
  },
  handleHighlight: () => {
    editor.chain().focus().toggleHighlight().run();
  },
  handleInsertTable: () => {
    editor
      .chain()
      .focus()
      .insertTable({ cols: 3, rows: 3, withHeaderRow: true })
      .run();
  },
  handleItalic: () => {
    editor.chain().focus().toggleItalic().run();
  },
  handleOrderedList: () => {
    editor.chain().focus().toggleOrderedList().run();
  },
  handleRedo: () => {
    editor.chain().focus().redo().run();
  },
  handleStrike: () => {
    editor.chain().focus().toggleStrike().run();
  },
  handleUndo: () => {
    editor.chain().focus().undo().run();
  },
});

const iconButtonClassName = buttonVariants({
  size: "icon-sm",
  variant: "ghost",
});

interface ToolbarIconButtonProps {
  onClick: () => void;
  isActive?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
  title?: string;
}

const ToolbarIconButton = ({
  onClick,
  isActive,
  disabled,
  children,
  title,
}: ToolbarIconButtonProps) => (
  <UIToolbarButton
    className={cn(iconButtonClassName, isActive && "bg-muted")}
    disabled={disabled}
    onClick={onClick}
    title={title}
    type="button"
  >
    {children}
  </UIToolbarButton>
);

const EditorToolbar = ({
  editor,
  onSave,
  saveDisabled,
  saveLabel,
}: EditorToolbarProps) => {
  const actions = useMemo(() => createToolbarActions(editor), [editor]);

  const addImage = useCallback(async () => {
    const clipboardText = await navigator.clipboard.readText();
    if (clipboardText.trim().length > 0) {
      editor.chain().focus().setImage({ src: clipboardText.trim() }).run();
    }
  }, [editor]);

  return (
    <Toolbar className="items-center gap-1 border-none border-b grid-border-color rounded-none bg-muted/50 p-1">
      <ToolbarGroup className="flex flex-wrap flex-1 items-center gap-0.5">
        {/* Undo/Redo */}
        <ToolbarIconButton
          disabled={!editor.can().undo()}
          onClick={actions.handleUndo}
          title="Undo"
        >
          <Undo className="size-4" />
        </ToolbarIconButton>
        <ToolbarIconButton
          disabled={!editor.can().redo()}
          onClick={actions.handleRedo}
          title="Redo"
        >
          <Redo className="size-4" />
        </ToolbarIconButton>

        <ToolbarSeparator orientation="vertical" className="h-7" />

        {/* Headings */}
        <ToolbarIconButton
          isActive={editor.isActive("heading", { level: 1 })}
          onClick={actions.handleHeading1}
          title="Heading 1"
        >
          <Heading1 className="size-4" />
        </ToolbarIconButton>
        <ToolbarIconButton
          isActive={editor.isActive("heading", { level: 2 })}
          onClick={actions.handleHeading2}
          title="Heading 2"
        >
          <Heading2 className="size-4" />
        </ToolbarIconButton>
        <ToolbarIconButton
          isActive={editor.isActive("heading", { level: 3 })}
          onClick={actions.handleHeading3}
          title="Heading 3"
        >
          <Heading3 className="size-4" />
        </ToolbarIconButton>

        <ToolbarSeparator orientation="vertical" className="h-7" />

        {/* Text Formatting */}
        <ToolbarIconButton
          isActive={editor.isActive("bold")}
          onClick={actions.handleBold}
          title="Bold"
        >
          <Bold className="size-4" />
        </ToolbarIconButton>
        <ToolbarIconButton
          isActive={editor.isActive("italic")}
          onClick={actions.handleItalic}
          title="Italic"
        >
          <Italic className="size-4" />
        </ToolbarIconButton>
        <ToolbarIconButton
          isActive={editor.isActive("strike")}
          onClick={actions.handleStrike}
          title="Strikethrough"
        >
          <Strikethrough className="size-4" />
        </ToolbarIconButton>
        <ToolbarIconButton
          isActive={editor.isActive("code")}
          onClick={actions.handleCode}
          title="Inline Code"
        >
          <Code className="size-4" />
        </ToolbarIconButton>
        <ToolbarIconButton
          isActive={editor.isActive("highlight")}
          onClick={actions.handleHighlight}
          title="Highlight"
        >
          <Highlighter className="size-4" />
        </ToolbarIconButton>

        <ToolbarSeparator orientation="vertical" className="h-7" />

        {/* Lists */}
        <ToolbarIconButton
          isActive={editor.isActive("bulletList")}
          onClick={actions.handleBulletList}
          title="Bullet List"
        >
          <List className="size-4" />
        </ToolbarIconButton>
        <ToolbarIconButton
          isActive={editor.isActive("orderedList")}
          onClick={actions.handleOrderedList}
          title="Ordered List"
        >
          <ListOrdered className="size-4" />
        </ToolbarIconButton>
        <ToolbarIconButton
          isActive={editor.isActive("blockquote")}
          onClick={actions.handleBlockquote}
          title="Quote"
        >
          <Quote className="size-4" />
        </ToolbarIconButton>

        <ToolbarSeparator orientation="vertical" className="h-7" />

        {/* Text Alignment */}
        <ToolbarIconButton
          isActive={editor.isActive({ textAlign: "left" })}
          onClick={actions.handleAlignLeft}
          title="Align Left"
        >
          <AlignLeft className="size-4" />
        </ToolbarIconButton>
        <ToolbarIconButton
          isActive={editor.isActive({ textAlign: "center" })}
          onClick={actions.handleAlignCenter}
          title="Align Center"
        >
          <AlignCenter className="size-4" />
        </ToolbarIconButton>
        <ToolbarIconButton
          isActive={editor.isActive({ textAlign: "right" })}
          onClick={actions.handleAlignRight}
          title="Align Right"
        >
          <AlignRight className="size-4" />
        </ToolbarIconButton>
        <ToolbarIconButton
          isActive={editor.isActive({ textAlign: "justify" })}
          onClick={actions.handleAlignJustify}
          title="Justify"
        >
          <AlignJustify className="size-4" />
        </ToolbarIconButton>

        <ToolbarSeparator orientation="vertical" className="h-7" />

        {/* Image */}
        <ToolbarIconButton onClick={addImage} title="Add Image">
          <ImageIcon className="size-4" />
        </ToolbarIconButton>

        <ToolbarSeparator orientation="vertical" className="h-7" />

        {/* Table */}
        <ToolbarIconButton
          onClick={actions.handleInsertTable}
          title="Insert Table"
        >
          <TableIcon className="size-4" />
        </ToolbarIconButton>
      </ToolbarGroup>

      {onSave ? (
        <>
          <ToolbarSeparator orientation="vertical" className="h-7" />
          <UIToolbarButton
            className={buttonVariants({ size: "sm" })}
            disabled={saveDisabled}
            onClick={onSave}
            type="button"
          >
            <Save className="mr-2 size-4" />
            {saveLabel ?? "Save"}
          </UIToolbarButton>
        </>
      ) : null}
    </Toolbar>
  );
};

/* ---------------------------------------------------------------------------
 * TiptapEditor Component
 * --------------------------------------------------------------------------*/

export const TiptapEditor = ({
  content,
  onChange,
  onSave,
  saveLabel,
  saveDisabled,
  onHtmlChange,
  onTocChange,
  className,
  editorClassName,
  editable = true,
  autoFocus = false,
  extensions = [],
  showToolbar = true,
}: TiptapEditorProps) => {
  const t = useTranslations("docs.editor");
  const tSlash = useTranslations("docs.editor.slashCommand");

  const editorExtensions = useMemo(() => {
    const translations: EditorTranslations = {
      getSlashCommandTranslation: () => (key: string) => tSlash(key),
      headingPlaceholder: (level: number) => t("headingPlaceholder", { level }),
      placeholder: t("placeholder"),
    };
    return [
      ...createDefaultExtensions(translations, onTocChange),
      ...extensions,
    ];
  }, [t, tSlash, extensions, onTocChange]);

  const editor = useEditor({
    autofocus: autoFocus,
    content,
    editable,
    editorProps: {
      attributes: {
        class: cn(proseStyles, editorClassName),
      },
    },
    extensions: editorExtensions,
    immediatelyRender: false,
    onUpdate: ({ editor: editorInstance }) => {
      onChange?.(editorInstance.getJSON());
      onHtmlChange?.(editorInstance.getHTML());
    },
  });

  // Update editable state when prop changes
  useEffect(() => {
    if (editor) {
      editor.setEditable(editable);
    }
  }, [editor, editable]);

  return (
    <div className={cn(className)}>
      {showToolbar && editable && editor && (
        <EditorToolbar
          editor={editor}
          onSave={onSave}
          saveDisabled={saveDisabled}
          saveLabel={saveLabel}
        />
      )}
      <div className="p-4 sm:p-6 lg:p-6">
        <EditorContent editor={editor} />
        {editable && editor && <FloatingMenu editor={editor} />}
      </div>
    </div>
  );
};

/* ---------------------------------------------------------------------------
 * Hook to get editor instance
 * --------------------------------------------------------------------------*/

export { useEditor as useTiptapEditor } from "@tiptap/react";
