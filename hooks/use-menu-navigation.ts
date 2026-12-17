"use client";

import type { Editor } from "@tiptap/react";
import { useEffect, useState } from "react";

type Orientation = "horizontal" | "vertical" | "both";

interface MenuNavigationOptions<T> {
  /**
   * The Tiptap editor instance, if using with a Tiptap editor.
   */
  editor?: Editor | null;
  /**
   * Reference to the container element for handling keyboard events.
   */
  containerRef?: React.RefObject<HTMLElement | null>;
  /**
   * Search query that affects the selected item.
   */
  query?: string;
  /**
   * Array of items to navigate through.
   */
  items: T[];
  /**
   * Callback fired when an item is selected.
   */
  onSelect?: (item: T) => void;
  /**
   * Callback fired when the menu should close.
   */
  onClose?: () => void;
  /**
   * The navigation orientation of the menu.
   * @default "vertical"
   */
  orientation?: Orientation;
  /**
   * Whether to automatically select the first item when the menu opens.
   * @default true
   */
  autoSelectFirstItem?: boolean;
}

const handleArrowKey = (
  event: KeyboardEvent,
  blockedOrientation: Orientation,
  currentOrientation: Orientation,
  move: () => void
): boolean => {
  if (currentOrientation === blockedOrientation) {
    return false;
  }
  event.preventDefault();
  move();
  return true;
};

const resolveTargetElement = (
  editor?: Editor | null,
  containerRef?: React.RefObject<HTMLElement | null>
): HTMLElement | null => {
  if (editor) {
    return editor.view.dom;
  }
  return containerRef?.current ?? null;
};

const handleArrowKeys = (
  event: KeyboardEvent,
  orientation: Orientation,
  moveNext: () => void,
  movePrev: () => void
): boolean | null => {
  switch (event.key) {
    case "ArrowUp": {
      return handleArrowKey(event, "horizontal", orientation, movePrev);
    }
    case "ArrowDown": {
      return handleArrowKey(event, "horizontal", orientation, moveNext);
    }
    case "ArrowLeft": {
      return handleArrowKey(event, "vertical", orientation, movePrev);
    }
    case "ArrowRight": {
      return handleArrowKey(event, "vertical", orientation, moveNext);
    }
    default: {
      return null;
    }
  }
};

const handleTabKey = (
  event: KeyboardEvent,
  moveNext: () => void,
  movePrev: () => void
): boolean => {
  event.preventDefault();
  if (event.shiftKey) {
    movePrev();
  } else {
    moveNext();
  }
  return true;
};

const handleEnterKey = <T>(
  event: KeyboardEvent,
  items: T[],
  selectedIndex: number,
  onSelect?: (item: T) => void
): boolean => {
  if (event.isComposing) {
    return false;
  }
  event.preventDefault();
  if (selectedIndex !== -1 && items[selectedIndex]) {
    onSelect?.(items[selectedIndex]);
  }
  return true;
};

const handlePositionKey = (
  event: KeyboardEvent,
  setSelectedIndex: React.Dispatch<React.SetStateAction<number>>,
  index: number
): boolean => {
  event.preventDefault();
  setSelectedIndex(index);
  return true;
};

const handleEscapeKey = (
  event: KeyboardEvent,
  onClose?: () => void
): boolean => {
  event.preventDefault();
  onClose?.();
  return true;
};

const handleActionKeys = <T>(
  event: KeyboardEvent,
  items: T[],
  selectedIndex: number,
  setSelectedIndex: React.Dispatch<React.SetStateAction<number>>,
  moveNext: () => void,
  movePrev: () => void,
  onSelect?: (item: T) => void,
  onClose?: () => void
): boolean | null => {
  switch (event.key) {
    case "Tab": {
      return handleTabKey(event, moveNext, movePrev);
    }
    case "Home": {
      return handlePositionKey(event, setSelectedIndex, 0);
    }
    case "End": {
      return handlePositionKey(event, setSelectedIndex, items.length - 1);
    }
    case "Enter": {
      return handleEnterKey(event, items, selectedIndex, onSelect);
    }
    case "Escape": {
      return handleEscapeKey(event, onClose);
    }
    default: {
      return null;
    }
  }
};

/**
 * Hook that implements keyboard navigation for dropdown menus and command palettes.
 *
 * Handles arrow keys, tab, home/end, enter for selection, and escape to close.
 * Works with both Tiptap editors and regular DOM elements.
 *
 * @param {MenuNavigationOptions} options - Configuration options for the menu navigation
 * @returns {{selectedIndex: number | undefined, setSelectedIndex: (index: number) => void}} Object containing the selected index and a setter function
 */
export const useMenuNavigation = <T>({
  editor,
  containerRef,
  query,
  items,
  onSelect,
  onClose,
  orientation = "vertical",
  autoSelectFirstItem = true,
}: MenuNavigationOptions<T>) => {
  const [selectedIndex, setSelectedIndex] = useState<number>(
    autoSelectFirstItem ? 0 : -1
  );

  useEffect(() => {
    const moveNext = () =>
      setSelectedIndex((currentIndex) =>
        currentIndex === -1 ? 0 : (currentIndex + 1) % items.length
      );

    const movePrev = () =>
      setSelectedIndex((currentIndex) =>
        currentIndex === -1
          ? items.length - 1
          : (currentIndex - 1 + items.length) % items.length
      );

    const handleKeyboardNavigation = (event: KeyboardEvent) => {
      if (!items.length) {
        return false;
      }
      const arrowResult = handleArrowKeys(
        event,
        orientation,
        moveNext,
        movePrev
      );
      if (arrowResult !== null) {
        return arrowResult;
      }
      return (
        handleActionKeys(
          event,
          items,
          selectedIndex,
          setSelectedIndex,
          moveNext,
          movePrev,
          onSelect,
          onClose
        ) ?? false
      );
    };

    const targetElement = resolveTargetElement(editor, containerRef);
    if (!targetElement) {
      return;
    }

    targetElement.addEventListener("keydown", handleKeyboardNavigation, true);
    return () => {
      targetElement.removeEventListener(
        "keydown",
        handleKeyboardNavigation,
        true
      );
    };
  }, [
    editor,
    containerRef,
    items,
    selectedIndex,
    onSelect,
    onClose,
    orientation,
  ]);

  useEffect(() => {
    if (query) {
      setSelectedIndex(autoSelectFirstItem ? 0 : -1);
    }
  }, [query, autoSelectFirstItem]);

  return {
    selectedIndex: items.length ? selectedIndex : undefined,
    setSelectedIndex,
  };
};
