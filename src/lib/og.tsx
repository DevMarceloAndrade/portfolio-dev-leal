import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { content } from "@/content";
import { seo } from "@/content/seo";
import type { CaseId } from "@/content/types";
import mark from "@/lib/brand-mark.json";
import { caseAccent } from "@/lib/case-graph";
import { silhouette as G } from "@/lib/og-graph";
import { kindColors, type GraphKind } from "@/content/hero";
import { defaultLocale, hasLocale, type Locale } from "@/lib/i18n";

/**
 * Imagem social (1200×630) no visual do site: fundo #05060b com a grade fina, a silhueta
 * do grafo real à direita com o nó do estudo aceso e rotulado, a marca do site (a mesma do favicon e do
 * header, de src/lib/brand-mark.json), título em Space Grotesk e metadados em JetBrains
 * Mono. Sem gradiente (r1: o nome saía violeta→verde e o hero é outro degradê; agora é
 * branco sólido, com o lima só no prompt), sem chips com moldura e sem bolhas de brilho.
 *
 * Fontes em src/assets/og (WOFF; o Satori não lê WOFF2). A JetBrains Mono tem um recorte
 * próprio com "≈" e "→", que o recorte latino do site não tem.
 */

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

const fontsDir = join(process.cwd(), "src/assets/og");
const groteskBold = readFile(join(fontsDir, "space-grotesk-latin-700-normal.woff"));
const groteskMedium = readFile(join(fontsDir, "space-grotesk-latin-500-normal.woff"));
const jetbrains = readFile(join(fontsDir, "jetbrains-mono-og-500.woff"));

const bg = "#05060b";
const text = "#eef0ff";
const text2 = "#a3a9c7";
const text3 = "#7a80a6";
const border = "rgba(148,163,255,0.28)";
const violet = "#7c5cff";
const lime = "#c6ff3d";

export function ogLocale(lang: string): Locale {
  return hasLocale(lang) ? lang : defaultLocale;
}

type OgInput = {
  lang: Locale;
  /** Selo do canto: "Estudo 02". */
  kicker: string;
  /** Caminho no prompt do topo: "~/trabalho/foco-contabilidade". */
  path: string;
  title: string;
  summary: string;
  metric: string;
  /** Estudo em destaque (nó aceso e número no rodapé). */
  current?: CaseId;
};

/* ------------------------------------------------------------------ grafo */

/**
 * Silhueta do grafo real (src/lib/og-graph.json, gerado por scripts/brand/build-og-graph.mjs
 * com o mesmo layout do hero): ~240 nós nas cores dos tipos, apagados, e o nó do estudo
 * aceso com halo e as arestas dele na cor do estudo. A miniatura reconhece o hero.
 */
/** Caixa do grafo na imagem: entre o título e a margem, sem invadir o topo nem o rodapé. */
const graphBox = { left: 716, top: 92, size: 440 };
/** Largura máxima do resumo e fim da coluna de texto (64 px de margem + 600). */
const textColumn = 600;
const textColumnEnd = 64 + textColumn;
const k = graphBox.size / G.size;

function Graph({ current }: { current?: CaseId }) {
  const lit = current ? [G.lit[current]] : (Object.values(G.lit) as number[]);
  const litSet = new Set(lit);
  const colorOf = (j: number) => {
    const id = (Object.keys(G.lit) as CaseId[]).find((c) => G.lit[c] === j);
    return id ? caseAccent[id] : lime;
  };
  return (
    <svg
      width={graphBox.size}
      height={graphBox.size}
      viewBox={`0 0 ${G.size} ${G.size}`}
      style={{ position: "absolute", left: graphBox.left, top: graphBox.top }}
    >
      {G.edges.map(([a, b], i) => {
        const hot = litSet.has(a) ? a : litSet.has(b) ? b : -1;
        const [x1, y1] = G.nodes[a]!;
        const [x2, y2] = G.nodes[b]!;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={hot >= 0 ? colorOf(hot) : "#94a3ff"}
            strokeOpacity={hot >= 0 ? 0.75 : 0.22}
            strokeWidth={hot >= 0 ? 2.8 : 1.3}
          />
        );
      })}
      {G.nodes.map(([x, y, r, kind], j) =>
        litSet.has(j) ? null : (
          <circle key={j} cx={x} cy={y} r={r + 1.3} fill={kindColors[kind as GraphKind] ?? "#94a3ff"} fillOpacity={0.62} />
        ),
      )}
      {lit.map((j) => {
        const [x, y] = G.nodes[j]!;
        const c = colorOf(j);
        return [
          <circle key={`h${j}`} cx={x} cy={y} r={34} fill={c} fillOpacity={0.12} />,
          <circle key={`r${j}`} cx={x} cy={y} r={21} fill="none" stroke={c} strokeOpacity={0.8} strokeWidth={2.6} />,
          <circle key={`n${j}`} cx={x} cy={y} r={11} fill={c} />,
        ];
      })}
    </svg>
  );
}

/**
 * Rótulo do nó aceso: o slug do estudo em JetBrains Mono a 22 px, numa faixa do fundo (as
 * arestas não cruzam o texto), acima do nó. Na home (três nós acesos) não há rótulo.
 */
function GraphLabel({ current, label }: { current?: CaseId; label?: string }) {
  if (!current || !label) return null;
  const [x, y] = G.nodes[G.lit[current]]!;
  const width = label.length * 13.3 + 24; // JetBrains Mono a 22 px ≈ 13,2 px por caractere
  const cx = graphBox.left + x * k;
  // Nunca a menos de 64 px da coluna de texto (que termina em 64 + textColumn): no nó à
  // esquerda (Foco), o rótulo encosta nesse limite e segue por cima do nó, para a direita.
  const left = Math.max(textColumnEnd + 64, Math.min(cx - width / 2, ogSize.width - 24 - width));
  return (
    <div
      style={{
        position: "absolute",
        display: "flex",
        top: graphBox.top + y * k - 58,
        left,
        padding: "4px 12px",
        backgroundColor: bg,
        border: `1px solid ${caseAccent[current]}`,
        fontSize: 22,
        color: caseAccent[current] === violet ? "#9580ff" : caseAccent[current],
      }}
    >
      {label}
    </div>
  );
}

/* ------------------------------------------------------------------ marca */

/** A marca do site: o mesmo desenho do favicon e do header (src/lib/brand-mark.json). */
function Mark() {
  const g = mark.grid;
  return (
    <svg width="44" height="44" viewBox={`0 0 ${g} ${g}`}>
      <path fill={mark.plate} d={mark.platePath} />
      <path fill={mark.ring} fillRule="evenodd" d={mark.ringPath} />
      <path fill={mark.ink} d={mark.chevron} />
      <rect fill={mark.ink} x={mark.cursor.x} y={mark.cursor.y} width={mark.cursor.width} height={mark.cursor.height} />
    </svg>
  );
}

/* ------------------------------------------------------------------ imagem */

export async function renderOg({ lang, kicker, path, title, summary, metric, current }: OgInput) {
  const c = content[lang];
  const s = seo[lang];
  const [bold, medium, mono] = await Promise.all([groteskBold, groteskMedium, jetbrains]);
  const size = title.length > 22 ? 76 : title.length > 14 ? 92 : 112;
  const accent = current ? caseAccent[current] : lime;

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
          padding: "52px 64px 44px",
          backgroundColor: bg,
          backgroundImage:
            "linear-gradient(to right, rgba(148,163,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,255,0.06) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          color: text,
          fontFamily: "JetBrains Mono",
        }}
      >
        <Graph current={current} />
        <GraphLabel current={current} label={current ? c.cases[current].slug : undefined} />

        {/* Topo: marca + caminho no prompt · selo em texto (sem moldura) */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 22 }}>
            <Mark />
            <span style={{ display: "flex", color: text2 }}>
              <span style={{ color: lime }}>marcelo@leal</span>
              <span style={{ color: text3 }}>:</span>
              <span>{path}</span>
            </span>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontSize: 20,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: text2,
            }}
          >
            <span style={{ display: "flex", width: 8, height: 8, backgroundColor: accent }} />
            {kicker}
          </div>
        </div>

        {/* Miolo: título, resumo e o número-chave */}
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 720 }}>
          <div
            style={{
              display: "flex",
              fontFamily: "Space Grotesk",
              fontWeight: 700,
              fontSize: size,
              lineHeight: 1,
              letterSpacing: "-0.04em",
              paddingBottom: 6,
              // Não invade o grafo (que começa em x≈750).
              maxWidth: 660,
              color: text,
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 20,
              fontFamily: "Space Grotesk",
              fontWeight: 500,
              fontSize: 30,
              lineHeight: 1.3,
              color: text2,
              maxWidth: textColumn,
            }}
          >
            {summary}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 24, fontSize: 26, color: lime }}>
            <span style={{ color: text3 }}>→</span>
            {metric}
          </div>
        </div>

        {/* Rodapé: fio neutro, assinatura legível em miniatura e os três estudos em texto */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", height: 1, width: "100%", backgroundColor: border }} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 18, fontSize: 24 }}>
            <span style={{ display: "flex", color: text2 }}>{s.ogByline}</span>
            <span style={{ display: "flex", gap: 22 }}>
              {c.caseOrder.map((id, i) => {
                const on = current === id;
                return (
                  <span
                    key={id}
                    style={{
                      display: "flex",
                      paddingBottom: 4,
                      borderBottom: `2px solid ${on ? caseAccent[id] : "transparent"}`,
                      color: on ? text : current ? text3 : caseAccent[id],
                    }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                );
              })}
            </span>
          </div>
        </div>
      </div>
    ),
    {
      ...ogSize,
      // Geradas no build: o navegador guarda um dia; a CDN, até o próximo deploy.
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=604800" },
      fonts: [
        { name: "Space Grotesk", data: bold, weight: 700, style: "normal" },
        { name: "Space Grotesk", data: medium, weight: 500, style: "normal" },
        { name: "JetBrains Mono", data: mono, weight: 500, style: "normal" },
      ],
    },
  );
}

/** Imagem da home (e de termos e privacidade). */
export function renderSiteOg(lang: string) {
  const locale = ogLocale(lang);
  const c = content[locale];
  const s = seo[locale].home;
  return renderOg({
    lang: locale,
    kicker: s.ogKicker,
    path: "~",
    title: c.home.hero.name,
    summary: s.ogSummary,
    metric: s.ogMetric,
  });
}

/** Imagem de um estudo de caso. */
export function renderCaseOg(lang: Locale, id: CaseId | undefined) {
  if (!id) return renderSiteOg(lang);
  const c = content[lang];
  const cs = c.cases[id];
  const s = seo[lang].cases[id];
  return renderOg({
    lang,
    kicker: cs.header.kicker,
    path: `~/${c.paths.workSegment}/${cs.slug}`,
    // O parêntese do título ("(RAG lexical)") fica para a página: no cartão, o resumo já diz.
    title: cs.header.title.replace(/\s*\(.*\)\s*$/, ""),
    summary: s.ogSummary,
    metric: s.ogMetric,
    current: id,
  });
}
