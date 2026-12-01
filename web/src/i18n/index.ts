// SPDX-License-Identifier: AGPL-3.0-only
// Tiny, dependency-free i18n layer for the viewer.
//
// Design constraints, in order:
//   1. `base: "./"` builds must work from file:// too — so no runtime `fetch()` of locale
//      JSON. Both dictionaries are TS modules, bundled by Vite, statically importable.
//   2. Switching languages must not reload the page (a loaded model would be lost), so the
//      DOM is the source of truth: every static string in index.html is tagged with a `data-i18n*`
//      attribute and `applyDom()` rewrites it in place; runtime strings go through `t()`.
//   3. No external state: the choice lives in localStorage, the language in `<html lang>`.
//
// Tagging convention (see index.html):
//   data-i18n="key"            → textContent
//   data-i18n-title="key"      → title attribute (tooltips)
//   data-i18n-aria="key"       → aria-label attribute (a11y / screen readers)
//   data-i18n-desc="key"       → meta[name=description] content
//   data-i18n-keywords="key"   → meta[name=keywords] content
//   data-i18n-og="key"         → meta[property=og:*] / og-title / og-desc / twitter:* by suffix
//   <html data-*="key">        → head-level tags rewritten by applyHead()
//
// Add a language: copy zh-CN.ts, satisfy `Dict`, append to `DICTS`, and (if you want it
// auto-detected) extend `detect()`.

import { en, type Dict, type DictKey } from "./en.ts";
import { zhCN } from "./zh-CN.ts";

export type { DictKey } from "./en.ts";

export type Lang = "en" | "zh-CN";

export const DICTS: Record<Lang, Dict> = {
  en,
  "zh-CN": zhCN,
};

/** Native names for the language picker; never translated. */
export const LANG_NAMES: Record<Lang, string> = {
  en: "English",
  "zh-CN": "简体中文",
};

const STORAGE_KEY = "meshstep.lang";

let current: Lang = "en";

/** Translate `key`, interpolating `{name}` placeholders from `vars`.
 *  An unknown key or missing var falls back to the key / the placeholder itself,
 *  so a half-migrated UI degrades to English rather than to "undefined". */
export function t(key: DictKey, vars?: Record<string, string | number>): string {
  const raw = (DICTS[current] as Record<string, string>)[key]
    ?? (en as Record<string, string>)[key]
    ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (m, k: string) =>
    k in vars ? String(vars[k]) : m);
}

export function getLang(): Lang {
  return current;
}

/** Interpolating a message means running `t()` — as a semantic alias, so call sites read
 *  `msg("status.workerError", { msg })` instead of importing a differently named helper. */
export const msg = t;

/** Browser preference, narrowed to the languages we ship. */
export function detect(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && saved in DICTS) return saved as Lang;
  } catch {
    /* private mode / disabled storage: fall through to the UA languages */
  }
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const l of langs) {
    if (!l) continue;
    if (/^zh(-|_)?/i.test(l)) return "zh-CN";
    if (/^en(-|_)?/i.test(l)) return "en";
  }
  return "en";
}

/** Rewrite every static string tagged in the HTML. Idempotent — safe to re-run after the
 *  app injects new nodes (it re-tags them on their next render). */
export function applyDom(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n as DictKey);
  });
  root.querySelectorAll<HTMLElement>("[data-i18n-title]").forEach((el) => {
    el.title = t(el.dataset.i18nTitle as DictKey);
  });
  root.querySelectorAll<HTMLElement>("[data-i18n-aria]").forEach((el) => {
    el.setAttribute("aria-label", t(el.dataset.i18nAria as DictKey));
  });
}

/** Head-level tags (title, description, keywords, Open Graph) — set once, not per node. */
export function applyHead(): void {
  const set = (sel: string, value: string): void => {
    const el = document.querySelector(selUpper(sel));
    if (el && value) el.setAttribute("content", value);
  };
  document.title = t("app.title");
  set("meta#description", t("app.desc"));
  set("meta#keywords", t("app.keywords"));
  set("meta#og-title", t("app.ogTitle"));
  set("meta#og-desc", t("app.ogDesc"));
  set("meta#tw-title", t("app.ogTitle"));
  set("meta#tw-desc", t("app.ogDesc"));
}

/** `meta[...]` lookups are by property/name, not id, so route those separately. */
function selUpper(sel: string): string {
  if (sel === "meta#description") return 'meta[name="description"]';
  if (sel === "meta#keywords") return 'meta[name="keywords"]';
  if (sel === "meta#og-title") return 'meta[property="og:title"]';
  if (sel === "meta#og-desc") return 'meta[property="og:description"]';
  if (sel === "meta#tw-title") return 'meta[name="twitter:title"]';
  if (sel === "meta#tw-desc") return 'meta[name="twitter:description"]';
  return sel;
}

/** Full switch: persist, set `<html lang>`, retranslate DOM + head. Returns the new language
 *  so callers can re-render anything they built imperatively (parts tree, menus, badge). */
export function setLang(lang: Lang): Lang {
  if (!(lang in DICTS)) lang = "en";
  current = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* storage blocked: the choice still holds for this page load */
  }
  document.documentElement.lang = lang;
  document.documentElement.dir = "ltr";
  applyDom();
  applyHead();
  return lang;
}

/** Boot: pick the language, translate the static DOM, and expose the list to the picker. */
export function initI18n(): Lang {
  return setLang(detect());
}
