import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { content } from "@/content";
import type { CaseId } from "@/content/types";
import { defaultLocale, hasLocale, type Locale } from "@/lib/i18n";

/**
 * Imagem social no visual v2: fundo quase preto, grade fina, brilhos violeta
 * e ciano, um grafo de nós à direita, título em Space Grotesk com o
 * gradiente-assinatura e metadados em JetBrains Mono.
 * Fontes em src/assets/og (WOFF do @fontsource, subconjunto latino).
 */

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

const fontsDir = join(process.cwd(), "src/assets/og");
const groteskBold = readFile(join(fontsDir, "space-grotesk-latin-700-normal.woff"));
const groteskMedium = readFile(join(fontsDir, "space-grotesk-latin-500-normal.woff"));
const jetbrains = readFile(join(fontsDir, "jetbrains-mono-latin-500-normal.woff"));

const bg = "#05060b";
const text = "#eef0ff";
const text2 = "#a3a9c7";
const text3 = "#7a80a6";
const violet = "#7c5cff";
const cyan = "#2ce5ff";
const lime = "#c6ff3d";
const magenta = "#ff3d9a";
const gradient = `linear-gradient(120deg, ${violet}, ${cyan} 55%, ${lime})`;

export function ogLocale(lang: string): Locale {
  return hasLocale(lang) ? lang : defaultLocale;
}

type OgInput = {
  lang: Locale;
  /** Rótulo no topo à direita, ex.: "Estudo 01". */
  kicker: string;
  title: string;
  subtitle: string;
  /** Estudo em destaque no rodapé (os demais ficam apagados). */
  current?: CaseId;
};

/** Grafo decorativo (posições fixas): nós por "tipo" e arestas finas. */
const nodes: [number, number, number, string][] = [
  [120, 80, 7, violet],
  [250, 40, 4, cyan],
  [300, 150, 9, cyan],
  [190, 210, 5, lime],
  [380, 70, 5, violet],
  [420, 220, 6, magenta],
  [90, 280, 4, cyan],
  [260, 320, 7, violet],
  [360, 360, 4, lime],
  [150, 400, 5, cyan],
  [440, 430, 8, violet],
  [300, 470, 4, cyan],
];
const edges: [number, number][] = [
  [0, 1], [0, 2], [1, 4], [2, 3], [2, 4], [2, 5], [3, 6], [3, 7], [5, 7],
  [7, 8], [7, 9], [8, 10], [5, 10], [9, 11], [10, 11], [6, 9],
];

function Graph() {
  return (
    <svg width="420" height="420" viewBox="0 0 520 520" style={{ position: "absolute", right: 10, top: 110, opacity: 0.9 }}>
      {edges.map(([a, b], i) => (
        <line
          key={i}
          x1={nodes[a]![0]}
          y1={nodes[a]![1]}
          x2={nodes[b]![0]}
          y2={nodes[b]![1]}
          stroke={i % 3 === 0 ? cyan : violet}
          strokeOpacity={i % 3 === 0 ? 0.55 : 0.35}
          strokeWidth={1.5}
        />
      ))}
      {nodes.map(([x, y, r, color], i) => (
        <circle key={`h${i}`} cx={x} cy={y} r={r * 3.2} fill={color} fillOpacity={0.12} />
      ))}
      {nodes.map(([x, y, r, color], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={color} />
      ))}
    </svg>
  );
}

export async function renderOg({ lang, kicker, title, subtitle, current }: OgInput) {
  const c = content[lang];
  const [bold, medium, mono] = await Promise.all([groteskBold, groteskMedium, jetbrains]);
  const long = title.length > 20;

  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 72px 52px",
          backgroundColor: bg,
          backgroundImage:
            "linear-gradient(to right, rgba(148,163,255,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,255,0.07) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          color: text,
          fontFamily: "JetBrains Mono",
        }}
      >
        {/* Brilhos (SVG: o radial-gradient do CSS sai com bordas duras no Satori) */}
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", left: 0, top: 0 }}>
          <defs>
            <radialGradient id="gv" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor={violet} stopOpacity="0.5" />
              <stop offset="1" stopColor={violet} stopOpacity="0" />
            </radialGradient>
            <radialGradient id="gc" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor={cyan} stopOpacity="0.26" />
              <stop offset="1" stopColor={cyan} stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="1000" cy="120" rx="520" ry="420" fill="url(#gv)" />
          <ellipse cx="80" cy="640" rx="480" ry="360" fill="url(#gc)" />
        </svg>
        <Graph />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 20, color: text2 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ color: lime }}>marcelo@leal:~$</span>
            <span>marceloandradedev.vercel.app</span>
          </span>
          <span
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "6px 16px",
              borderRadius: 999,
              border: "1px solid rgba(148,163,255,0.28)",
              backgroundColor: "rgba(15,18,32,0.75)",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              fontSize: 18,
            }}
          >
            <span style={{ display: "flex", width: 10, height: 10, borderRadius: 999, backgroundColor: lime }} />
            {kicker}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontFamily: "Space Grotesk",
              fontWeight: 700,
              fontSize: long ? 84 : 116,
              lineHeight: 0.98,
              letterSpacing: "-0.04em",
              maxWidth: 760,
              backgroundImage: gradient,
              backgroundClip: "text",
              color: "transparent",
              paddingBottom: 8,
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 22,
              fontFamily: "Space Grotesk",
              fontWeight: 500,
              fontSize: 34,
              lineHeight: 1.25,
              color: text2,
              maxWidth: 820,
            }}
          >
            {subtitle}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", height: 2, width: "100%", backgroundImage: gradient, opacity: 0.8 }} />
          <div style={{ display: "flex", gap: 36, paddingTop: 20, fontSize: 19, color: text3 }}>
            {c.caseOrder.map((id, i) => {
              const on = !current || current === id;
              return (
                <span key={id} style={{ display: "flex", gap: 12, color: on ? text : text3 }}>
                  <span style={{ color: current === id ? lime : on ? cyan : text3 }}>{String(i + 1).padStart(2, "0")}</span>
                  <span>{c.cases[id].header.title}</span>
                </span>
              );
            })}
          </div>
        </div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: "Space Grotesk", data: bold, weight: 700, style: "normal" },
        { name: "Space Grotesk", data: medium, weight: 500, style: "normal" },
        { name: "JetBrains Mono", data: mono, weight: 500, style: "normal" },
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
