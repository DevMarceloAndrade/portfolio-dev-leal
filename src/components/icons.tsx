/**
 * Setas desenhadas (SVG), no lugar dos glifos "→ ← ↓ ↗" da fonte: o glifo de
 * texto cai abaixo do centro óptico e desalinha dentro do encaixe dos botões.
 * Traço de 1.5 num quadro de 16; `display:block` para centrar no flex/grid.
 */
type Dir = "right" | "left" | "down" | "up" | "out";

const PATHS: Record<Dir, string> = {
  right: "M3 8h10M9 4l4 4-4 4",
  left: "M13 8H3M7 4 3 8l4 4",
  down: "M8 3v10M4 9l4 4 4-4",
  up: "M8 13V3M4 7l4-4 4 4",
  out: "M5 11 11 5M6 5h5v5",
};

export function Arrow({ dir = "right", size = 14, className }: { dir?: Dir; size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ display: "block", flex: "none" }}
    >
      <path d={PATHS[dir]} />
    </svg>
  );
}

/** Encaixe padrão de ícone dos botões (`.btn-glyph`) com a seta já centrada. */
export function Glyph({ dir = "right", start }: { dir?: Dir; start?: boolean }) {
  return (
    <span className="btn-glyph" aria-hidden="true" data-start={start || undefined}>
      <Arrow dir={dir} />
    </span>
  );
}
