import { NextIntlClientProvider } from "next-intl";

import { ThemeProvider } from "@/components/common/theme-provider";

import { ClientProviders } from "./client-providers";
import { AnchoredToastProvider, ToastProvider } from "./ui/toast";

export const Providers = ({ children }: { children: React.ReactNode }) => (
  <NextIntlClientProvider>
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      disableTransitionOnChange
      enableSystem
    >
      <ClientProviders>
        <ToastProvider>
          <AnchoredToastProvider>{children}</AnchoredToastProvider>
        </ToastProvider>
      </ClientProviders>
    </ThemeProvider>
  </NextIntlClientProvider>
);
