import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";

import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  LOCALE_HEADER,
  LOCALE_QUERY_PARAM,
  messagesKeyForLocale,
  parseAcceptLanguage,
  resolveLocale,
} from "./i18n-config";
import type { Locale } from "./i18n-config";

const detectLocaleFromHeaders = async (): Promise<Locale> => {
  const headerStore = await headers();
  const cookieStore = await cookies();

  const middlewareUrl = headerStore.get("x-middleware-request-url");
  const queryLocale = middlewareUrl
    ? new URL(middlewareUrl).searchParams.get(LOCALE_QUERY_PARAM)
    : null;

  const headerLocale = headerStore.get(LOCALE_HEADER);
  const cookieLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  const acceptLanguage = parseAcceptLanguage(
    headerStore.get("accept-language")
  );

  return resolveLocale(headerLocale, queryLocale, cookieLocale, acceptLanguage);
};

const getMessageBundleKey = (locale: Locale): string =>
  messagesKeyForLocale(locale);

export default getRequestConfig(async ({ locale: explicitLocale }) => {
  const locale = (explicitLocale ??
    (await detectLocaleFromHeaders()) ??
    DEFAULT_LOCALE) as Locale;

  const messageModule = await import(
    `../messages/${getMessageBundleKey(locale)}.json`
  );
  const messages = messageModule.default;

  return {
    locale,
    messages,
  };
});

export const getServerLocale = async (): Promise<Locale> => {
  const headerStore = await headers();
  const cookieStore = await cookies();
  const acceptLanguage = parseAcceptLanguage(
    headerStore.get("accept-language")
  );

  return resolveLocale(
    headerStore.get(LOCALE_HEADER),
    cookieStore.get(LOCALE_COOKIE_NAME)?.value,
    acceptLanguage
  );
};

export const buildServerLocaleHeaders = async (
  headersInit?: HeadersInit
): Promise<Headers> => {
  const locale = await getServerLocale();
  const mergedHeaders = new Headers(headersInit);

  mergedHeaders.set(LOCALE_HEADER, locale);
  mergedHeaders.set("Accept-Language", locale);

  return mergedHeaders;
};
