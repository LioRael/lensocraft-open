import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { headers } from "next/headers";

import { DecorationDot } from "@/components/common/decoration-dot";
import { Footer } from "@/components/common/footer";
import { Header } from "@/components/common/header";
import { auth } from "@/features/auth/api.server";
import { sessionOptions } from "@/features/auth/queries";

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const queryClient = new QueryClient();
  const requestHeaders = await headers();

  const session = await queryClient.ensureQueryData({
    queryFn: async () => await auth(requestHeaders),
    queryKey: sessionOptions.queryKey,
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <DecorationDot />
      <DecorationDot
        bottom
        className="absolute before:bottom-[calc(var(--footer-height)-4.5px)] after:bottom-[calc(var(--footer-height)-4.5px)]"
      />
      <Header session={session} />
      {children}
      <Footer />
    </HydrationBoundary>
  );
}
