import type { Decision } from "@/content/types";
import { SpotlightCard } from "./fx";
import { Rich } from "./smart-link";
import styles from "./adr.module.css";

type AdrProps = {
  decision: Decision;
  /** "ADR-01". */
  number: string;
  labels: { context: string; decision: string; consequence: string; evidence: string };
  /** "decisão" / "decision": prefixo da linha de "commit". */
  commitLabel: string;
  /** "3 evidências". */
  filesLabel: (n: number) => string;
  /**
   * Fechado como uma linha de `git log --oneline` (número, título, id): abre
   * por inteiro ao clicar. Os primeiros ADRs de um estudo ficam abertos.
   */
  collapsed?: boolean;
};

/**
 * Registro de decisão como um cartão de commit/diff: cabeçalho com o número e
 * o id, contexto como linha removida (o que havia), decisão como linha
 * adicionada, consequência como bloco de hunk e a evidência como lista de
 * arquivos tocados. Os sinais (−, +, @@) são decorativos; os rótulos reais
 * ficam no <dt> para leitores de tela.
 */
export function Adr({ decision, number, labels, commitLabel, filesLabel, collapsed = false }: AdrProps) {
  const headingId = `adr-${decision.id}`;
  const evidence = decision.evidence
    ?.split(";")
    .map((e) => e.trim())
    .filter(Boolean);

  const rows: { term: string; text: string; sign: string; tone: string; bg: string }[] = [
    { term: labels.context, text: decision.context, sign: "−", tone: "text-magenta", bg: "bg-magenta/[0.06]" },
    { term: labels.decision, text: decision.decision, sign: "+", tone: "text-lime", bg: "bg-lime/[0.06]" },
    { term: labels.consequence, text: decision.consequence, sign: "@@", tone: "text-cyan", bg: "bg-cyan/[0.05]" },
  ];

  const row = (r: (typeof rows)[number]) => (
    <div key={r.term} className={`grid grid-cols-[2.25rem_minmax(0,1fr)] border-t border-border/70 py-3 pr-5 md:pr-6 ${r.bg}`}>
      <dt className={`col-span-2 grid grid-cols-[2.25rem_minmax(0,1fr)] items-baseline text-label tracking-[0.08em] uppercase ${r.tone}`}>
        <span aria-hidden="true" className="select-none text-center text-[0.875rem] tracking-normal">
          {r.sign}
        </span>
        <span>{r.term}</span>
      </dt>
      <dd className="col-start-2 mt-1 min-w-0 font-sans text-small text-text-2">
        <Rich text={r.text} />
      </dd>
    </div>
  );

  const meta = (
    <span className="font-mono text-[0.75rem] text-text-3">
      {commitLabel} <span className="text-violet-text">{decision.id}</span>
      {evidence?.length ? <span className="hidden sm:inline"> · {filesLabel(evidence.length)}</span> : null}
    </span>
  );

  const evidenceBlock = evidence?.length ? (
    <div className="border-t border-border/70 bg-bg/60 px-5 py-4 md:px-6">
      <dt className="label-mono">{labels.evidence}</dt>
      <dd className="mt-2">
        <ul className="space-y-1">
          {evidence.map((e) => (
            <li key={e} className="flex gap-2 text-[0.8125rem] break-all text-text-2">
              <span aria-hidden="true" className="text-violet-text">
                M
              </span>
              <span>{e}</span>
            </li>
          ))}
        </ul>
      </dd>
    </div>
  ) : null;

  if (collapsed) {
    // Linha de log: número, título e id; ao abrir, o registro inteiro (decisão, contexto, consequência, evidência).
    return (
      <details className={`${styles.log} group rounded-card border border-border bg-bg-2/70 transition-colors duration-200 hover:border-border-strong open:border-border-strong open:bg-bg-2/90`}>
        <summary className="flex min-h-12 cursor-pointer flex-wrap items-baseline gap-x-3 gap-y-1 px-5 py-3 md:px-6">
          <span aria-hidden="true" className={`${styles.chev} self-center`}>
            ›
          </span>
          <span className="font-mono text-[0.8125rem] text-lime tabular">{number}</span>
          <h3 id={headingId} className="min-w-0 flex-auto font-display text-[1.0625rem] leading-snug font-semibold text-text md:text-[1.125rem]">
            {decision.title}
          </h3>
          {meta}
        </summary>
        <article aria-labelledby={headingId} className="border-t border-border/70">
          <dl className="font-mono text-[0.875rem] leading-relaxed [&>div:first-child]:border-t-0">
            {row(rows[1])}
            {row(rows[0])}
            {row(rows[2])}
            {evidenceBlock}
          </dl>
        </article>
      </details>
    );
  }

  return (
    <SpotlightCard
      color="var(--cyan)"
      className="group relative overflow-hidden rounded-card border border-border bg-bg-2/90 transition-[border-color,box-shadow] duration-300 hover:border-border-strong hover:shadow-[0_0_0_1px_rgb(44_229_255/0.12),0_24px_60px_-30px_rgb(124_92_255/0.6)]"
    >
      <article aria-labelledby={headingId}>
        {/* Cabeçalho e título numa faixa só: número, título e o id do commit. */}
        <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border bg-surface/80 px-5 py-3.5 md:px-6">
          <span className="font-mono text-[0.8125rem] text-lime tabular">{number}</span>
          {/* Título com base larga: quando não cabe ao lado, a meta desce para a linha de baixo. */}
          <h3 id={headingId} className="min-w-0 flex-auto font-display text-[1.125rem] leading-snug font-semibold text-text md:text-[1.25rem]">
            {decision.title}
          </h3>
          {meta}
        </header>

        {/* A decisão fica sempre à vista; contexto, consequência e evidência abrem como um `git show`. */}
        <dl className="font-mono text-[0.875rem] leading-relaxed [&>div:first-child]:border-t-0">{row(rows[1])}</dl>

        <details className={`${styles.show} border-t border-border/70`}>
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-5 font-mono text-[0.8125rem] text-text-2 transition-colors hover:text-text md:px-6">
            <span aria-hidden="true" className={styles.chev}>
              ›
            </span>
            <span className="text-text-3">$</span> git show <span className="text-violet-text">{decision.id}</span>
          </summary>
          <dl className="font-mono text-[0.875rem] leading-relaxed">
            {row(rows[0])}
            {row(rows[2])}
            {evidenceBlock}
          </dl>
        </details>
      </article>
    </SpotlightCard>
  );
}
