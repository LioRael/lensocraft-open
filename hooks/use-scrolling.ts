import type { RefObject } from "react";
import { useEffect, useState } from "react";

type ScrollTarget = RefObject<HTMLElement> | Window | null | undefined;
type EventTargetWithScroll = Window | HTMLElement | Document;

interface UseScrollingOptions {
  debounce?: number;
  fallbackToDocument?: boolean;
}

export const useScrolling = (
  target?: ScrollTarget,
  options: UseScrollingOptions = {}
): boolean => {
  const { debounce = 150, fallbackToDocument = true } = options;
  const [isScrolling, setIsScrolling] = useState(false);

  useEffect(() => {
    const resolveTargets = () => {
      const element: EventTargetWithScroll =
        target && typeof Window !== "undefined" && target instanceof Window
          ? target
          : ((target as RefObject<HTMLElement>)?.current ?? window);

      const eventTarget: EventTargetWithScroll =
        fallbackToDocument &&
        element === window &&
        typeof document !== "undefined"
          ? document
          : element;

      return { element, eventTarget };
    };

    const { element, eventTarget } = resolveTargets();
    const supportsScrollEnd = element === window && "onscrollend" in window;
    let timeout: ReturnType<typeof setTimeout>;

    const handleScroll: EventListener = () => {
      if (!isScrolling) {
        setIsScrolling(true);
      }

      if (!supportsScrollEnd) {
        clearTimeout(timeout);
        timeout = setTimeout(() => setIsScrolling(false), debounce);
      }
    };

    const handleScrollEnd: EventListener = () => setIsScrolling(false);

    eventTarget.addEventListener("scroll", handleScroll, true);
    if (supportsScrollEnd) {
      eventTarget.addEventListener("scrollend", handleScrollEnd, true);
    }

    return () => {
      eventTarget.removeEventListener("scroll", handleScroll);
      if (supportsScrollEnd) {
        eventTarget.removeEventListener("scrollend", handleScrollEnd);
      }
      clearTimeout(timeout);
    };
  }, [target, debounce, fallbackToDocument, isScrolling]);

  return isScrolling;
};
