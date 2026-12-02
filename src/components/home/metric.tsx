import type { Metric } from "@/content/types";
import type { Locale } from "@/lib/i18n";
import { Counter } from "@/components/fx";

type Parsed = { prefix: string; n: number; decimals: number; suffix: string };

/**
 * Lê um valor já formatado do dicionário ("6.869", "0,159 s", "≈4 mil",
 * "1.00") para animar a contagem. Devolve null quando o valor não é um número
 * simples (ex.: "3× a 299×", "não medido"): esses aparecem estáticos.
 */
export function parseValue(value: string, lang: Locale): Parsed | null {
  const m = value.match(/^([^\d]*)(\d[\d.,]*)(.*)$/);
  if (!m) return null;
  const [, prefix, raw, suffix] = m;
  if (/\d/.test(suffix)) return null;
  const thousands = lang === "pt" ? "." : ",";
  const dec = lang === "pt" ? "," : ".";
  const clean = raw.split(thousands).join("");
  const [int, frac = ""] = clean.split(dec);
  const n = Number(`${int}.${frac || 0}`);
  if (!Number.isFinite(n)) return null;
  return { prefix, n, decimals: frac.length, suffix };
}

/** Número do dicionário, contando ao entrar na tela quando possível. */
export function MetricNumber({
  value,
  lang,
  className,
}: {
  value: string;
  lang: Locale;
  className?: string;
}) {
  const p = parseValue(value, lang);
  if (!p) return <span className={["tabular", className].filter(Boolean).join(" ")}>{value}</span>;
  return (
    <Counter
      to={p.n}
      decimals={p.decimals}
      prefix={p.prefix}
      suffix={p.suffix}
      locale={lang === "pt" ? "pt-BR" : "en-US"}
      display={value}
      className={className}
    />
  );
}

/** Métrica completa: número (ou partes rotuladas), rótulo e como foi medido. */
export function MetricBlock({
  metric,
  lang,
  howLabel,
  size = "lg",
  accentClass = "text-text",
  reserveSub,
}: {
  metric: Metric;
  lang: Locale;
  howLabel: string;
  size?: "lg" | "md";
  accentClass?: string;
  /**
   * Classes de uma linha vazia do tamanho do "vs. …": quando uma vizinha na mesma
   * linha tem o "antes", as outras reservam a altura e as descrições começam juntas.
   */
  reserveSub?: string;
}) {
  const numClass =
    size === "lg"
      ? `font-display text-h1 font-bold leading-none ${accentClass}`
      : `font-display text-h2 font-bold leading-none ${accentClass}`;
  return (
    <div className="min-w-0">
      {metric.parts?.length === 2 ? (
        // Antes → depois: um número só na linha de base (como os vizinhos); o "antes" vem logo abaixo, pequeno.
        <>
          <p className="inline-flex items-baseline gap-1.5">
            <MetricNumber value={metric.parts[1].value} lang={lang} className={numClass} />
            <span className="font-mono text-label uppercase text-text-3">{metric.parts[1].unit}</span>
          </p>
          <p className="mt-1.5 font-mono text-label uppercase text-text-3">
            vs. <span className="tabular">{metric.parts[0].value}</span> {metric.parts[0].unit}
          </p>
        </>
      ) : metric.parts?.length ? (
        <p className="flex flex-wrap items-end gap-x-4 gap-y-2">
          {metric.parts.map((part) => (
            <span key={part.unit} className="inline-flex items-baseline gap-1.5">
              <MetricNumber value={part.value} lang={lang} className={numClass} />
              <span className="font-mono text-label uppercase text-text-3">{part.unit}</span>
            </span>
          ))}
        </p>
      ) : (
        <>
          <p>
            <MetricNumber value={metric.value} lang={lang} className={numClass} />
          </p>
          {reserveSub ? (
            <p aria-hidden="true" className={`mt-1.5 font-mono text-label ${reserveSub}`}>
              &nbsp;
            </p>
          ) : null}
        </>
      )}
      <p className="mt-2 text-small text-text-2">{metric.label}</p>
      <p className="mt-1.5 font-mono text-[0.75rem] leading-snug text-text-2 md:text-[0.72rem] md:text-text-3">
        <span className="uppercase tracking-[0.08em]">{howLabel}:</span> {metric.method}
      </p>
    </div>
  );
}
