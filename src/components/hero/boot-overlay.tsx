"use client";

import { useEffect, useState, type CSSProperties } from "react";
import type { HeroStrings } from "@/content/hero";
import { BOOT_DONE_EVENT } from "./boot-constants";
import styles from "./boot.module.css";

/** Tempo de digitação por caractere e teto por linha (o boot inteiro cabe em 2,2 s). */
const MS_PER_CHAR = 8;
const MAX_LINE_MS = 260;
const START_MS = 120;
const GAP_MS = 30;

function bootTiming(lines: HeroStrings["boot"]["lines"]) {
  let at = START_MS;
  const timing = lines.map((l) => {
    const text = `[${l.tag}] ${l.text}`;
    const dur = Math.min(MAX_LINE_MS, text.length * MS_PER_CHAR);
    const t = { delay: at, dur, chars: text.length };
    at += dur + GAP_MS;
    return t;
  });
  return { timing, at };
}

/**
 * Overlay do boot. Renderizado no servidor com display:none; só aparece se o
 * script do BootSequence injetou <style id="boot-on">. O script cuida do tempo
 * e de pular; aqui só desmontamos quando ele avisa (ou se nem tocou).
 */
export function BootOverlay({ strings }: { strings: HeroStrings["boot"] }) {
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!document.getElementById("boot-on")) {
      queueMicrotask(() => setGone(true));
      return;
    }
    const done = () => setGone(true);
    window.addEventListener(BOOT_DONE_EVENT, done, { once: true });
    return () => window.removeEventListener(BOOT_DONE_EVENT, done);
  }, []);

  if (gone) return null;

  const { timing, at } = bootTiming(strings.lines);

  return (
    <div data-boot-overlay="" className={styles.overlay} aria-hidden="true">
      <div className={styles.backdrop} />
      <div className={styles.grid} />
      <div className={styles.panel} data-boot-panel="">
        <p className={styles.head}>
          <span>
            <span className={styles.prompt}>marcelo@leal:~$</span> ./boot
          </span>
          <span className={styles.label}>{strings.label}</span>
        </p>
        <ol className={styles.lines}>
          {strings.lines.map((l, i) => (
            <li
              key={l.text}
              className={styles.line}
              style={
                {
                  "--delay": `${timing[i].delay}ms`,
                  "--dur": `${timing[i].dur}ms`,
                  "--chars": timing[i].chars,
                } as CSSProperties
              }
            >
              <span className={styles[`tag_${l.tag}`]}>[{l.tag}]</span> {l.text}
              {l.tag === "run" ? <span className={styles.dots} /> : null}
            </li>
          ))}
          <li className={`${styles.ready}`} style={{ "--delay": `${at + 60}ms` } as CSSProperties}>
            {strings.ready} <span className="caret" />
          </li>
        </ol>
        <div className={styles.bar} style={{ "--bar": `${at}ms` } as CSSProperties}>
          <span className={styles.barFill} />
        </div>
      </div>
      <p className={styles.skip}>{strings.skip}</p>
    </div>
  );
}
