"use client";

import type { Editor } from "@tiptap/react";
import { useEffect } from "react";

import { useBodyRect } from "@/hooks/use-element-rect";
import { useWindowSize } from "@/hooks/use-window-size";

export interface CursorVisibilityOptions {
  /**
   * The Tiptap editor instance
   */
  editor?: Editor | null;
  /**
   * Reference to the toolbar element that may obscure the cursor
   */
  overlayHeight?: number;
}

/**
 * Custom hook that ensures the cursor remains visible when typing in a Tiptap editor.
 * Automatically scrolls the window when the cursor would be hidden by the toolbar.
 *
 * @param {CursorVisibilityOptions} options.editor The Tiptap editor instance
 * @param {number} options.overlayHeight Toolbar height to account for
 * @returns {RectState} The bounding rect of the body
 */
export const useCursorVisibility = ({
  editor,
  overlayHeight = 0,
}: CursorVisibilityOptions) => {
  const { height: windowHeight } = useWindowSize();
  const rect = useBodyRect({
    enabled: true,
    throttleMs: 100,
    useResizeObserver: true,
  });

  useEffect(() => {
    const scrollCursorIntoView = (cursorTop: number) => {
      const targetCursorY = Math.max(windowHeight / 2, overlayHeight);
      const cursorAbsoluteY = cursorTop + window.scrollY;

      window.scrollTo({
        behavior: "smooth",
        top: Math.max(0, cursorAbsoluteY - targetCursorY),
      });
    };

    const shouldScrollForCursor = (editorInstance: Editor) => {
      const { state, view } = editorInstance;
      if (!view.hasFocus()) {
        return null;
      }
      const cursorCoords = view.coordsAtPos(state.selection.from);
      if (!cursorCoords || windowHeight >= rect.height) {
        return null;
      }
      const availableSpace = windowHeight - cursorCoords.top;
      return availableSpace < overlayHeight ? cursorCoords.top : null;
    };

    if (editor) {
      const cursorTop = shouldScrollForCursor(editor);
      if (cursorTop !== null) {
        scrollCursorIntoView(cursorTop);
      }
    }
  }, [editor, overlayHeight, windowHeight, rect.height]);

  return rect;
};
