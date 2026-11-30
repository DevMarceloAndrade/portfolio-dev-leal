import type { Decision } from "@/content/types";
import { Rich } from "./smart-link";

type AdrProps = {
  decision: Decision;
  /** "ADR-01". */
  number: string;
  labels: { context: string; decision: string; consequence: string; evidence: string };
};

/**
 * Registro de decisão: Contexto / Decisão / Consequência, com o número e a
 * evidência (onde a decisão está no código) na margem, ao lado do registro.
 * Abaixo de 64rem a margem some: o número fica sobre o título e a evidência
 * vira a última linha do registro.
 */
export function Adr({ decision, number, labels }: AdrProps) {
  const headingId = `adr-${decision.id}`;
  const rows: [string, string][] = [
    [labels.context, decision.context],
    [labels.decision, decision.decision],
    [labels.consequence, decision.consequence],
  ];
  // Evidência: um identificador por linha, com quebra permitida em qualquer ponto.
  const evidence = decision.evidence
    ?.split(";")
    .map((e) => e.trim())
    .filter(Boolean);
  const evidenceList = evidence?.length ? (
    <ul className="adr-evidence">
      {evidence.map((e) => (
        <li key={e}>{e}</li>
      ))}
    </ul>
  ) : null;

  return (
    <article aria-labelledby={headingId} className="row-sub adr">
      <div className="col-margin adr-margin hidden lg:block">
        <p className="label-meta tabular text-ink">{number}</p>
        {evidenceList ? (
          <div className="mt-4">
            <p className="label-meta">{labels.evidence}</p>
            <div className="mt-1">{evidenceList}</div>
          </div>
        ) : null}
      </div>

      <div className="col-text lg:row-start-1">
        <header>
          <p className="label-meta tabular lg:hidden">{number}</p>
          <h3 id={headingId} className="adr-title">
            {decision.title}
          </h3>
        </header>
        <dl className="mt-5 space-y-4">
          {rows.map(([term, text]) => (
            <div key={term} className="adr-row">
              <dt className="label-meta pt-[0.3em]">{term}</dt>
              <dd className="min-w-0">
                <Rich text={text} />
              </dd>
            </div>
          ))}
          {evidenceList ? (
            <div className="adr-row lg:hidden">
              <dt className="label-meta pt-[0.3em]">{labels.evidence}</dt>
              <dd className="min-w-0">{evidenceList}</dd>
            </div>
          ) : null}
        </dl>
      </div>
    </article>
  );
}
