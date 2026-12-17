import { ChevronDown, Package, Plus, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Menu,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu";
import { Logout } from "@/features/auth/components/logout";
import { Verify } from "@/features/auth/components/verify";
import type { MeResponse } from "@/features/auth/types";
import { NAV } from "@/lib/config/navigation";

import { ThemeToggle } from "./theme-toggle";

const Profile = ({ session }: { session: MeResponse }) => {
  const t = useTranslations("header");

  return (
    <Menu>
      <MenuTrigger render={<Button variant="ghost" />}>
        {session?.display_name ?? session.username}
        <ChevronDown />
      </MenuTrigger>
      <MenuPopup align="start" className="py-1" sideOffset={4}>
        <li className="flex flex-col p-2 py-1">
          <p className="mb-0.5 text-muted-foreground text-xs">
            {t("signedInAs")}
          </p>
          <span className="font-bold text-foreground text-sm">
            {session.username}
          </span>
          <p className="mb-1 text-muted-foreground text-xs">
            {session.primary_email}
          </p>
        </li>
        <MenuSeparator className="-mx-1" />
        {session.email_verified ? null : (
          <Verify email={session.primary_email}>
            {t("resendVerificationEmail")}
          </Verify>
        )}
        <MenuItem>{t("profile")}</MenuItem>
        <Logout>{t("logout")}</Logout>
      </MenuPopup>
    </Menu>
  );
};

const CreateMenu = () => {
  const t = useTranslations("header");

  return (
    <Menu>
      <MenuTrigger render={<Button size="icon-sm" variant="ghost" />}>
        <Plus className="size-4" />
      </MenuTrigger>
      <MenuPopup align="end" className="min-w-40 py-1" sideOffset={4}>
        <MenuItem render={<Link href="/new/team" />}>
          <Users className="size-4" />
          {t("createTeam")}
        </MenuItem>
        <MenuItem render={<Link href="/new/resource" />}>
          <Package className="size-4" />
          {t("createResource")}
        </MenuItem>
      </MenuPopup>
    </Menu>
  );
};

export const Header = ({ session }: { session: MeResponse | null }) => {
  const t = useTranslations("header");

  return (
    <header className="grid-border-color sticky top-0 z-40 w-full border-b bg-sidebar/80 backdrop-blur-sm">
      <div className="grid-border-color container relative flex h-(--header-height) w-full items-center justify-between gap-2 border-x px-4 sm:px-6">
        <div className="-mt-0.5 flex shrink-0 items-center gap-1.5 font-heading font-mono text-xl sm:text-[1.35em]">
          <Link aria-label="Home" href="/">
            Lensocraft
          </Link>
        </div>
        <div className="-translate-x-1/2 -translate-y-1/2 absolute top-1/2 left-1/2 hidden gap-2 lg:flex">
          {NAV.map((item) => (
            <Button
              key={item.key}
              render={<Link href={item.href} />}
              variant="ghost"
            >
              {t(item.key)}
            </Button>
          ))}
        </div>
        <div className="ms-auto flex items-center gap-2 md:flex-1 md:justify-end">
          {session ? (
            <>
              <CreateMenu />
              <Profile session={session} />
            </>
          ) : (
            <Button render={<Link href="/sign-in" />} variant="ghost">
              {t("signIn")}
            </Button>
          )}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
};
