import type { Metadata } from "next";
import type { ReactNode } from "react";

import { generatePageMetadata } from "@/lib/seo";

export const metadata: Metadata = generatePageMetadata({
  description: "注册 Lensocraft 账户，加入社区分享和下载 Minecraft 资源。",
  noIndex: true,
  path: "/sign-up",
  title: "注册",
});

export default function SignUpLayout({ children }: { children: ReactNode }) {
  return children;
}
