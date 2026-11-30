import type { Locale } from "@/lib/i18n";
import { TerminalClient } from "./terminal-client";
import { buildTerminalData } from "./terminal-data";

/*
 * Terminal interativo (Server Component). Monta no servidor só os dados que o
 * terminal usa e entrega ao client component, para não levar o dicionário dos
 * dois idiomas ao bundle.
 * - variant "inline": seção da home; sempre renderiza (o texto inicial sai no HTML).
 * - variant "overlay": montado uma vez no layout; aparece com `isOpen` (` ou botão).
 */

export type TerminalProps = {
  lang: Locale;
  variant: "inline" | "overlay";
  className?: string;
};

export function Terminal({ lang, variant, className }: TerminalProps) {
  return <TerminalClient data={buildTerminalData(lang)} variant={variant} className={className} />;
}
