import type { ReactNode } from "react";

type SectionHeadingProps = {
  /** Rótulo da margem, ex.: "§ 1 · Trabalho". */
  label: string;
  title: string;
  titleId: string;
  intro?: string;
  /** Nível do título: h2 na home e nos estudos. */
  as?: "h2" | "h3";
  children?: ReactNode;
};

/**
 * Abertura de seção na grade: rótulo em mono na margem (no mobile, acima) e
 * título com introdução na coluna de texto.
 */
export function SectionHeading({ label, title, titleId, intro, as: Tag = "h2", children }: SectionHeadingProps) {
  return (
    <>
      <p className="col-margin label-meta pt-1" aria-hidden="true">
        {label}
      </p>
      <div className="col-text">
        <Tag id={titleId} className="text-h2">
          {title}
        </Tag>
        {intro ? <p className="mt-4 text-annotation">{intro}</p> : null}
        {children}
      </div>
    </>
  );
}
