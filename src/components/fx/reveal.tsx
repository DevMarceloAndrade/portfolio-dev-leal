"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode, type RefObject } from "react";

export type RevealVariant =
  | "up"
  | "down"
  | "left"
  | "right"
  | "scale"
  | "blur"
  | "clip"
  | "skew";

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

/*
 * Entrada ao rolar, sem o motion: IntersectionObserver + Element.animate (WAAPI, no
 * compositor), só `opacity` e `transform`. Mesmo desenho e mesmas curvas de antes.
 *
 * Desempenho na rolagem: cada bloco animado vira uma camada que precisa ser rasterizada
 * inteira no quadro em que entra. Por isso:
 * - blocos mais altos que ~1,2 tela não animam (aparecem prontos, ainda fora da vista:
 *   o gatilho tem 25% de margem abaixo da tela), e só os filhos com stagger entram;
 * - nada de will-change nem estilo residual: quando a animação acaba, o elemento volta
 *   ao estilo natural e a camada é liberada.
 */
const HIDDEN: Record<RevealVariant, string> = {
  up: "translateY(40px)",
  down: "translateY(-32px)",
  left: "translateX(-56px)",
  right: "translateX(56px)",
  scale: "scale(0.92)",
  // Era opacity + blur(6px) + y: o blur repintava o bloco a cada quadro. Fica o fade curto com subida.
  blur: "translateY(10px)",
  // Cortina: o conteúdo volta de +100% enquanto o invólucro entra de -100% (ver Reveal).
  clip: "translateX(100%)",
  skew: "translateY(48px) skewY(4deg)",
};
const SHOWN: Record<RevealVariant, string> = {
  up: "translateY(0px)",
  down: "translateY(0px)",
  left: "translateX(0px)",
  right: "translateX(0px)",
  scale: "scale(1)",
  blur: "translateY(0px)",
  clip: "translateX(0%)",
  skew: "translateY(0px) skewY(0deg)",
};

const REDUCED = "(prefers-reduced-motion: reduce)";

type Tag = "div" | "section" | "li" | "ul" | "ol" | "dl" | "p" | "span" | "header" | "article" | "figure";

export interface RevealProps {
  children: ReactNode;
  /** Tipo de entrada. Varie entre seções. */
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  className?: string;
  as?: Tag;
  /**
   * Fração visível para disparar (0–1). Baixa por padrão: em blocos altos
   * (vitrine, demo do Mapa, gate do Método) 15% eram centenas de px em branco
   * antes de a entrada começar.
   */
  amount?: number;
  /** Se definido, os `<RevealItem>` de dentro entram em sequência (segundos entre eles). */
  stagger?: number;
  id?: string;
}

function hiddenStyle(variant: RevealVariant): CSSProperties {
  return { opacity: 0, transform: HIDDEN[variant] };
}

/** Volta ao estilo natural (sem opacity/transform inline): nenhuma camada fica presa. */
function settle(el: HTMLElement) {
  el.style.removeProperty("opacity");
  el.style.removeProperty("transform");
}

function play(el: HTMLElement, variant: RevealVariant, ms: number, delayMs: number, withOpacity = true) {
  const from: Keyframe = { transform: HIDDEN[variant] };
  const to: Keyframe = { transform: SHOWN[variant] };
  if (withOpacity) {
    from.opacity = 0;
    to.opacity = 1;
  }
  el.animate([from, to], { duration: ms, delay: delayMs, easing: EASE, fill: "backwards" });
  settle(el);
}

/* Um listener de rolagem só, em rAF, para todos os Reveal pendentes. */
const pendingReveals = new Map<HTMLElement, (h: number) => void>();
let passRaf = 0;
function checkPassed() {
  passRaf = 0;
  const line = window.innerHeight * 0.9;
  // Duas fases: todas as leituras antes de qualquer entrada. Um fire() escreve estilo
  // (settle/animate) e a leitura seguinte forçaria um layout síncrono por bloco.
  const hits: [(h: number) => void, number][] = [];
  for (const [el, fire] of pendingReveals) {
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.top < line) hits.push([fire, r.height]);
  }
  for (const [fire, h] of hits) fire(h);
}
function onPassScroll() {
  if (!passRaf && pendingReveals.size) passRaf = requestAnimationFrame(checkPassed);
}
function watchPassed(el: HTMLElement, fire: (h: number) => void): () => void {
  if (!pendingReveals.size) window.addEventListener("scroll", onPassScroll, { passive: true });
  pendingReveals.set(el, fire);
  return () => {
    pendingReveals.delete(el);
    if (!pendingReveals.size) window.removeEventListener("scroll", onPassScroll);
  };
}

/**
 * Observa `target` uma vez; chama `run` quando ele chega perto da tela, com a altura do
 * bloco e a da janela já medidas pelo observer (ou pela leitura em lote do rAF): o `run`
 * não lê layout, porque vários Reveal entram na mesma tarefa e cada leitura depois da
 * escrita do anterior forçava um layout síncrono da seção inteira.
 */
function useEnter(
  target: RefObject<HTMLElement | null>,
  amount: number,
  run: (el: HTMLElement, reduced: boolean, h: number, vh: number) => void,
) {
  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  });
  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const reduced = window.matchMedia(REDUCED).matches;
    if (reduced || typeof IntersectionObserver === "undefined") {
      runRef.current(el, true, 0, 1);
      return;
    }
    let done = false;
    const fire = (h: number, vh = window.innerHeight) => {
      if (done) return;
      done = true;
      io.disconnect();
      off();
      runRef.current(el, false, h, vh);
    };
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        // rootBounds inclui a margem de 25%: a janela vem de innerHeight (não força layout).
        if (hit) fire(hit.boundingClientRect.height);
      },
      {
        threshold: amount,
        rootMargin: "0px 0px 25% 0px",
      },
    );
    io.observe(el);
    // Rede de segurança: numa rolagem rápida (ou num salto de âncora) o observer pode
    // não ver o bloco cruzar a faixa; qualquer bloco que já passou da linha de gatilho
    // entra, inclusive os que ficaram acima da tela.
    const off = watchPassed(el, (h) => fire(h));
    return () => {
      io.disconnect();
      off();
    };
  }, [target, amount]);
}

/**
 * Entrada animada ao rolar. Com movimento reduzido, mostra o estado final.
 * O HTML do servidor sai no estado inicial (o CSS global o mostra com movimento
 * reduzido ou sem JS); por isso use em blocos abaixo da dobra, nunca no texto de LCP.
 */
export function Reveal({
  children,
  variant = "up",
  delay = 0,
  duration = 0.6,
  className,
  as = "div",
  amount = 0.04,
  stagger,
  id,
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  // Blur é para texto corrido: curto e quase sem espera, para não parecer bug de renderização.
  const isBlur = variant === "blur";
  const ms = (isBlur ? Math.min(duration, 0.5) : duration) * 1000;
  const delayMs = (isBlur ? Math.min(delay, 0.1) : delay) * 1000;

  useEnter(ref, amount, (root, reduced, h, vh) => {
    const self = (variant === "clip" ? root.querySelector<HTMLElement>("[data-reveal-self]") : root) ?? root;
    const curtain = variant === "clip" ? root.querySelector<HTMLElement>("[data-reveal-curtain]") : null;
    // Itens deste Reveal (não os de um Reveal aninhado). Sem stagger, entram juntos.
    const items = [...root.querySelectorAll<HTMLElement>("[data-reveal-item]")].filter(
      (it) => it.parentElement?.closest("[data-reveal-root]") === root,
    );
    if (reduced) {
      settle(self);
      if (curtain) settle(curtain);
      items.forEach(settle);
      return;
    }
    // Bloco alto: entra pronto (ainda abaixo da tela), sem rasterizar uma camada gigante.
    // Altura medida pelo observer (o invólucro do "clip" tem a mesma altura do conteúdo).
    const tall = h > vh * 1.2;
    if (tall) {
      settle(self);
      if (curtain) settle(curtain);
    } else {
      play(self, variant, ms, delayMs);
      if (curtain) {
        curtain.animate([{ transform: "translateX(-100%)" }, { transform: "translateX(0%)" }], {
          duration: ms,
          delay: delayMs,
          easing: EASE,
          fill: "backwards",
        });
        settle(curtain);
      }
    }
    items.forEach((it, i) => {
      const v = (it.dataset.revealItem as RevealVariant) || "up";
      play(it, v, 550, delayMs + i * (stagger ?? 0) * 1000);
    });
  });

  const Comp = as as ElementType;
  if (variant === "clip") {
    // Quem observa é um invólucro parado: o Chrome conta a interseção pela
    // caixa transformada, e a cortina começaria fora do lugar.
    return (
      <div id={id} ref={ref as RefObject<HTMLDivElement>} data-reveal-root="">
        <div className="overflow-hidden" data-reveal="" data-reveal-curtain="" style={{ transform: "translateX(-100%)" }}>
          <Comp className={className} data-reveal="" data-reveal-self="" style={hiddenStyle("clip")}>
            {children}
          </Comp>
        </div>
      </div>
    );
  }
  return (
    <Comp id={id} ref={ref} className={className} data-reveal="" data-reveal-root="" style={hiddenStyle(variant)}>
      {children}
    </Comp>
  );
}

/** Filho com stagger dentro de um `<Reveal stagger>`. */
export function RevealItem({
  children,
  variant = "up",
  className,
  as = "div",
}: {
  children: ReactNode;
  variant?: RevealVariant;
  className?: string;
  as?: Tag;
}) {
  const Comp = as as ElementType;
  return (
    <Comp className={className} data-reveal="" data-reveal-item={variant} style={hiddenStyle(variant)}>
      {children}
    </Comp>
  );
}
