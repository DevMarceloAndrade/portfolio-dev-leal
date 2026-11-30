"use client";

import Image from "next/image";
import { motion, useMotionValue, useSpring } from "motion/react";
import type { PointerEvent, ReactNode } from "react";
import { useRef } from "react";
import { useFinePointer, usePrefersReducedMotion } from "./use-reduced";
import styles from "./tilt-image.module.css";

const SPRING = { stiffness: 160, damping: 18, mass: 0.6 };

export interface TiltProps {
  children: ReactNode;
  /** Inclinação máxima em graus. */
  max?: number;
  className?: string;
  /** Classes do palco (perspectiva). */
  stageClassName?: string;
}

/** Inclina o conteúdo em 3D seguindo o mouse, com reflexo. Estático em toque. */
export function Tilt({ children, max = 8, className, stageClassName }: TiltProps) {
  const fine = useFinePointer();
  const reduced = usePrefersReducedMotion();
  const active = fine && !reduced;
  const ref = useRef<HTMLDivElement>(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, SPRING);
  const sry = useSpring(ry, SPRING);

  function move(e: PointerEvent<HTMLDivElement>) {
    if (!active) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * 2 * max);
    rx.set(-(py - 0.5) * 2 * max);
    el.style.setProperty("--gx", `${px * 100}%`);
    el.style.setProperty("--gy", `${py * 100}%`);
    el.style.setProperty("--glare", "1");
  }

  function leave() {
    rx.set(0);
    ry.set(0);
    ref.current?.style.setProperty("--glare", "0");
  }

  return (
    <div className={[styles.stage, stageClassName].filter(Boolean).join(" ")}>
      <motion.div
        ref={ref}
        className={[styles.tilt, className].filter(Boolean).join(" ")}
        style={{ rotateX: srx, rotateY: sry }}
        onPointerMove={move}
        onPointerLeave={leave}
      >
        {children}
        <span className={styles.glare} aria-hidden="true" />
      </motion.div>
    </div>
  );
}

export interface TiltImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes?: string;
  priority?: boolean;
  max?: number;
  /** Classes do cartão inclinado (borda, raio, sombra). */
  className?: string;
  imageClassName?: string;
  stageClassName?: string;
}

/** Imagem (next/image) dentro de um `Tilt`. */
export function TiltImage({
  src,
  alt,
  width,
  height,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  priority,
  max,
  className,
  imageClassName,
  stageClassName,
}: TiltImageProps) {
  return (
    <Tilt max={max} className={className} stageClassName={stageClassName}>
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        priority={priority}
        className={["block h-auto w-full rounded-[inherit]", imageClassName]
          .filter(Boolean)
          .join(" ")}
      />
    </Tilt>
  );
}
