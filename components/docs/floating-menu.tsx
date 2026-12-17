"use client";

import type { Editor } from "@tiptap/core";
import { BubbleMenuPlugin } from "@tiptap/extension-bubble-menu";
import {
  Bold,
  Code,
  Highlighter,
  Italic,
  Link,
  Strikethrough,
  Unlink,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------
 * Types
 * --------------------------------------------------------------------------*/

interface FloatingMenuProps {
  editor: Editor;
}

interface FloatingButtonProps {
  onClick: (e?: React.FormEvent) => void;
  isActive?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
  title?: string;
}

/* ---------------------------------------------------------------------------
 * Floating Button Component
 * --------------------------------------------------------------------------*/

const FloatingButton = ({
  onClick,
  isActive,
  disabled,
  children,
  title,
}: FloatingButtonProps) => (
  <button
    className={cn(
      "flex size-8 items-center justify-center rounded-md transition-colors",
      "hover:bg-accent hover:text-accent-foreground",
      "disabled:pointer-events-none disabled:opacity-50",
      isActive ? "bg-accent text-accent-foreground" : ""
    )}
    disabled={disabled}
    onClick={onClick}
    title={title}
    type="button"
  >
    {children}
  </button>
);

/* ---------------------------------------------------------------------------
 * Floating Separator Component
 * --------------------------------------------------------------------------*/

const FloatingSeparator = () => <div className="mx-0.5 h-5 w-px bg-border" />;

/* ---------------------------------------------------------------------------
 * Link Input Component
 * --------------------------------------------------------------------------*/

interface LinkInputProps {
  editor: Editor;
  onClose: () => void;
  placeholder: string;
  applyLabel: string;
}

const LinkInput = ({
  editor,
  onClose,
  placeholder,
  applyLabel,
}: LinkInputProps) => {
  const [url, setUrl] = useState(
    (editor.getAttributes("link").href as string) || ""
  );

  const handleSubmit = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      if (url.trim()) {
        editor
          .chain()
          .focus()
          .extendMarkRange("link")
          .setLink({ href: url.trim() })
          .run();
      }
      onClose();
    },
    [editor, url, onClose]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    },
    [onClose]
  );

  const handleUrlChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setUrl(event.target.value);
    },
    []
  );

  return (
    <form className="flex items-center gap-1" onSubmit={handleSubmit}>
      <input
        className={cn(
          "h-7 w-48 rounded-md border bg-background px-2 text-sm",
          "focus:outline-none focus:ring-1 focus:ring-ring"
        )}
        onChange={handleUrlChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        type="url"
        value={url}
      />
      <FloatingButton onClick={handleSubmit} title={applyLabel}>
        <span className="font-medium text-xs">{applyLabel}</span>
      </FloatingButton>
    </form>
  );
};

/* ---------------------------------------------------------------------------
 * Floating Menu Content Component
 * --------------------------------------------------------------------------*/

interface FloatingMenuContentProps {
  editor: Editor;
}

interface FloatingActions {
  handleToggleBold: () => void;
  handleToggleCode: () => void;
  handleToggleHighlight: () => void;
  handleToggleItalic: () => void;
  handleToggleStrike: () => void;
  handleToggleLink: () => void;
  handleUnsetLink: () => void;
}

const createFloatingActions = (
  editor: Editor,
  setShowLinkInput: React.Dispatch<React.SetStateAction<boolean>>
): FloatingActions => ({
  handleToggleBold: () => {
    editor.chain().focus().toggleBold().run();
  },
  handleToggleCode: () => {
    editor.chain().focus().toggleCode().run();
  },
  handleToggleHighlight: () => {
    editor.chain().focus().toggleHighlight().run();
  },
  handleToggleItalic: () => {
    editor.chain().focus().toggleItalic().run();
  },
  handleToggleLink: () => {
    if (editor.isActive("link")) {
      editor.chain().focus().unsetLink().run();
    } else {
      setShowLinkInput(true);
    }
  },
  handleToggleStrike: () => {
    editor.chain().focus().toggleStrike().run();
  },
  handleUnsetLink: () => {
    editor.chain().focus().unsetLink().run();
  },
});

const FloatingMenuContent = ({ editor }: FloatingMenuContentProps) => {
  const t = useTranslations("docs.editor.floatingMenu");
  const [showLinkInput, setShowLinkInput] = useState(false);
  const actions = useMemo(
    () => createFloatingActions(editor, setShowLinkInput),
    [editor]
  );

  const closeLinkInput = useCallback(() => {
    setShowLinkInput(false);
  }, []);

  // Reset link input when selection changes
  useEffect(() => {
    const handleSelectionUpdate = () => {
      setShowLinkInput(false);
    };

    editor.on("selectionUpdate", handleSelectionUpdate);
    return () => {
      editor.off("selectionUpdate", handleSelectionUpdate);
    };
  }, [editor]);

  if (showLinkInput) {
    return (
      <LinkInput
        applyLabel={t("apply")}
        editor={editor}
        onClose={closeLinkInput}
        placeholder={t("linkPlaceholder")}
      />
    );
  }

  return (
    <>
      {/* Text Formatting */}
      <FloatingButton
        isActive={editor.isActive("bold")}
        onClick={actions.handleToggleBold}
        title={t("bold")}
      >
        <Bold className="size-4" />
      </FloatingButton>
      <FloatingButton
        isActive={editor.isActive("italic")}
        onClick={actions.handleToggleItalic}
        title={t("italic")}
      >
        <Italic className="size-4" />
      </FloatingButton>
      <FloatingButton
        isActive={editor.isActive("strike")}
        onClick={actions.handleToggleStrike}
        title={t("strikethrough")}
      >
        <Strikethrough className="size-4" />
      </FloatingButton>
      <FloatingButton
        isActive={editor.isActive("code")}
        onClick={actions.handleToggleCode}
        title={t("code")}
      >
        <Code className="size-4" />
      </FloatingButton>
      <FloatingButton
        isActive={editor.isActive("highlight")}
        onClick={actions.handleToggleHighlight}
        title={t("highlight")}
      >
        <Highlighter className="size-4" />
      </FloatingButton>

      <FloatingSeparator />

      {/* Link */}
      {editor.isActive("link") ? (
        <FloatingButton
          isActive
          onClick={actions.handleUnsetLink}
          title={t("unlink")}
        >
          <Unlink className="size-4" />
        </FloatingButton>
      ) : (
        <FloatingButton onClick={actions.handleToggleLink} title={t("link")}>
          <Link className="size-4" />
        </FloatingButton>
      )}
    </>
  );
};

/* ---------------------------------------------------------------------------
 * Floating Menu Component
 * --------------------------------------------------------------------------*/

export const FloatingMenu = ({ editor }: FloatingMenuProps) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!menuRef.current) {
      return;
    }

    const plugin = BubbleMenuPlugin({
      editor,
      element: menuRef.current,
      pluginKey: "floatingMenu",
      shouldShow: ({ editor: e, state }) => {
        const { selection } = state;
        const { empty } = selection;

        // Don't show when selection is empty
        if (empty) {
          return false;
        }

        // Don't show in code blocks
        if (e.isActive("codeBlock")) {
          return false;
        }

        return true;
      },
      updateDelay: 100,
    });

    editor.registerPlugin(plugin);

    return () => {
      editor.unregisterPlugin("floatingMenu");
    };
  }, [editor]);

  // Track visibility for animation
  useEffect(() => {
    const element = menuRef.current;
    if (!element) {
      return;
    }

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.attributeName === "style") {
          const { visibility } = element.style;
          setIsVisible(visibility !== "hidden");
        }
      }
    });

    observer.observe(element, { attributes: true });

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div
      className={cn(
        "flex items-center gap-0.5 rounded-lg border bg-popover p-1 shadow-lg",
        "transition-opacity duration-150",
        isVisible ? "opacity-100" : "opacity-0"
      )}
      ref={menuRef}
      style={{ visibility: "hidden" }}
    >
      <FloatingMenuContent editor={editor} />
    </div>
  );
};
