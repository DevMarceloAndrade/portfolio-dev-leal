import type { Locale } from "./types";

/**
 * Strings de interface das páginas internas no visual v2 (estudos de caso,
 * termos/privacidade e 404). Os textos factuais continuam em pt.ts/en.ts;
 * aqui ficam só rótulos de UI e as falas do terminal do 404.
 */
export type PagesUi = {
  caseStudy: {
    /** Rótulo do botão que volta ao índice, em forma de comando. */
    backCommand: string;
    progress: string;
    /** Prefixo do registro de decisão no cartão de "commit". */
    adrCommit: string;
    filesChanged: (n: number) => string;
    /** Rótulo da lista de ADRs fechados ({n} = quantos). */
    adrLog: (n: number) => string;
    /** Miniatura viva do ecossistema no topo do estudo 01. */
    ecoHero: {
      label: string;
      hub: string;
      hubSub: string;
      engine: string;
      engineSub: string;
      outs: [string, string];
      legendOk: string;
      legendTesting: string;
    };
    zoom: string;
    zoomHint: string;
    close: string;
    pending: string;
    caseOf: (n: number, total: number) => string;
    readNext: string;
  };
  legal: {
    updated: string;
    contents: string;
  };
  notFound: {
    prompt: string;
    /** Mensagem do shell para o caminho pedido. */
    commandNotFound: (cmd: string) => string;
    hint: string;
    listCases: string;
    inputLabel: string;
    help: string[];
    unknown: (cmd: string) => string;
    goingHome: string;
    opening: (title: string) => string;
    openFullTerminal: string;
    suggestions: string;
    homeCmd: string;
  };
};

export const pagesUi: Record<Locale, PagesUi> = {
  pt: {
    caseStudy: {
      backCommand: "cd ~/trabalho",
      progress: "Progresso da leitura do estudo",
      adrCommit: "decisão",
      filesChanged: (n) => (n === 1 ? "1 evidência" : `${n} evidências`),
      adrLog: (n) => `mais ${n} decisões · abra cada uma`,
      ecoHero: {
        label:
          "Diagrama do ecossistema: sete agentes de código entram por hooks e MCP no motor da memória, que publica no Git do time e serve os mapas de código. Seis validados; o Hermes em validação.",
        hub: "hooks · MCP",
        hubSub: "entrada",
        engine: "motor",
        engineSub: "notas · regras",
        outs: ["Git do time", "mapas"],
        legendOk: "6 agentes validados",
        legendTesting: "Hermes em validação",
      },
      zoom: "Ampliar",
      zoomHint: "Clique para ampliar",
      close: "Fechar",
      pending: "pendente",
      caseOf: (n, total) => `de ${String(total).padStart(2, "0")}`,
      readNext: "Ler o próximo estudo",
    },
    legal: {
      updated: "Última revisão",
      contents: "Seções",
    },
    notFound: {
      prompt: "marcelo@leal:~$",
      commandNotFound: (cmd) => `zsh: comando não encontrado: ${cmd}`,
      hint: "Digite help, ls ou cd ~. Ou escolha um estudo abaixo.",
      listCases: "ls ~/trabalho",
      inputLabel: "Comando do terminal",
      help: [
        "comandos disponíveis aqui:",
        "  ls          lista os estudos de caso",
        "  open <n>    abre o estudo 1, 2 ou 3",
        "  cd ~        volta à página inicial",
        "  terminal    abre o terminal completo",
        "  clear       limpa a tela",
      ],
      unknown: (cmd) => `zsh: comando não encontrado: ${cmd}`,
      goingHome: "indo para ~…",
      opening: (title) => `abrindo ${title}…`,
      openFullTerminal: "Abrir o terminal completo",
      suggestions: "Sugestões",
      homeCmd: "cd ~",
    },
  },
  en: {
    caseStudy: {
      backCommand: "cd ~/work",
      progress: "Case study reading progress",
      adrCommit: "decision",
      filesChanged: (n) => (n === 1 ? "1 piece of evidence" : `${n} pieces of evidence`),
      adrLog: (n) => `${n} more decisions · open each one`,
      ecoHero: {
        label:
          "Ecosystem diagram: seven coding agents come in through hooks and MCP to the memory engine, which publishes to the team's Git and serves the code maps. Six validated; Hermes in validation.",
        hub: "hooks · MCP",
        hubSub: "entry",
        engine: "engine",
        engineSub: "notes · rules",
        outs: ["team Git", "code maps"],
        legendOk: "6 agents validated",
        legendTesting: "Hermes in validation",
      },
      zoom: "Zoom in",
      zoomHint: "Click to zoom",
      close: "Close",
      pending: "pending",
      caseOf: (n, total) => `of ${String(total).padStart(2, "0")}`,
      readNext: "Read the next case study",
    },
    legal: {
      updated: "Last revised",
      contents: "Sections",
    },
    notFound: {
      prompt: "marcelo@leal:~$",
      commandNotFound: (cmd) => `zsh: command not found: ${cmd}`,
      hint: "Type help, ls or cd ~. Or pick a case study below.",
      listCases: "ls ~/work",
      inputLabel: "Terminal command",
      help: [
        "commands available here:",
        "  ls          list the case studies",
        "  open <n>    open case 1, 2 or 3",
        "  cd ~        back to the home page",
        "  terminal    open the full terminal",
        "  clear       clear the screen",
      ],
      unknown: (cmd) => `zsh: command not found: ${cmd}`,
      goingHome: "going to ~…",
      opening: (title) => `opening ${title}…`,
      openFullTerminal: "Open the full terminal",
      suggestions: "Suggestions",
      homeCmd: "cd ~",
    },
  },
};
