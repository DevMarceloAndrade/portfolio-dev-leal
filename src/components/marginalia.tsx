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
 * Painel de metadados (papel, período, situação, stack, links) em vidro, com
 * rótulos em mono. Duas colunas no tablet, quatro no desktop; a stack ocupa a
 * linha inteira em etiquetas.
 */
export function Marginalia({ entries, className = "", label }: MarginaliaProps) {
  return (
    <aside aria-label={label} className={`glass rounded-panel p-5 md:p-7 ${className}`}>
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
                <dd className="mt-3 flex flex-wrap gap-2">
                  {values.map((v, i) => (
                    <span
                      key={i}
                      className="rounded-full border border-border-strong bg-bg-2/70 px-3 py-1 font-mono text-[0.8125rem] text-text-2 transition-colors duration-200 hover:border-cyan hover:text-text"
                    >
                      {v}
                    </span>
                  ))}
                </dd>
              ) : (
                values.map((v, i) => (
                  <dd key={i} className="mt-2 text-small text-text">
                    {entry.live && i === 0 ? (
                      <span className="mr-2 inline-block size-2 translate-y-[-1px] rounded-full bg-lime text-lime shadow-glow-lime animate-pulse-glow" aria-hidden="true" />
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
