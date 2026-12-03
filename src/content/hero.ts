import type { Locale } from "@/lib/i18n";

/**
 * Strings do hero e do boot (dono: agente do hero). Os números vêm de
 * `src/content/map/index.json` (448 registros, 9 tipos) e de `benchmark.json`
 * (18 cenários, ≈67× menos tokens estimados contra uma linha de base ingênua sem mapa). Se o índice mudar, atualize aqui.
 */

export const MAP_RECORD_COUNT = 448;

export type GraphKind = "symbols" | "fact" | "route" | "dependency" | "domain" | "doc" | "script" | "section" | "env";

export const graphKinds: GraphKind[] = ["symbols", "route", "fact", "dependency", "domain", "doc", "script", "section", "env"];

/** Cor de cada tipo no grafo (derivada da paleta). O lima fica reservado para nós acesos. */
export const kindColors: Record<GraphKind, string> = {
  symbols: "#7C5CFF",
  route: "#2CE5FF",
  fact: "#FF3D9A",
  dependency: "#5B8CFF",
  domain: "#B69CFF",
  doc: "#9BF6FF",
  script: "#FF8AC8",
  section: "#3FB8FF",
  env: "#EEF0FF",
};

export type HeroStrings = {
  eyebrow: string;
  /** Linha de prova sob o posicionamento: números que estão nos estudos. */
  /** labelShort: versão de uma ou duas linhas para telas < 640 px. */
  proof: { value: string; label: string; labelShort?: string }[];
  /** Linha mono com as principais tecnologias, acima dos agentes. */
  stackLabel: string;
  stack: string[];
  /** Rótulo da linha mono com os agentes, na dobra. */
  agentsLabel: string;
  /** Sufixo da linha de agentes (link para o Método) e o complemento para leitor de tela. */
  agentsMore: string;
  agentsMoreSr: string;
  /** Nome completo de agentes de nome curto (title e leitor de tela no chip). */
  agentsFull: Record<string, string>;
  tagline: string;
  ctaWork: string;
  ctaTerminal: string;
  ctaTerminalHint: string;
  ctaContact: string;
  scroll: string;
  graphCaption: string;
  graphHint: string;
  graphHintTouch: string;
  /** Versão curta da dica, para larguras médias (tablet, janela estreita). */
  graphHintShort: string;
  graphHintTouchShort: string;
  legendLabel: string;
  /** "{kind}" é substituído. */
  legendAction: string;
  kinds: Record<GraphKind, string>;
  nodeQuery: string;
  tooltipClick: string;
  /** "{n}" é substituído. */
  litStatus: string;
  litClear: string;
  legendMore: string;
  /** "{n}" é substituído. */
  legendMoreShort: string;
  legendFilter: string;
  explore: {
    open: string;
    openLabel: string;
    title: string;
    /** "{n}" é substituído. */
    subtitle: string;
    close: string;
    zoomIn: string;
    zoomOut: string;
    /** Botão de pausa do movimento automático (WCAG 2.2.2). */
    pauseMotion: string;
    reset: string;
    zoomLevel: string;
    searchLabel: string;
    searchPlaceholder: string;
    /** "{n}" é substituído. */
    searchCount: string;
    searchNone: string;
    /** Lista de resultados da busca (↑/↓ e Enter levam até o nó). */
    searchResults: string;
    /** "{n}" é substituído: mais resultados além dos listados. */
    searchMore: string;
    help: string;
    helpTouch: string;
    /** "{key}" é substituído por Ctrl ou ⌘. */
    wheelHint: string;
    wheelActive: string;
    /** Sufixo do percentual quando o zoom chega ao teto. */
    zoomMaxed: string;
    pinchHint: string;
    nudge: string;
  };
  boot: {
    label: string;
    skip: string;
    lines: { tag: "ok" | "info" | "run"; text: string }[];
    ready: string;
  };
};

export const heroStrings: Record<Locale, HeroStrings> = {
  pt: {
    eyebrow: "sistema online",
    proof: [
      { value: "7", label: "agentes de IA integrados ao ecossistema que criei", labelShort: "agentes de IA integrados" },
      { value: "6", label: "aplicações do Foco, como único desenvolvedor", labelShort: "aplicações do Foco, único desenvolvedor" },
      { value: "≈67×", label: "menos tokens com o mapa (estimado)", labelShort: "menos tokens (estimado)" },
    ],
    stackLabel: "stack:",
    stack: ["TypeScript", "NestJS", "Next.js", "React", "Expo", "Electron", "Python", "AWS", "Firebase", "MCP"],
    agentsLabel: "agentes:",
    agentsMore: "como uso cada um, na prática",
    agentsMoreSr: "no Método: são 7 agentes, 6 validados na memória do time e o Hermes em validação",
    agentsFull: { agy: "Antigravity, com Gemini" },
    tagline: "Full stack · IA aplicada: multiagente, MCP, RAG",
    ctaWork: "Ver projetos",
    ctaTerminal: "Abrir terminal",
    ctaTerminalHint: "Atalho: tecla `",
    ctaContact: "Contato",
    scroll: "Role para os estudos",
    graphCaption: "Grafo real do código do Foco.",
    graphHint: "Arraste para girar · clique num nó para consultar · role sobre o grafo para aproximar",
    graphHintTouch: "Arraste para girar · toque num nó · pinça para aproximar",
    graphHintShort: "Arraste · clique num nó · role para aproximar",
    graphHintTouchShort: "Pinça: zoom · toque num nó",
    legendLabel: "Tipos de registro",
    legendAction: "Acender os nós do tipo {kind}",
    kinds: {
      symbols: "símbolos",
      route: "rotas",
      fact: "fatos",
      dependency: "dependências",
      domain: "domínios",
      doc: "docs",
      script: "scripts",
      section: "seções",
      env: "env",
    },
    nodeQuery: "consulta",
    tooltipClick: "clique: consultar",
    litStatus: "nós acesos: {n}",
    litClear: "Limpar destaque",
    legendMore: "Mostrar os outros 5 tipos de registro",
    legendMoreShort: "+{n} tipos",
    legendFilter: "filtrar",
    explore: {
      open: "Explorar",
      openLabel: "Explorar o grafo em tela cheia",
      title: "Grafo do mapa de código",
      subtitle: "{n} registros reais, coloridos por tipo",
      close: "Fechar",
      zoomIn: "Aproximar",
      zoomOut: "Afastar",
      pauseMotion: "Pausar o movimento do grafo",
      reset: "Enquadrar de novo",
      zoomLevel: "Nível de zoom",
      searchLabel: "Buscar nós pelo nome ou caminho",
      searchPlaceholder: "buscar nó: rota, símbolo, arquivo…",
      searchCount: "{n} nós acesos",
      searchNone: "nenhum nó com esse nome",
      searchResults: "Resultados: ↑/↓ escolhe, Enter leva até o nó",
      searchMore: "+{n} acesos no grafo",
      help: "Rolagem: zoom no ponteiro · Arraste: girar · Shift + arraste: mover · Duplo clique: aproximar · Clique num nó: consultar",
      helpTouch: "Pinça: zoom · Arraste: girar · Toque num nó: consultar",
      wheelHint: "Pare o ponteiro no grafo e role: zoom",
      zoomMaxed: "máx",
      wheelActive: "Roda: aproxima onde o ponteiro está · afaste tudo para voltar a rolar",
      pinchHint: "Pinça: zoom",
      nudge: "Pare o ponteiro sobre o grafo (ou clique nele) e a roda passa a dar zoom. A pinça do trackpad também funciona.",
    },
    boot: {
      label: "Inicializando",
      skip: "pular (qualquer tecla)",
      lines: [
        { tag: "ok", text: "memória do time · 7 agentes · hooks + MCP" },
        { tag: "ok", text: `rag lexical · ${MAP_RECORD_COUNT} registros · 9 tipos` },
        { tag: "ok", text: "orçamento de evidência · 350 tokens por consulta" },
        { tag: "info", text: "benchmark · 18 cenários · ≈67× menos tokens estimados vs. busca ingênua" },
        { tag: "run", text: "renderizando grafo" },
      ],
      ready: "pronto.",
    },
  },
  en: {
    eyebrow: "system online",
    proof: [
      { value: "7", label: "AI agents wired into the ecosystem I built", labelShort: "AI agents integrated" },
      { value: "6", label: "Foco applications, as the sole developer", labelShort: "Foco apps, solo dev" },
      { value: "≈67×", label: "fewer tokens with the map (estimated)", labelShort: "fewer tokens (estimated)" },
    ],
    stackLabel: "stack:",
    stack: ["TypeScript", "NestJS", "Next.js", "React", "Expo", "Electron", "Python", "AWS", "Firebase", "MCP"],
    agentsLabel: "agents:",
    agentsMore: "how I use each one, in practice",
    agentsMoreSr: "in the Method section: 7 agents, 6 validated in the team memory and Hermes in validation",
    agentsFull: { agy: "Antigravity, with Gemini" },
    tagline: "Full stack · Applied AI: multi-agent, MCP, RAG",
    ctaWork: "See projects",
    ctaTerminal: "Open terminal",
    ctaTerminalHint: "Shortcut: the ` key",
    ctaContact: "Contact",
    scroll: "Scroll to the case studies",
    graphCaption: "A real graph of Foco's code.",
    graphHint: "Drag to rotate · click a node to query it · scroll over the graph to zoom in",
    graphHintTouch: "Drag to rotate · tap a node · pinch to zoom",
    graphHintShort: "Drag · click a node · scroll to zoom",
    graphHintTouchShort: "Pinch: zoom · tap a node",
    legendLabel: "Record types",
    legendAction: "Light up the {kind} nodes",
    kinds: {
      symbols: "symbols",
      route: "routes",
      fact: "facts",
      dependency: "dependencies",
      domain: "domains",
      doc: "docs",
      script: "scripts",
      section: "sections",
      env: "env",
    },
    nodeQuery: "query",
    tooltipClick: "click: query",
    litStatus: "nodes lit: {n}",
    litClear: "Clear highlight",
    legendMore: "Show the other 5 record types",
    legendMoreShort: "+{n} types",
    legendFilter: "filter",
    explore: {
      open: "Explore",
      openLabel: "Explore the graph full screen",
      title: "Code map graph",
      subtitle: "{n} real records, colored by type",
      close: "Close",
      zoomIn: "Zoom in",
      zoomOut: "Zoom out",
      pauseMotion: "Pause the graph's motion",
      reset: "Reset the view",
      zoomLevel: "Zoom level",
      searchLabel: "Search nodes by name or path",
      searchPlaceholder: "find a node: route, symbol, file…",
      searchCount: "{n} nodes lit",
      searchNone: "no node by that name",
      searchResults: "Results: ↑/↓ to pick, Enter to fly to the node",
      searchMore: "+{n} more lit in the graph",
      help: "Scroll: zoom at the pointer · Drag: rotate · Shift + drag: pan · Double-click: zoom in · Click a node: query it",
      helpTouch: "Pinch: zoom · Drag: rotate · Tap a node: query it",
      wheelHint: "Rest the pointer on the graph and scroll: zoom",
      zoomMaxed: "max",
      wheelActive: "Scroll to zoom at the pointer · zoom all the way out to keep scrolling",
      pinchHint: "Pinch: zoom",
      nudge: "Rest the pointer on the graph (or click it) and the wheel zooms. Trackpad pinch works too.",
    },
    boot: {
      label: "Booting",
      skip: "skip (any key)",
      lines: [
        { tag: "ok", text: "team memory · 7 agents · hooks + MCP" },
        { tag: "ok", text: `lexical rag · ${MAP_RECORD_COUNT} records · 9 types` },
        { tag: "ok", text: "evidence budget · 350 tokens per query" },
        { tag: "info", text: "benchmark · 18 scenarios · ≈67× fewer estimated tokens vs. a naive baseline" },
        { tag: "run", text: "rendering graph" },
      ],
      ready: "ready.",
    },
  },
};
