import type { CaseId } from "@/content/types";
import { kindColors, type GraphKind } from "@/content/hero";
import { caseAccent, caseGraphColors } from "@/lib/case-graph";
import { dotsByKind, edgesPath, litEdgesPath, silhouette } from "@/lib/og-graph";

/**
 * Âncora visual do topo de um estudo: a mesma silhueta do grafo real da imagem OG (o layout
 * do hero), com o nó do estudo aceso e rotulado pelo slug, e embaixo a linha de prompt com
 * o número-chave. SVG estático do servidor (sem WebGL, sem animação), em poucos <path>.
 */
export function CaseGraph({
  id,
  slug,
  path,
  metric,
  label,
}: {
  id: CaseId;
  slug: string;
  /** "~/trabalho/foco-contabilidade" */
  path: string;
  /** "6.869 commits · 6 aplicações" */
  metric: string;
  /** Descrição para leitor de tela. */
  label: string;
}) {
  const S = silhouette.size;
  const lit = silhouette.lit[id];
  const accent = caseAccent[id];
  const [lx, ly] = silhouette.nodes[lit]!;
  const fs = 20;
  const w = slug.length * fs * 0.6 + 20;
  const bx = Math.max(4, Math.min(lx - w / 2, S - 4 - w));
  const by = ly - 64;
  const textColor = accent === caseGraphColors.violet ? caseGraphColors.violetText : accent;

  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${S} ${S}`} className="block h-auto w-full" role="img" aria-label={label}>
        <path d={edgesPath(lit)} stroke={caseGraphColors.edge} strokeOpacity={0.16} strokeWidth={1.2} fill="none" />
        <path d={litEdgesPath(lit)} stroke={accent} strokeOpacity={0.7} strokeWidth={2} fill="none" />
        {dotsByKind(lit).map(([kind, d]) => (
          <path key={kind} d={d} stroke={kindColors[kind as GraphKind] ?? caseGraphColors.edge} strokeOpacity={0.6} strokeWidth={5} strokeLinecap="round" />
        ))}
        <circle cx={lx} cy={ly} r={26} fill={accent} fillOpacity={0.1} />
        <circle cx={lx} cy={ly} r={16} fill="none" stroke={accent} strokeOpacity={0.75} strokeWidth={2} />
        <circle cx={lx} cy={ly} r={8} fill={accent} />
        <rect x={bx} y={by} width={w} height={32} fill="#05060b" stroke={accent} strokeWidth={1} />
        <text x={bx + 10} y={by + 22} fill={textColor} fontSize={fs} style={{ fontFamily: "var(--font-mono)" }}>
          {slug}
        </text>
      </svg>
      <figcaption className="mt-2 border-t border-border pt-3 font-mono text-[0.8125rem] leading-relaxed text-text-3">
        <span className="block truncate">
          <span className="text-lime">marcelo@leal</span>:{path}$
        </span>
        <span className="block text-lime">
          <span className="text-text-3" aria-hidden="true">
            {"→ "}
          </span>
          {metric}
        </span>
      </figcaption>
    </figure>
  );
}
