"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { usePrefersReducedMotion } from "@/components/fx";
import { RunCommandButton } from "@/components/home/run-command-button";
import { AutoToggle } from "./auto-toggle";
import toggleStyles from "./auto-toggle.module.css";
import styles from "./map-demo.module.css";

/** Cor de cada tipo de registro: a mesma da legenda do grafo (violeta clareado para texto pequeno). */
const KIND_COLORS: Record<string, string> = {
  symbols: "#9580FF",
  route: "#2CE5FF",
  fact: "#FF3D9A",
  dependency: "#5B8CFF",
  domain: "#B69CFF",
  doc: "#9BF6FF",
  script: "#FF8AC8",
  section: "#3FB8FF",
  env: "#EEF0FF",
};

export type MapDemoRun = {
  query: string;
  lines: { kind: string; key: string; path: string; score: number }[];
  /** Já formatado no idioma: "338 de 350 tokens". */
  budgetText: string;
  usedRatio: number;
};

export type MapDemoStrings = {
  queriesLabel: string;
  budgetLabel: string;
  runInTerminal: string;
  terminalVerb: string;
  caption: string;
  replay: string;
  pause: string;
  play: string;
  announce: string;
};

type Phase = "typing" | "thinking" | "results";

/**
 * Terminal demonstrativo: digita o comando do query_map.py, imprime o
 * ranking linha a linha e enche a barra do orçamento. Os resultados são do
 * algoritmo real, calculados no servidor ao montar a página. Passa sozinho
 * pelas consultas de exemplo até alguém escolher uma.
 */
export function MapDemo({ runs, strings, lang }: { runs: MapDemoRun[]; strings: MapDemoStrings; lang: string }) {
  const reduced = usePrefersReducedMotion();
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState(0);
  const [phase, setPhase] = useState<Phase>("results");
  const [shown, setShown] = useState(99);
  const [auto, setAuto] = useState(true);
  const [inView, setInView] = useState(false);
  const [nonce, setNonce] = useState(0);
  const rootRef = useRef<HTMLElement>(null);

  const run = runs[idx];
  const cmd = `python3 scripts/map/query_map.py "${run.query}" --budget-tokens 350`;
  const max = Math.max(...run.lines.map((l) => l.score), 1);
  const nf = new Intl.NumberFormat(lang);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Animação de cada rodada: digitar → pensar → linhas uma a uma.
  useEffect(() => {
    if (reduced || !inView) {
      queueMicrotask(() => {
        setTyped(cmd.length);
        setPhase("results");
        setShown(99);
      });
      return;
    }
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(() => !cancelled && fn(), ms));
    queueMicrotask(() => {
      setTyped(0);
      setPhase("typing");
      setShown(0);
    });
    const per = 22;
    for (let i = 1; i <= cmd.length; i++) at(120 + i * per, () => setTyped(i));
    const t0 = 120 + cmd.length * per + 200;
    at(t0, () => setPhase("thinking"));
    at(t0 + 380, () => setPhase("results"));
    run.lines.forEach((_, i) => at(t0 + 420 + i * 110, () => setShown(i + 1)));
    // Uma volta pelas consultas de exemplo e para (o resto fica a cargo de quem lê).
    if (auto)
      at(t0 + 420 + run.lines.length * 110 + 4200, () => {
        if (idx + 1 >= runs.length) setAuto(false);
        else setIdx(idx + 1);
      });
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [idx, nonce, inView, reduced, auto, cmd, run.lines, runs.length]);
  /** Escolha de quem lê (não a troca automática): só então o resultado é anunciado. */
  const [picked, setPicked] = useState(false);

  const done = phase === "results" && shown >= run.lines.length;

  return (
    <figure ref={rootRef} className={styles.root}>
      <div className={styles.chips} role="group" aria-label={strings.queriesLabel}>
        {runs.map((r, i) => (
          <button
            key={r.query}
            type="button"
            className={styles.chip}
            aria-pressed={i === idx}
            onClick={() => {
              setAuto(false);
              setPicked(true);
              setIdx(i);
              setNonce((n) => n + 1);
            }}
          >
            {r.query}
          </button>
        ))}
      </div>

      <div className={styles.term}>
        <div className={styles.bar}>
          <span className={styles.barTitle}>
            <span className={styles.barPrompt} aria-hidden="true">
              {">_ "}
            </span>
            zsh · ~/app-da-equipe
          </span>
          {!reduced && auto ? (
            <AutoToggle paused={false} pauseLabel={strings.pause} playLabel={strings.play} onClick={() => setAuto(false)} className={styles.replay} />
          ) : null}
          {!reduced && !auto ? (
            <button
              type="button"
              className={`btn btn-secondary btn-icon ${toggleStyles.toggle} ${styles.replay}`}
              aria-label={strings.replay}
              title={strings.replay}
              onClick={() => {
                setPicked(true);
                setNonce((n) => n + 1);
              }}
            >
              {/* ↻ desenhado: o mesmo traço e tamanho do ⏸ ao lado, que ele substitui. */}
              <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                <path d="M13 8a5 5 0 1 1-1.46-3.54" fill="none" stroke="currentColor" strokeWidth="1.8" />
                <path d="M13.4 1.6v4.2H9.2z" fill="currentColor" />
              </svg>
            </button>
          ) : null}
        </div>

        <div className={styles.body}>
          <p className={styles.prompt}>
            <span className={styles.ps1} aria-hidden="true">
              $
            </span>{" "}
            <span className="sr-only">{cmd}</span>
            {/* O resto do comando fica reservado (transparente): a quebra de linha é a do
                comando inteiro desde o início, e a demo não cresce enquanto digita (CLS). */}
            <span aria-hidden="true">
              {cmd.slice(0, typed)}
              {phase === "typing" ? (
                <span className={styles.caretSlot}>
                  <span className="caret" />
                </span>
              ) : null}
              <span className={styles.ghost}>{cmd.slice(typed)}</span>
            </span>
          </p>

          <div className={styles.linesWrap}>
            {phase === "thinking" ? <p className={styles.thinking}>…</p> : null}

          <ol className={styles.lines} data-show={phase === "results" || undefined}>
            {run.lines.map((l, i) => (
              <li
                key={`${l.kind}:${l.path}:${l.key}`}
                className={styles.line}
                data-on={(phase === "results" && i < shown) || undefined}
                style={{ "--w": l.score / max, "--kind": KIND_COLORS[l.kind] } as CSSProperties}
              >
                <span className={styles.rank}>{i + 1}</span>
                <span className={styles.main}>
                  <span className={styles.head}>
                    <span className={styles.kind}>{l.kind}</span>
                    <span className={styles.key}>{l.key}</span>
                  </span>
                  <span className={styles.path}>{l.path}</span>
                  <span className={styles.meter} aria-hidden="true">
                    <span />
                  </span>
                </span>
                <span className={styles.score}>{nf.format(l.score)}</span>
              </li>
            ))}
          </ol>
          </div>
        </div>

        <p className="sr-only" aria-live="polite">
          {picked && done ? strings.announce.replace("{n}", String(run.lines.length)).replace("{budget}", run.budgetText) : ""}
        </p>

        <div className={styles.foot} data-on={done || undefined}>
          <div className={styles.footRow}>
            <span className={styles.footLabel}>{strings.budgetLabel}</span>
            <span className={styles.footValue}>{run.budgetText}</span>
          </div>
          <div className={styles.budget} aria-hidden="true">
            <span style={{ width: `${run.usedRatio * 100}%` }} />
          </div>
        </div>
      </div>

      <figcaption className={styles.caption}>
        <span>{strings.caption}</span>
        <RunCommandButton cmd={`${strings.terminalVerb} ${run.query}`} label={strings.runInTerminal} className="btn btn-terminal" />
      </figcaption>
    </figure>
  );
}
