// SPDX-License-Identifier: AGPL-3.0-only
// Site metadata in one place, so the page, robots.txt and sitemap.xml can be regenerated from
// a single source when the viewer is re-hosted. Relative asset URLs (`base: "./"`) mean the
// origin never bakes into the bundle — only these absolute, SEO-facing URLs do.
//
// Fork build: this copy is served from PC267's GitHub Pages project path. Override at build
// time with VITE_SITE_URL if you host it elsewhere (apex, subdomain starters, cnckitchen.com).
const ENV = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

export const SITE = {
  /** Absolute, trailing-slash base of the deployed site. */
  url: ENV.VITE_SITE_URL ?? "https://pc267.github.io/meshStep/",
  /** Upstream project this is a fork of. */
  upstream: "https://github.com/CNCKitchen/meshStep",
  /** The fork actually hosting this build. */
  repo: "https://github.com/PC267/meshStep",
} as const;

export const url = (path = ""): string => SITE.url.replace(/\/?$/, "/") + path.replace(/^\//, "");
