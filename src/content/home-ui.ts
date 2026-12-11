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
    /** Nome do grupo de abas do protocolo (leitor de tela). */
    pipelineLabel: string;
    stepOf: string;
    /** Rótulo visível do protocolo: as abas são as próprias regras, uma por passo. */
    rulesTitle: string;
    /** Rótulo do papel de cada passo. */
    stepAgents: string;
    /** Rótulo de quem ocupou o papel no Foco. */
    stepWho: string;
    /** Texto para leitor de tela no passo aceso pelo agente escolhido. */
    agentHere: string;
    gateFile: string;
    /** Rótulo do esqueleto do artefato ao lado dos passos sem números. */
    outlineLabel: string;
    gateRunning: string;
    gatePassed: string;
    gateReplay: string;
    autoplayPause: string;
    autoplayPlay: string;
  };
  stack: { marqueeLabel: string; context: string; pause: string; resume: string };
  trajectory: { now: string; milestone: [string, string]; marks: string; /** Contagem do ano com cargo em andamento: "{n}" = frentes dentro do cargo. */ nestedCount: string; /** Rótulos dos dois níveis da lista de frentes na empresa. */ featured: string; ruler: string; /** Rótulo de quando, para etapas cujo período é só o ano do grupo. */ when: Record<string, string>; /** Nome curto de cada etapa (chips de marcos). */ short: Record<string, string> };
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
      pipelineLabel: "Regras do protocolo",
      stepOf: "passo {n} de {total}",
      rulesTitle: "O protocolo: uma regra por passo",
      stepAgents: "papel",
      stepWho: "no Foco",
      agentHere: "(o agente escolhido na bancada entrou neste passo)",
      gateFile: "verificar-develop.sh",
      outlineLabel: "Forma do artefato",
      gateRunning: "rodando",
      gatePassed: "ok",
      gateReplay: "Rodar de novo",
      autoplayPause: "Pausar a troca automática",
      autoplayPlay: "Retomar a troca automática",
    },
    stack: { marqueeLabel: "Tecnologias citadas abaixo", context: "Onde usei", pause: "Pausar faixa", resume: "Retomar faixa" },
    trajectory: { now: "atual", milestone: ["etapa", "etapas"], marks: "frentes dentro do cargo", nestedCount: "1 cargo + {n} frentes", featured: "Destaque: o ecossistema de IA", ruler: "Duração de cada etapa, de 2023 a 2026 (2026 em escala ampliada) · lima: em andamento · branco: a etapa em leitura", when: {}, short: { sga: "SGA", memory: "Memory Bank", rag: "Pipeline RAG" } },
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
      pipelineLabel: "Protocol rules",
      stepOf: "step {n} of {total}",
      rulesTitle: "The protocol: one rule per step",
      stepAgents: "role",
      stepWho: "on Foco",
      agentHere: "(the agent picked on the bench took part in this step)",
      gateFile: "verificar-develop.sh",
      outlineLabel: "Artifact shape",
      gateRunning: "running",
      gatePassed: "ok",
      gateReplay: "Run again",
      autoplayPause: "Pause auto-advance",
      autoplayPlay: "Resume auto-advance",
    },
    stack: { marqueeLabel: "Technologies mentioned below", context: "Where I used it", pause: "Pause ticker", resume: "Resume ticker" },
    trajectory: { now: "now", milestone: ["role", "roles"], marks: "workstreams within the job", nestedCount: "1 job + {n} workstreams", featured: "Highlight: the AI ecosystem", ruler: "How long each stage ran, 2023 to 2026 (2026 zoomed in) · lime: ongoing · white: the stage you are reading", when: {}, short: { sga: "SGA", memory: "Memory Bank", rag: "RAG Pipeline" } },
    contact: { consoleTitle: "~/contact · new message", directTitle: "Direct" },
  },
};
