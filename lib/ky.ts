import ky from "ky";

import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  LOCALE_HEADER,
  normalizeLocale,
} from "./i18n-config";

const getClientLocale = (): string => {
  if (typeof document === "undefined") {
    return DEFAULT_LOCALE;
  }

  const match = document.cookie.match(
    new RegExp(`(?:^|; )${LOCALE_COOKIE_NAME}=([^;]*)`)
  );
  const locale = match ? normalizeLocale(decodeURIComponent(match[1])) : null;

  return locale ?? DEFAULT_LOCALE;
};

const ensureLocaleHeaders = (request: Request): void => {
  const hasLocaleHeader = request.headers.has(LOCALE_HEADER);
  const hasAcceptLanguage = request.headers.has("Accept-Language");

  if (hasLocaleHeader && hasAcceptLanguage) {
    return;
  }

  const locale = getClientLocale();

  if (!hasLocaleHeader) {
    request.headers.set(LOCALE_HEADER, locale);
  }

  if (!hasAcceptLanguage) {
    request.headers.set("Accept-Language", locale);
  }
};

export const base = ky.create({
  credentials: "include",
  prefixUrl: process.env.NEXT_PUBLIC_API_URL,
});

export const api = base.extend({
  hooks: {
    beforeRequest: [
      (request) => {
        ensureLocaleHeaders(request);
        if (
          typeof document !== "undefined" &&
          !["GET", "HEAD", "OPTIONS"].includes(request.method)
        ) {
          const token = document.cookie.match(
            /(?:^|; )__Host-lensocraft-csrf=([a-f0-9]{64})(?:;|$)/
          )?.[1];
          if (token) {
            request.headers.set("X-CSRF-Token", token);
          }
        }
      },
    ],
  },
});
