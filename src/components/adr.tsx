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
};

/**
 * Registro de decisão como um cartão de commit/diff: cabeçalho com o número e
 * o id, contexto como linha removida (o que havia), decisão como linha
 * adicionada, consequência como bloco de hunk e a evidência como lista de
 * arquivos tocados. Os sinais (−, +, @@) são decorativos; os rótulos reais
 * ficam no <dt> para leitores de tela.
 */
export function Adr({ decision, number, labels, commitLabel, filesLabel }: AdrProps) {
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

  return (
    <SpotlightCard
      color="var(--cyan)"
      className="group relative overflow-hidden rounded-card border border-border bg-bg-2/90 transition-[border-color,box-shadow] duration-300 hover:border-border-strong hover:shadow-[0_0_0_1px_rgb(44_229_255/0.12),0_24px_60px_-30px_rgb(124_92_255/0.6)]"
    >
      <article aria-labelledby={headingId}>
        <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-surface/80 px-5 py-3 font-mono text-[0.8125rem] md:px-6">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-magenta/80" />
            <span className="size-2.5 rounded-full bg-lime/80" />
            <span className="size-2.5 rounded-full bg-cyan/80" />
          </span>
          <span className="text-lime tabular">{number}</span>
          <span className="text-text-3">
            {commitLabel} <span className="text-violet-text">{decision.id}</span>
          </span>
          {evidence?.length ? <span className="ml-auto text-text-3">{filesLabel(evidence.length)}</span> : null}
        </header>

        <div className="px-5 pt-5 md:px-6">
          <h3 id={headingId} className="text-h3 text-text">
            {decision.title}
          </h3>
        </div>

        {/* A decisão fica sempre à vista; contexto, consequência e evidência abrem como um `git show`. */}
        <dl className="mt-5 font-mono text-[0.875rem] leading-relaxed">{row(rows[1])}</dl>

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
            {evidence?.length ? (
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
            ) : null}
          </dl>
        </details>
      </article>
    </SpotlightCard>
  );
}
