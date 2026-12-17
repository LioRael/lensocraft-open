"use client";

import { useCallback, useEffect, useState } from "react";

import { useThrottledCallback } from "@/hooks/use-throttled-callback";

export type RectState = Omit<DOMRect, "toJSON">;

export interface ElementRectOptions {
  /**
   * The element to track. Can be an Element, ref, or selector string.
   * Defaults to document.body if not provided.
   */
  element?: Element | React.RefObject<Element> | string | null;
  /**
   * Whether to enable rect tracking
   */
  enabled?: boolean;
  /**
   * Throttle delay in milliseconds for rect updates
   */
  throttleMs?: number;
  /**
   * Whether to use ResizeObserver for more accurate tracking
   */
  useResizeObserver?: boolean;
}

const initialRect: RectState = {
  bottom: 0,
  height: 0,
  left: 0,
  right: 0,
  top: 0,
  width: 0,
  x: 0,
  y: 0,
};

const isSSR = typeof window === "undefined";
const hasResizeObserver = !isSSR && typeof ResizeObserver !== "undefined";

/**
 * Helper function to check if code is running on client side
 */
const isClientSide = (): boolean => !isSSR;

const setupListeners = (
  targetElement: Element,
  handleUpdate: () => void,
  updateRect: () => void,
  observeResize: boolean
): (() => void)[] => {
  const teardowns: (() => void)[] = [];

  if (observeResize && hasResizeObserver) {
    const resizeObserver = new ResizeObserver(() => {
      window.requestAnimationFrame(updateRect);
    });
    resizeObserver.observe(targetElement);
    teardowns.push(() => resizeObserver.disconnect());
  }

  window.addEventListener("scroll", handleUpdate, true);
  window.addEventListener("resize", handleUpdate, true);
  teardowns.push(() => {
    window.removeEventListener("scroll", handleUpdate);
    window.removeEventListener("resize", handleUpdate);
  });

  return teardowns;
};

/**
 * Custom hook that tracks an element's bounding rectangle and updates on resize, scroll, etc.
 *
 * @param {ElementRectOptions} options Configuration options for element rect tracking
 * @returns {RectState} The current bounding rectangle of the element
 */
export const useElementRect = ({
  element,
  enabled = true,
  throttleMs = 100,
  useResizeObserver = true,
}: ElementRectOptions = {}): RectState => {
  const [rect, setRect] = useState<RectState>(initialRect);

  const getTargetElement = useCallback((): Element | null => {
    if (!(enabled && isClientSide())) {
      return null;
    }

    if (!element) {
      return document.body;
    }

    if (typeof element === "string") {
      return document.querySelector(element);
    }

    if ("current" in element) {
      return element.current;
    }

    return element;
  }, [element, enabled]);

  const updateRect = useThrottledCallback(
    () => {
      if (!(enabled && isClientSide())) {
        return;
      }

      const targetElement = getTargetElement();
      if (!targetElement) {
        setRect(initialRect);
        return;
      }

      const newRect = targetElement.getBoundingClientRect();
      setRect({
        bottom: newRect.bottom,
        height: newRect.height,
        left: newRect.left,
        right: newRect.right,
        top: newRect.top,
        width: newRect.width,
        x: newRect.x,
        y: newRect.y,
      });
    },
    throttleMs,
    [enabled, getTargetElement],
    { leading: true, trailing: true }
  );

  useEffect(() => {
    if (!(enabled && isClientSide())) {
      setRect(initialRect);
      return;
    }

    const targetElement = getTargetElement();
    if (!targetElement) {
      return;
    }

    updateRect();

    const handleUpdate = () => updateRect();
    const teardowns = setupListeners(
      targetElement,
      handleUpdate,
      updateRect,
      useResizeObserver
    );

    return () => {
      for (const fn of teardowns) {
        fn();
      }
      setRect(initialRect);
    };
  }, [enabled, getTargetElement, updateRect, useResizeObserver]);

  return rect;
};

/**
 * Convenience hook for tracking document.body rect
 */
export const useBodyRect = (
  options: Omit<ElementRectOptions, "element"> = {}
): RectState =>
  useElementRect({
    ...options,
    element: isClientSide() ? document.body : null,
  });

/**
 * Convenience hook for tracking a ref element's rect
 */
export const useRefRect = <T extends Element>(
  ref: React.RefObject<T>,
  options: Omit<ElementRectOptions, "element"> = {}
): RectState => useElementRect({ ...options, element: ref });
