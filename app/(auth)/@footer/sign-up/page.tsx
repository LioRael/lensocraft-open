"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";

import { LayeredCard } from "@/components/common/layered-card";

export default function SignUpFooter() {
  const t = useTranslations("auth.signUp");

  return (
    <LayeredCard.Footer className="justify-center">
      <p className="text-pretty font-lxgw-wenkai text-foreground/65 text-sm">
        {t.rich("form.policiesNotice", {
          privacy: (chunks) => (
            <Link
              className="mx-0.5 text-nowrap text-foreground underline-offset-2 hover:underline"
              href="/privacy"
            >
              {chunks}
            </Link>
          ),
          tos: (chunks) => (
            <Link
              className="mx-0.5 text-nowrap text-foreground underline-offset-2 hover:underline"
              href="/terms"
            >
              {chunks}
            </Link>
          ),
        })}
      </p>
    </LayeredCard.Footer>
  );
}
