"use client";

import type { Route } from "next";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useCallback } from "react";

import { useLogout } from "@/features/auth/mutations";
import { useSession } from "@/features/auth/queries";

const Group = ({
  children,
  title,
}: {
  children: React.ReactNode;
  title: string;
}) => (
  <div className="flex flex-col gap-4">
    <h3 className="scroll-mt-24 text-balance font-lxgw-wenkai font-medium text-lg text-white">
      {title}
    </h3>
    <ul className="flex flex-col gap-3 text-sm">{children}</ul>
  </div>
);

const Item = ({
  children,
  href,
}: {
  children: React.ReactNode;
  href: string;
}) => (
  <li>
    <Link
      className="w-fit text-left font-lxgw-wenkai underline decoration-white/20 underline-offset-2 hover:decoration-white"
      href={href as Route}
    >
      {children}
    </Link>
  </li>
);

export const Footer = () => {
  const t = useTranslations("footer");
  const { data: session } = useSession();
  const handleLogout = useLogout();
  const onLogoutClick = useCallback(async () => {
    try {
      await handleLogout();
    } catch {
      // Ignore logout failures in footer action.
    }
  }, [handleLogout]);

  return (
    <footer className="relative isolate bg-primary-400/90 text-white">
      <div className="pointer-events-none absolute inset-0 z-0 bg-size-[180px] bg-repeat opacity-[0.035] [background-image:url(/noise.png)] dark:opacity-[0.012]" />
      <div className="container relative flex h-(--footer-height) w-full items-start justify-between gap-2 border-white/15 border-x px-4 py-10 sm:px-6">
        <div className="mx-auto grid w-full grid-cols-1 gap-6 divide-white/15 md:grid-cols-4 md:gap-8 lg:grid-cols-6 lg:divide-x">
          <div className="col-span-1 flex flex-col gap-2 text-offgray-50 text-xs sm:col-span-2">
            <h3 className="scroll-mt-24 text-balance font-normal text-white text-xl sm:text-[1.325em]">
              {t("copyright")}
            </h3>
            <hr className="my-1.5 w-20 border-white/15 border-t" />
            {session ? (
              <button
                className="w-fit text-left underline decoration-white/20 underline-offset-2 hover:decoration-white"
                onClick={onLogoutClick}
                type="button"
              >
                {t("logout")}
              </button>
            ) : (
              <p className="flex items-center gap-1">
                <Link
                  className="w-fit text-left underline decoration-white/20 underline-offset-2 hover:decoration-white"
                  href="/sign-up"
                >
                  {t("signUp")}
                </Link>{" "}
                · {t("hasAccount")}{" "}
                <Link
                  className="w-fit text-left underline decoration-white/20 underline-offset-2 hover:decoration-white"
                  href="/sign-in"
                >
                  {t("signIn")}
                </Link>
              </p>
            )}
            <p className="my-1">
              <Link
                className="w-fit text-left underline decoration-white/20 underline-offset-2 hover:decoration-white"
                href="/terms"
              >
                {t("terms")}
              </Link>{" "}
              ·{" "}
              <Link
                className="w-fit text-left underline decoration-white/20 underline-offset-2 hover:decoration-white"
                href="/attributions"
              >
                {t("attributions")}
              </Link>
            </p>
          </div>
          <Group title={t("groups.product")}>
            <Item href="/explore">{t("links.explore")}</Item>
            <Item href="/new">{t("links.createProject")}</Item>
            <Item href="/">{t("links.pricing")}</Item>
          </Group>
          <Group title={t("groups.resources")}>
            <Item href="/">{t("links.docs")}</Item>
            <Item href="/">{t("links.api")}</Item>
            <Item href="/">{t("links.helpCenter")}</Item>
          </Group>
          <Group title={t("groups.company")}>
            <Item href="/">{t("links.aboutUs")}</Item>
            <Item href="/">{t("links.blog")}</Item>
            <Item href="/">{t("links.contactUs")}</Item>
          </Group>
          <Group title={t("groups.legal")}>
            <Item href="/terms">{t("terms")}</Item>
            <Item href="/privacy">{t("links.privacy")}</Item>
            <Item href="/attributions">{t("attributions")}</Item>
          </Group>
        </div>
      </div>
    </footer>
  );
};
