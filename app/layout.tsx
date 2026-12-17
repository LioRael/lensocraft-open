import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { Metadata } from "next";

import "./globals.css";
import "./fonts/fonts.css";

import { Providers } from "@/components/providers";
import { OrganizationJsonLd, WebsiteJsonLd } from "@/components/seo/json-ld";
import { defaultMetadata } from "@/lib/seo";

export const metadata: Metadata = defaultMetadata;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <WebsiteJsonLd />
        <OrganizationJsonLd />
      </head>
      <body className="bg-sidebar font-sans text-foreground antialiased">
        <Providers>
          <div className="before:-z-10 relative flex min-h-svh flex-col overflow-clip [--footer-height:1185.3px] [--header-height:4rem] before:pointer-events-none before:absolute before:inset-0 before:bg-sidebar sm:[--footer-height:740px] md:[--footer-height:590px] lg:[--footer-height:340px]">
            {children}
          </div>
          <ReactQueryDevtools initialIsOpen={false} />
        </Providers>
      </body>
    </html>
  );
}
