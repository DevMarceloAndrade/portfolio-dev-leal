import { Fragment } from "react";
import type { Metric } from "@/content/types";
import { Rich } from "./smart-link";

type NumberRowProps = {
  metrics: Metric[];
  /** Rótulo do método, ex.: "Como medi". */
  methodLabel: string;
  /** Título da lista compacta, ex.: "Outros números". */
  moreLabel: string;
};

/**
 * Valor de um número. Em bloco (destaques e margem), o valor inteiro sai
 * sempre no tamanho grande e, quando é composto, as partes vão numa legenda
 * mono logo abaixo, em duas colunas tabulares (número · o que conta). Em linha
 * (lista compacta), as partes saem corridas.
 */
export function MetricValue({ metric, inline = false }: { metric: Metric; inline?: boolean }) {
  if (!metric.parts?.length) return <span className="nv-num">{metric.value}</span>;
  if (!inline) {
    return (
      <>
        <span className="nv-num nv-num-wrap">{metric.value}</span>
        <span className="nv-parts">
          {metric.parts.map((p, i) => (
            <Fragment key={i}>
              <span className="nv-part-value">{p.value}</span>
              <span className="nv-part-unit">{p.unit}</span>
            </Fragment>
          ))}
        </span>
      </>
    );
  }
  return (
    <>
      {metric.parts.map((p, i) => (
        <Fragment key={i}>
          {i > 0 ? " " : null}
          <span className="nv-part nv-inline">
            <span className="nv-num">{p.value}</span> <span className="nv-unit">{p.unit}</span>
          </span>
        </Fragment>
      ))}
    </>
  );
}

/**
 * Números com procedência, na grade da página: o valor (serifa, tabular) na
 * margem e, na coluna de texto, o que ele conta e, em mono, como foi medido.
 * Os de apoio (`minor`) vão para uma lista compacta logo abaixo, com o mesmo
 * desenho em tamanho menor. O método nunca some. Abaixo de 64rem o valor fica
 * acima do texto.
 */
export function NumberRow({ metrics, methodLabel, moreLabel }: NumberRowProps) {
  const main = metrics.filter((m) => !m.minor);
  const minor = metrics.filter((m) => m.minor);

  return (
    <>
      <dl className="row-sub number-list">
        {main.map((m) => (
          <div key={`${m.value}-${m.label}`} className="row-sub number-item">
            <dt className="col-margin number-value">
              <MetricValue metric={m} />
            </dt>
            <dd className="col-text">
              <p>
                <Rich text={m.label} />
              </p>
              <p className="mt-1 font-mono text-meta-lg text-annotation">
                <span className="uppercase tracking-label">{methodLabel}:</span> {m.method}
              </p>
            </dd>
          </div>
        ))}
      </dl>

      {minor.length ? (
        <div className="row-sub number-minor">
          <p className="col-text label-meta text-ink lg:col-start-4">{moreLabel}</p>
          <dl className="row-sub mt-3">
            {minor.map((m) => (
              <div key={`${m.value}-${m.label}`} className="row-sub number-minor-item">
                <dt className="col-margin number-minor-value">
                  <MetricValue metric={m} />
                </dt>
                <dd className="col-text">
                  <p>
                    <Rich text={m.label} />
                  </p>
                  <p className="mt-0.5 font-mono text-meta text-annotation">
                    <span className="uppercase tracking-label">{methodLabel}:</span> {m.method}
                  </p>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </>
  );
}

/** Nota de margem com um número medido (usada no Método da home). */
export function MarginNote({ metric, methodLabel }: { metric: Metric; methodLabel: string }) {
  return (
    <div className="margin-note">
      <p className="margin-note-value">
        <MetricValue metric={metric} />
      </p>
      <p className="mt-1 text-small">{metric.label}</p>
      <p className="mt-1 font-mono text-meta text-annotation">
        <span className="uppercase tracking-label">{methodLabel}:</span> {metric.method}
      </p>
    </div>
  );
}
