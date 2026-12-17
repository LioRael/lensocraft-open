import type { Metadata } from "next";
import type { ReactNode } from "react";

import { generatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = generatePageMetadata({
  description: "登录 Lensocraft 账户，访问更多资源和功能。",
  noIndex: true,
  path: "/sign-in",
  title: "登录",
});

export default function SignInLayout({ children }: { children: ReactNode }) {
  return children;
}
