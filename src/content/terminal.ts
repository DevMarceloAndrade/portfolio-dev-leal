import type { Locale } from "./types";

/**
 * Strings do terminal interativo e da paleta de comandos (Ctrl/⌘+K).
 * Dono: agente do terminal. O conteúdo factual (projetos, stack, trajetória,
 * contato) vem de pt.ts/en.ts, montado no servidor em
 * `src/components/terminal/terminal-data.ts`. Aqui ficam só rótulos e
 * mensagens de interface. Templates usam {chave}.
 */

export type CommandName =
  | "help"
  | "whoami"
  | "projects"
  | "agents"
  | "mcp"
  | "memory"
  | "open"
  | "stack"
  | "timeline"
  | "contact"
  | "query"
  | "lang"
  | "clear"
  | "history"
  | "exit"
  | "sudo";

export type TerminalStrings = {
  regionLabel: string;
  dialogLabel: string;
  inputLabel: string;
  /** Dica no prompt vazio em telas de toque (o campo não recebe foco sozinho). */
  tapToType: string;
  outputLabel: string;
  close: string;
  closeHint: string;
  /** Pílula quando a saída continua abaixo da caixa. */
  moreBelow: string;
  /** A mesma pílula quando o que falta são linhas do ranking: "mais {count} resultados". */
  moreRows: { one: string; other: string };
  title: string;
  status: string;
  suggestionsLabel: string;
  /** Nome do grupo de sugestões para leitor de tela ({count} itens). */
  suggestionsGroup: string;
  /** Linhas do banner de boas-vindas. */
  banner: string[];
  /** Comando principal e apelidos, por comando. O primeiro é o exibido no help. */
  aliases: Record<CommandName, string[]>;
  /** Uso exibido no help ("open <slug>"). */
  usage: Partial<Record<CommandName, string>>;
  descriptions: Record<Exclude<CommandName, "sudo" | "exit">, string>;
  /** Comandos sugeridos clicáveis abaixo do prompt. */
  suggested: string[];
  helpTitle: string;
  helpFooter: string;
  notFound: string;
  notFoundHint: string;
  openUsage: string;
  openUnknown: string;
  opening: string;
  projectsTitle: string;
  projectsHint: string;
  agentsTitle: string;
  /** Linha do `whoami` com os projetos na empresa (sem nomes de produto). */
  whoamiWork: string;
  /** Rótulos das linhas de meta do `whoami` (stack, agentes, IA), na ordem de hero.meta. */
  whoamiMeta: string[];
  /** Texto antes do link para a trajetória, na última linha do `whoami`. */
  whoamiMore: string;
  /** Rótulo do link em prosa para a Trajetória (o comando continua sendo o alias sem acento). */
  whoamiMoreLink: string;
  /** Linha final do `agentes`: o rótulo do link para o Método. */
  agentsFooter: string;
  agentsMethod: string;
  /** Dica sob a lista curta: "agentes <nome>" mostra o detalhe. */
  agentsMore: string;
  /** "{arg}" é substituído. */
  agentsUnknown: string;
  mcpSection: {
    title: string;
    rows: { label: string; value: string }[];
    caseLabel: string;
    caseCmd: string;
    /** Linha logo abaixo do título: o estudo de caso completo vem primeiro. */
    caseHint: string;
    queryLabel: string;
    queryCmd: string;
  };
  memorySection: {
    title: string;
    rows: { label: string; value: string }[];
    caseLabel: string;
    caseCmd: string;
    agentsLabel: string;
    agentsCmd: string;
  };
  stackTitle: string;
  timelineTitle: string;
  /** Trajetória ainda não chegou (é buscada depois de montar). */
  careerLoading: string;
  contactTitle: string;
  contactForm: string;
  contactGoing: string;
  queryUsage: string;
  queryLoading: string;
  queryError: string;
  queryEmpty: string;
  queryHeader: string;
  queryColumns: { rank: string; kind: string; key: string; score: string; tokens: string };
  queryBudget: string;
  querySkipped: { one: string; other: string };
  queryReserved: string;
  /** Marca da linha do nó clicado no grafo (fixada no topo do ranking). */
  queryPinned: string;
  queryGraphLit: string;
  /** Contagem curta no cabeçalho da consulta (sempre à vista, mesmo com a saída rolada). */
  queryHeaderLit: string;
  queryGraphOff: string;
  queryGraphGo: string;
  querySource: string;
  querySuggestions: string;
  langUsage: string;
  langSame: string;
  langSwitching: string;
  historyEmpty: string;
  sudo: string[];
  completions: string;
  live: { ran: string };
};

export type PaletteStrings = {
  dialogLabel: string;
  inputLabel: string;
  placeholder: string;
  /** Placeholder curto para telas estreitas. */
  placeholderShort: string;
  empty: string;
  /** Resultado que casou só por palavra-chave (nada destacado no rótulo). */
  related: string;
  groups: { sections: string; work: string; showcase: string; actions: string; terminal: string };
  actions: {
    openTerminal: string;
    runQuery: string;
    switchLang: string;
    copyLink: string;
    copied: string;
    copyFailed: string;
    contact: string;
    top: string;
  };
  hints: { navigate: string; select: string; close: string };
  /** Nome do botão × que fecha a paleta em telas de toque. */
  closeLabel: string;
  resultsCount: { zero: string; one: string; other: string };
};

export const terminalStrings: Record<Locale, TerminalStrings> = {
  pt: {
    regionLabel: "Terminal interativo",
    dialogLabel: "Terminal",
    inputLabel: "Comando do terminal",
    tapToType: "toque para digitar",
    outputLabel: "Saída do terminal",
    close: "Fechar o terminal",
    closeHint: "esc",
    moreBelow: "continua abaixo",
    moreRows: { one: "mais 1 resultado abaixo", other: "mais {count} resultados abaixo" },
    title: "marcelo@leal — zsh",
    status: "conectado",
    suggestionsLabel: "Experimente",
    suggestionsGroup: "Comandos sugeridos, {count} itens",
    banner: [
      "Portfólio de Marcelo Leal. Um terminal com poucos comandos, e a consulta ao mapa é a de verdade.",
      "Digite help, use Tab para completar e ↑/↓ para o histórico.",
    ],
    aliases: {
      help: ["help", "ajuda", "?"],
      whoami: ["whoami", "sobre"],
      projects: ["projetos", "projects", "ls"],
      agents: ["agentes", "agents"],
      mcp: ["mcp"],
      memory: ["memoria", "memory", "memory-bank"],
      open: ["open", "abrir", "cd"],
      stack: ["stack"],
      timeline: ["trajetoria", "timeline"],
      contact: ["contato", "contact"],
      query: ["consulta", "query"],
      lang: ["lang"],
      clear: ["clear", "cls", "limpar"],
      history: ["history", "historico"],
      exit: ["exit", "sair"],
      sudo: ["sudo"],
    },
    usage: {
      agents: "agentes [nome]",
      open: "open <slug>",
      query: "consulta <texto>",
      lang: "lang en|pt",
    },
    descriptions: {
      help: "lista os comandos",
      whoami: "quem sou e o que faço agora",
      projects: "os três estudos de caso",
      agents: "os agentes de IA com que trabalho, e o papel de cada um",
      mcp: "tools MCP somente leitura, hooks e sandbox",
      memory: "Memory Bank: SQLite FTS5, staging por sessão e Git",
      open: "abre um estudo (foco-contabilidade, ecossistema-de-ia…)",
      stack: "stack por contexto de uso",
      timeline: "formação e empresa",
      contact: "como falar comigo",
      query: "roda o ranking real do mapa de código",
      lang: "troca o idioma do site",
      clear: "limpa a tela (Ctrl+L)",
      history: "comandos desta sessão",
    },
    suggested: ["help", "whoami", "agentes", "mcp", "memoria", "open ecossistema-de-ia", "consulta nfse", "stack"],
    helpTitle: "Comandos disponíveis",
    helpFooter: "Clique num comando para rodar · Tab completa · ↑/↓ histórico · Esc fecha",
    notFound: "zsh: comando não encontrado: {cmd}",
    notFoundHint: "Digite help para ver a lista.",
    openUsage: "uso: open <slug>",
    openUnknown: "open: estudo não encontrado: {arg}",
    opening: "abrindo {title}…",
    projectsTitle: "Estudos de caso",
    projectsHint: "open <slug> abre o estudo.",
    agentsTitle: "Agentes · papel fixo, agente trocável",
    whoamiWork: "na empresa: full stack em vários times e projetos; criei o ecossistema de IA do time",
    whoamiMeta: ["stack", "agentes", "IA", "infra"],
    whoamiMore: "o detalhe de cada projeto está em",
    whoamiMoreLink: "§ Trajetória",
    agentsFooter: "→ o processo completo está em",
    agentsMethod: "§ Método",
    agentsMore: "→ agentes <nome> mostra onde cada um entra, ex.:",
    agentsUnknown: "agentes: não conheço {arg}. Escolha um:",
    mcpSection: {
      title: "Servidores MCP · só leitura (stdio)",
      rows: [
        { label: "tools", value: "brief · show · rules · map  (evidência, nunca instrução)" },
        { label: "hooks", value: "7 níveis de efeito · 1 escritor por worktree · finalize ou skip no fim" },
        { label: "sandbox", value: "bwrap + seccomp (fail-closed) · snapshot selado por manifesto" },
        { label: "clientes", value: "7 adaptadores (Codex, agy, opencode, omp, Claude Code, OpenClaude, Hermes)" },
      ],
      caseLabel: "open ecossistema-de-ia",
      caseCmd: "open ecossistema-de-ia",
      caseHint: "estudo de caso completo",
      queryLabel: "consulta nfse",
      queryCmd: "consulta nfse",
    },
    memorySection: {
      title: "Memory Bank · conhecimento versionado",
      rows: [
        { label: "busca", value: "SQLite FTS5 com fallback rg · detector de duplicata" },
        { label: "schema", value: "7 tipos (bug, feature, decision, investigation, runbook, pattern, thread) · 4 estados" },
        { label: "escrita", value: "staging por sessão → finalize com recibo → publish em merge request diário" },
        { label: "doc viva", value: "regras com escopo e globs após 3 ocorrências + teste negativo" },
      ],
      caseLabel: "open ecossistema-de-ia",
      caseCmd: "open ecossistema-de-ia",
      agentsLabel: "agentes",
      agentsCmd: "agentes",
    },
    stackTitle: "Stack, por contexto de uso",
    timelineTitle: "Trajetória",
    careerLoading: "carregando a trajetória… rode de novo em um instante.",
    contactTitle: "Contato",
    contactForm: "ir ao formulário",
    contactGoing: "indo ao formulário de contato…",
    queryUsage: "uso: consulta <texto>. O índice é um recorte saneado do app da equipe do Foco, em português.",
    queryLoading: "carregando o índice…",
    queryError: "O índice não carregou. Confira a conexão e tente de novo.",
    queryEmpty: "Nenhum registro casou com “{q}”. Tente o nome de uma tela, rota ou símbolo.",
    queryHeader: "{ranked} registros pontuaram para “{q}” · termos: {terms}",
    queryColumns: { rank: "#", kind: "tipo", key: "chave · caminho", score: "pts", tokens: "tok" },
    queryBudget: "orçamento",
    querySkipped: {
      one: "1 item pulado por não caber no orçamento.",
      other: "{count} itens pulados por não caberem no orçamento.",
    },
    queryReserved: "fato reservado",
    queryPinned: "você clicou",
    queryGraphLit: "{count} registros acesos na pilha RAG.",
    queryHeaderLit: "{count} no fluxo RAG",
    queryGraphOff: "A pilha arquitetural está fora da tela.",
    queryGraphGo: "ver na pilha",
    querySource: "query.ts, o mesmo ranking do query_map.py. Tokens estimados (caracteres ÷ 3,8).",
    querySuggestions: "tente:",
    langUsage: "uso: lang en|pt",
    langSame: "O site já está em português.",
    langSwitching: "switching to English…",
    historyEmpty: "Histórico vazio.",
    sudo: [
      "[sudo] senha para visitante: ",
      "visitante não está no arquivo sudoers. Este incidente será registrado.",
    ],
    completions: "opções:",
    live: { ran: "Executado: {cmd}." },
  },
  en: {
    regionLabel: "Interactive terminal",
    dialogLabel: "Terminal",
    inputLabel: "Terminal command",
    tapToType: "tap to type",
    outputLabel: "Terminal output",
    close: "Close the terminal",
    closeHint: "esc",
    moreBelow: "more below",
    moreRows: { one: "1 more result below", other: "{count} more results below" },
    title: "marcelo@leal — zsh",
    status: "connected",
    suggestionsLabel: "Try",
    suggestionsGroup: "Suggested commands, {count} items",
    banner: [
      "Marcelo Leal's portfolio. A small terminal; the code-map query is the real one.",
      "Type help, use Tab to complete and ↑/↓ for history.",
    ],
    aliases: {
      help: ["help", "?"],
      whoami: ["whoami", "about"],
      projects: ["projects", "ls"],
      agents: ["agents", "agentes"],
      mcp: ["mcp"],
      memory: ["memory", "memoria", "memory-bank"],
      open: ["open", "cd"],
      stack: ["stack"],
      timeline: ["timeline"],
      contact: ["contact"],
      query: ["query", "consulta"],
      lang: ["lang"],
      clear: ["clear", "cls"],
      history: ["history"],
      exit: ["exit"],
      sudo: ["sudo"],
    },
    usage: {
      agents: "agents [name]",
      open: "open <slug>",
      query: "query <text>",
      lang: "lang en|pt",
    },
    descriptions: {
      help: "list the commands",
      whoami: "who I am and what I do now",
      projects: "the three case studies",
      agents: "the AI agents I work with, and each one's role",
      mcp: "read-only MCP tools, governance hooks and sandbox",
      memory: "Memory Bank: SQLite FTS5, session staging and Git",
      open: "open a case study (foco-contabilidade, team-ai-ecosystem…)",
      stack: "stack, grouped by where I used it",
      timeline: "education and work",
      contact: "how to reach me",
      query: "run the real code-map ranking",
      lang: "switch the site language",
      clear: "clear the screen (Ctrl+L)",
      history: "commands from this session",
    },
    suggested: ["help", "whoami", "agents", "mcp", "memory", "open team-ai-ecosystem", "query nfse", "stack"],
    helpTitle: "Available commands",
    helpFooter: "Click a command to run it · Tab completes · ↑/↓ history · Esc closes",
    notFound: "zsh: command not found: {cmd}",
    notFoundHint: "Type help for the list.",
    openUsage: "usage: open <slug>",
    openUnknown: "open: no case study named {arg}",
    opening: "opening {title}…",
    projectsTitle: "Case studies",
    projectsHint: "open <slug> opens the study.",
    agentsTitle: "Agents · fixed roles, swappable agents",
    whoamiWork: "at work: full stack across several teams and projects; built the team's AI ecosystem",
    whoamiMeta: ["stack", "agents", "AI", "infra"],
    whoamiMore: "each project in detail:",
    whoamiMoreLink: "§ Background",
    agentsFooter: "→ the full process is in",
    agentsMethod: "§ Method",
    agentsMore: "→ agents <name> shows where each one fits, e.g.:",
    agentsUnknown: "agents: no agent named {arg}. Pick one:",
    mcpSection: {
      title: "MCP Servers · read-only (stdio)",
      rows: [
        { label: "tools", value: "brief · show · rules · map  (evidence, never instructions)" },
        { label: "hooks", value: "7 effect levels · 1 writer per worktree · finalize or skip at end" },
        { label: "sandbox", value: "bwrap + seccomp (fail-closed) · manifest-sealed snapshot" },
        { label: "clients", value: "7 adapters (Codex, agy, opencode, omp, Claude Code, OpenClaude, Hermes)" },
      ],
      caseLabel: "open team-ai-ecosystem",
      caseCmd: "open team-ai-ecosystem",
      caseHint: "full case study",
      queryLabel: "query nfse",
      queryCmd: "query nfse",
    },
    memorySection: {
      title: "Memory Bank · versioned knowledge",
      rows: [
        { label: "search", value: "SQLite FTS5 with rg fallback · duplicate check" },
        { label: "schema", value: "7 types (bug, feature, decision, investigation, runbook, pattern, thread) · 4 states" },
        { label: "writes", value: "per-session staging → receipted finalize → daily merge request via publish" },
        { label: "living doc", value: "path-scoped rules after 3 occurrences + negative test in isolated snapshot" },
      ],
      caseLabel: "open team-ai-ecosystem",
      caseCmd: "open team-ai-ecosystem",
      agentsLabel: "agents",
      agentsCmd: "agents",
    },
    stackTitle: "Stack, by where I used it",
    timelineTitle: "Background",
    careerLoading: "loading the background… run it again in a moment.",
    contactTitle: "Contact",
    contactForm: "go to the form",
    contactGoing: "going to the contact form…",
    queryUsage:
      "usage: query <text>. The index is a sanitized slice of Foco's staff app, in Portuguese, so Portuguese terms match best.",
    queryLoading: "loading the index…",
    queryError: "The index did not load. Check your connection and try again.",
    queryEmpty: "No record matched “{q}”. Try a screen, route or symbol name (in Portuguese).",
    queryHeader: "{ranked} records scored for “{q}” · terms: {terms}",
    queryColumns: { rank: "#", kind: "kind", key: "key · path", score: "pts", tokens: "tok" },
    queryBudget: "budget",
    querySkipped: {
      one: "1 item skipped because it did not fit the budget.",
      other: "{count} items skipped because they did not fit the budget.",
    },
    queryReserved: "reserved fact",
    queryPinned: "you clicked",
    queryGraphLit: "{count} records lit in the RAG stack.",
    queryHeaderLit: "{count} in RAG flow",
    queryGraphOff: "The architectural stack is off screen.",
    queryGraphGo: "show in stack",
    querySource: "query.ts, the same ranking as query_map.py. Estimated tokens (characters ÷ 3.8).",
    querySuggestions: "try:",
    langUsage: "usage: lang en|pt",
    langSame: "The site is already in English.",
    langSwitching: "mudando para português…",
    historyEmpty: "History is empty.",
    sudo: ["[sudo] password for visitor: ", "visitor is not in the sudoers file. This incident will be reported."],
    completions: "options:",
    live: { ran: "Ran: {cmd}." },
  },
};

export const paletteStrings: Record<Locale, PaletteStrings> = {
  pt: {
    dialogLabel: "Paleta de comandos",
    inputLabel: "Buscar comando ou seção",
    placeholder: "Para onde? Seção, estudo, ação…",
    placeholderShort: "Buscar…",
    empty: "Nada encontrado. Tente “terminal”, “foco” ou “contato”.",
    related: "por palavra-chave",
    groups: { sections: "Seções", work: "Estudos de caso", showcase: "Vitrine do Foco", actions: "Ações", terminal: "Terminal" },
    actions: {
      openTerminal: "Abrir o terminal",
      runQuery: "Rodar uma consulta ao mapa",
      switchLang: "Read in English",
      copyLink: "Copiar o link desta página",
      copied: "Link copiado.",
      copyFailed: "Não consegui copiar. O link está na barra de endereço.",
      contact: "Escrever para mim",
      top: "Voltar ao topo",
    },
    hints: { navigate: "navegar", select: "abrir", close: "fechar" },
    closeLabel: "Fechar a paleta",
    resultsCount: { zero: "Nenhum resultado.", one: "1 resultado.", other: "{count} resultados." },
  },
  en: {
    dialogLabel: "Command palette",
    inputLabel: "Search commands or sections",
    placeholder: "Where to? Section, case study, action…",
    placeholderShort: "Search…",
    empty: "Nothing found. Try “terminal”, “foco” or “contact”.",
    related: "keyword match",
    groups: { sections: "Sections", work: "Case studies", showcase: "Foco showcase", actions: "Actions", terminal: "Terminal" },
    actions: {
      openTerminal: "Open the terminal",
      runQuery: "Run a code-map query",
      switchLang: "Ler em português",
      copyLink: "Copy this page's link",
      copied: "Link copied.",
      copyFailed: "Could not copy. The link is in the address bar.",
      contact: "Write to me",
      top: "Back to top",
    },
    hints: { navigate: "move", select: "open", close: "close" },
    closeLabel: "Close the palette",
    resultsCount: { zero: "No results.", one: "1 result.", other: "{count} results." },
  },
};
