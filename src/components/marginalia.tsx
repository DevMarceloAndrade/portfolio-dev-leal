import type { ReactNode } from "react";

export type MarginaliaEntry = {
  term: string;
  /** Um valor, ou vários. */
  value: ReactNode | ReactNode[];
  /** Vários valores como etiquetas (stack). */
  chips?: boolean;
  /** Destaque de estado (ponto lima pulsando). */
  live?: boolean;
};

type MarginaliaProps = {
  entries: MarginaliaEntry[];
  className?: string;
  label?: string;
};

/**
 * Painel de metadados (papel, período, situação, stack, links) em superfície sólida, com
 * rótulos em mono. Duas colunas no tablet, quatro no desktop; a stack ocupa a
 * linha inteira em etiquetas.
 */
export function Marginalia({ entries, className = "", label }: MarginaliaProps) {
  return (
    <aside aria-label={label} className={`rounded-lg border border-border bg-surface p-5 md:p-7 ${className}`}>
      <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        {entries.map((entry) => {
          const values = (Array.isArray(entry.value) ? entry.value : [entry.value]).filter(
            (v) => v !== null && v !== undefined && v !== "",
          );
          if (!values.length) return null;
          return (
            <div key={entry.term} className={entry.chips ? "min-w-0 sm:col-span-2 lg:col-span-4" : "min-w-0"}>
              <dt className="label-mono">{entry.term}</dt>
              {entry.chips ? (
                // Lista mono separada por " / ", sem moldura: chip com borda é só para o clicável.
                <dd className="mt-3 flex flex-wrap gap-x-2 gap-y-1 font-mono text-[0.8125rem] text-text-2">
                  {values.map((v, i) => (
                    <span key={i} className="inline-flex items-center gap-2">
                      {i > 0 ? (
                        <span aria-hidden="true" className="text-text-3">
                          /
                        </span>
                      ) : null}
                      {v}
                    </span>
                  ))}
                </dd>
              ) : (
                values.map((v, i) => (
                  <dd key={i} className="mt-2 text-small text-text">
                    {entry.live && i === 0 ? (
                      <span className="mr-2 inline-block size-1.5 translate-y-[-2px] rounded-xs bg-lime" aria-hidden="true" />
                    ) : null}
                    {v}
                  </dd>
                ))
              )}
            </div>
          );
        })}
      </dl>
    </aside>
  );
}
