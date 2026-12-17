"use client";

import type { Editor, Range } from "@tiptap/core";
import { Extension } from "@tiptap/core";
import { Suggestion } from "@tiptap/suggestion";
import {
  Code,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Minus,
  Quote,
  Text,
} from "lucide-react";
import { useCallback, useEffect, useImperativeHandle, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Root } from "react-dom/client";

import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------------------
 * Types
 * --------------------------------------------------------------------------*/

type CommandItemKey =
  | "text"
  | "heading1"
  | "heading2"
  | "heading3"
  | "bulletList"
  | "numberedList"
  | "quote"
  | "codeBlock"
  | "divider"
  | "image";

type TranslationFn = (key: string) => string;

interface CommandItemDefinition {
  key: CommandItemKey;
  icon: React.ReactNode;
  command: (props: { editor: Editor; range: Range; t?: TranslationFn }) => void;
}

type CommandItem = CommandItemDefinition & {
  title: string;
  description: string;
};

interface SlashCommandListProps {
  items: CommandItem[];
  command: (item: CommandItem) => void;
}

export interface SlashCommandListRef {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
}

/* ---------------------------------------------------------------------------
 * Command Items
 * --------------------------------------------------------------------------*/

const COMMAND_DEFINITIONS: CommandItemDefinition[] = [
  {
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setParagraph().run();
    },
    icon: <Text className="size-4" />,
    key: "text",
  },
  {
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setHeading({ level: 1 }).run();
    },
    icon: <Heading1 className="size-4" />,
    key: "heading1",
  },
  {
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setHeading({ level: 2 }).run();
    },
    icon: <Heading2 className="size-4" />,
    key: "heading2",
  },
  {
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setHeading({ level: 3 }).run();
    },
    icon: <Heading3 className="size-4" />,
    key: "heading3",
  },
  {
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBulletList().run();
    },
    icon: <List className="size-4" />,
    key: "bulletList",
  },
  {
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleOrderedList().run();
    },
    icon: <ListOrdered className="size-4" />,
    key: "numberedList",
  },
  {
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBlockquote().run();
    },
    icon: <Quote className="size-4" />,
    key: "quote",
  },
  {
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleCodeBlock().run();
    },
    icon: <Code className="size-4" />,
    key: "codeBlock",
  },
  {
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setHorizontalRule().run();
    },
    icon: <Minus className="size-4" />,
    key: "divider",
  },
  // Image command temporarily disabled - requires custom dialog implementation
  // [Future] Implement custom image upload dialog to replace window.prompt
  // {
  //   key: "image",
  //   icon: <ImageIcon className="size-4" />,
  //   command: ({ editor, range, t }) => {
  //     const promptText = t?.("image.prompt") ?? "Enter image URL:";
  //     // window.prompt is not allowed - need custom UI
  //     const url = window.prompt(promptText);
  //     if (url) {
  //       editor.chain().focus().deleteRange(range).setImage({ src: url }).run();
  //     }
  //   },
  // },
];

const createCommandItems = (t: TranslationFn): CommandItem[] =>
  COMMAND_DEFINITIONS.map((def) => ({
    ...def,
    description: t(`${def.key}.description`),
    title: t(`${def.key}.title`),
  }));

/* ---------------------------------------------------------------------------
 * Slash Command List Component
 * --------------------------------------------------------------------------*/

export const SlashCommandList = ({
  items,
  command,
  ref,
}: SlashCommandListProps & {
  ref?: React.Ref<SlashCommandListRef>;
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const selectItem = useCallback(
    (index: number) => {
      const item = items[index];
      if (item) {
        command(item);
      }
    },
    [items, command]
  );

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }) => {
      if (event.key === "ArrowUp") {
        setSelectedIndex((prev) => (prev - 1 + items.length) % items.length);
        return true;
      }

      if (event.key === "ArrowDown") {
        setSelectedIndex((prev) => (prev + 1) % items.length);
        return true;
      }

      if (event.key === "Enter") {
        selectItem(selectedIndex);
        return true;
      }

      return false;
    },
  }));

  const handleItemClick = useCallback(
    (index: number) => () => {
      selectItem(index);
    },
    [selectItem]
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, []);

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="z-50 min-w-50 overflow-hidden rounded-lg border bg-popover p-1 shadow-lg">
      {items.map((item, index) => (
        <button
          className={cn(
            "flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left text-sm",
            "hover:bg-accent hover:text-accent-foreground",
            index === selectedIndex && "bg-accent text-accent-foreground"
          )}
          key={item.key}
          onClick={handleItemClick(index)}
          type="button"
        >
          <div className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-background">
            {item.icon}
          </div>
          <div className="flex flex-col">
            <span className="font-medium">{item.title}</span>
            <span className="text-muted-foreground text-xs">
              {item.description}
            </span>
          </div>
        </button>
      ))}
    </div>
  );
};

SlashCommandList.displayName = "SlashCommandList";

/* ---------------------------------------------------------------------------
 * Slash Command Extension
 * --------------------------------------------------------------------------*/

export const SlashCommand = Extension.create({
  addOptions() {
    return {
      suggestion: {
        char: "/",
        command: ({
          editor,
          range,
          props,
        }: {
          editor: Editor;
          range: Range;
          props: CommandItem;
        }) => {
          props.command({ editor, range });
        },
      },
    };
  },

  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        ...this.options.suggestion,
      }),
    ];
  },

  name: "slashCommand",
});

/* ---------------------------------------------------------------------------
 * Create Slash Command Suggestion
 * --------------------------------------------------------------------------*/

export const createSlashCommandSuggestion = (
  getTranslation: () => TranslationFn
) => ({
  char: "/",
  command: ({
    editor,
    range,
    props,
  }: {
    editor: Editor;
    range: Range;
    props: CommandItem;
  }) => {
    const t = getTranslation();
    props.command({ editor, range, t });
  },
  items: ({ query }: { query: string }) => {
    const t = getTranslation();
    const items = createCommandItems(t);
    return items.filter((item) =>
      item.title.toLowerCase().includes(query.toLowerCase())
    );
  },
  render: () => {
    let component: SlashCommandListRef | null = null;
    let popup: HTMLDivElement | null = null;
    let root: Root | null = null;
    let clientRectFn: (() => DOMRect | null) | null = null;

    const updatePosition = () => {
      if (popup && clientRectFn) {
        const rect = clientRectFn();
        if (rect) {
          popup.style.top = `${rect.bottom + 8}px`;
          popup.style.left = `${rect.left}px`;
        }
      }
    };

    const handleScroll = () => {
      updatePosition();
    };

    return {
      onExit: () => {
        window.removeEventListener("scroll", handleScroll, true);

        if (root) {
          root.unmount();
          root = null;
        }

        if (popup) {
          popup.remove();
          popup = null;
        }

        clientRectFn = null;
      },

      onKeyDown: (props: { event: KeyboardEvent }) => {
        if (props.event.key === "Escape") {
          return true;
        }

        return component?.onKeyDown(props) ?? false;
      },

      onStart: (props: {
        editor: Editor;
        clientRect: () => DOMRect | null;
        items: CommandItem[];
        command: (item: CommandItem) => void;
      }) => {
        clientRectFn = props.clientRect;

        popup = document.createElement("div");
        popup.className = "slash-command-popup";
        popup.style.position = "fixed";
        popup.style.zIndex = "50";
        document.body.append(popup);

        updatePosition();

        // Add scroll listener to update position
        window.addEventListener("scroll", handleScroll, true);

        root = createRoot(popup);
        root.render(
          <SlashCommandList
            command={props.command}
            items={props.items}
            // oxlint-disable-next-line react-perf/jsx-no-new-function-as-prop
            ref={(ref) => {
              component = ref;
            }}
          />
        );
      },

      onUpdate: (props: {
        editor: Editor;
        clientRect: () => DOMRect | null;
        items: CommandItem[];
        command: (item: CommandItem) => void;
      }) => {
        clientRectFn = props.clientRect;
        updatePosition();

        if (root) {
          root.render(
            <SlashCommandList
              command={props.command}
              items={props.items}
              // oxlint-disable-next-line react-perf/jsx-no-new-function-as-prop
              ref={(ref) => {
                component = ref;
              }}
            />
          );
        }
      },
    };
  },
});
