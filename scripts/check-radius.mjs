#!/usr/bin/env node
/**
 * Guarda-corpo da escala de raios (DESIGN-V2 §2 "Raios"). Roda no `npm run lint`.
 *
 * Falha em:
 *  - border-radius literal fora de 0, 1px, inherit e var(--radius-*) (inclui 50% e 999px:
 *    use var(--radius-dot) para pontos);
 *  - --btn-r redefinido fora do globals.css (o botão tem um raio só);
 *  - rounded-full, rounded (sem sufixo), rounded-xl/2xl/3xl/4xl, rounded-card/panel e
 *    rounded-[…] com valor solto no TSX/TS (rounded-[inherit] é permitido).
 *
 * Única exceção física: o mock de celular do showcase (representa um aparelho real).
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const src = join(root, "src");

/** Seletores do mock de celular: cantos de aparelho, fora da escala de propósito. */
const PHONE_ALLOW = [
  /\.vp\[data-portrait\] \.box > \.shot/,
  /^\.phone$/,
  /^\.notch$/,
  /^\.pvp$/,
  /\.dStage\[data-portrait\] img/,
  /\.studioShot\[data-frame="phone"\]/,
];

const CSS_OK = /^(0|1px|inherit|var\(--radius-(0|xs|sm|md|lg|dot)\)|calc\(var\(--radius-(xs|sm|md|lg)\) - 1px\)|var\(--btn-r\)|(var\(--radius-(xs|sm|md|lg)\)|0)( (var\(--radius-(xs|sm|md|lg)\)|0)){1,3})$/;
const TW_BAD = /(?<![\w-])rounded(?:-(?:[trblse]{1,2}))?(?:-(full|xl|2xl|3xl|4xl|card|panel|\[(?!inherit\])[^\]]*\]))?(?=[\s"'`}]|$)/g;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const errors = [];

for (const file of walk(src)) {
  const rel = relative(root, file);
  const text = readFileSync(file, "utf8");
  const lines = text.split("\n");

  if (file.endsWith(".css")) {
    let selector = "";
    lines.forEach((line, i) => {
      const t = line.trim();
      if (t.endsWith("{") && !t.startsWith("@")) selector = t.slice(0, -1).trim();
      const m = t.match(/^border-radius:\s*(.+?);/);
      if (m) {
        const v = m[1].trim();
        if (!CSS_OK.test(v) && !PHONE_ALLOW.some((re) => re.test(selector))) {
          errors.push(`${rel}:${i + 1}  border-radius: ${v}  (use 0, 1px, inherit ou var(--radius-*))`);
        }
      }
      if (/^--btn-r\s*:/.test(t) && !rel.endsWith("globals.css")) {
        errors.push(`${rel}:${i + 1}  --btn-r redefinido (o botão usa um raio só, --radius-sm)`);
      }
    });
  } else if (/\.(tsx|ts)$/.test(file)) {
    lines.forEach((line, i) => {
      for (const m of line.matchAll(TW_BAD)) {
        const suffix = m[1];
        // `rounded` puro e os sufixos da lista são proibidos; rounded-xs/sm/md/lg/none/dot passam.
        if (suffix !== undefined || m[0] === "rounded" || /^rounded-[trblse]{1,2}$/.test(m[0])) {
          errors.push(`${rel}:${i + 1}  ${m[0]}  (use rounded-none/xs/sm/md/lg/dot)`);
        }
      }
    });
  }
}

if (errors.length) {
  console.error(`check-radius: ${errors.length} raio(s) fora da escala\n` + errors.map((e) => `  ${e}`).join("\n"));
  process.exit(1);
}
console.log("check-radius: ok");
