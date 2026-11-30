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
    gateRunning: string;
    gatePassed: string;
    gateReplay: string;
    autoplayPause: string;
    autoplayPlay: string;
  };
  stack: { marqueeLabel: string; context: string };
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
      gateRunning: "rodando",
      gatePassed: "ok",
      gateReplay: "Rodar de novo",
      autoplayPause: "Pausar a troca automática",
      autoplayPlay: "Retomar a troca automática",
    },
    stack: { marqueeLabel: "Tecnologias citadas abaixo", context: "Onde usei" },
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
      gateRunning: "running",
      gatePassed: "ok",
      gateReplay: "Run again",
      autoplayPause: "Pause auto-advance",
      autoplayPlay: "Resume auto-advance",
    },
    stack: { marqueeLabel: "Technologies mentioned below", context: "Where I used it" },
    contact: { consoleTitle: "~/contact · new message", directTitle: "Direct" },
  },
};
