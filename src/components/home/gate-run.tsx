"use client";

import { useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/components/fx";
import styles from "./method.module.css";

type Props = {
  title: string;
  file: string;
  sequence: string[];
  running: string;
  passed: string;
  replay: string;
};

const STEP_MS = 520;

/** O gate como uma execução de CI: cada passo roda e fica verde, em ordem. */
export function GateRun({ title, file, sequence, running, passed, replay }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduced = usePrefersReducedMotion();
  const steps = sequence.slice(0, -1);
  const finale = sequence[sequence.length - 1];
  // `done` = quantos passos já passaram. O servidor renderiza tudo verde.
  const [done, setDone] = useState(steps.length);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (!inView || reduced) return;
    let i = 0;
    const start = window.requestAnimationFrame(() => setDone(0));
    const t = window.setInterval(() => {
      i += 1;
      setDone(i);
      if (i >= steps.length) window.clearInterval(t);
    }, STEP_MS);
    return () => {
      window.cancelAnimationFrame(start);
      window.clearInterval(t);
    };
  }, [inView, reduced, run, steps.length]);

  const allGreen = done >= steps.length;

  return (
    <div ref={ref} className="overflow-hidden rounded-panel border border-border bg-bg-2/80 font-mono text-small backdrop-blur-md">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h3 className="label-mono text-text-2">{title}</h3>
        <span className="truncate text-[0.75rem] text-text-3">$ ./{file}</span>
      </div>
      <ol className="space-y-2 px-4 py-4">
        {steps.map((s, i) => {
          const state = i < done ? "ok" : i === done ? "run" : "wait";
          return (
            <li key={s} className="grid grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-3">
              <span aria-hidden="true" className="grid place-items-center">
                {state === "ok" ? (
                  <span className="text-lime">✓</span>
                ) : state === "run" ? (
                  <span className={styles.spin} />
                ) : (
                  <span className="text-text-3">·</span>
                )}
              </span>
              <span className={state === "wait" ? "text-text-3" : "text-text"}>{s}</span>
              <span className={`text-[0.72rem] uppercase ${state === "ok" ? "text-lime" : "text-text-3"}`}>
                {state === "ok" ? passed : state === "run" ? running : ""}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-4">
        <p
          className={`font-display text-h2 font-bold tracking-tight transition-[color,text-shadow,opacity] duration-500 ${
            allGreen ? "text-lime text-glow" : "text-text-3 opacity-50"
          }`}
        >
          {allGreen ? finale : `${done}/${steps.length}`}
        </p>
        {reduced ? null : (
          <button
            type="button"
            onClick={() => setRun((r) => r + 1)}
            disabled={!allGreen}
            className="rounded-full border border-border-strong px-3 py-1.5 text-[0.75rem] text-text-2 transition-colors hover:border-lime hover:text-lime disabled:opacity-40"
          >
            ↻ {replay}
          </button>
        )}
      </div>
    </div>
  );
}
