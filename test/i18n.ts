// SPDX-License-Identifier: AGPL-3.0-only
// Locale-coverage gate: every shipped dictionary must carry exactly the English key set with
// the same `{placeholder}` names, and every data-i18n* key used in index.html must exist in
// `en`. Plain node (native type stripping), no test runner, no deps — like the other test/*.ts.
//
//   node test/i18n.ts
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { en } from "../web/src/i18n/en.ts";
import { zhCN } from "../web/src/i18n/zh-CN.ts";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

const EN = en as unknown as Record<string, string>;
const DICTS: [string, Record<string, string>][] = [
  ["zh-CN", zhCN as unknown as Record<string, string>],
];

const enKeys = Object.keys(EN);
const enSet = new Set(enKeys);
const placeholders = (s: string): string[] => (s.match(/\{\w+\}/g) ?? []).sort();

const errors: string[] = [];
let checks = 0;

// 1) every dictionary: same key set, no empty values, matching placeholders
for (const [name, dict] of DICTS) {
  const keys = Object.keys(dict);
  checks++;
  if (keys.length !== enKeys.length) {
    errors.push(`${name}: key count ${keys.length} != en ${enKeys.length}`);
  }
  const extra = keys.filter((k) => !enSet.has(k));
  checks++;
  if (extra.length) errors.push(`${name}: keys not in en -> ${extra.join(", ")}`);
  const missing = enKeys.filter((k) => !(k in dict));
  checks++;
  if (missing.length) errors.push(`${name}: missing keys -> ${missing.slice(0, 20).join(", ")}`);
  for (const k of enKeys) {
    const v = dict[k];
    checks++;
    if (v == null || v.trim() === "") errors.push(`${name}: empty value for ${k}`);
    const a = placeholders(EN[k]!);
    const b = placeholders(v);
    checks++;
    if (a.join(",") !== b.join(",")) errors.push(`${name}: placeholder mismatch ${k} (en ${a.join(",")} / ${b.join(",")})`);
  }
}

// 2) index.html: every data-i18n* key referenced must exist in en
const html = readFileSync(join(root, "web", "index.html"), "utf8");
const used = [...html.matchAll(/data-i18n(?:-title|-aria|-content)?="([^"]+)"/g)].map((m) => m[1]);
const missingKeys = [...new Set(used)].filter((k) => !enSet.has(k));
checks++;
if (missingKeys.length) errors.push(`index.html: keys not in en -> ${missingKeys.join(", ")}`);

console.log(`i18n checks: ${checks} passed / ${errors.length} failed`);
if (errors.length) {
  console.log(errors.join("\n"));
  process.exit(1);
}
console.log("OK");