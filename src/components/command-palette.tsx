import type { Locale } from "@/lib/i18n";
import { CommandPaletteLazy } from "./terminal/command-palette-lazy";
import { buildPaletteData } from "./terminal/terminal-data";

/*
 * Paleta de comandos global (Ctrl/⌘+K ou botão "comandos" do header).
 * Server Component: monta os itens no servidor e entrega ao client.
 * Busca fuzzy, navegação completa por teclado (↑/↓, PgUp/PgDn, Enter, Esc).
 */

export type CommandPaletteProps = { lang: Locale };

export function CommandPalette({ lang }: CommandPaletteProps) {
  return <CommandPaletteLazy data={buildPaletteData(lang)} />;
}
