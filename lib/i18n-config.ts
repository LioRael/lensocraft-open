export const LOCALE_COOKIE_NAME = "locale";
export const LOCALE_HEADER = "X-Locale";
export const LOCALE_QUERY_PARAM = "lang";

export const SUPPORTED_LOCALES = ["zh-CN"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "zh-CN";

const cleanLocale = (value: string): string =>
  value.replace("_", "-").trim().toLowerCase();

export const normalizeLocale = (value?: string | null): Locale | null => {
  if (!value) {
    return null;
  }

  const normalized = cleanLocale(value);

  if (normalized === "zh-cn" || normalized === "zh") {
    return "zh-CN";
  }

  if (normalized.startsWith("en")) {
    // return "en";
  }

  return null;
};

export const parseAcceptLanguage = (header?: string | null): Locale | null => {
  if (!header) {
    return null;
  }

  const locales = header.split(",").map((entry) => entry.split(";")[0]?.trim());

  for (const locale of locales) {
    const normalized = normalizeLocale(locale);
    if (normalized) {
      return normalized;
    }
  }

  return null;
};

export const resolveLocale = (
  ...candidates: (string | null | undefined)[]
): Locale => {
  for (const candidate of candidates) {
    const normalized = normalizeLocale(candidate);
    if (normalized) {
      return normalized;
    }
  }

  return DEFAULT_LOCALE;
};

export const messagesKeyForLocale = (locale: Locale): string =>
  locale === "zh-CN" ? "zh-CN" : "zh";
