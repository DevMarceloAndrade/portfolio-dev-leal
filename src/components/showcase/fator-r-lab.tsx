"use client";

import { useId, useState, type CSSProperties } from "react";
import styles from "./fator-r-lab.module.css";

export type FatorRStrings = {
  locale: "pt" | "en";
  kicker: string;
  title: string;
  lead: string;
  revenue: string;
  payroll: string;
  payrollHint: string;
  factor: string;
  threshold: string;
  annexIII: string;
  annexV: string;
  rate: string;
  das: string;
  here: string;
  /** "{v}": quanto a folha precisa somar por mês para chegar a 28%. */
  needMore: string;
  /** "{v}": quanto o Anexo III economiza por mês frente ao Anexo V. */
  saving: string;
  note: string;
};

/*
 * Tabelas do Simples Nacional (LC 123/2006, redação da LC 155/2016): para cada
 * faixa de receita bruta em 12 meses, a alíquota nominal e a parcela a deduzir.
 * Alíquota efetiva = (RBT12 × nominal − dedução) / RBT12.
 */
const BRACKETS = [180_000, 360_000, 720_000, 1_800_000, 3_600_000, 4_800_000];
const ANNEX_III: [number, number][] = [
  [0.06, 0],
  [0.112, 9_360],
  [0.135, 17_640],
  [0.16, 35_640],
  [0.21, 125_640],
  [0.33, 648_000],
];
const ANNEX_V: [number, number][] = [
  [0.155, 0],
  [0.18, 4_500],
  [0.195, 9_900],
  [0.205, 17_100],
  [0.23, 62_100],
  [0.305, 540_000],
];
const THRESHOLD = 0.28;

function effective(rbt12: number, table: [number, number][]) {
  const i = Math.max(0, BRACKETS.findIndex((b) => rbt12 <= b));
  const [nominal, deduction] = table[i];
  return rbt12 > 0 ? (rbt12 * nominal - deduction) / rbt12 : nominal;
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const pct = (v: number, lang: string) =>
  `${(v * 100).toLocaleString(lang === "en" ? "en-US" : "pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

/**
 * A conta da seção "Fator R" da landing do Foco, recriada aqui para mexer:
 * receita e folha do mês viram Fator R, anexo, alíquota efetiva e DAS. O caso
 * inicial (R$ 30 mil por mês, RBT12 de R$ 360 mil) é o mesmo da landing.
 */
export function FatorRLab({ strings: t }: { strings: FatorRStrings }) {
  const lang = t.locale;
  const uid = useId();
  const [revenue, setRevenue] = useState(30_000);
  const [payroll, setPayroll] = useState(6_000);

  const rbt12 = revenue * 12;
  const factor = revenue > 0 ? payroll / revenue : 0;
  const inIII = factor >= THRESHOLD;
  const rIII = effective(rbt12, ANNEX_III);
  const rV = effective(rbt12, ANNEX_V);
  const dasIII = revenue * rIII;
  const dasV = revenue * rV;
  const need = Math.max(0, Math.ceil(revenue * THRESHOLD) - payroll);
  // Régua de 0 a 50%; o limiar de 28% fica marcado.
  const pos = Math.min(1, factor / 0.5);

  const summary = inIII
    ? t.saving.replace("{v}", brl.format(dasV - dasIII))
    : t.needMore.replace("{v}", brl.format(need));

  return (
    <section className={styles.lab} aria-labelledby={`${uid}-t`}>
      <div className={styles.head}>
        <p className={styles.kicker}>
          <span className={styles.kickerPrompt} aria-hidden="true">
            $
          </span>
          {t.kicker}
        </p>
        {/* Rótulo da região, não um título: a vitrine aparece sob títulos de níveis diferentes. */}
        <p id={`${uid}-t`} className={styles.title}>
          {t.title}
        </p>
        <p className={styles.lead}>{t.lead}</p>
      </div>

      <div className={styles.body}>
        <div className={styles.controls}>
          <label className={styles.field}>
            <span className={styles.fieldHead}>
              <span>{t.revenue}</span>
              <output className={styles.value}>{brl.format(revenue)}</output>
            </span>
            <input
              type="range"
              min={5_000}
              max={150_000}
              step={1_000}
              value={revenue}
              onChange={(e) => setRevenue(Number(e.target.value))}
              className={styles.range}
              style={{ "--p": (revenue - 5_000) / 145_000 } as CSSProperties}
              aria-valuetext={brl.format(revenue)}
            />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldHead}>
              <span>
                {t.payroll} <span className={styles.fieldHint}>{t.payrollHint}</span>
              </span>
              <output className={styles.value}>{brl.format(payroll)}</output>
            </span>
            <input
              type="range"
              min={0}
              max={50_000}
              step={100}
              value={payroll}
              onChange={(e) => setPayroll(Number(e.target.value))}
              className={styles.range}
              style={{ "--p": payroll / 50_000 } as CSSProperties}
              aria-valuetext={brl.format(payroll)}
            />
          </label>

          <div className={styles.meter} aria-hidden="true">
            <span className={styles.meterTrack}>
              <span className={styles.meterFill} data-ok={inIII || undefined} style={{ width: `${pos * 100}%` }} />
              <span className={styles.meterLine} style={{ left: `${(THRESHOLD / 0.5) * 100}%` }}>
                <span className={styles.meterLineLabel}>{t.threshold}</span>
              </span>
            </span>
          </div>
          <p className={styles.factor}>
            {t.factor} <strong>{pct(factor, lang)}</strong>
          </p>
        </div>

        <div className={styles.cards}>
          {(
            [
              ["III", t.annexIII, rIII, dasIII, inIII],
              ["V", t.annexV, rV, dasV, !inIII],
            ] as const
          ).map(([k, label, rate, das, here]) => (
            <div key={k} className={styles.card} data-here={here || undefined}>
              <p className={styles.cardHead}>
                <span className={styles.cardName}>{label}</span>
                {here ? <span className={styles.here}>{t.here}</span> : null}
              </p>
              <dl className={styles.rows}>
                <div>
                  <dt>{t.rate}</dt>
                  <dd>{pct(rate, lang)}</dd>
                </div>
                <div>
                  <dt>{t.das}</dt>
                  <dd>{brl.format(das)}</dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      </div>

      <p className={styles.summary} aria-live="polite">
        {summary}
      </p>
      <p className={styles.note}>{t.note}</p>
    </section>
  );
}
