"use client";

import { m, type Variants } from "motion/react";
import type { ReactNode } from "react";
import { usePrefersReducedMotion } from "./use-reduced";

export type RevealVariant =
  | "up"
  | "down"
  | "left"
  | "right"
  | "scale"
  | "blur"
  | "clip"
  | "skew";

const EASE = [0.16, 1, 0.3, 1] as const;

const VARIANTS: Record<RevealVariant, Variants> = {
  up: { hidden: { opacity: 0, y: 40 }, shown: { opacity: 1, y: 0 } },
  down: { hidden: { opacity: 0, y: -32 }, shown: { opacity: 1, y: 0 } },
  left: { hidden: { opacity: 0, x: -56 }, shown: { opacity: 1, x: 0 } },
  right: { hidden: { opacity: 0, x: 56 }, shown: { opacity: 1, x: 0 } },
  scale: { hidden: { opacity: 0, scale: 0.92 }, shown: { opacity: 1, scale: 1 } },
  blur: {
    hidden: { opacity: 0, filter: "blur(6px)", y: 10 },
    shown: { opacity: 1, filter: "blur(0px)", y: 0 },
  },
  clip: {
    hidden: { opacity: 0, clipPath: "inset(0 100% 0 0)" },
    shown: { opacity: 1, clipPath: "inset(0 0% 0 0)" },
  },
  skew: {
    hidden: { opacity: 0, y: 48, skewY: 4 },
    shown: { opacity: 1, y: 0, skewY: 0 },
  },
};

type Tag = "div" | "section" | "li" | "ul" | "ol" | "p" | "span" | "header" | "article" | "figure";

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
  /** Se true, os filhos diretos `<Reveal.Item>`/motion recebem stagger. */
  stagger?: number;
  id?: string;
}

/**
 * Entrada animada ao rolar. Com movimento reduzido, renderiza no estado final.
 * O HTML do servidor sai visível só depois da hidratação; por isso use em blocos
 * abaixo da dobra, nunca no texto de LCP.
 */
export function Reveal({
  children,
  variant = "up",
  delay = 0,
  duration = 0.8,
  className,
  as = "div",
  amount = 0.04,
  stagger,
  id,
}: RevealProps) {
  const reduced = usePrefersReducedMotion();
  const Comp = m[as] as typeof m.div;
  const base = VARIANTS[variant];
  // Blur é para texto corrido: curto e quase sem espera, para não parecer bug de renderização.
  const isBlur = variant === "blur";
  const variants: Variants = {
    hidden: base.hidden,
    shown: {
      ...(base.shown as object),
      transition: {
        duration: isBlur ? Math.min(duration, 0.5) : duration,
        delay: isBlur ? Math.min(delay, 0.1) : delay,
        ease: EASE,
        ...(stagger ? { staggerChildren: stagger, delayChildren: delay } : {}),
      },
    },
  };
  if (variant === "clip") {
    // O Chrome conta o clip-path na interseção: um elemento todo recortado
    // nunca "entra" na tela. Quem observa é um invólucro sem recorte.
    return (
      <m.div
        id={id}
        initial={reduced ? false : "hidden"}
        whileInView="shown"
        viewport={{ once: true, amount, margin: "0px 0px 25% 0px" }}
      >
        <Comp className={className} variants={variants} data-reveal="">
          {children}
        </Comp>
      </m.div>
    );
  }
  return (
    <Comp
      id={id}
      className={className}
      variants={variants}
      data-reveal=""
      initial={reduced ? false : "hidden"}
      whileInView="shown"
      viewport={{ once: true, amount, margin: "0px 0px 25% 0px" }}
    >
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
  const reduced = usePrefersReducedMotion();
  const Comp = m[as] as typeof m.div;
  const base = VARIANTS[variant];
  return (
    <Comp
      className={className}
      data-reveal=""
      variants={
        reduced
          ? undefined
          : {
              hidden: base.hidden,
              shown: { ...(base.shown as object), transition: { duration: 0.7, ease: EASE } },
            }
      }
    >
      {children}
    </Comp>
  );
}
