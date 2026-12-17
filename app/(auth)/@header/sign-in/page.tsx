import Link from "next/link";

import { LayeredCard } from "@/components/common/layered-card";

export default function SignInHeader() {
  return (
    <LayeredCard.Header className="flex-col items-center gap-2.5">
      <LayeredCard.Title className="font-lxgw-wenkai text-3xl">
        欢迎回来
      </LayeredCard.Title>
      <LayeredCard.Description className="font-lxgw-wenkai">
        还没有账号？{" "}
        <Link
          className="text-foreground underline-offset-2 hover:underline"
          href="/sign-up"
        >
          注册
        </Link>
      </LayeredCard.Description>
    </LayeredCard.Header>
  );
}
