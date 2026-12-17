import { CirclePlus, Compass } from "lucide-react";
import type { Metadata, Route } from "next";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { DecorationDot } from "@/components/common/decoration-dot";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/seo";

// 首页使用默认 metadata，避免 title 模板重复
export const metadata: Metadata = {
  alternates: {
    canonical: siteConfig.url,
  },
};

const Announcement = ({
  children,
  href,
  label,
}: React.PropsWithChildren<{
  href: Route | URL;
  label: string;
}>) => (
  <div className="grid-border-color container border-x p-0">
    <Link
      className="group focus-visible:-outline-offset-4! relative isolate flex w-full items-center border-primary-200/80 border-b border-dashed bg-linear-to-r from-transparent via-primary-100/40 to-transparent px-2 py-2 hover:border-solid hover:bg-primary-50 md:px-16 dark:border-primary-300/10 dark:from-transparent dark:via-primary-600/10 dark:to-transparent dark:hover:bg-primary-700/10"
      href={href}
    >
      <DecorationDot className="-z-1 absolute before:top-[unset] before:bottom-[-4.5px] after:top-[unset] after:bottom-[-4.5px]" />
      <div className="relative mx-auto flex max-w-(--breakpoint-sm) flex-col items-center gap-1.5 text-sm md:max-w-[1100px] md:flex-row md:items-baseline">
        <span className="font-lxgw-wenkai text-primary-500 text-sm tracking-wide">
          {label}
        </span>
        <span className="font-lxgw-wenkai text-sm tracking-wide">
          {children}
        </span>
      </div>
    </Link>
  </div>
);

const Pattern = () => (
  <div className="-z-10 absolute inset-0">
    <svg
      aria-hidden="true"
      className="mask-[linear-gradient(to_top,#ffffffad,transparent)] pointer-events-none z-[-1] size-full fill-primary-500/50 stroke-primary-500/50 opacity-[.30]"
    >
      <defs>
        <pattern
          height="12"
          id=":S1:"
          patternUnits="userSpaceOnUse"
          width="12"
          x="-1"
          y="-1"
        >
          <path d="M.5 12V.5H12" fill="none" strokeDasharray="0" />
        </pattern>
      </defs>
      <rect fill="url(#:S1:)" height="100%" strokeWidth="0" width="100%" />
    </svg>
  </div>
);

export default function Home() {
  const t = useTranslations("home");
  return (
    <main className="flex flex-1 flex-col">
      <Announcement href="/" label={t("announcementLabel")}>
        {t("announcement")}
      </Announcement>
      <section className="grid-border-color container relative border-x bg-linear-to-t from-primary-100/20 pt-20 pb-48 sm:pt-28 md:pb-[9.6rem] dark:from-primary-900/5">
        <div className="h-9" />
        <section className="mx-auto flex w-full max-w-(--breakpoint-sm) animate-duration-[650ms] animate-ease-out animate-fade flex-col items-center gap-8">
          <div className="flex h-full flex-col items-center justify-center gap-2">
            <h1 className="h0 scroll-mt-24 text-balance text-center font-lxgw-wenkai font-normal text-primary-500 dark:text-primary-300">
              {t("heroTitle")}
            </h1>
            <p className="max-w-lg text-balance text-center font-lxgw-wenkai tracking-tight">
              {t("heroSubtitle")}
            </p>
          </div>
          <div className="z-1 flex h-full w-full flex-col items-center justify-center gap-3">
            <div className="flex w-full flex-col items-center justify-center gap-2 sm:flex-row">
              <Button
                className="font-lxgw-wenkai"
                render={<Link href="/explore/plugins" />}
                size="lg"
              >
                <Compass />
                {t("primaryCta")}
              </Button>
              <Button className="font-lxgw-wenkai" size="lg" variant="outline">
                <CirclePlus />
                {t("secondaryCta")}
              </Button>
            </div>
            <p className="flex flex-wrap items-center justify-center gap-2 text-center font-lxgw-wenkai text-[.8125rem]">
              {t("ctaNote")}
            </p>
          </div>
        </section>
        <Pattern />
      </section>
    </main>
  );
}
