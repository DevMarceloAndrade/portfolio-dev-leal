"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./figure-zoom.module.css";

type FigureZoomProps = {
  children: ReactNode;
  /** Arquivo original (em /public), exibido em tamanho real no lightbox. */
  src: string;
  alt: string;
  width: number;
  height: number;
  caption: string;
  labels: { zoom: string; close: string };
};

/**
 * Miniatura clicável que abre a captura inteira num <dialog> modal (foco preso,
 * Esc fecha, clique fora fecha). A imagem grande só é pedida ao abrir.
 */
export function FigureZoom({ children, src, alt, width, height, caption, labels }: FigureZoomProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={styles.trigger}
        aria-haspopup="dialog"
        aria-label={`${labels.zoom}: ${alt}`}
      >
        {children}
        <span className={styles.badge} aria-hidden="true">
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="7" cy="7" r="4.5" />
            <path d="M10.5 10.5 14 14M7 5v4M5 7h4" strokeLinecap="round" />
          </svg>
          {labels.zoom}
        </span>
      </button>

      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-label={alt}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpen(false);
        }}
      >
        {open ? (
          <div className={styles.inner}>
            <div className={styles.toolbar}>
              <span className="truncate font-mono text-label text-text-3">{src.split("/").pop()}</span>
              <button type="button" className={styles.close} onClick={() => setOpen(false)} autoFocus>
                {labels.close}
                <kbd>Esc</kbd>
              </button>
            </div>
            <div className={styles.stage} onClick={() => setOpen(false)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- original em tamanho real, só ao abrir */}
              <img src={src} alt={alt} width={width} height={height} className={styles.img} onClick={(e) => e.stopPropagation()} />
            </div>
            <p className={styles.caption}>{caption}</p>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
