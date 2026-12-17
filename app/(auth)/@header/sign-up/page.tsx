"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";

import { LayeredCard } from "@/components/common/layered-card";

export default function SignUpHeader() {
  const t = useTranslations("auth.signUp");

  return (
    <LayeredCard.Header className="flex-col items-center gap-2.5">
      <LayeredCard.Title className="font-lxgw-wenkai text-3xl">
        {t("title")}
      </LayeredCard.Title>
      <LayeredCard.Description className="font-lxgw-wenkai">
        {t("subtitle")}{" "}
        <Link
          className="text-foreground underline-offset-2 hover:underline"
          href="/sign-in"
        >
          {t("signInCta")}
        </Link>
      </LayeredCard.Description>
    </LayeredCard.Header>
  );
}
