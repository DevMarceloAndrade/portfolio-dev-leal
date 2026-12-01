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
  trajectory: { now: string; milestone: [string, string]; marks: string; ruler: string; /** Rótulo de quando, para etapas cujo período é só o ano do grupo. */ when: Record<string, string>; /** Nome curto de cada etapa (chips de marcos). */ short: Record<string, string> };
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
      layersTitle: "motor original · camadas",
      dependsOn: "depende de",
      usedBy: "usada por",
      files: "arquivos Python",
      layersHint: "Passe o mouse ou toque numa camada para ver o que ela usa e quem a usa.",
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
      gateFile: "verificar-develop.sh",
      outlineLabel: "Forma do artefato",
      gateRunning: "rodando",
      gatePassed: "ok",
      gateReplay: "Rodar de novo",
      autoplayPause: "Pausar a troca automática",
      autoplayPlay: "Retomar a troca automática",
    },
    stack: { marqueeLabel: "Tecnologias citadas abaixo", context: "Onde usei", pause: "Pausar faixa", resume: "Retomar faixa" },
    trajectory: { now: "atual", milestone: ["etapa", "etapas"], marks: "marcos", ruler: "Duração de cada etapa, de 2023 a 2026 (2026 em escala ampliada)", when: { memoria: "desde o 2º mês" }, short: { sga: "SGA", memoria: "Memory", foco: "Foco", mapa: "Mapa" } },
    contact: { consoleTitle: "~/contato · nova mensagem", directTitle: "Direto" },
  },
  en: {
    howMeasured: "how measured",
    openCase: "Open the case study",
    scene: {
      queryCaption: "A real query over the index subset, run on the server when this page was built.",
      runInTerminal: "Run in the terminal",
      terminalVerb: "query",
      layersTitle: "original engine · layers",
      dependsOn: "depends on",
      usedBy: "used by",
      files: "Python files",
      layersHint: "Hover or tap a layer to see what it uses and what uses it.",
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
      gateFile: "verificar-develop.sh",
      outlineLabel: "Artifact shape",
      gateRunning: "running",
      gatePassed: "ok",
      gateReplay: "Run again",
      autoplayPause: "Pause auto-advance",
      autoplayPlay: "Resume auto-advance",
    },
    stack: { marqueeLabel: "Technologies mentioned below", context: "Where I used it", pause: "Pause ticker", resume: "Resume ticker" },
    trajectory: { now: "now", milestone: ["role", "roles"], marks: "milestones", ruler: "How long each stage ran, 2023 to 2026 (2026 zoomed in)", when: { memoria: "from month two" }, short: { sga: "SGA", memoria: "Memory", foco: "Foco", mapa: "Map" } },
    contact: { consoleTitle: "~/contact · new message", directTitle: "Direct" },
  },
};
