import type { SectionHeading } from "@/content/types";
import { Reveal, type RevealVariant } from "@/components/fx";

/** "§ 1 · Trabalho" → { n: "01", name: "Trabalho" }. */
export function splitLabel(label: string) {
  const m = label.match(/§\s*(\d+)\s*·\s*(.+)$/);
  if (!m) return { n: "", name: label };
  return { n: m[1].padStart(2, "0"), name: m[2] };
}

type Accent = "lime" | "cyan" | "violet-text" | "magenta";

type Props = {
  heading: SectionHeading;
  titleId: string;
  /** Entrada do título; varie entre seções. */
  variant?: RevealVariant;
  /** Cor do índice: lime, cyan, violet-text ou magenta. */
  accent?: Accent;
  className?: string;
  /** Título menor (seções discretas). */
  compact?: boolean;
  /** Trecho do título pintado com o gradiente-assinatura. */
  highlight?: string;
  /** Título gigante só em contorno (com o gradiente aparecendo no hover). */
  outline?: boolean;
  /** Título só para leitores de tela (a seção abre com outro elemento visual). */
  hideTitle?: boolean;
  /** Numeral enorme em contorno atrás do título. */
  numeral?: boolean;
};

const ACCENT: Record<Accent, string> = {
  lime: "text-lime",
  cyan: "text-cyan",
  "violet-text": "text-violet-text",
  magenta: "text-magenta",
};

const STROKE: Record<Accent, string> = {
  lime: "var(--lime)",
  cyan: "var(--cyan)",
  "violet-text": "var(--violet)",
  magenta: "var(--magenta)",
};

function Title({ text, highlight }: { text: string; highlight?: string }) {
  if (!highlight) return <>{text}</>;
  const i = text.indexOf(highlight);
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <span className="gradient-text animate-gradient-pan">{highlight}</span>
      {text.slice(i + highlight.length)}
    </>
  );
}

/**
 * Cabeçalho de seção: índice em mono, fio em gradiente que se desenha, numeral
 * gigante em contorno ao fundo e título com tratamento próprio por seção.
 */
export function SectionHead({
  heading,
  titleId,
  variant = "up",
  accent = "lime",
  className,
  compact,
  highlight,
  outline,
  hideTitle,
  numeral = true,
}: Props) {
  const { n, name } = splitLabel(heading.label);
  const titleClass = outline
    ? "mt-5 font-display text-[clamp(3.5rem,13vw,10rem)] font-bold leading-[0.9] tracking-[-0.05em] text-transparent [-webkit-text-stroke:1.5px_var(--text-2)]"
    : compact
      ? "mt-5 text-h1 font-bold text-text"
      : "mt-5 text-h1 font-bold text-text md:text-display";

  return (
    <header className={["relative isolate max-w-4xl", className].filter(Boolean).join(" ")}>
      {numeral && n && !compact ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 right-0 -z-10 select-none font-display text-[clamp(7rem,20vw,15rem)] font-bold leading-none tracking-[-0.06em] text-transparent opacity-50 md:-top-14 md:-right-24"
          style={{
            WebkitTextStroke: `2px color-mix(in oklab, ${STROKE[accent]} 70%, transparent)`,
            backgroundImage: `linear-gradient(160deg, color-mix(in oklab, ${STROKE[accent]} 10%, transparent), transparent 70%)`,
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
          }}
        >
          {n}
        </span>
      ) : null}
      <Reveal variant="clip" duration={0.9} className="flex items-center gap-3">
        <p className="label-mono flex shrink-0 items-center gap-2">
          {n ? <span className={`${ACCENT[accent]} text-glow`}>[{n}]</span> : null}
          <span aria-hidden="true">{"//"}</span>
          <span className="text-text-2">{name}</span>
        </p>
        <span aria-hidden="true" className="gradient-bg h-px min-w-8 flex-1 opacity-60" />
      </Reveal>
      {hideTitle ? (
        <h2 id={titleId} className="sr-only">
          {heading.title}
        </h2>
      ) : (
        <Reveal variant={variant} delay={0.06}>
          <h2 id={titleId} className={titleClass}>
            <Title text={heading.title} highlight={highlight} />
          </h2>
        </Reveal>
      )}
      {heading.intro ? (
        <Reveal variant="up" delay={0.1} duration={0.5}>
          <p className="mt-5 max-w-measure text-body-lg text-text-2">{heading.intro}</p>
        </Reveal>
      ) : null}
    </header>
  );
}
