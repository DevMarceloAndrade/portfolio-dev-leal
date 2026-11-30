import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { content } from "@/content";
import type { CaseId } from "@/content/types";
import { defaultLocale, hasLocale, type Locale } from "@/lib/i18n";

/**
 * Imagem social no estilo do caderno: papel, tinta, um fio no acento,
 * Newsreader no título e Plex Mono nos metadados. Sem gradiente, sem sombra.
 */

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

const fontsDir = join(process.cwd(), "src/assets/og");
const newsreader = readFile(join(fontsDir, "Newsreader-Medium-72.ttf"));
const plexMono = readFile(join(fontsDir, "IBMPlexMono-Regular.ttf"));

const paper = "#f4f1ea";
const ink = "#1b1a17";
const annotation = "#6b675e";
const rule = "#d9d3c7";
const accent = "#b3261e";

export function ogLocale(lang: string): Locale {
  return hasLocale(lang) ? lang : defaultLocale;
}

type OgInput = {
  lang: Locale;
  /** Rótulo no topo à direita, ex.: "Estudo 01". */
  kicker: string;
  title: string;
  subtitle: string;
  /** Estudo em destaque no rodapé (os demais ficam em cinza). */
  current?: CaseId;
};

export async function renderOg({ lang, kicker, title, subtitle, current }: OgInput) {
  const c = content[lang];
  const [serif, mono] = await Promise.all([newsreader, plexMono]);
  const long = title.length > 20;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 80px 56px",
          backgroundColor: paper,
          color: ink,
          fontFamily: "Plex Mono",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 20,
            letterSpacing: "0.04em",
            textTransform: "uppercase",
            color: annotation,
          }}
        >
          <span>marceloandradedev.vercel.app</span>
          <span>{kicker}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", width: 96, height: 3, backgroundColor: accent }} />
          <div
            style={{
              display: "flex",
              marginTop: 28,
              fontFamily: "Newsreader",
              fontSize: long ? 76 : 104,
              lineHeight: 1.02,
              letterSpacing: "-0.015em",
              maxWidth: 1000,
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 22,
              fontFamily: "Newsreader",
              fontSize: 34,
              lineHeight: 1.25,
              color: annotation,
              maxWidth: 960,
            }}
          >
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 40,
            paddingTop: 20,
            borderTop: `1px solid ${rule}`,
            fontSize: 20,
            color: annotation,
          }}
        >
          {c.caseOrder.map((id, i) => (
            <span key={id} style={{ display: "flex", gap: 12, color: !current || current === id ? ink : annotation }}>
              <span style={{ color: current === id ? accent : annotation }}>{String(i + 1).padStart(2, "0")}</span>
              <span>{c.cases[id].header.title}</span>
            </span>
          ))}
        </div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: "Newsreader", data: serif, weight: 500, style: "normal" },
        { name: "Plex Mono", data: mono, weight: 400, style: "normal" },
      ],
    },
  );
}

/** Imagem da home e das páginas sem imagem própria. */
export function renderSiteOg(lang: string) {
  const locale = ogLocale(lang);
  const c = content[locale];
  return renderOg({ lang: locale, kicker: c.home.work.heading.title, title: c.home.hero.name, subtitle: c.home.hero.role });
}

/** Imagem de um estudo de caso, pelo slug do idioma. */
export function renderCaseOg(lang: Locale, id: CaseId | undefined) {
  if (!id) return renderSiteOg(lang);
  const cs = content[lang].cases[id];
  return renderOg({ lang, kicker: cs.header.kicker, title: cs.header.title, subtitle: content[lang].home.hero.name, current: id });
}
