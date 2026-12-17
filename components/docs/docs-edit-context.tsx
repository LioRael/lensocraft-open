"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";

import type { TocItem } from "./toc-utils";

/* ---------------------------------------------------------------------------
 * Types
 * --------------------------------------------------------------------------*/

interface DocsEditContextValue {
  /** Currently selected document path (e.g., "fixed/overview", "getting-started") */
  selectedDoc: string | null;
  /** Set the selected document path */
  setSelectedDoc: (doc: string | null) => void;
  /** Clear the selected document */
  clearSelectedDoc: () => void;
  /** Table of contents items from the editor */
  tocItems: TocItem[];
  /** Update the TOC items */
  setTocItems: (items: TocItem[]) => void;
}

interface DocsEditProviderProps {
  children: ReactNode;
  /** Initial selected document path */
  initialDoc?: string | null;
}

/* ---------------------------------------------------------------------------
 * Context
 * --------------------------------------------------------------------------*/

const DocsEditContext = createContext<DocsEditContextValue | null>(null);

/* ---------------------------------------------------------------------------
 * Provider
 * --------------------------------------------------------------------------*/

export const DocsEditProvider = ({
  children,
  initialDoc = null,
}: DocsEditProviderProps) => {
  const [selectedDoc, setSelectedDoc] = useState<string | null>(initialDoc);
  const [tocItems, setTocItems] = useState<TocItem[]>([]);

  const clearSelectedDoc = useCallback(() => {
    setSelectedDoc(null);
    setTocItems([]);
  }, []);

  const value = useMemo<DocsEditContextValue>(
    () => ({
      clearSelectedDoc,
      selectedDoc,
      setSelectedDoc,
      setTocItems,
      tocItems,
    }),
    [selectedDoc, clearSelectedDoc, tocItems]
  );

  return (
    <DocsEditContext.Provider value={value}>
      {children}
    </DocsEditContext.Provider>
  );
};

/* ---------------------------------------------------------------------------
 * Hook
 * --------------------------------------------------------------------------*/

export const useDocsEdit = (): DocsEditContextValue => {
  const context = useContext(DocsEditContext);

  if (!context) {
    throw new Error("useDocsEdit must be used within a DocsEditProvider");
  }

  return context;
};

/* ---------------------------------------------------------------------------
 * Optional Hook (returns null if not in provider)
 * --------------------------------------------------------------------------*/

export const useDocsEditOptional = (): DocsEditContextValue | null =>
  useContext(DocsEditContext);
