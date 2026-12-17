"use client";

import { createContext, useContext, useMemo } from "react";

import type { Resource } from "@/features/resource/types";

interface ResourceContextValue {
  resource: Resource;
  basePath: string;
}

const ResourceContext = createContext<ResourceContextValue | null>(null);

export const useResource = (): ResourceContextValue => {
  const context = useContext(ResourceContext);
  if (!context) {
    throw new Error("useResource must be used within a ResourceProvider");
  }
  return context;
};

export const useResourceOptional = (): ResourceContextValue | null =>
  useContext(ResourceContext);

interface ResourceProviderProps {
  resource: Resource;
  children: React.ReactNode;
}

export const ResourceProvider = ({
  resource,
  children,
}: ResourceProviderProps) => {
  const basePath = `/${resource.owner.handle}/${resource.slug}`;

  const contextValue = useMemo(
    () => ({ basePath, resource }),
    [basePath, resource]
  );

  return (
    <ResourceContext.Provider value={contextValue}>
      {children}
    </ResourceContext.Provider>
  );
};
