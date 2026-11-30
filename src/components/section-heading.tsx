import type { ReactNode } from "react";

type SectionHeadingProps = {
  /** Rótulo em mono acima do título, ex.: "§ 1 · Trabalho" ou "03 /". */
  label: string;
  title: string;
  titleId: string;
  intro?: string;
  /** Nível do título: h2 na home e nos estudos. */
  as?: "h2" | "h3";
  /** Tamanho do título. */
  size?: "h1" | "h2";
  className?: string;
  children?: ReactNode;
};

/**
 * Abertura de seção: rótulo mono em ciano com um fio em gradiente, título em
 * Space Grotesk e introdução opcional.
 */
export function SectionHeading({
  label,
  title,
  titleId,
  intro,
  as: Tag = "h2",
  size = "h2",
  className = "",
  children,
}: SectionHeadingProps) {
  return (
    <div className={className}>
      <p className="flex items-center gap-3 font-mono text-label tracking-[0.08em] text-cyan uppercase" aria-hidden="true">
        <span>{label}</span>
        <span className="h-px w-12 gradient-bg opacity-80" />
      </p>
      <Tag id={titleId} className={`mt-4 ${size === "h1" ? "text-h1" : "text-h2"}`}>
        {title}
      </Tag>
      {intro ? <p className="mt-4 max-w-measure text-text-2">{intro}</p> : null}
      {children}
    </div>
  );
}
