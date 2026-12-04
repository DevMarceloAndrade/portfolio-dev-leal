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
  /** Rótulo do campo de busca do header (abre a paleta). */
  search: string;
  /** Versão curta, quando a cápsula não comporta o texto inteiro. */
  searchShort: string;
  progress: string;
  closeLabel: string;
  menu: string;
  backToTop: string;
  shortcutsHint: string;
  /** Menu do celular. */
  menuOpen: string;
  menuClose: string;
  menuNav: string;
  menuActions: string;
  /** Relógio do header: "{time}" é substituído. */
  clockLabel: string;
  clockZone: string;
  language: string;
};

export const chrome: Record<Locale, ChromeStrings> = {
  pt: {
    openTerminal: "Abrir o terminal",
    openTerminalShort: "terminal",
    openPalette: "Abrir a paleta de comandos",
    openPaletteShort: "comandos",
    search: "Buscar ou rodar comando",
    searchShort: "Buscar…",
    progress: "Progresso de leitura",
    closeLabel: "Fechar",
    menu: "Menu",
    backToTop: "Voltar ao topo",
    shortcutsHint: "Atalhos: ` abre o terminal, Ctrl+K abre a paleta.",
    menuOpen: "Abrir o menu",
    menuClose: "Fechar o menu",
    menuNav: "Navegação",
    menuActions: "Atalhos",
    clockLabel: "Horário de Brasília agora: {time}",
    clockZone: "BRT",
    language: "Idioma",
  },
  en: {
    openTerminal: "Open the terminal",
    openTerminalShort: "terminal",
    openPalette: "Open the command palette",
    openPaletteShort: "commands",
    search: "Search or run a command",
    searchShort: "Search…",
    progress: "Reading progress",
    closeLabel: "Close",
    menu: "Menu",
    backToTop: "Back to top",
    shortcutsHint: "Shortcuts: ` opens the terminal, Ctrl+K opens the palette.",
    menuOpen: "Open the menu",
    menuClose: "Close the menu",
    menuNav: "Navigation",
    menuActions: "Shortcuts",
    clockLabel: "Local time in Brazil (Brasília): {time}",
    clockZone: "BRT",
    language: "Language",
  },
};
