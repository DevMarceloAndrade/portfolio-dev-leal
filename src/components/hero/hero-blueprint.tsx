import type { CSSProperties } from "react";
import mapIndex from "@/content/map/index.json";
import { blueprint, type Blueprint, type BlueprintLabel } from "./stack/blueprint";
import type { StageMode } from "./stack/layers";
import styles from "./hero-blueprint.module.css";

/**
 * Planta técnica atrás da pilha (componente do servidor, sem JS no cliente): grade
 * isométrica na perspectiva exata da cena (arquivo SVG, src/app/hero/plan-*.svg, por CSS),
 * eixos, a cota do lado da placa, a sombra de contato, a trilha que entra na base, a nota
 * do mapa de código e a régua de níveis (acende com a camada; um pulso desce por ela com o
 * fluxo aceso). Fica dentro do palco da pilha (escala com ele), apagada por uma máscara
 * radial centrada na pilha que some antes da coluna de texto e sob o header.
 * Decorativa: aria-hidden, sem foco, sem ponteiro.
 */

/** Plano de cada rótulo: base da projeção (cos/sen de 26,57°, a inclinação 2:1 da câmera). */
const PLANE: Record<BlueprintLabel["plane"], string> = {
  x: "matrix(0.894, 0.447, -0.894, 0.447, 0, 0)",
  z: "matrix(0.894, -0.447, 0.894, 0.447, 0, 0)",
  wall: "matrix(0.894, 0.447, 0, 1, 0, 0)",
  screen: "none",
};

const ALIGN: Record<BlueprintLabel["align"], string> = { start: "0%", middle: "-50%", end: "-100%" };

/** Os três tipos mais numerosos do índice do mapa, com o total (só no servidor). */
function mapNote(lang: "pt" | "en"): string {
  const count = new Map<string, number>();
  for (const r of mapIndex as { kind: string }[]) count.set(r.kind, (count.get(r.kind) ?? 0) + 1);
  const pick = ["symbols", "route", "doc"].map((k) => `${k} ${count.get(k) ?? 0}`).join(" · ");
  const total = (mapIndex as unknown[]).length;
  return `${lang === "pt" ? `mapa · ${total} registros` : `map · ${total} records`}\n${pick}`;
}

function Label({ l }: { l: BlueprintLabel }) {
  return (
    <span
      className={styles.label}
      data-kind={l.kind}
      data-layer={l.layer}
      style={{ left: `${l.x}%`, top: `${l.y}%`, "--bp-tf": PLANE[l.plane], "--bp-ax": ALIGN[l.align] } as CSSProperties}
    >
      {l.text}
    </span>
  );
}

function Sheet({ bp, mode }: { bp: Blueprint; mode: StageMode }) {
  const style = {
    "--bp-l": `${bp.left}%`,
    "--bp-t": `${bp.top}%`,
    "--bp-w": `${bp.width}%`,
    "--bp-ar": bp.aspect,
    "--bp-y0": bp.y0,
    "--bp-cx": `${bp.cx}%`,
    "--bp-cy": `${bp.cy}%`,
    "--bp-rx": `${bp.rx}%`,
    "--bp-ry": `${bp.ry}%`,
    "--bp-fade0": `${bp.fade0}%`,
    "--bp-fade1": `${bp.fade1}%`,
    "--bp-st": `${bp.stageTop}%`,
  } as CSSProperties;
  const { shadow: s, pulse: p } = bp;
  return (
    <div className={styles.sheet} data-mode={mode} style={style}>
      <div className={styles.masked}>
        <div className={styles.grid} />
        <svg className={styles.svg} viewBox={bp.viewBox} preserveAspectRatio="none" focusable="false">
          <defs>
            <radialGradient id={`bp-shadow-${mode}`}>
              <stop offset="0" stopColor="#000" stopOpacity="0.55" />
              <stop offset="0.6" stopColor="#000" stopOpacity="0.28" />
              <stop offset="1" stopColor="#000" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse className={styles.shadow} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} fill={`url(#bp-shadow-${mode})`} />
          <path className={styles.dim} d={bp.dim} />
          <path className={styles.dimTick} d={bp.dimTicks} />
          <path className={styles.trail} d={bp.trail} />
          <path className={styles.node} d={bp.node} />
        </svg>
        {bp.labels.map((l, i) => (
          <Label key={i} l={l} />
        ))}
      </div>
      {/* a régua de níveis fica fora da máscara radial: o nível aceso aparece inteiro */}
      <div className={styles.rule}>
        <svg className={styles.svg} viewBox={bp.viewBox} preserveAspectRatio="none" focusable="false">
          <path className={styles.ruleLine} d={bp.levelRule} />
          <path className={styles.marks} d={bp.marks} />
          {bp.levels.map((l) => (
            <path key={l.layer} className={styles.level} data-layer={l.layer} d={l.d} />
          ))}
        </svg>
        <span className={styles.pulse} style={{ left: `${p.x}%`, top: `${p.y0}%`, height: `${Math.round((p.y1 - p.y0) * 100) / 100}%` }} />
        {bp.ruleLabels.map((l, i) => (
          <Label key={i} l={l} />
        ))}
      </div>
    </div>
  );
}

export function HeroBlueprint({ lang }: { lang: "pt" | "en" }) {
  const note = mapNote(lang);
  return (
    <div className={styles.root} aria-hidden="true">
      <Sheet bp={blueprint("wide", lang, note)} mode="wide" />
      <Sheet bp={blueprint("narrow", lang, note)} mode="narrow" />
    </div>
  );
}

/**
 * Celular e tablet: um recorte da mesma grade no alto do hero, atrás do nome (no celular,
 * sob o eco estático da pilha, na mesma caixa dele, então as linhas caem nas arestas das
 * placas do eco). Some antes do subtítulo e nunca chega aos números nem aos botões.
 */
export function HeroPlanTop() {
  const bp = blueprint("narrow", "pt", "");
  const style = { "--bp-l": `${bp.left}%`, "--bp-t": `${bp.top}%`, "--bp-w": `${bp.width}%`, "--bp-ar": bp.aspect } as CSSProperties;
  return (
    <div className={styles.top} aria-hidden="true">
      <div className={styles.topSheet} style={style} />
    </div>
  );
}

/**
 * Desktop: a mesma folha continua do lado do texto, bem mais baixa. Grade isométrica 2:1
 * (a inclinação da câmera da pilha, célula de 80 × 40 px, principal a cada 4) na margem da
 * página e no alto da coluna de texto, atrás do eyebrow e do começo do nome; some antes do
 * subtítulo, do parágrafo e dos números (o contraste deles não muda) e bem antes do fim do
 * "Leal", onde fica a calha até a pilha. Um vértice principal cai na borda da coluna de texto.
 * Estática (CSS com um ladrilho SVG de 0,4 kB como máscara), sem JS, decorativa.
 */
export function HeroPaper() {
  return (
    <div className={styles.paper} aria-hidden="true">
      <div className={styles.paperGrid} />
    </div>
  );
}

const TITLE_BLOCK: Record<"pt" | "en", readonly string[]> = {
  pt: ["fl. 00", "visão geral", "esc. 1:1", "grade iso 2:1"],
  en: ["sh. 00", "overview", "scale 1:1", "iso grid 2:1"],
};

/**
 * Carimbo da folha (telas altas de desktop, onde sobra uma faixa entre o header e o
 * eyebrow): a linha de identificação de uma prancha técnica, em mono de 10 px, no tom das
 * cotas. A folha 00 é a capa, sem total: as folhas 01 a 08 são as oito seções numeradas da
 * home (§ 1 a § 8, de "Quem sou" a "Contato"), e a 01 traz o total no próprio carimbo
 * ("fl. 01 / 08"). Vai dentro do
 * eyebrow, em posição absoluta acima dele: não entra no fluxo, então o nome não desce para
 * perto da pilha. Decorativo (aria-hidden).
 */
export function HeroTitleBlock({ lang }: { lang: "pt" | "en" }) {
  return (
    <span className={styles.titleBlock} aria-hidden="true">
      {TITLE_BLOCK[lang].map((t) => (
        <span key={t}>{t}</span>
      ))}
    </span>
  );
}
