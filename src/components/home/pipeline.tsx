"use client";

import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/components/fx";
import styles from "./method.module.css";

type Step = { number: string; title: string };

type Props = {
  steps: Step[];
  /** Conteúdo de cada passo, renderizado no servidor. */
  panels: ReactNode[];
  label: string;
  stepOf: string;
  pauseLabel: string;
  playLabel: string;
};

const INTERVAL = 5200;

/**
 * Pipeline do método: nós ligados por um trilho com pulsos. Avança sozinho
 * enquanto visível (até o primeiro clique); cada nó é uma aba.
 */
export function Pipeline({ steps, panels, label, stepOf, pauseLabel, playLabel }: Props) {
  const uid = useId();
  const ref = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const inView = useInView(ref, { amount: 0.4 });
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const n = steps.length;
  const playing = auto && inView && !reduced;

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setActive((a) => (a + 1) % n), INTERVAL);
    return () => window.clearTimeout(t);
  }, [playing, active, n]);

  function select(i: number) {
    setAuto(false);
    setActive(i);
  }

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    let next = -1;
    if (dir) next = (active + dir + n) % n;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = n - 1;
    if (next < 0) return;
    e.preventDefault();
    select(next);
    tabs.current[next]?.focus();
  }

  return (
    <div ref={ref}>
      <div className="relative">
        <div className={`${styles.track} hidden sm:block`} aria-hidden="true">
          <div className={styles.fill} style={{ transform: `scaleX(${n > 1 ? active / (n - 1) : 1})` }} />
          {reduced ? null : [0, 1, 2].map((i) => <span key={i} className={styles.pulse} style={{ ["--i" as string]: i }} />)}
        </div>
        <div role="tablist" aria-label={label} className="relative grid grid-cols-5 gap-1" onKeyDown={onKey}>
          {steps.map((s, i) => (
            <button
              key={s.number}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${uid}-tab-${i}`}
              aria-selected={i === active}
              aria-controls={`${uid}-panel-${i}`}
              tabIndex={i === active ? 0 : -1}
              data-done={i < active}
              onClick={() => select(i)}
              className={`${styles.tab} group flex flex-col items-center gap-3 rounded-card py-1 text-center focus-visible:outline-none`}
            >
              <span className={styles.node}>
                <span className={styles.ring} aria-hidden="true" />
                {s.number}
              </span>
              <span
                className={`hidden font-display text-small font-semibold sm:block ${i === active ? "text-text" : "text-text-3 group-hover:text-text-2"}`}
              >
                {s.title}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-4">
        <p className="whitespace-nowrap font-mono text-[0.75rem] text-text-3 tabular" aria-hidden="true">
          {stepOf.replace("{n}", String(active + 1)).replace("{total}", String(n))}
        </p>
        {reduced ? null : (
          <button
            type="button"
            onClick={() => setAuto((a) => !a)}
            className="btn btn-secondary btn-sm"
            aria-pressed={!auto}
          >
            <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="currentColor">
              {auto ? <path d="M4.5 3h2.2v10H4.5zM9.3 3h2.2v10H9.3z" /> : <path d="M5 3.2v9.6L12.6 8z" />}
            </svg>
            {auto ? pauseLabel : playLabel}
          </button>
        )}
      </div>

      <div className="mt-6">
        {panels.map((panel, i) => (
          <div
            key={steps[i].number}
            role="tabpanel"
            id={`${uid}-panel-${i}`}
            aria-labelledby={`${uid}-tab-${i}`}
            hidden={i !== active}
            tabIndex={0}
            className="focus-visible:outline-none"
          >
            <AnimatePresence mode="wait" initial={false}>
              {i === active ? (
                <motion.div
                  key={i}
                  initial={reduced ? false : { opacity: 0, y: 16, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                >
                  {panel}
                </motion.div>
              ) : (
                <div>{panel}</div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
}
