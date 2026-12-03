import { content } from "@/content";
import { pagesUi } from "@/content/pages-ui";
import type { Locale } from "@/lib/i18n";
import styles from "./ecosystem-hero.module.css";

/*
 * Peça de abertura do estudo do ecossistema: o diagrama em miniatura, vivo.
 * Os 7 agentes (as mesmas fichas do Método) entram por hooks e MCP, o motor
 * guarda e serve, e o Git do time e os mapas levam o que cada sessão aprendeu.
 * SVG estático do servidor; o movimento é só CSS (fluxo nos fios e o pulso do
 * motor), dura menos de 5 s e para; o hover do mouse retoma, e reduced-motion desliga.
 */

type Box = { x: number; y: number; w: number; h: number };
type AgentItem = { id: string; name: string; mono: string; status: string };
type Strings = { label: string; hub: string; hubSub: string; engine: string; engineSub: string; outs: [string, string] };

/** Curva em S vertical (layout do celular) ou horizontal (desktop) entre dois pontos. */
function curve(x1: number, y1: number, x2: number, y2: number, vertical: boolean, k = 34) {
  return vertical
    ? `M${x1} ${y1} C ${x1} ${y1 + k}, ${x2} ${y2 - k}, ${x2} ${y2}`
    : `M${x1} ${y1} C ${x1 + k} ${y1}, ${x2 - k} ${y2}, ${x2} ${y2}`;
}

/**
 * Desenha o diagrama num layout dado. Dois layouts: largo (agentes numa coluna à
 * esquerda, fluxo da esquerda para a direita) e alto, para o celular (agentes em
 * duas colunas no topo, fluxo de cima para baixo), com escala perto de 1 nos dois:
 * nenhum texto fica abaixo de ~11 px na tela. Os nós levam o nome inteiro do agente.
 */
function Diagram({
  agents,
  s,
  vertical,
  className,
}: {
  agents: AgentItem[];
  s: Strings;
  vertical: boolean;
  className: string;
}) {
  const n = agents.length;
  const gid = vertical ? "eco-sig-v" : "eco-sig-h";
  let W: number, H: number;
  let boxes: Box[];
  let hub: Box;
  let engine: { cx: number; cy: number; r: number };
  let outs: Box[];
  if (vertical) {
    W = 320;
    H = 432;
    const bw = 136;
    const bh = 32;
    // Duas colunas com um corredor no meio (x = 160): os fios descem por ele até o hub.
    boxes = agents.map((_, i) => ({ x: i % 2 ? W - 8 - bw : 8, y: 6 + Math.floor(i / 2) * 40, w: bw, h: bh }));
    hub = { x: 90, y: 190, w: 140, h: 42 };
    engine = { cx: 160, cy: 292, r: 36 };
    outs = [
      { x: 8, y: 392, w: 140, h: 34 },
      { x: W - 8 - 140, y: 392, w: 140, h: 34 },
    ];
  } else {
    // Saídas com 100 de largura e 4 de margem até a borda: "Git do time" tinha ~3 px de folga.
    W = 484;
    H = 320;
    const bw = 114;
    const bh = 30;
    const gap = (H - 16 - bh) / Math.max(1, n - 1);
    boxes = agents.map((_, i) => ({ x: 2, y: 8 + i * gap, w: bw, h: bh }));
    hub = { x: 166, y: 140, w: 98, h: 40 };
    engine = { cx: 318, cy: 160, r: 34 };
    outs = [
      { x: 380, y: 92, w: 100, h: 32 },
      { x: 380, y: 196, w: 100, h: 32 },
    ];
  }
  const hubMid = { x: hub.x + hub.w / 2, y: hub.y + hub.h / 2 };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={s.label} className={`${styles.svg} ${className}`} data-layout={vertical ? "tall" : "wide"}>
      <defs>
        <linearGradient id={gid} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="rgb(124 92 255)" />
          <stop offset="0.55" stopColor="rgb(44 229 255)" />
          <stop offset="1" stopColor="rgb(198 255 61)" />
        </linearGradient>
      </defs>

      {/* Fios: agente → hooks/MCP */}
      {agents.map((a, i) => {
        const b = boxes[i]!;
        const spread = (i - (n - 1) / 2) * 3;
        const d = vertical
          ? (() => {
              const x1 = i % 2 ? b.x : b.x + b.w;
              const y1 = b.y + b.h / 2;
              return `M${x1} ${y1} Q ${hubMid.x} ${y1} ${hubMid.x} ${y1 + 14} V ${hub.y}`;
            })()
          : curve(b.x + b.w, b.y + b.h / 2, hub.x, hubMid.y + spread, false, 34);
        return (
          <path
            key={`w-${a.id}`}
            d={d}
            className={`${styles.wire} ${a.status === "ok" ? "" : styles.wireTesting}`}
            style={{ animationDelay: `${-i * 0.35}s` }}
          />
        );
      })}
      {/* hooks/MCP → motor → Git e mapas */}
      <path
        d={
          vertical
            ? curve(hubMid.x, hub.y + hub.h, engine.cx, engine.cy - engine.r, true, 14)
            : curve(hub.x + hub.w, hubMid.y, engine.cx - engine.r, engine.cy, false, 20)
        }
        className={`${styles.wire} ${styles.wireStrong}`}
      />
      {outs.map((o, i) => {
        const sx = engine.cx + (vertical ? (i ? 1 : -1) * engine.r * 0.7 : engine.r * 0.7);
        const sy = engine.cy + (vertical ? engine.r * 0.7 : (i ? 1 : -1) * engine.r * 0.7);
        const d = vertical ? curve(sx, sy, o.x + o.w / 2, o.y, true, 22) : curve(sx, sy, o.x, o.y + o.h / 2, false, 22);
        return <path key={`o-${i}`} d={d} className={`${styles.wire} ${styles.wireOut}`} style={{ animationDelay: `${-i * 0.6}s` }} />;
      })}

      {/* Agentes: nome inteiro e o status (● validado, ◌ em validação) */}
      {agents.map((a, i) => {
        const b = boxes[i]!;
        return (
          <g key={a.id} className={styles.agent} style={{ animationDelay: `${i * 0.06}s` }}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={7} className={a.status === "ok" ? styles.agentBox : styles.agentBoxTesting} />
            <text x={b.x + 10} y={b.y + b.h / 2 + 4} className={styles.mono}>
              {a.name}
            </text>
            <circle cx={b.x + b.w - 11} cy={b.y + b.h / 2} r={3} className={a.status === "ok" ? styles.dotOk : styles.dotTesting} />
          </g>
        );
      })}

      {/* hooks · MCP */}
      <rect x={hub.x} y={hub.y} width={hub.w} height={hub.h} rx={10} className={styles.hub} />
      <text x={hubMid.x} y={hubMid.y + 4} textAnchor="middle" className={styles.hubText}>
        {s.hub}
      </text>
      {vertical ? (
        <text x={8} y={hubMid.y + 4} className={styles.caption}>
          {s.hubSub}
        </text>
      ) : (
        <text x={hubMid.x} y={hub.y - 10} textAnchor="middle" className={styles.caption}>
          {s.hubSub}
        </text>
      )}

      {/* Motor */}
      <circle cx={engine.cx} cy={engine.cy} r={engine.r + 10} className={styles.pulse} />
      <circle cx={engine.cx} cy={engine.cy} r={engine.r} className={styles.engine} style={{ stroke: `url(#${gid})` }} />
      <text x={engine.cx} y={engine.cy + 4} textAnchor="middle" className={styles.engineText}>
        {s.engine}
      </text>
      {vertical ? (
        // Abaixo do motor, centrado e sobre uma tarja: longe do anel e da margem, com folga para fonte de fallback.
        <g>
          <rect x={engine.cx - 66} y={engine.cy + engine.r + 14} width={132} height={22} rx={11} className={styles.captionTag} />
          <text x={engine.cx} y={engine.cy + engine.r + 29} textAnchor="middle" className={styles.caption}>
            {s.engineSub}
          </text>
        </g>
      ) : (
        <text x={engine.cx - 14} y={engine.cy + engine.r + 26} textAnchor="middle" className={styles.caption}>
          {s.engineSub}
        </text>
      )}

      {/* Saídas */}
      {s.outs.map((label, i) => {
        const o = outs[i]!;
        return (
          <g key={label}>
            <rect x={o.x} y={o.y} width={o.w} height={o.h} rx={8} className={styles.out} />
            <text x={o.x + o.w / 2} y={o.y + o.h / 2 + 4} textAnchor="middle" className={styles.outText}>
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function EcosystemHero({ lang }: { lang: Locale }) {
  const agents = content[lang].home.method.agents.items;
  const s = pagesUi[lang].caseStudy.ecoHero;

  return (
    <figure className={styles.wrap}>
      {/* Um layout por faixa de largura (display:none tira o outro da árvore de acessibilidade). */}
      <Diagram agents={agents} s={s} vertical={false} className={styles.wide} />
      <Diagram agents={agents} s={s} vertical className={styles.tall} />
      <figcaption className={styles.legend}>
        <span>
          <span aria-hidden="true" className="text-lime">
            ●
          </span>{" "}
          {s.legendOk}
        </span>
        <span>
          <span aria-hidden="true" className="text-cyan">
            ◌
          </span>{" "}
          {s.legendTesting}
        </span>
      </figcaption>
    </figure>
  );
}
