import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { LayeredCard } from "@/components/common/layered-card";
import { auth } from "@/features/auth/api.server";

interface AuthLayoutProps {
  children: ReactNode;
  footer?: ReactNode;
  header?: ReactNode;
}

export default async function AuthLayout({
  children,
  footer,
  header,
}: AuthLayoutProps) {
  const requestHeaders = await headers();
  const session = await auth(requestHeaders);
  const hasHeader = Boolean(header);
  const bodyClassName = hasHeader ? "mt-4" : undefined;

  if (session) {
    return redirect("/");
  }

  return (
    <main className="flex min-h-svh items-center justify-center px-4 py-12">
      <LayeredCard className="w-full max-w-md">
        <LayeredCard.Content className="pt-10 lg:pt-12">
          {header ?? null}
          <LayeredCard.Body className={bodyClassName}>
            {children}
          </LayeredCard.Body>
          {footer ?? null}
        </LayeredCard.Content>
      </LayeredCard>
    </main>
  );
}
