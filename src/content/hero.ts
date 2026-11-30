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
  tagline: string;
  ctaWork: string;
  ctaTerminal: string;
  ctaContact: string;
  scroll: string;
  graphCaption: string;
  graphHint: string;
  graphHintTouch: string;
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
  boot: {
    label: string;
    skip: string;
    lines: { tag: "ok" | "info" | "run"; text: string }[];
    ready: string;
  };
};

export const heroStrings: Record<Locale, HeroStrings> = {
  pt: {
    eyebrow: "sistema online · grafo do mapa de código",
    tagline: "Full stack · IA aplicada: LLM, MCP, RAG",
    ctaWork: "Ver projetos",
    ctaTerminal: "Abrir terminal",
    ctaContact: "Contato",
    scroll: "Role para os estudos",
    graphCaption: "Cada nó é um registro real de um recorte saneado do índice do app da equipe do Foco, colorido por tipo.",
    graphHint: "Arraste para girar. Passe o mouse num nó para ler; clique para consultá-lo no terminal.",
    graphHintTouch: "Arraste para girar. Toque num nó para consultá-lo no terminal.",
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
    litClear: "apagar",
    legendMore: "Mostrar os outros 5 tipos de registro",
    boot: {
      label: "Inicializando",
      skip: "pular (qualquer tecla)",
      lines: [
        { tag: "ok", text: "carregando memória técnica versionada" },
        { tag: "ok", text: `rag lexical · ${MAP_RECORD_COUNT} registros · 9 tipos` },
        { tag: "ok", text: "orçamento de evidência · 350 tokens por consulta" },
        { tag: "info", text: "benchmark · 18 cenários · ≈67× menos tokens estimados vs. busca ingênua" },
        { tag: "run", text: "renderizando grafo" },
      ],
      ready: "pronto.",
    },
  },
  en: {
    eyebrow: "system online · code map graph",
    tagline: "Full stack · Applied AI: LLMs, MCP, RAG",
    ctaWork: "See projects",
    ctaTerminal: "Open terminal",
    ctaContact: "Contact",
    scroll: "Scroll to the case studies",
    graphCaption: "Each node is a real record from a sanitized slice of the index of Foco's staff app, colored by type.",
    graphHint: "Drag to rotate. Hover a node to read it; click to query it in the terminal.",
    graphHintTouch: "Drag to rotate. Tap a node to query it in the terminal.",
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
    litClear: "clear",
    legendMore: "Show the other 5 record types",
    boot: {
      label: "Booting",
      skip: "skip (any key)",
      lines: [
        { tag: "ok", text: "loading versioned technical memory" },
        { tag: "ok", text: `lexical rag · ${MAP_RECORD_COUNT} records · 9 types` },
        { tag: "ok", text: "evidence budget · 350 tokens per query" },
        { tag: "info", text: "benchmark · 18 scenarios · ≈67× fewer estimated tokens vs. a naive baseline" },
        { tag: "run", text: "rendering graph" },
      ],
      ready: "ready.",
    },
  },
};
