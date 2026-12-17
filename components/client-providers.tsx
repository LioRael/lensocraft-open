"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { NuqsAdapter } from "nuqs/adapters/next/app";

import { queryClient } from "@/lib/query-client";

export const ClientProviders = ({
  children,
}: {
  children: React.ReactNode;
}) => (
  <QueryClientProvider client={queryClient}>
    <NuqsAdapter>{children}</NuqsAdapter>
  </QueryClientProvider>
);
