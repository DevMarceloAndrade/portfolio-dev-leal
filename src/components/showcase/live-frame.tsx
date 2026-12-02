"use client";

import { useEffect, useRef, useState } from "react";
import type { LiveUi } from "@/content/showcase";
import { LiveLink, type LiveStatus } from "./live-link";
import styles from "./live-frame.module.css";

/**
 * Largura mínima em que o site é desenhado: a mesma da gravação (1280x800),
 * para o hero manter as três etapas lado a lado e o Tino no mesmo canto.
 */
const BASE_W = 1280;
/** Altura lógica mínima: a da gravação; o Tino do canto e o chat cabem inteiros. */
const MIN_H = 800;
/** Checagem de rede antes do iframe: sem resposta até aqui, segue para o iframe mesmo assim. */
const PROBE_MS = 4000;
/** Sem resposta até aqui: avisa que está lento (a gravação segue tocando por baixo). */
const SLOW_MS = 6000;
/** Sem resposta até aqui: desiste e devolve a gravação. */
const FAIL_MS = 14000;

/**
 * Sandbox mínimo para a landing funcionar: scripts (3D do Tino, animações),
 * mesma origem do próprio site (cookies e armazenamento dele, isolados do
 * portfólio), o formulário do chat e links que abrem outra aba.
 */
const SANDBOX =
  "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox";

/**
 * A homologação dentro da moldura. Só é montado depois do clique em "Ver ao
 * vivo": o iframe nunca entra no carregamento da página.
 *
 * As instruções moram numa faixa fina no topo, fora da área do site: nada do
 * portfólio cobre a landing. Enquanto carrega, o iframe fica invisível e a
 * gravação segue tocando por baixo; se não responder, a moldura devolve a
 * gravação (onFail) em vez de mostrar um véu.
 *
 * Rolagem: até o visitante clicar no site, um escudo transparente o cobre e a
 * roda rola a página do portfólio. Depois do clique, o site recebe o ponteiro;
 * clicar fora da moldura, focar algo do lado de cá ou o botão "Soltar o site"
 * (Esc, com o foco do lado de cá) põem o escudo de volta. Tirar o ponteiro da
 * moldura também solta, em silêncio, mas só enquanto o foco não está dentro do
 * site. O foco nunca é empurrado para dentro do iframe (de outra origem, ele
 * engoliria o Esc). A faixa ensina uma regra só (clique fora ou o botão); a
 * tecla Esc aparece no botão apenas enquanto funciona.
 *
 * Leitor de tela: a região de status anuncia só mudanças de estado
 * (conectando, lento, pronto); engatar e soltar não viram anúncio, porque o
 * foco já vai para o botão que diz o que fazer.
 */
export function LiveFrame({
  url,
  title,
  ui,
  onBack,
  onStatus,
  onFail,
  tino = false,
}: {
  url: string;
  title: string;
  ui: LiveUi;
  onBack: () => void;
  onStatus: (s: LiveStatus) => void;
  onFail: () => void;
  /** Aberto por "Ver o Tino ao vivo": a pílula fica à vista, perto do Tino, e diz o que o clique faz. */
  tino?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const shieldRef = useRef<HTMLButtonElement>(null);
  const releaseRef = useRef<HTMLButtonElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [status, setStatus] = useState<LiveStatus>("loading");
  const [engaged, setEngaged] = useState(false);
  /** O foco está dentro do site (outra origem): o Esc fica com ele. */
  const [frameFocused, setFrameFocused] = useState(false);
  /** A rede respondeu (ou a checagem não concluiu a tempo): o iframe pode montar. */
  const [probed, setProbed] = useState(false);
  const waiting = status === "loading" || status === "slow";

  const onStatusRef = useRef(onStatus);
  const onFailRef = useRef(onFail);
  useEffect(() => {
    onStatusRef.current = onStatus;
    onFailRef.current = onFail;
  });

  useEffect(() => {
    onStatusRef.current(status);
    if (status === "failed") onFailRef.current();
  }, [status]);

  // Abriu: o foco vem para a faixa de estado (o botão que abriu sumiu).
  useEffect(() => {
    barRef.current?.focus({ preventScroll: true });
  }, []);

  // Pronto: quem estava na faixa (teclado, leitor de tela) passa ao escudo.
  useEffect(() => {
    if (status !== "ready") return;
    const a = document.activeElement;
    if (a === barRef.current || a === document.body)
      shieldRef.current?.focus({ preventScroll: true });
  }, [status]);

  // Antes do iframe, um pedido sem CORS: falha de rede (DNS, deploy fora) cai
  // direto na gravação em vez de pintar a página de erro como "ao vivo".
  useEffect(() => {
    const ctrl = new AbortController();
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      setProbed(true);
    };
    const t = setTimeout(go, PROBE_MS);
    fetch(url, { mode: "no-cors", cache: "no-store", signal: ctrl.signal })
      .then(go)
      .catch(() => {
        if (ctrl.signal.aborted || done) return;
        done = true;
        setStatus("failed");
      });
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [url]);

  useEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setBox((b) =>
        Math.abs(b.w - width) < 0.5 && Math.abs(b.h - height) < 0.5
          ? b
          : { w: width, h: height },
      );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Tempo de espera: aviso de lentidão e, depois, desistência (a moldura volta à gravação).
  useEffect(() => {
    if (!waiting) return;
    const slow = setTimeout(
      () => setStatus((s) => (s === "loading" ? "slow" : s)),
      SLOW_MS,
    );
    const fail = setTimeout(
      () => setStatus((s) => (s === "ready" ? s : "failed")),
      FAIL_MS,
    );
    return () => {
      clearTimeout(slow);
      clearTimeout(fail);
    };
  }, [waiting]);

  // Foco entrou no site por Tab (o iframe é o elemento ativo do lado de cá): engata.
  useEffect(() => {
    if (status !== "ready" || engaged) return;
    const onBlur = () => {
      requestAnimationFrame(() => {
        if (document.activeElement === frameRef.current) {
          setEngaged(true);
          setFrameFocused(true);
        }
      });
    };
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, [status, engaged]);

  // Engajado: ponteiro ou toque fora da moldura, foco fora dela ou Esc soltam o site.
  useEffect(() => {
    if (!engaged) return;
    const outside = (x: number, y: number) => {
      const r = wrapRef.current?.getBoundingClientRect();
      return !r || x < r.left || x > r.right || y < r.top || y > r.bottom;
    };
    const release = (refocus: boolean) => {
      setEngaged(false);
      setFrameFocused(false);
      if (refocus)
        requestAnimationFrame(() =>
          shieldRef.current?.focus({ preventScroll: true }),
        );
    };
    // Ponteiro saindo só solta enquanto o foco está do lado de cá: quem está
    // digitando no site (chat do Tino) costuma afastar o mouse, e o inert
    // arrancaria o foco do campo. Com o foco lá, solta o clique fora ou o botão.
    const onMove = (e: PointerEvent) => {
      if (document.activeElement === frameRef.current) return;
      if (outside(e.clientX, e.clientY)) release(false);
    };
    const onDown = (e: PointerEvent) => {
      if (outside(e.clientX, e.clientY)) release(false);
    };
    const onFocus = (e: FocusEvent) => {
      const t = e.target as Node | null;
      // Voltou para o lado de cá (Soltar, faixa): o Esc volta a valer.
      setFrameFocused(t === frameRef.current);
      if (t && !wrapRef.current?.contains(t)) release(false);
    };
    // Clique ou Tab dentro do site: a janela perde o foco para o iframe.
    const onBlur = () => {
      requestAnimationFrame(() => {
        if (document.activeElement === frameRef.current) setFrameFocused(true);
      });
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") release(true);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerdown", onDown);
    document.addEventListener("focusin", onFocus);
    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("focusin", onFocus);
      window.removeEventListener("keydown", onKey);
    };
  }, [engaged]);

  const engage = () => {
    setEngaged(true);
    // O foco fica do lado de cá, no "Soltar": Esc funciona e o próximo Tab entra no site.
    requestAnimationFrame(() =>
      releaseRef.current?.focus({ preventScroll: true }),
    );
  };

  const release = () => {
    setEngaged(false);
    setFrameFocused(false);
    requestAnimationFrame(() =>
      shieldRef.current?.focus({ preventScroll: true }),
    );
  };

  const scale =
    box.w > 0 && box.h > 0 ? Math.min(1, box.w / BASE_W, box.h / MIN_H) : 1;
  const frameStyle = box.w
    ? {
        width: box.w / scale,
        height: box.h / scale,
        transform: `scale(${scale})`,
      }
    : { width: "100%", height: "100%" };

  const announce = waiting
    ? status === "slow"
      ? ui.slow
      : ui.loading
    : ui.interact;
  const msg = waiting || !engaged ? announce : ui.release;

  return (
    <div
      ref={wrapRef}
      className={styles.live}
      data-status={status}
      data-engaged={engaged || undefined}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        ref={barRef}
        className={styles.bar}
        role="group"
        tabIndex={-1}
        aria-label={title}
      >
        {waiting ? (
          <span className={styles.spinner} aria-hidden="true" />
        ) : (
          <span className={styles.dot} aria-hidden="true" />
        )}
        {/* Instrução visível (fora da região viva) e, à parte, só os estados anunciados. */}
        <p className={styles.msg} aria-hidden={msg === announce || undefined}>
          {msg}
        </p>
        <span className="sr-only" role="status">
          {announce}
        </span>
        <span className={styles.barActions}>
          {engaged ? (
            <button
              ref={releaseRef}
              type="button"
              className={`btn btn-secondary btn-sm ${styles.barBtn}`}
              onClick={release}
              aria-keyshortcuts={frameFocused ? undefined : "Escape"}
            >
              {ui.releaseBtn}
              {/* Esc só é anunciado quando funciona: com o foco do lado de cá. */}
              {frameFocused ? null : (
                <kbd className={styles.kbd} aria-hidden="true">
                  Esc
                </kbd>
              )}
            </button>
          ) : null}
          <button
            type="button"
            className={`btn btn-ghost btn-sm ${styles.barBtn}`}
            onClick={onBack}
          >
            {ui.back}
          </button>
          <LiveLink
            url={url}
            ui={ui}
            className={`btn btn-secondary btn-sm ${styles.barBtn}`}
          />
        </span>
      </div>

      <div ref={viewRef} className={styles.view}>
        {probed && status !== "failed" ? (
          <iframe
            ref={frameRef}
            src={url}
            title={title}
            sandbox={SANDBOX}
            referrerPolicy="strict-origin-when-cross-origin"
            tabIndex={engaged ? 0 : -1}
            // Antes de engatar, o site fica fora da ordem de Tab (o tabIndex
            // sozinho não segura um documento de outra origem): escudo primeiro.
            inert={!engaged}
            className={styles.frame}
            style={frameStyle}
            onLoad={() => setStatus((s) => (s === "failed" ? s : "ready"))}
          />
        ) : null}

        {status === "ready" && !engaged ? (
          <button
            ref={shieldRef}
            type="button"
            className={styles.shield}
            data-tino={tino || undefined}
            onClick={engage}
            aria-label={`${ui.interactLabel}: ${title}`}
          >
            <span className={styles.pill} aria-hidden="true">
              <span className={styles.pillDot} />
              {tino ? ui.shieldHintTino : ui.shieldHint}
            </span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
