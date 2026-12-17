"use client";

import type { Editor } from "@tiptap/react";
import { useCurrentEditor, useEditorState } from "@tiptap/react";
import { useMemo } from "react";

/**
 * Hook that provides access to a Tiptap editor instance.
 *
 * Accepts an optional editor instance directly, or falls back to retrieving
 * the editor from the Tiptap context if available. This allows components
 * to work both when given an editor directly and when used within a Tiptap
 * editor context.
 *
 * @param {Editor | null} providedEditor - Optional editor instance to use instead of the context editor
 * @returns {{editor: Editor | null, editorState?: Editor['state'], canCommand?: Editor['can']}} The provided editor or the editor from context, whichever is available
 */
export const useTiptapEditor = (
  providedEditor?: Editor | null
): {
  editor: Editor | null;
  editorState?: Editor["state"];
  canCommand?: Editor["can"];
} => {
  const { editor: coreEditor } = useCurrentEditor();
  const mainEditor = useMemo(
    () => providedEditor || coreEditor,
    [providedEditor, coreEditor]
  );

  const editorState = useEditorState({
    editor: mainEditor,
    selector(context) {
      if (!context.editor) {
        return {
          canCommand: undefined,
          editor: null,
          editorState: undefined,
        };
      }

      return {
        canCommand: context.editor.can,
        editor: context.editor,
        editorState: context.editor.state,
      };
    },
  });

  return editorState || { editor: null };
};
