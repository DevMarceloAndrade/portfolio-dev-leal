import type { Locale } from "./types";

/**
 * Rótulos de interface das seções da home (v2). Dono: agente das seções da
 * home. O conteúdo factual continua em pt.ts/en.ts; aqui só ficam rótulos.
 */
export type HomeUiStrings = {
  howMeasured: string;
  openCase: string;
  scene: {
    queryCaption: string;
    runInTerminal: string;
    terminalVerb: string;
    layersTitle: string;
    dependsOn: string;
    usedBy: string;
    files: string;
    layersHint: string;
    /** Rótulos do grafo de camadas do motor (figura do estudo 01). */
    layerDependsOn: string;
    layerUsedBy: string;
    layerHint: string;
    queriesLabel: string;
    replay: string;
    autoPause: string;
    autoPlay: string;
    /** Resumo lido pelo leitor de tela depois de uma consulta escolhida: {n} e {budget}. */
    resultsAnnounce: string;
  };
  query: {
    terminalHint: string;
    ratioLabel: string;
    /** Use {scenarios} e {repos}. */
    totalsTemplate: string;
  };
  method: {
    pipelineLabel: string;
    stepOf: string;
    rolesTitle: string;
    /** Rótulo do papel de cada passo. */
    stepAgents: string;
    /** Rótulo de quem ocupou o papel no Foco. */
    stepWho: string;
    /** Texto para leitor de tela no passo aceso pelo agente escolhido. */
    agentHere: string;
    /** Aviso no pipeline quando o agente escolhido não entrou no Foco ({name}). */
    agentNotHere: string;
    /** Estado do painel quando o agente não entrou no Foco: o que ele faz na empresa ({company}). */
    agentNotHereBody: string;
    agentNotHereHint: string;
    agentNotHereCta: { label: string; href: string };
    gateFile: string;
    /** Rótulo do esqueleto do artefato ao lado dos passos sem números. */
    outlineLabel: string;
    gateRunning: string;
    gatePassed: string;
    gateReplay: string;
    autoplayPause: string;
    autoplayPlay: string;
    autoplayPauseShort: string;
    autoplayPlayShort: string;
  };
  stack: { marqueeLabel: string; context: string; pause: string; resume: string };
  trajectory: { now: string; milestone: [string, string]; marks: string; /** Contagem do ano com cargo em andamento: "{n}" = projetos próprios. */ nestedCount: string; /** Rótulos dos dois níveis da lista de frentes na empresa. */ featured: string; teams: string; ruler: string; /** Rótulo de quando, para etapas cujo período é só o ano do grupo. */ when: Record<string, string>; /** Nome curto de cada etapa (chips de marcos). */ short: Record<string, string>; /** Linha do ecossistema de IA na régua. */ eco: string; ecoPeriod: string; /** Números do ecossistema no card de destaque (todos da especificação). */ ecoStats: { value: string; label: string }[]; /** Números dos mapas de código (segunda coluna do card): mesma anatomia da primeira. */ mapStats?: { value: string; label: string }[]; /** Célula de resumo que fecha a grade "Nos times". */ teamsSummary?: { label: string; text: string; tags: string[] } };
  contact: { consoleTitle: string; directTitle: string };
};

export const homeUi: Record<Locale, HomeUiStrings> = {
  pt: {
    howMeasured: "como medi",
    openCase: "Abrir o estudo",
    scene: {
      queryCaption: "Consulta real sobre o recorte do índice, rodada no servidor ao montar esta página.",
      runInTerminal: "Rodar no terminal",
      terminalVerb: "consulta",
      layersTitle: "ecossistema do time · fluxo",
      dependsOn: "fala com",
      usedBy: "recebe de",
      files: "arquivos Python",
      layersHint: "Passe o mouse ou toque numa peça para ver com quem ela fala.",
      layerDependsOn: "depende de",
      layerUsedBy: "usada por",
      layerHint: "Passe o mouse ou toque numa camada para ver o que ela usa e quem a usa.",
      queriesLabel: "Consultas de exemplo",
      replay: "Rodar de novo",
      autoPause: "Pausar a troca automática",
      autoPlay: "Retomar a troca automática",
      resultsAnnounce: "{n} resultados, {budget}",
    },
    query: {
      terminalHint: "Digite help, ou clique num comando abaixo do prompt.",
      ratioLabel: "menos tokens estimados",
      totalsTemplate: "{scenarios} cenários em {repos} repositórios",
    },
    method: {
      pipelineLabel: "Etapas do processo",
      stepOf: "etapa {n} de {total}",
      rolesTitle: "Quem faz o quê",
      stepAgents: "papel",
      stepWho: "no Foco",
      agentHere: "(o agente escolhido entrou neste passo)",
      agentNotHere: "{name} não entrou no pipeline do Foco",
      agentNotHereBody: "Na empresa: {company}",
      agentNotHereHint: "Escolha uma etapa acima para voltar ao pipeline.",
      agentNotHereCta: { label: "Ver o ecossistema", href: "/trabalho/ecossistema-de-ia" },
      gateFile: "verificar-develop.sh",
      outlineLabel: "Forma do artefato",
      gateRunning: "rodando",
      gatePassed: "ok",
      gateReplay: "Rodar de novo",
      autoplayPause: "Pausar a troca automática",
      autoplayPlay: "Retomar a troca automática",
      autoplayPauseShort: "Pausar",
      autoplayPlayShort: "Retomar",
    },
    stack: { marqueeLabel: "Tecnologias citadas abaixo", context: "Onde usei", pause: "Pausar faixa", resume: "Retomar faixa" },
    trajectory: { now: "atual", milestone: ["etapa", "etapas"], marks: "projetos próprios no ano", nestedCount: "1 cargo + {n} projetos próprios", featured: "Destaque: o ecossistema de IA", teams: "Nos times", ruler: "Duração de cada etapa, de 2023 a 2026 (2026 em escala ampliada) · lima: em andamento · branco: a etapa em leitura", when: {}, short: { sga: "SGA", foco: "Foco", mapa: "Mapa" }, eco: "Ecossistema de IA (memória + mapas)", ecoPeriod: "jul 2026 – hoje", ecoStats: [{ value: "7", label: "agentes" }], mapStats: [{ value: "≈67×", label: "menos tokens" }, { value: "8", label: "adaptadores" }], teamsSummary: { label: "Notas fiscais · nos dois lados", text: "NFC-e no app de pedidos da empresa e NFS-e no Foco, meu projeto próprio (em homologação).", tags: ["NFC-e", "NFS-e", "fiscal"] } },
    contact: { consoleTitle: "~/contato · nova mensagem", directTitle: "Direto" },
  },
  en: {
    howMeasured: "how measured",
    openCase: "Open the case study",
    scene: {
      queryCaption: "A real query over the index subset, run on the server when this page was built.",
      runInTerminal: "Run in the terminal",
      terminalVerb: "query",
      layersTitle: "team ecosystem · flow",
      dependsOn: "talks to",
      usedBy: "receives from",
      files: "Python files",
      layersHint: "Hover or tap a piece to see what it talks to.",
      layerDependsOn: "depends on",
      layerUsedBy: "used by",
      layerHint: "Hover or tap a layer to see what it uses and what uses it.",
      queriesLabel: "Sample queries",
      replay: "Run again",
      autoPause: "Pause auto-advance",
      autoPlay: "Resume auto-advance",
      resultsAnnounce: "{n} results, {budget}",
    },
    query: {
      terminalHint: "Type help, or click a command below the prompt.",
      ratioLabel: "fewer estimated tokens",
      totalsTemplate: "{scenarios} scenarios across {repos} repositories",
    },
    method: {
      pipelineLabel: "Process steps",
      stepOf: "step {n} of {total}",
      rolesTitle: "Who does what",
      stepAgents: "role",
      stepWho: "at Foco",
      agentHere: "(the chosen agent took part in this step)",
      agentNotHere: "{name} wasn't part of the Foco pipeline",
      agentNotHereBody: "At work: {company}",
      agentNotHereHint: "Pick a step above to go back to the pipeline.",
      agentNotHereCta: { label: "See the ecosystem", href: "/en/work/team-ai-ecosystem" },
      gateFile: "verificar-develop.sh",
      outlineLabel: "Artifact shape",
      gateRunning: "running",
      gatePassed: "ok",
      gateReplay: "Run again",
      autoplayPause: "Pause auto-advance",
      autoplayPlay: "Resume auto-advance",
      autoplayPauseShort: "Pause",
      autoplayPlayShort: "Resume",
    },
    stack: { marqueeLabel: "Technologies mentioned below", context: "Where I used it", pause: "Pause ticker", resume: "Resume ticker" },
    trajectory: { now: "now", milestone: ["role", "roles"], marks: "side projects this year", nestedCount: "1 job + {n} side projects", featured: "Highlight: the AI ecosystem", teams: "On the teams", ruler: "How long each stage ran, 2023 to 2026 (2026 zoomed in) · lime: ongoing · white: the stage you are reading", when: {}, short: { sga: "SGA", foco: "Foco", mapa: "Map" }, eco: "AI ecosystem (memory + maps)", ecoPeriod: "Jul 2026 – now", ecoStats: [{ value: "7", label: "agents" }], mapStats: [{ value: "≈67×", label: "fewer tokens" }, { value: "8", label: "adapters" }], teamsSummary: { label: "Tax invoices · on both sides", text: "NFC-e in the company's restaurant ordering app, and NFS-e in Foco, my own project (in staging).", tags: ["NFC-e", "NFS-e", "tax"] } },
    contact: { consoleTitle: "~/contact · new message", directTitle: "Direct" },
  },
};
