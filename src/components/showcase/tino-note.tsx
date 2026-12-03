"use client";

import { isScrolling, onScrollState } from "@/lib/scroll-state";
import { videoFallbackToMp4 } from "@/lib/video-fallback";
import { useEffect, useId, useRef, useState } from "react";
import { useLowData, usePrefersReducedMotion } from "@/components/fx";
import type { LiveUi, TinoUi } from "@/content/showcase";
import { tinoLoop } from "@/content/showcase";
import { LiveLink } from "./live-link";
import styles from "./tino-note.module.css";

/**
 * Quem é o Tino: o mascote e assistente da Foco, em loop chegando ao hero da
 * landing (recorte da gravação), com atalhos para vê-lo no chat ou ao vivo.
 * O vídeo só recebe a fonte perto da tela; com movimento reduzido, fica o
 * quadro parado.
 */
export function TinoNote({
  ui,
  live,
  url,
  onSeeChat,
  onSeeLive,
}: {
  ui: TinoUi;
  live: LiveUi;
  url: string;
  onSeeChat: () => void;
  /** Ausente quando o modo ao vivo não está disponível (celular). */
  onSeeLive?: () => void;
}) {
  const uid = useId();
  const reduced = usePrefersReducedMotion();
  const figRef = useRef<HTMLElement>(null);
  const vidRef = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  // Montado só no cliente (ssr: false): a rede já é conhecida no primeiro render.
  const lowData = useLowData();
  const [paused, setPaused] = useState(lowData);
  /** Com pouca rede, o vídeo só baixa depois do primeiro "tocar". */
  const [fetchOk, setFetchOk] = useState(!lowData);
  const moving = !reduced && !paused;

  useEffect(() => {
    const el = figRef.current;
    if (!el || near) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setNear(true);
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  // Toca só em vista e sem movimento reduzido nem pausa do visitante.
  useEffect(() => {
    const v = vidRef.current;
    if (!v || !near) return;
    if (!moving) {
      v.pause();
      return;
    }
    // Em vista e com a página parada: enquanto ela rola, o vídeo segura o quadro.
    let seen = false;
    const sync = () => {
      if (seen && !isScrolling()) void v.play().catch(() => {});
      else v.pause();
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      sync();
    });
    io.observe(v);
    const off = onScrollState(sync);
    return () => {
      io.disconnect();
      off();
    };
  }, [near, moving]);

  return (
    <section className={styles.tino} aria-labelledby={`${uid}-t`}>
      <figure ref={figRef} className={styles.portrait}>
        <video
          ref={vidRef}
          className={styles.img}
          poster={tinoLoop.poster}
          width={tinoLoop.width}
          height={tinoLoop.height}
          muted
          loop
          playsInline
          preload="none"
          onError={videoFallbackToMp4}
          aria-label={ui.portrait}
        >
          {near && !reduced && fetchOk ? (
            <>
              <source src={tinoLoop.src} type='video/webm; codecs="vp9"' />
              <source src={tinoLoop.src.replace(/\.webm$/, ".mp4")} type="video/mp4" />
            </>
          ) : null}
        </video>
        {reduced ? null : (
          <button
            type="button"
            className={styles.toggle}
            aria-pressed={paused}
            aria-label={paused ? ui.play : ui.pause}
            title={paused ? ui.play : ui.pause}
            onClick={() => {
              setFetchOk(true);
              setPaused((p) => !p);
            }}
          >
            <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
              {paused ? (
                <path d="M3 1.5v9L10.5 6z" fill="currentColor" />
              ) : (
                <path d="M3 1.5h2v9H3zM7 1.5h2v9H7z" fill="currentColor" />
              )}
            </svg>
          </button>
        )}
      </figure>
      <div className={styles.text}>
        <p className={styles.kicker}>
          <span className={styles.kickerDot} aria-hidden="true" />
          {ui.kicker}
        </p>
        {/* Rótulo da região, não um título: a vitrine aparece sob títulos de níveis diferentes. */}
        <p id={`${uid}-t`} className={styles.title}>
          {ui.title}
        </p>
        <p className={styles.body}>{ui.body}</p>
        <ul className={styles.facts}>
          {ui.facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        {/* O Tino real (ao vivo) é a ação principal; o vídeo do chat, a secundária. */}
        <div className={styles.actions}>
          {onSeeLive ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={onSeeLive}>
              <span className={styles.liveDot} aria-hidden="true" />
              {ui.seeLive}
            </button>
          ) : null}
          <button type="button" className="btn btn-secondary btn-sm" onClick={onSeeChat}>
            {ui.seeChat}
          </button>
          {onSeeLive ? null : (
            <LiveLink url={url} ui={live} className="btn btn-secondary btn-sm" />
          )}
        </div>
      </div>
    </section>
  );
}
