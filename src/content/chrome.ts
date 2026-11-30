import type { Locale } from "./types";

/**
 * Strings da casca global (header, rodapé, barra de progresso, atalhos).
 * Dono: fundação do redesign v2. Os demais textos continuam em pt.ts/en.ts.
 */
export type ChromeStrings = {
  openTerminal: string;
  openTerminalShort: string;
  openPalette: string;
  openPaletteShort: string;
  progress: string;
  closeLabel: string;
  menu: string;
  backToTop: string;
  shortcutsHint: string;
};

export const chrome: Record<Locale, ChromeStrings> = {
  pt: {
    openTerminal: "Abrir o terminal",
    openTerminalShort: "terminal",
    openPalette: "Abrir a paleta de comandos",
    openPaletteShort: "comandos",
    progress: "Progresso de leitura",
    closeLabel: "Fechar",
    menu: "Menu",
    backToTop: "Voltar ao topo",
    shortcutsHint: "Atalhos: ` abre o terminal, Ctrl+K abre a paleta.",
  },
  en: {
    openTerminal: "Open the terminal",
    openTerminalShort: "terminal",
    openPalette: "Open the command palette",
    openPaletteShort: "commands",
    progress: "Reading progress",
    closeLabel: "Close",
    menu: "Menu",
    backToTop: "Back to top",
    shortcutsHint: "Shortcuts: ` opens the terminal, Ctrl+K opens the palette.",
  },
};
