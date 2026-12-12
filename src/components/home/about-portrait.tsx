"use client";

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import type { HomeUiStrings } from "@/content/home-ui";
import { usePrefersReducedMotion } from "@/components/fx";
import { BOOT_DONE_EVENT } from "@/components/hero/boot-constants";
import styles from "./about.module.css";

type Strings = HomeUiStrings["about"];

/*
 * Retrato "da planta ao real" (folha 01 da prancha).
 *
 * Exploradas duas revelações: a varredura horizontal (esta) e uma diagonal no ângulo da grade
 * iso 2:1 do hero. Ficou a horizontal: lê na hora como scanner, a alça da régua acompanha a
 * linha ponto a ponto e as marcas da régua de níveis acendem na ordem em que a linha passa;
 * a diagonal cortava o rosto em cunha e desencontrava alça, linha e níveis.
 *
 * Duas imagens do mesmo tamanho, casadas pixel a pixel (scripts/about/build-portrait.mjs):
 * a foto embaixo, sempre inteira, e a planta técnica por cima, recortada por máscara CSS.
 * As duas vêm recortadas no contorno da pessoa (alfa): fora dela não há cenário, só a folha
 * (grade de 0,25 unidade, eixo e linhas de construção dos níveis, no CSS do .box).
 * O estado de repouso é a máscara vazia: a foto real, intacta (é também o HTML do servidor,
 * então sem JS e com movimento reduzido a foto vem direto). Nada filtra a foto.
 *
 * - Carga: a foto é lazy nativa; a planta nem está no HTML. Ela é pedida em baixa prioridade
 *   quando a página termina de carregar e o navegador fica ocioso (ou antes, quando o visitante
 *   chama a planta: botão, alça, lente), fora do caminho do LCP do hero.
 * - Varredura: com a planta pronta e a folha ainda não vista, a planta cobre o retrato
 *   ("armada", com os dois botões neutros e o carimbo em "pronto"). Quando a folha está quase
 *   inteira na tela (≥ 85% da parte que cabe abaixo do header), ou a rolagem para com ela pela
 *   metade, e o boot já saiu, uma linha desce revelando a foto. Uma foto já vista nunca vira
 *   planta sozinha. Link direto para a seção sempre varre (a folha é o destino).
 * - Alça: a linha também é um slider vertical na régua da esquerda (arrastar, setas, Home/End).
 *   Ao soltar, a linha fica onde foi solta; só assenta numa ponta se soltar perto dela (25% no
 *   toque, que mira menos, e 15% no mouse).
 * - Botões Planta / Foto: levam a linha ao topo ou ao pé (animado; instantâneo com movimento
 *   reduzido).
 * - Lente: com mouse e a foto inteira, um quadrado sob o cursor mostra a planta por baixo. A
 *   etiqueta das coordenadas troca de lado na metade direita, para não sair da folha.
 * - Repouso: quando a folha sai da tela, uma posição escolhida (planta, meio) volta à foto.
 *
 * Por quadro só se escrevem variáveis CSS e atributos (sem render do React), e tudo o que se
 * move anda por transform (CLS zero). O laço só roda durante uma animação e pausa fora da tela.
 */

const AUTO_MS = 2600;
const AUTO_DELAY = 280;
/** Parte da folha (a que cabe abaixo do header) que precisa estar à vista para a varredura. */
const START_AT = 0.85;
/** Acima disto (fora do boot), a folha conta como vista com a foto: a planta não arma mais. */
const ARM_MAX = 0.2;
/** Rolagem parada há SETTLE_MS com pelo menos isto da folha à vista: a varredura começa. */
const SETTLE_AT = 0.35;
const SETTLE_MS = 650;
/** Distância (fração da altura) em que a cota viva esmaece o rótulo fixo de um nível. */
const NEAR = 0.045;
const LENS = 0.36; // lado da lente, em fração da largura (about.module.css: .lens)

const WIDTHS = [480, 800, 1120] as const;
const srcSet = (name: string, ext: string) => WIDTHS.map((w) => `/about/${name}-${w}.${ext} ${w}w`).join(", ");
/** Largura do retrato na página (about.module.css: coluna da folha menos réguas e respiros,
 *  9,75 rem). De 640 a 1023 a folha sai da altura da tela, (100svh − 27 rem) × 0,8 + 50 px, com
 *  piso de 26 rem: o retrato é isso menos 9,75 rem (aqui em vh, que o sizes entende).
 *  De 1024 para cima a folha também tem teto pela altura (max-height 860: --sheet-w,
 *  (100svh − header − 3,25 rem) × 0,8 + 3 rem), que dá 80vh − 13,15 rem de retrato. Pela
 *  largura: de 1280 para cima o container fecha a folha em ~27 rem de retrato; de 1024 a 1279 a
 *  folha é meia coluna, 50vw − 13,375 rem. Medido no next start: 1024×768 → 300 px, 1280×720 →
 *  364, 1366×768 → 403, 1440×900 → 430 (o sizes erra por menos de 2 px). */
const SIZES =
  "(min-width: 1280px) min(27rem, calc(80vh - 13.15rem)), (min-width: 1024px) min(calc(50vw - 13.375rem), calc(80vh - 13.15rem)), (min-width: 640px) min(calc(100vw - 15rem), max(16.25rem, calc(80vh - 31.35rem + 50px)), 32rem), calc(100vw - 7.5rem)";

/** Suave nas duas pontas, mais rápida no meio: a linha "pega" e "pousa". */
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) * (-2 * t + 2) * (-2 * t + 2)) / 2);

function Picture({ name, alt, className, imgRef, lazy }: { name: string; alt: string; className: string; imgRef?: Ref<HTMLImageElement>; lazy: boolean }) {
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={srcSet(name, "avif")} sizes={SIZES} />
      <source type="image/webp" srcSet={srcSet(name, "webp")} sizes={SIZES} />
      {/* AVIF/WebP pré-gerados (scripts/about/build-portrait.mjs): as duas camadas casadas pixel a pixel */}
      <img
        ref={imgRef}
        src={`/about/${name}-800.webp`}
        alt={alt}
        width={1120}
        height={1400}
        loading={lazy ? "lazy" : "eager"}
        fetchPriority={lazy ? undefined : "low"}
        decoding="async"
        draggable={false}
      />
    </picture>
  );
}

/** "armed": a planta cobre o retrato à espera da varredura (não é uma escolha do visitante). */
type Mode = "plan" | "photo" | "between" | "armed";

/** Altura do header fixo (--header-h), em px: o que fica por baixo dele não está à vista. */
function headerPx() {
  const root = getComputedStyle(document.documentElement);
  const h = parseFloat(root.getPropertyValue("--header-h"));
  return Number.isFinite(h) ? h * (parseFloat(root.fontSize) || 16) : 0;
}

/** Quanto da folha está à vista (0–1), medido contra a parte da janela abaixo do header. */
function shown(el: Element, hb: number) {
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight;
  const avail = Math.max(1, Math.min(r.height, vh - hb));
  return Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, hb)) / avail;
}

const booting = () => document.getElementById("boot-on") !== null;

export function AboutPortrait({ strings: s, alt, planNote }: { strings: Strings; alt: string; planNote: string }) {
  const reduced = usePrefersReducedMotion();
  const keysId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const levelRefs = useRef<(HTMLLIElement | null)[]>([]);
  const lensTagRef = useRef<HTMLSpanElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);

  const p = useRef(1);
  const anim = useRef<{ from: number; to: number; t0: number; ms: number; delay: number; pausedAt?: number; auto?: boolean } | null>(null);
  const raf = useRef(0);
  const loop = useRef<() => void>(() => {});
  const visible = useRef(false);
  const dragging = useRef(false);
  /** Planta armada, antes da varredura: nenhum botão pressionado, carimbo em "pronto". */
  const pre = useRef(false);
  const [mode, setMode] = useState<Mode>("photo");

  /* ---------------- a planta, sob demanda ---------------- */

  const [planOn, setPlanOn] = useState(false);
  const plan = useRef<{ ready: Promise<void>; resolve: () => void; loaded: boolean } | null>(null);
  /** Pede a planta (monta a camada) e devolve quando ela está decodificada. */
  const ensurePlan = useCallback(() => {
    if (!plan.current) {
      let resolve: () => void = () => {};
      const ready = new Promise<void>((r) => (resolve = r));
      plan.current = { ready, resolve, loaded: false };
      setPlanOn(true);
    }
    return plan.current.ready;
  }, []);
  const planImg = useCallback((img: HTMLImageElement | null) => {
    if (!img) return;
    const done = () => {
      const st = plan.current;
      if (!st || st.loaded) return;
      st.loaded = true;
      st.resolve();
    };
    const decode = () => void img.decode().catch(() => undefined).then(done);
    if (img.complete && img.naturalWidth > 0) decode();
    else {
      img.addEventListener("load", decode, { once: true });
      img.addEventListener("error", done, { once: true });
    }
  }, []);

  /** Escreve o estado `v` no DOM: máscara, linha, alça, níveis e carimbo. */
  const apply = useCallback(
    (v: number) => {
      p.current = v;
      const root = rootRef.current;
      if (!root) return;
      const pct = Math.round(v * 100);
      // armada até a linha começar a andar (inclui a pausa curta antes da varredura automática)
      const armed = v <= 0.001 && (pre.current || anim.current?.auto === true);
      const between = v > 0.001 && v < 0.999;
      root.style.setProperty("--p", String(v));
      root.toggleAttribute("data-scan", between);
      // "varrendo" só enquanto a linha anda; parada no meio é uma posição escolhida
      root.toggleAttribute("data-anim", between && anim.current !== null);
      levelRefs.current.forEach((el, i) => {
        if (!el) return;
        const y = s.levels[i]!.y;
        const lit = v >= y;
        if (el.hasAttribute("data-lit") !== lit) el.toggleAttribute("data-lit", lit);
        // a cota viva perto de um nível: o rótulo fixo esmaece para os dois não se embolarem
        const near = between && Math.abs(v - y) < NEAR;
        if (el.hasAttribute("data-near") !== near) el.toggleAttribute("data-near", near);
      });
      const h = handleRef.current;
      if (h) {
        h.setAttribute("aria-valuenow", String(100 - pct));
        h.setAttribute("aria-valuetext", s.scanValue.replace("{n}", String(100 - pct)));
      }
      // a cota da linha (5.00 no topo, 0.00 no pé): a régua e o carimbo mostram o mesmo número
      const cota = (5 * (1 - v)).toFixed(2);
      const cur = cursorRef.current;
      if (cur) cur.textContent = cota;
      const st = statusRef.current;
      if (st)
        st.textContent = !between
          ? v <= 0.001
            ? armed
              ? s.status.ready
              : s.status.plan
            : s.status.photo
          : anim.current
            ? s.status.scanning.replace("{n}", cota)
            : s.status.manual.replace("{n}", String(100 - pct).padStart(2, "0"));
      const m: Mode = v <= 0.001 ? (armed ? "armed" : "plan") : v >= 0.999 ? "photo" : "between";
      setMode((old) => (old === m ? old : m));
    },
    [s],
  );

  const tick = useCallback(() => {
    raf.current = 0;
    const a = anim.current;
    if (!a) return;
    if (a.pausedAt !== undefined) return;
    // a varredura automática para fora da tela (retoma no observer, que pode chegar depois do
    // primeiro quadro numa rolagem instantânea); a pedida pelo visitante não para
    if (a.auto && !visible.current) {
      a.pausedAt = performance.now();
      return;
    }
    const now = performance.now();
    const t = Math.min(1, Math.max(0, (now - a.t0 - a.delay) / a.ms));
    if (t >= 1) anim.current = null;
    apply(a.from + (a.to - a.from) * ease(t));
    if (t < 1) raf.current = requestAnimationFrame(() => loop.current());
  }, [apply]);

  useEffect(() => {
    loop.current = tick;
  }, [tick]);

  const run = useCallback(
    (to: number, ms: number, delay = 0, auto = false) => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      if (reduced || ms <= 0) {
        anim.current = null;
        apply(to);
        return;
      }
      anim.current = { from: p.current, to, t0: performance.now(), ms, delay, auto };
      raf.current = requestAnimationFrame(tick);
    },
    [apply, reduced, tick],
  );

  /** Varredura automática: uma vez, quando a folha entra na tela; pausa fora dela. O estado fica
   *  em refs: o efeito pode rodar de novo (movimento reduzido lido após a hidratação) sem perder
   *  uma planta já armada.
   *
   *  A decisão não depende da ordem entre rolagem e observers:
   *  - a planta é pedida em baixa prioridade quando a página termina de carregar e o navegador
   *    fica ocioso (fora do caminho do LCP), sem esperar a primeira rolagem;
   *  - pronta, ela arma (cobre o retrato) se a folha ainda não foi vista com a foto; nunca troca
   *    uma foto já vista pela planta;
   *  - link direto para a seção (#quem-sou, #about) é o caso fixo: a folha é o destino, então
   *    sempre arma e varre;
   *  - sob o véu do ./boot nada pinta: a planta só cobre o retrato quando o boot sai.
   *  A linha desce quando a folha está quase inteira à vista, ou, se a rolagem parar com a folha
   *  pela metade, depois de um instante parada. */
  const auto = useRef({ init: false, hash: false, seen: false, armed: false, painted: false, done: false });
  useEffect(() => {
    const box = boxRef.current;
    const root = rootRef.current;
    if (!box || !root) return;
    const st = auto.current;
    if (!st.init) {
      st.init = true;
      const id = root.closest("section")?.id;
      let h = "";
      try {
        h = decodeURIComponent(location.hash.slice(1));
      } catch {
        h = location.hash.slice(1);
      }
      st.hash = !!id && h === id;
    }
    if (reduced || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // com movimento reduzido nunca há varredura sozinha; uma planta armada volta à foto
      if (st.painted && !st.done) {
        pre.current = false;
        apply(1);
      }
      st.done = true;
    }
    const hb = headerPx();
    let alive = true;
    let frame = 0;
    let settleTimer = 0;
    let idle = 0;
    let idleIsTimer = false;
    let loadWait = false;

    const detach = () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener(BOOT_DONE_EVENT, onBoot);
      window.removeEventListener("load", schedule);
      clearTimeout(settleTimer);
      cancelAnimationFrame(frame);
      frame = 0;
    };

    /** A folha apareceu com a foto (fora do boot e sem planta pintada): não arma mais. */
    const markSeen = () => {
      if (st.seen || st.painted || st.hash || booting()) return;
      if (shown(box, hb) > ARM_MAX) st.seen = true;
    };

    const tryStart = (settled = false) => {
      if (!st.painted || st.done || booting() || document.hidden) return;
      const v = shown(box, hb);
      if (v < START_AT && !(settled && v >= SETTLE_AT)) return;
      st.done = true;
      pre.current = false;
      run(1, AUTO_MS, AUTO_DELAY, true);
      detach();
    };

    const paint = () => {
      if (!st.armed || st.painted || st.done || booting()) return;
      st.painted = true;
      pre.current = true;
      // à vista (link direto, sem boot): a planta sobe num esmaecer curto, não num corte
      if (shown(box, hb) > 0) {
        root.setAttribute("data-arming", "");
        window.setTimeout(() => root.removeAttribute("data-arming"), 400);
      }
      apply(0);
      tryStart();
      clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => tryStart(true), SETTLE_MS);
    };

    const onPlanReady = () => {
      if (!alive || st.done || st.armed) return;
      markSeen();
      // o visitante já mexeu (alça, botões) ou a foto já foi vista: fica a foto
      if (st.seen || p.current < 0.999 || dragging.current || anim.current) {
        st.done = true;
        detach();
        return;
      }
      st.armed = true;
      paint();
    };

    function onBoot() {
      paint();
      tryStart();
    }

    function onScroll() {
      if (st.done) return detach();
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!st.armed) markSeen();
        tryStart();
      });
      clearTimeout(settleTimer);
      if (st.painted) settleTimer = window.setTimeout(() => tryStart(true), SETTLE_MS);
    }

    function schedule() {
      if (!alive || st.done || plan.current) return;
      const go = () => {
        idle = 0;
        if (alive && !st.done) void ensurePlan().then(onPlanReady);
      };
      if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(go, { timeout: 2000 });
      else {
        idleIsTimer = true;
        idle = window.setTimeout(go, 400);
      }
    }

    // Na tela: confere o disparo; fora dela, o laço pausa (e retoma onde parou) e uma posição
    // escolhida volta à foto.
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e) return;
        visible.current = e.isIntersecting;
        const a = anim.current;
        if (!visible.current && a?.auto && a.pausedAt === undefined) {
          a.pausedAt = performance.now();
          cancelAnimationFrame(raf.current);
          raf.current = 0;
        } else if (visible.current && a && a.pausedAt !== undefined && !document.hidden) {
          a.t0 += performance.now() - a.pausedAt;
          a.pausedAt = undefined;
          raf.current = requestAnimationFrame(() => loop.current());
        }
        if (!visible.current && (st.done || !st.painted) && !a && !dragging.current && p.current < 0.999) {
          rootRef.current?.removeAttribute("data-lens");
          apply(1);
        }
        if (!st.armed) markSeen();
        tryStart();
      },
      { threshold: [0, 0.1, 0.2, 0.25, 0.5, 0.75, 0.85, 1] },
    );

    if (!st.done) {
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener(BOOT_DONE_EVENT, onBoot);
      if (plan.current) {
        // efeito de novo: a planta já foi pedida (ou já está armada)
        if (st.armed) paint();
        else void plan.current.ready.then(onPlanReady);
      } else if (st.hash) void ensurePlan().then(onPlanReady);
      else if (document.readyState === "complete") schedule();
      else {
        loadWait = true;
        window.addEventListener("load", schedule, { once: true });
      }
    }
    seen.observe(box);
    return () => {
      alive = false;
      detach();
      if (loadWait) window.removeEventListener("load", schedule);
      if (idle) {
        if (idleIsTimer) clearTimeout(idle);
        else window.cancelIdleCallback(idle);
      }
      seen.disconnect();
    };
  }, [apply, ensurePlan, reduced, run]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // Aba escondida: a varredura congela e, na volta, continua de onde estava (sem pular ao fim).
  useEffect(() => {
    const onVis = () => {
      const a = anim.current;
      if (!a) return;
      if (document.hidden && a.pausedAt === undefined) {
        a.pausedAt = performance.now();
        cancelAnimationFrame(raf.current);
        raf.current = 0;
      } else if (!document.hidden && a.pausedAt !== undefined && visible.current) {
        a.t0 += performance.now() - a.pausedAt;
        a.pausedAt = undefined;
        raf.current = requestAnimationFrame(() => loop.current());
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  /* ---------------- alça (slider vertical) ---------------- */

  const fromPointer = (clientY: number) => {
    const box = boxRef.current;
    if (!box) return p.current;
    const r = box.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientY - r.top) / r.height));
  };

  const stopAuto = () => {
    rootRef.current?.setAttribute("data-touched", "");
    auto.current.done = true;
    pre.current = false;
    anim.current = null;
    cancelAnimationFrame(raf.current);
    raf.current = 0;
  };

  const onHandleDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    void ensurePlan();
    dragging.current = true;
    stopAuto();
    rootRef.current?.setAttribute("data-drag", "");
    apply(fromPointer(e.clientY));
  };
  const onHandleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    apply(fromPointer(e.clientY));
  };
  const onHandleUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    rootRef.current?.removeAttribute("data-drag");
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    // Perto de uma ponta, assenta nela; no meio, a posição escolhida fica (o carimbo mostra a
    // parte em planta). O toque, que mira menos, pega a ponta de mais longe que o mouse.
    const edge = e.pointerType === "mouse" ? 0.15 : 0.25;
    if (p.current >= 1 - edge) run(1, 260 * (1 - p.current) + 120);
    else if (p.current <= edge) run(0, 260 * p.current + 120);
  };

  const onHandleKey = (e: KeyboardEvent<HTMLDivElement>) => {
    // o valor do slider é a parte em planta: subir a linha (↑) aumenta a planta
    const step: Record<string, number> = { ArrowUp: -0.05, ArrowRight: -0.05, ArrowDown: 0.05, ArrowLeft: 0.05, PageUp: -0.25, PageDown: 0.25 };
    let to: number | null = null;
    if (e.key in step) to = Math.min(1, Math.max(0, Math.round((p.current + step[e.key]!) * 20) / 20));
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = 1;
    if (to === null) return;
    e.preventDefault();
    stopAuto();
    const target = to;
    void ensurePlan().then(() => run(target, 140));
  };

  /* ---------------- lente ---------------- */

  const onBoxEnter = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") void ensurePlan();
  };
  const onBoxMove = (e: PointerEvent<HTMLDivElement>) => {
    const root = rootRef.current;
    const box = boxRef.current;
    if (!root || !box) return;
    if (e.pointerType !== "mouse" || p.current < 0.999 || dragging.current || !plan.current?.loaded) {
      root.removeAttribute("data-lens");
      return;
    }
    const r = box.getBoundingClientRect();
    const side = r.width * LENS;
    const x = Math.min(r.width - side / 2, Math.max(side / 2, e.clientX - r.left));
    const y = Math.min(r.height - side / 2, Math.max(side / 2, e.clientY - r.top));
    root.style.setProperty("--lx", `${(x - side / 2).toFixed(1)}px`);
    root.style.setProperty("--ly", `${(y - side / 2).toFixed(1)}px`);
    root.style.setProperty("--ls", `${side.toFixed(1)}px`);
    if (!root.hasAttribute("data-lens")) root.setAttribute("data-touched", "");
    root.setAttribute("data-lens", "");
    const tag = lensTagRef.current;
    if (tag) {
      tag.textContent = `${s.lens} · x ${(x / r.width).toFixed(2)} y ${(y / r.height).toFixed(2)}`;
      // na metade direita a etiqueta encosta no canto direito da lente (cresce para dentro da folha)
      tag.toggleAttribute("data-end", x > r.width / 2);
    }
  };
  const onBoxLeave = () => rootRef.current?.removeAttribute("data-lens");

  const toPlan = () => {
    stopAuto();
    void ensurePlan().then(() => run(0, 1500 * p.current + 200));
  };
  const toPhoto = () => {
    stopAuto();
    run(1, AUTO_MS * (1 - p.current) * 0.75 + 200);
  };

  return (
    <div ref={rootRef} className={styles.sheet} data-state={mode} data-planon={planOn || undefined} style={{ "--p": 1 } as CSSProperties}>
      {/* marcas de registro nos quatro cantos da folha */}
      {(["tl", "tr", "bl", "br"] as const).map((k) => (
        <span key={k} className={styles.reg} data-at={k} aria-hidden="true" />
      ))}

      {/* cota da largura, acima do retrato */}
      <div className={styles.cota} aria-hidden="true">
        <span className={styles.cotaText}>{s.width}</span>
      </div>

      {/* a figura vem antes da alça no DOM: o leitor de tela ouve o retrato antes do controle
          (a posição na folha é do grid-area) */}
      <figure className={styles.figure}>
        <div ref={boxRef} className={styles.box} onPointerEnter={onBoxEnter} onPointerMove={onBoxMove} onPointerLeave={onBoxLeave}>
          {/* o fundo é a própria folha (grade no .box): por baixo da pessoa recortada, o eixo
              da cabeça e as linhas de construção dos níveis da régua, que ela encobre */}
          <div className={styles.guides} aria-hidden="true">
            <span className={styles.axis} />
            {s.levels.map((l) => (
              <span key={l.label} className={styles.guide} style={{ "--y": l.y } as CSSProperties} />
            ))}
          </div>
          <Picture name="retrato" alt={alt} className={styles.photo} lazy />
          {planOn ? <Picture name="retrato-planta" alt="" className={styles.plan} imgRef={planImg} lazy={false} /> : null}
          {/* o brilho da varredura (ciano atrás da linha, a foto revelando; lima à frente, a planta
              acendendo) cai só sobre a pessoa: a camada tem a máscara do recorte. A linha, não:
              ela atravessa a folha inteira, casada com a alça da régua. */}
          <div className={styles.glow} aria-hidden="true">
            <span className={styles.glowBand} />
          </div>
          <div className={styles.scan} aria-hidden="true">
            <span className={styles.scanLine} />
          </div>
          <div className={styles.lens} aria-hidden="true">
            <span ref={lensTagRef} className={styles.lensTag} />
          </div>
        </div>
        <figcaption className="sr-only">
          {planNote}
        </figcaption>
      </figure>

      {/* régua da esquerda: traços a cada 1/20, maiores a cada 1/4; a alça corre nela */}
      <div className={styles.rulerCol}>
        <div className={styles.ruler} aria-hidden="true" />
        <div
          ref={handleRef}
          role="slider"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label={s.scanLabel}
          aria-describedby={keysId}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
          aria-valuetext={s.scanValue.replace("{n}", "0")}
          className={styles.handle}
          onPointerDown={onHandleDown}
          onPointerMove={onHandleMove}
          onPointerUp={onHandleUp}
          onPointerCancel={onHandleUp}
          onKeyDown={onHandleKey}
          onFocus={() => void ensurePlan()}
        >
          <span className={styles.handleGrip} aria-hidden="true" />
        </div>
        <span id={keysId} className="sr-only">
          {s.scanHint}
        </span>
      </div>

      {/* régua de níveis à direita: cota da altura (5.00 no topo, 0.00 no pé) e as marcas
          que acendem quando a linha passa */}
      <div className={styles.levelsCol} aria-hidden="true">
        <ol className={styles.levels}>
          {s.levels.map((l, i) => (
            <li
              key={l.label}
              ref={(el) => {
                levelRefs.current[i] = el;
              }}
              className={styles.level}
              data-lit=""
              style={{ "--y": l.y } as CSSProperties}
            >
              <span className={styles.levelNum}>{(5 * (1 - l.y)).toFixed(2)}</span>
              <span className={styles.levelName}>{l.label}</span>
            </li>
          ))}
        </ol>
        {/* a cota viva: a altura da linha, que desce pela régua durante a varredura */}
        <span className={styles.cursor}>
          <span ref={cursorRef}>0.00</span>
        </span>
      </div>

      {/* carimbo da folha: identificação, estado e os dois modos */}
      <div className={styles.stamp}>
        <span className={styles.stampCell} aria-hidden="true">
          {s.sheet[0]}
        </span>
        <span className={`${styles.stampCell} ${styles.stampName}`} aria-hidden="true">
          {s.sheet[1]}
        </span>
        <span className={`${styles.stampCell} ${styles.stampStatus}`} aria-hidden="true">
          <span className={styles.statusDot} />
          <span ref={statusRef}>{s.status.photo}</span>
        </span>
        <div role="group" aria-label={s.modeGroup} className={styles.modes}>
          <button type="button" className={styles.mode} aria-pressed={mode === "plan"} onClick={toPlan}>
            {s.plan}
          </button>
          <button type="button" className={styles.mode} aria-pressed={mode === "photo"} onClick={toPhoto}>
            {s.photo}
          </button>
        </div>
      </div>

      {/* dica visível, depois da varredura e até a primeira interação (o leitor de tela tem a
          descrição da alça) */}
      <p className={styles.hint} aria-hidden="true">
        <span data-for="pointer" data-len="long">
          {s.hint.pointer}
        </span>
        <span data-for="touch" data-len="long">
          {s.hint.touch}
        </span>
        <span data-for="pointer" data-len="short">
          {s.hint.pointerShort}
        </span>
        <span data-for="touch" data-len="short">
          {s.hint.touchShort}
        </span>
      </p>
    </div>
  );
}
