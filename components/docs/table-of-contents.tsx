"use client";

import { useTranslations } from "next-intl";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import type { TocItem } from "./toc-utils";

export type { TocItem } from "./toc-utils";

/* ---------------------------------------------------------------------------
 * Types
 * --------------------------------------------------------------------------*/

export interface TableOfContentsProps {
  items?: TocItem[];
  className?: string;
  /** Offset for scroll position (e.g., for fixed headers) */
  scrollOffset?: number;
}

type TocItemState = TocItem & {
  isActive: boolean;
  isScrolledOver: boolean;
};

/* ---------------------------------------------------------------------------
 * TOC Item Component
 * --------------------------------------------------------------------------*/

interface TocItemProps {
  item: TocItemState;
  onClick: (e: React.MouseEvent<HTMLAnchorElement>, id: string) => void;
}

const getTocItemStateClass = (item: TocItemState): string => {
  if (item.isActive) {
    return "font-medium text-foreground before:bg-primary bg-primary/5";
  }
  if (item.isScrolledOver) {
    return "text-muted-foreground/70";
  }
  return "";
};

type TocItemLinkProps = TocItemProps & {
  minLevel: number;
};

const TocItemLink = ({ item, onClick, minLevel }: TocItemLinkProps) => {
  const indentLevel = item.level - minLevel;

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      onClick(e, item.id);
    },
    [onClick, item.id]
  );

  return (
    <li className="relative">
      <a
        className={cn(
          "group relative flex items-center py-1.5 pl-3 text-[13px] leading-tight transition-colors",
          // Active indicator (overlays the border)
          "before:-left-px before:absolute before:top-0 before:bottom-0 before:w-0.5 before:bg-transparent before:transition-colors",
          // Default state
          "text-muted-foreground",
          // Hover state
          "hover:text-foreground",
          // State-based styles
          getTocItemStateClass(item)
        )}
        href={`#${item.id}`}
        onClick={handleClick}
      >
        <span
          className="line-clamp-2"
          style={{ paddingLeft: `${indentLevel * 10}px` }}
        >
          {item.title}
        </span>
      </a>
    </li>
  );
};

/* ---------------------------------------------------------------------------
 * TableOfContents Component
 * --------------------------------------------------------------------------*/

const updateScrolledState = (
  id: string,
  itemIds: string[],
  setScrolledIds: (ids: Set<string>) => void
) => {
  const index = itemIds.indexOf(id);
  if (index > 0) {
    setScrolledIds(new Set(itemIds.slice(0, index)));
  } else {
    setScrolledIds(new Set());
  }
};

const useHeadingObserver = (items: TocItem[], scrollOffset: number) => {
  const [activeId, setActiveId] = useState<string>("");
  const [scrolledIds, setScrolledIds] = useState<Set<string>>(new Set());
  const observerRef = useRef<IntersectionObserver | null>(null);
  const itemIds = useMemo(() => items.map((item) => item.id), [items]);

  useEffect(() => {
    if (items.length === 0) {
      return;
    }

    observerRef.current?.disconnect();

    const handleIntersection = (entries: IntersectionObserverEntry[]) => {
      const visibleEntries = entries.filter((entry) => entry.isIntersecting);

      if (visibleEntries.length > 0) {
        let [topEntry] = visibleEntries;
        for (const entry of visibleEntries) {
          if (entry.boundingClientRect.top < topEntry.boundingClientRect.top) {
            topEntry = entry;
          }
        }
        setActiveId(topEntry.target.id);
        updateScrolledState(topEntry.target.id, itemIds, setScrolledIds);
      }
    };

    observerRef.current = new IntersectionObserver(handleIntersection, {
      rootMargin: `-${scrollOffset}px 0% -75% 0%`,
      threshold: [0, 0.5, 1],
    });

    for (const item of items) {
      const element = document.querySelector(`#${item.id}`);
      if (element) {
        observerRef.current.observe(element);
      }
    }

    return () => observerRef.current?.disconnect();
  }, [items, itemIds, scrollOffset]);

  return { activeId, itemIds, scrolledIds, setActiveId, setScrolledIds };
};

export const TableOfContents = ({
  items = [],
  className,
  scrollOffset = 100,
}: TableOfContentsProps) => {
  const { activeId, itemIds, scrolledIds, setActiveId, setScrolledIds } =
    useHeadingObserver(items, scrollOffset);
  const t = useTranslations("docs.layout");

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
      e.preventDefault();
      const element = document.querySelector(`#${id}`);
      if (!element) {
        return;
      }

      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.scrollY - scrollOffset;

      window.scrollTo({
        behavior: "smooth",
        top: offsetPosition,
      });

      window.history.pushState(null, "", `#${id}`);
      setActiveId(id);
      updateScrolledState(id, itemIds, setScrolledIds);
    },
    [scrollOffset, itemIds, setActiveId, setScrolledIds]
  );

  // Calculate minimum level for dynamic indentation
  const minLevel = useMemo(
    () => (items.length > 0 ? Math.min(...items.map((item) => item.level)) : 1),
    [items]
  );

  // Create items with state
  const itemsWithState: TocItemState[] = useMemo(
    () =>
      items.map((item) => ({
        ...item,
        isActive: activeId === item.id,
        isScrolledOver: scrolledIds.has(item.id),
      })),
    [items, activeId, scrolledIds]
  );

  if (items.length === 0) {
    return null;
  }

  return (
    <nav aria-label="Table of contents" className={cn("relative", className)}>
      <p className="mb-2 font-medium text-foreground text-xs uppercase tracking-wider">
        {t("onThisPage")}
      </p>
      <ul className="grid-border-color relative border-l">
        {itemsWithState.map((item) => (
          <TocItemLink
            item={item}
            key={item.id}
            minLevel={minLevel}
            onClick={handleClick}
          />
        ))}
      </ul>
    </nav>
  );
};

/* ---------------------------------------------------------------------------
 * Utility: Extract TOC from DOM (Client-only)
 * --------------------------------------------------------------------------*/

const generateDomHeadingId = (title: string): string =>
  title
    .toLowerCase()
    .replaceAll(/[^\w\s-]/g, "")
    .replaceAll(/\s+/g, "-");

const processDomHeading = (heading: Element): TocItem | null => {
  const level = Number.parseInt(heading.tagName.charAt(1), 10);
  const title = heading.textContent?.trim() ?? "";
  let { id } = heading;

  if (!id && title) {
    id = generateDomHeadingId(title);
    heading.id = id;
  }

  return id && title ? { id, level, title } : null;
};

export const extractTocFromDom = (
  container: HTMLElement,
  selectors = "h2, h3, h4"
): TocItem[] => {
  const headings = container.querySelectorAll(selectors);
  const items: TocItem[] = [];

  for (const heading of headings) {
    const item = processDomHeading(heading);
    if (item) {
      items.push(item);
    }
  }

  return items;
};
