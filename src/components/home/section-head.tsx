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
  /**
   * Mantido por compatibilidade; ignorado. Todos os índices usam o mesmo
   * acento (lima), para a página não virar um arco-íris de seção em seção.
   */
  accent?: Accent;
  className?: string;
  /** Título menor (seções discretas). */
  compact?: boolean;
  /** Trecho do título que salta: ele fica em branco cheio e o resto do título, em cinza. */
  highlight?: string;
  /** Título gigante só em contorno (com o gradiente aparecendo no hover). */
  outline?: boolean;
  /** Título só para leitores de tela (a seção abre com outro elemento visual). */
  hideTitle?: boolean;
  /** Numeral enorme em contorno atrás do título. */
  numeral?: boolean;
};

function Title({ text, highlight }: { text: string; highlight?: string }) {
  if (!highlight) return <>{text}</>;
  const i = text.indexOf(highlight);
  if (i < 0) return <>{text}</>;
  return (
    <>
      <span className="text-text-2">{text.slice(0, i)}</span>
      <span className="text-text">{highlight}</span>
      <span className="text-text-2">{text.slice(i + highlight.length)}</span>
    </>
  );
}

/**
 * Cabeçalho de seção: índice em mono ("[03] MÉTODO"), um fio neutro e o título. O
 * numeral gigante em contorno existe, mas fica desligado na home (só o hero do estudo
 * usa um numeral grande): a numeração não se repete em três camadas.
 */
export function SectionHead({
  heading,
  titleId,
  variant = "up",
  className,
  compact,
  highlight,
  outline,
  hideTitle,
  numeral = false,
}: Props) {
  const { n, name } = splitLabel(heading.label);
  const titleClass = outline
    ? "mt-5 font-display text-[clamp(3.5rem,13vw,10rem)] font-bold leading-[0.9] tracking-[-0.05em] text-transparent [-webkit-text-stroke:1.5px_var(--text-2)]"
    : compact
      ? "mt-5 text-h1 font-bold text-text"
      : "mt-5 text-h1 font-bold text-text md:text-display";

  return (
    <header className={["relative isolate", className].filter(Boolean).join(" ")}>
      {numeral && n && !compact ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 right-0 -z-10 select-none font-display text-[clamp(7rem,20vw,15rem)] font-bold leading-none tracking-[-0.06em] text-transparent opacity-50 md:-top-14 md:-right-24"
          style={{ WebkitTextStroke: "1.5px rgb(148 163 255 / 0.22)" }}
        >
          {n}
        </span>
      ) : null}
      <Reveal variant="clip" duration={0.7} className="flex items-center gap-3">
        <p className="label-mono flex shrink-0 items-center gap-2">
          {n ? <span className="text-lime">[{n}]</span> : null}
          <span className="text-text-2">{name}</span>
        </p>
        <span aria-hidden="true" className="h-px min-w-8 flex-1 bg-border" />
      </Reveal>
      {hideTitle ? (
        <h2 id={titleId} className="sr-only">
          {heading.title}
        </h2>
      ) : (
        <Reveal variant={variant} delay={0.06} className="max-w-4xl">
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
