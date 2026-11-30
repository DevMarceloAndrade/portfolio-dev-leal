import type { ReactNode } from "react";

export type MarginaliaEntry = {
  term: string;
  /** Um valor, ou vários (um por linha no desktop). */
  value: ReactNode | ReactNode[];
};

type MarginaliaProps = {
  entries: MarginaliaEntry[];
  className?: string;
  label?: string;
};

/**
 * Notas na margem, como num paper: rótulo em mono e valor curto.
 * No desktop ocupa a coluna da margem, um valor por linha. Abaixo de 64rem
 * vira um bloco compacto de metadados: cada termo numa linha, com os valores
 * corridos e separados por "·".
 */
export function Marginalia({ entries, className = "", label }: MarginaliaProps) {
  return (
    <aside aria-label={label} className={`col-margin marginalia ${className}`}>
      <dl>
        {entries.map((entry) => {
          const values = (Array.isArray(entry.value) ? entry.value : [entry.value]).filter(
            (v) => v !== null && v !== undefined && v !== "",
          );
          if (!values.length) return null;
          return (
            <div key={entry.term} className="marginalia-entry">
              <dt className="label-meta">{entry.term}</dt>
              {values.map((v, i) => (
                <dd key={i}>{v}</dd>
              ))}
            </div>
          );
        })}
      </dl>
    </aside>
  );
}
