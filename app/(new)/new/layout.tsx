import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/features/auth/api.server";

export default async function NewLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const requestHeaders = await headers();
  const session = await auth(requestHeaders);

  if (!session) {
    redirect("/sign-in");
  }

  return children;
}
