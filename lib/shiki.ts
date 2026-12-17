import bash from "@shikijs/langs/bash";
import css from "@shikijs/langs/css";
import html from "@shikijs/langs/html";
import java from "@shikijs/langs/java";
import javascript from "@shikijs/langs/javascript";
import json from "@shikijs/langs/json";
import jsx from "@shikijs/langs/jsx";
import kotlin from "@shikijs/langs/kotlin";
import markdown from "@shikijs/langs/markdown";
import python from "@shikijs/langs/python";
import shell from "@shikijs/langs/shell";
import sql from "@shikijs/langs/sql";
import tsx from "@shikijs/langs/tsx";
import typescript from "@shikijs/langs/typescript";
import yaml from "@shikijs/langs/yaml";
import catppuccinLatte from "@shikijs/themes/catppuccin-latte";
import catppuccinMocha from "@shikijs/themes/catppuccin-mocha";
import type { HighlighterCore } from "shiki/core";
import { createHighlighterCore } from "shiki/core";
import { createOnigurumaEngine } from "shiki/engine/oniguruma";

let highlighterPromise: Promise<HighlighterCore> | null = null;

const initHighlighter = async (): Promise<HighlighterCore> =>
  await createHighlighterCore({
    engine: createOnigurumaEngine(import("shiki/wasm")),
    langs: [
      javascript,
      typescript,
      tsx,
      jsx,
      json,
      html,
      css,
      markdown,
      bash,
      shell,
      python,
      sql,
      yaml,
      java,
      kotlin,
    ],
    themes: [catppuccinLatte, catppuccinMocha],
  });

export const getHighlighter = (): Promise<HighlighterCore> => {
  if (!highlighterPromise) {
    highlighterPromise = initHighlighter();
  }
  return highlighterPromise;
};

export const highlightCode = async (
  code: string,
  lang: string
): Promise<string> => {
  const highlighter = await getHighlighter();

  // Check if language is supported, fallback to text
  const supportedLangs = highlighter.getLoadedLanguages();
  const finalLang = supportedLangs.includes(lang) ? lang : "text";

  return highlighter.codeToHtml(code, {
    lang: finalLang,
    themes: {
      dark: "catppuccin-mocha",
      light: "catppuccin-latte",
    },
  });
};
