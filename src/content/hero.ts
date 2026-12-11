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

/** Identificadores das 4 camadas da Pilha Arquitetural Isométrica do hero. */
export type StackLayerId = "agents" | "mcp" | "memory" | "rag";

export type StackLayer = {
  id: StackLayerId;
  /** "01".."04": numera a etiqueta acionável e o inspetor (o rótulo da borda vai sem número). */
  index: string;
  /** Nome da camada no inspetor, no status e no rótulo acessível. */
  name: string;
  /** Rótulo inclinado na borda da placa (3D, decorativo; o nome acessível é `name`). */
  edge: string;
  /** Versão curta do rótulo da borda, para o palco pequeno (o longo não cabe com letra legível). */
  edgeShort?: string;
  /** Etiqueta curta à direita da pilha (botão). */
  shortTag: string;
  summary: string;
  /** Linha de execução no inspetor (compacta). */
  runtime: string;
  tools: string[];
  /** Comando real do terminal executado ao ativar a camada. */
  command: string;
  /**
   * Texto gravado na superfície da placa (textura, decorativo, nunca a única fonte da
   * informação). `labels` é posicional por camada; a ordem está em stack/textures.ts.
   */
  plate: {
    title: string;
    sub: string;
    labels: string[];
    /** Só agentes: abreviação mono de cada nó da placa (mesma ordem de `tools`). */
    nodes?: string[];
  };
};

export type ArchStackStrings = {
  ariaLabel: string;
  /** Rótulo do grupo de etiquetas (barra de ferramentas com setas). */
  tagsLabel: string;
  /**
   * Descrição da etiqueta (aria-describedby; o nome acessível é o texto visível, "02 mcp"):
   * "{name}: {summary}. Ferramentas: {tools}. Ativar executa “{cmd}” no terminal."
   */
  layerAria: string;
  hint: string;
  hintTouch: string;
  /** Dica na legenda enquanto uma camada está inspecionada; "{cmd}" é substituído. */
  inspectHint: string;
  inspectHintTouch: string;
  statusIdle: string;
  /** Legenda visual enquanto uma camada está inspecionada; "{index}" é substituído (o nome entra depois, onde couber). */
  statusInspect: string;
  /** "{name}" e "{cmd}" são substituídos. */
  statusLit: string;
  /** Fluxo aceso por uma consulta do terminal (sem camada clicada). */
  statusQuery: string;
  clear: string;
  pause: string;
  play: string;
  pauseLabel: string;
  playLabel: string;
  toolsHeading: string;
  runHint: string;
  runHintTouch: string;
  /** Nome acessível do botão de executar no toque; "{cmd}" é substituído. */
  runAria: string;
  /** Colchete à esquerda: o sentido do fluxo. */
  bracket: string;
  layers: StackLayer[];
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
  archStack: ArchStackStrings;
  boot: {
    label: string;
    skip: string;
    lines: { tag: "ok" | "info" | "run"; text: string }[];
    ready: string;
  };
};

export const heroStrings: Record<Locale, HeroStrings> = {
  pt: {
    eyebrow: "~/",
    proof: [
      { value: "7", label: "agentes de IA integrados ao ecossistema que criei", labelShort: "agentes de IA integrados" },
      { value: "6", label: "aplicações do Foco, como único desenvolvedor", labelShort: "apps do Foco, dev solo" },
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
    archStack: {
      ariaLabel: "Pilha arquitetural do ecossistema de IA do time: Agentes, Servidores MCP, Memory Bank e Pipeline RAG",
      tagsLabel: "Camadas da arquitetura",
      layerAria: "{name}: {summary}. Ferramentas: {tools}. Ativar executa “{cmd}” no terminal.",
      hint: "clique numa camada",
      hintTouch: "toque numa camada",
      inspectHint: "clique executa {cmd} ↵",
      inspectHintTouch: "toque de novo executa {cmd}",
      statusIdle: "em repouso",
      statusInspect: "inspecionando {index}",
      statusLit: "fluxo ativo: {name} → {cmd}",
      statusQuery: "fluxo ativo: consulta no mapa → RAG",
      clear: "limpar fluxo",
      pause: "pausar",
      play: "animar",
      pauseLabel: "Pausar a animação da pilha",
      playLabel: "Animar a pilha",
      toolsHeading: "Em execução nesta camada",
      runHint: "clique ↵",
      runHintTouch: "toque de novo",
      runAria: "Executar {cmd} no terminal",
      bracket: "consulta ↓ · contexto ↑",
      layers: [
        {
          id: "agents",
          index: "01",
          name: "Agentes",
          edge: "Sistema Multiagente",
          edgeShort: "Multiagente",
          shortTag: "agentes",
          summary: "7 clientes de IA, 1 escritor por worktree e um só protocolo de hooks",
          runtime: "1 escritor por worktree · hooks unificados",
          tools: ["Codex", "agy", "opencode", "omp", "Claude Code", "OpenClaude", "Hermes"],
          command: "agentes",
          plate: {
            title: "L01 · AGENT MESH",
            sub: "orquestração · 1 escritor por worktree",
            labels: ["ORCH", "hooks: 1 protocolo · 7 clientes", "estado"],
            nodes: ["cdx", "agy", "opc", "omp", "cc", "ocl", "hrm"],
          },
        },
        {
          id: "mcp",
          index: "02",
          name: "Servidores MCP",
          edge: "Servidores MCP",
          shortTag: "mcp",
          summary: "Servidor stdio somente leitura: 4 tools, hooks em 7 níveis e sandbox",
          runtime: "stdio · escrita só via staging com recibo",
          tools: ["brief", "show", "rules", "map", "PreToolUse", "bwrap + seccomp"],
          command: "mcp",
          plate: {
            title: "L02 · MCP SERVERS",
            sub: "stdio · somente leitura · sandbox",
            labels: ["STDIO BUS · READ-ONLY", "SANDBOX · bwrap + seccomp", "PreToolUse → hooks · 7 níveis", "staging · recibo"],
          },
        },
        {
          id: "memory",
          index: "03",
          name: "Memory Bank",
          edge: "Memory Bank",
          shortTag: "memória",
          summary: "Notas Markdown versionadas, busca SQLite FTS5 e staging por sessão",
          runtime: "Team Memory · detector de duplicatas",
          tools: ["SQLite FTS5", "7 tipos · 4 estados", "staging por sessão", "MR diária", "doc viva"],
          command: "memoria",
          plate: {
            title: "L03 · MEMORY BANK",
            sub: "team memory · fts5 · staging",
            labels: ["NOTES.md · 7 tipos · 4 estados", "STAGING / SESSÃO", "→ MR diária · dedup", "SQLite FTS5 · índice", "FTS5"],
          },
        },
        {
          id: "rag",
          index: "04",
          name: "Pipeline RAG",
          edge: "Pipeline RAG",
          shortTag: "rag",
          summary: "Ranking lexical determinístico do mapa do código, até 350 tokens",
          runtime: "8 adaptadores por stack · ≈67× menos tokens",
          tools: ["extractors.py", "MAP_INDEX.tsv", "query_map ≤ 350 tok", "8 adaptadores", "benchmark ≈67×"],
          command: "consulta rag",
          plate: {
            title: "L04 · RAG PIPELINE",
            sub: "ranking lexical · ≤ 350 tok",
            labels: [
              "MAP_INDEX.tsv · ranking lexical",
              "top-k",
              "query_map · orçamento 350 tok",
              "extractors.py · 8 adaptadores",
              "extract",
              "index",
              "rank",
              "≤350",
              "tok",
            ],
          },
        },
      ],
    },
    boot: {
      label: "Inicializando",
      skip: "pular (qualquer tecla)",
      lines: [
        { tag: "ok", text: "memória do time · 7 agentes · hooks + MCP" },
        { tag: "ok", text: `rag lexical · ${MAP_RECORD_COUNT} registros · 9 tipos` },
        { tag: "ok", text: "orçamento de evidência · 350 tokens por consulta" },
        { tag: "info", text: "benchmark · 18 cenários · ≈67× menos tokens estimados vs. busca ingênua" },
        { tag: "run", text: "montando pilha arquitetural" },
      ],
      ready: "pronto.",
    },
  },
  en: {
    eyebrow: "~/",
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
    archStack: {
      ariaLabel: "Architectural stack of the team's AI ecosystem: Agents, MCP Servers, Memory Bank, and RAG Pipeline",
      tagsLabel: "Architecture layers",
      layerAria: "{name}: {summary}. Tools: {tools}. Activating runs “{cmd}” in the terminal.",
      hint: "click a layer",
      hintTouch: "tap a layer",
      inspectHint: "click runs {cmd} ↵",
      inspectHintTouch: "tap again to run {cmd}",
      statusIdle: "at rest",
      statusInspect: "inspecting {index}",
      statusLit: "active flow: {name} → {cmd}",
      statusQuery: "active flow: map query → RAG",
      clear: "clear flow",
      pause: "pause",
      play: "animate",
      pauseLabel: "Pause the stack animation",
      playLabel: "Animate the stack",
      toolsHeading: "Running on this layer",
      runHint: "click ↵",
      runHintTouch: "tap again",
      runAria: "Run {cmd} in the terminal",
      bracket: "query ↓ · context ↑",
      layers: [
        {
          id: "agents",
          index: "01",
          name: "Agents",
          edge: "Multi-Agent System",
          edgeShort: "Multi-Agent",
          shortTag: "agents",
          summary: "7 AI clients, 1 writer per worktree, and a single hook protocol",
          runtime: "1 writer per worktree · unified hooks",
          tools: ["Codex", "agy", "opencode", "omp", "Claude Code", "OpenClaude", "Hermes"],
          command: "agents",
          plate: {
            title: "L01 · AGENT MESH",
            sub: "orchestration · 1 writer per worktree",
            labels: ["ORCH", "hooks: 1 protocol · 7 clients", "state"],
            nodes: ["cdx", "agy", "opc", "omp", "cc", "ocl", "hrm"],
          },
        },
        {
          id: "mcp",
          index: "02",
          name: "MCP Servers",
          edge: "MCP Servers",
          shortTag: "mcp",
          summary: "Read-only stdio server: 4 tools, 7-level hooks, and a sandbox",
          runtime: "stdio · writes only via receipted staging",
          tools: ["brief", "show", "rules", "map", "PreToolUse", "bwrap + seccomp"],
          command: "mcp",
          plate: {
            title: "L02 · MCP SERVERS",
            sub: "stdio · read-only · sandbox",
            labels: ["STDIO BUS · READ-ONLY", "SANDBOX · bwrap + seccomp", "PreToolUse → hooks · 7 levels", "staging · receipt"],
          },
        },
        {
          id: "memory",
          index: "03",
          name: "Memory Bank",
          edge: "Memory Bank",
          shortTag: "memory",
          summary: "Versioned Markdown notes, SQLite FTS5 search, per-session staging",
          runtime: "Team Memory · duplicate check",
          tools: ["SQLite FTS5", "7 types · 4 states", "session staging", "daily MR", "living docs"],
          command: "memory",
          plate: {
            title: "L03 · MEMORY BANK",
            sub: "team memory · fts5 · staging",
            labels: ["NOTES.md · 7 types · 4 states", "STAGING / SESSION", "→ daily MR · dedup", "SQLite FTS5 · index", "FTS5"],
          },
        },
        {
          id: "rag",
          index: "04",
          name: "RAG Pipeline",
          edge: "RAG Pipeline",
          shortTag: "rag",
          summary: "Deterministic lexical ranking of the code map, ≤ 350 tokens",
          runtime: "8 stack adapters · ≈67× fewer tokens",
          tools: ["extractors.py", "MAP_INDEX.tsv", "query_map ≤ 350 tok", "8 adapters", "benchmark ≈67×"],
          command: "query rag",
          plate: {
            title: "L04 · RAG PIPELINE",
            sub: "lexical rank · ≤ 350 tok",
            labels: [
              "MAP_INDEX.tsv · lexical rank",
              "top-k",
              "query_map · 350-token budget",
              "extractors.py · 8 adapters",
              "extract",
              "index",
              "rank",
              "≤350",
              "tok",
            ],
          },
        },
      ],
    },
    boot: {
      label: "Booting",
      skip: "skip (any key)",
      lines: [
        { tag: "ok", text: "team memory · 7 agents · hooks + MCP" },
        { tag: "ok", text: `lexical rag · ${MAP_RECORD_COUNT} records · 9 types` },
        { tag: "ok", text: "evidence budget · 350 tokens per query" },
        { tag: "info", text: "benchmark · 18 scenarios · ≈67× fewer estimated tokens vs. a naive baseline" },
        { tag: "run", text: "building architectural stack" },
      ],
      ready: "ready.",
    },
  },
};
