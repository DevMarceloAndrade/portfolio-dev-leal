import { Fragment } from "react";
import type { Locale, Metric } from "@/content/types";
import { Counter, SpotlightCard } from "./fx";
import { Rich } from "./smart-link";

const intlLocale: Record<Locale, string> = { pt: "pt-BR", en: "en-US" };

/**
 * Tenta ler um valor do dicionário como "prefixo + número + sufixo" para
 * animá-lo com <Counter>. Só anima quando o número formatado de volta pelo
 * Intl reproduz exatamente o texto original; senão, o texto sai como está
 * (faixas, setas, "20 de 20", "não medido"...). Nunca muda o número exibido.
 */
function parseCount(value: string, lang: Locale) {
  const m = /^([^\d]*?)(\d[\d.,]*)([^\d]*)$/.exec(value);
  if (!m) return null;
  const [, prefix = "", raw = "", suffix = ""] = m;
  const thousands = lang === "pt" ? "." : ",";
  const decimal = lang === "pt" ? "," : ".";
  const [intPart = "", frac = ""] = raw.split(decimal);
  const n = Number(`${intPart.split(thousands).join("")}${frac ? `.${frac}` : ""}`);
  if (!Number.isFinite(n)) return null;
  const decimals = frac.length;
  const back = n.toLocaleString(intlLocale[lang], { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  if (back !== raw) return null;
  return { to: n, decimals, prefix, suffix };
}

function Count({ value, lang }: { value: string; lang: Locale }) {
  const p = parseCount(value, lang);
  if (!p) return <>{value}</>;
  return <Counter to={p.to} decimals={p.decimals} prefix={p.prefix} suffix={p.suffix} locale={intlLocale[lang]} />;
}

/**
 * Valor de um número. Em bloco, o valor inteiro sai grande e, quando é
 * composto, as partes vão numa legenda mono abaixo (número · o que conta). Em
 * linha, as partes saem corridas.
 */
export function MetricValue({
  metric,
  inline = false,
  lang = "pt",
  gradient = false,
}: {
  metric: Metric;
  inline?: boolean;
  lang?: Locale;
  /** Valor principal com o gradiente-assinatura (só o número, não as partes). */
  gradient?: boolean;
}) {
  // O degradê fica só no nome do hero: o número sai em branco sólido.
  void gradient;
  const main = <Count value={metric.value} lang={lang} />;
  if (!metric.parts?.length) return main;
  if (!inline) {
    return (
      <>
        <span className="block">{main}</span>
        <span className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 font-mono text-label tracking-normal text-text-2">
          {metric.parts.map((p, i) => (
            <Fragment key={i}>
              <span className="tabular text-right text-text-2">
                <Count value={p.value} lang={lang} />
              </span>
              <span>{p.unit}</span>
            </Fragment>
          ))}
        </span>
      </>
    );
  }
  // Em linha (lista "Outros números"): um par valor + rótulo por linha, alinhados à esquerda, sem bullet pendurado.
  return (
    <span className="grid gap-y-0.5">
      {metric.parts.map((p, i) => (
        <span key={i} className="whitespace-nowrap">
          <span>{p.value}</span> <span className="font-mono text-label text-text-3">{p.unit}</span>
        </span>
      ))}
    </span>
  );
}

type NumberRowProps = {
  metrics: Metric[];
  /** Rótulo do método, ex.: "Como medi". */
  methodLabel: string;
  /** Título da lista compacta, ex.: "Outros números". */
  moreLabel: string;
  lang?: Locale;
};

/**
 * Números com procedência: cartões com o valor contando ao entrar na tela, o
 * que ele conta e, em mono, como foi medido. Os de apoio (`minor`) vão para
 * uma lista compacta. O método nunca some.
 */
export function NumberRow({ metrics, methodLabel, moreLabel, lang = "pt" }: NumberRowProps) {
  const main = metrics.filter((m) => !m.minor);
  const minor = metrics.filter((m) => m.minor);
  const accents = ["var(--text-2)"];

  return (
    <div>
      <dl className="grid gap-4 md:grid-cols-2">
        {main.map((m, i) => {
          // Card ímpar no fim da grade de 2 colunas: ocupa a linha toda, número ao lado do texto.
          const wide = main.length % 2 === 1 && i === main.length - 1 && main.length > 1;
          return (
          <SpotlightCard
            key={`${m.value}-${m.label}`}
            color={accents[i % accents.length]}
            className={`group relative overflow-hidden rounded-md border border-border bg-surface/80 p-6 transition-colors duration-300 hover:border-border-strong md:p-7 ${wide ? "md:col-span-2 md:grid md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:items-start md:gap-x-8" : ""}`}
          >
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-px bg-border-strong transition-colors duration-300 group-hover:bg-lime/60"
            />
            <dt className="font-mono text-[clamp(2.25rem,1.6rem+2.4vw,3.25rem)] leading-none font-bold tracking-[-0.04em] break-words">
              {/* Só o número grande: o que cada parte conta vai na descrição, como nos outros cards. */}
              <Count value={m.value} lang={lang} />
            </dt>
            <dd className={wide ? "mt-4 md:mt-0" : "mt-4"}>
              <p className="text-text">
                <Rich text={m.label} />
              </p>
              <p className="mt-3 border-t border-border pt-3 font-mono text-[0.8125rem] leading-relaxed text-text-3">
                <span className="text-text-3">{"// "}{methodLabel.toLowerCase()}:</span> {m.method}
              </p>
            </dd>
          </SpotlightCard>
          );
        })}
      </dl>

      {minor.length ? (
        <div className="mt-10">
          <p className="label-mono">{moreLabel}</p>
          <dl className="mt-4 divide-y divide-border border-y border-border">
            {minor.map((m) => (
              <div
                key={`${m.value}-${m.label}`}
                className="grid gap-x-6 gap-y-1 py-4 transition-colors duration-200 hover:bg-surface/50 sm:grid-cols-[13rem_minmax(0,1fr)]"
              >
                <dt className="font-mono text-h3 font-bold tracking-[-0.04em] text-text">
                  <MetricValue metric={m} inline lang={lang} />
                </dt>
                <dd>
                  <p className="text-small text-text">
                    <Rich text={m.label} />
                  </p>
                  <p className="mt-1 font-mono text-label text-text-3">
                    <span className="text-text-3">{"// "}{methodLabel.toLowerCase()}:</span> {m.method}
                  </p>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </div>
  );
}

/** Nota com um número medido (usada no Método da home). */
export function MarginNote({ metric, methodLabel, lang = "pt" }: { metric: Metric; methodLabel: string; lang?: Locale }) {
  return (
    <div className="rounded-md border border-border bg-surface/70 p-5">
      <div className="font-mono text-h2 font-bold tracking-[-0.04em]">
        <MetricValue metric={metric} lang={lang} />
      </div>
      <p className="mt-2 text-small">{metric.label}</p>
      <p className="mt-2 font-mono text-label text-text-3">
        <span className="text-text-3">{"// "}{methodLabel.toLowerCase()}:</span> {metric.method}
      </p>
    </div>
  );
}
