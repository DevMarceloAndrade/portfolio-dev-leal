/**
 * Tipos do conteúdo do site (PT e EN).
 *
 * Regras para quem integra:
 * - `pt.ts` e `en.ts` exportam um `SiteContent` cada; a forma é idêntica.
 * - Todo número exibido vem de estudo.json com as correções aplicadas.
 *   Cada `Metric` traz `method` (como foi medido). Não remova esse campo da UI.
 * - Figuras de imagem usam `key`; o mapeamento key → arquivo fica fora daqui.
 * - Valores numéricos crus (para Intl.NumberFormat) só aparecem em `QuerySection`
 *   e em `DataTable.rows[].values`; o resto já vem formatado por idioma.
 */

export type Locale = "pt" | "en";

/** Link simples. `external: true` abre em nova aba com rel="noopener". */
export interface LinkItem {
  label: string;
  href: string;
  external?: boolean;
}

/** Metadados de uma página (title/description e Open Graph). */
export interface PageMeta {
  title: string;
  description: string;
  /** Texto alternativo da imagem OG desta página. */
  ogAlt?: string;
}

/** Número com procedência. `value` já formatado para o idioma. */
export interface Metric {
  value: string;
  label: string;
  /** Como foi medido, curto. Aparece como nota de rodapé ou na margem. */
  method: string;
  /**
   * Valor composto, uma parte por linha (ex.: 733 portal · 406 painel).
   * Quando existe, a interface mostra as partes rotuladas em vez de `value`.
   */
  parts?: { value: string; unit: string }[];
  /** Número de apoio: vai para a lista compacta, não para o destaque. */
  minor?: boolean;
}

/* ------------------------------------------------------------------ */
/* Navegação, cabeçalho e rodapé                                       */
/* ------------------------------------------------------------------ */

export interface NavContent {
  skipToContent: string;
  homeAriaLabel: string;
  primaryAriaLabel: string;
  items: { id: HomeSectionId; label: string }[];
  language: {
    /** Rótulo curto exibido (ex.: "EN"). */
    label: string;
    /** Nome completo do idioma de destino, para aria-label. */
    ariaLabel: string;
    targetLocale: Locale;
  };
  contactCta: string;
}

export interface FooterContent {
  /** Ex.: "Atualizado em 29 de novembro de 2026". */
  updated: string;
  /** Data ISO correspondente, para <time dateTime>. */
  updatedIso: string;
  copyright: string;
  legalLinks: LinkItem[];
  /** Link para o código do site. Omitido enquanto o histórico do repositório não for limpo. */
  sourceLink?: LinkItem;
  colophon: string;
}

/* ------------------------------------------------------------------ */
/* Home                                                                */
/* ------------------------------------------------------------------ */

export type HomeSectionId =
  | "sobre"
  | "trabalho"
  | "consulta"
  | "metodo"
  | "trajetoria"
  | "stack"
  | "arquivo"
  | "contato";

/** Cabeçalho de seção: rótulo em mono (caixa-alta) + título. */
export interface SectionHeading {
  id: HomeSectionId;
  /** Ex.: "§ 2 · Trabalho". */
  label: string;
  title: string;
  /** Trecho do título em destaque; precisa aparecer literalmente em title. */
  highlight?: string;
  intro?: string;
}

export interface HeroContent {
  name: string;
  role: string;
  /** Uma frase de posicionamento, específica e verificável. */
  positioning: string;
  /** Versão curta (celular): cabe em 3 linhas e deixa os dois CTAs na primeira dobra. */
  positioningShort: string;
  /** Situação atual, ex.: "Desenvolvedor full stack na SGA, desde 2026." */
  current: string;
  /** Linhas curtas de metadados (mono); cada linha é uma lista de itens que não quebram por dentro. */
  meta: string[][];
  links: {
    contact: LinkItem;
    linkedin: LinkItem;
    github: LinkItem;
    /** Só quando houver um currículo atualizado para publicar. */
    cv?: LinkItem;
  };
}

export interface WorkIndexEntry {
  /** "01", "02", "03". */
  number: string;
  caseId: CaseId;
  title: string;
  /** Período real do trabalho, ex.: "jul 2026 – hoje". Sem ele, o cartão não mostra data. */
  period?: string;
  /** Uma linha de resultado medido. */
  result: string;
  /** Procedência curta do número da linha de resultado. */
  resultMethod: string;
  tags: string[];
  linkLabel: string;
}

export interface QuerySuggestion {
  /** Texto enviado ao ranking (o índice é em português nos dois idiomas). */
  query: string;
  /** Benchmark medido para este tema, quando existe. */
  benchmark?: {
    scenario: string;
    repo: string;
    withoutMapTokens: number;
    withMapTokens: number;
    withoutMapReads: number;
    withoutMapPrecision: number;
  };
}

/** Strings e dados da "Consulta ao mapa" (peça interativa). */
export interface QuerySection {
  heading: SectionHeading;
  prompt: {
    inputLabel: string;
    placeholder: string;
    submit: string;
    clear: string;
    suggestionsLabel: string;
    languageNote?: string;
  };
  initialQuery: string;
  suggestions: QuerySuggestion[];
  results: {
    caption: string;
    columns: { rank: string; kind: string; key: string; path: string; score: string; tokens: string };
    empty: string;
    /** Use {count}. Singular e plural escolhidos por Intl.PluralRules. */
    skipped: { one: string; other: string };
    /** Use {tokens} e {left}. Linha esmaecida de um item pulado. */
    skippedItem: string;
    /** Marca da linha do fato curado promovido para o 3º lugar. */
    reservedTag: string;
    /** Nota de rodapé que explica a reserva do fato. */
    reservedNote: string;
    /** Unidades curtas para a linha compacta do celular. */
    units: { score: string; tokens: string };
    /** Botão que mostra as linhas completas do índice. */
    expandLines: string;
    /** Marca do texto cortado pelo próprio query_map (limite por linha). */
    cutTag: string;
    /** Mensagem quando o índice não carrega. */
    loadError: string;
    /** Use {used} e {budget}. Ex.: "338 / 350 tokens". */
    budgetTemplate: string;
    budgetLabel: string;
    /** Use {count}, {query}, {used} e {budget}. Texto da região aria-live. */
    liveTemplate: string;
    /** Use {count}. */
    countTemplate: string;
  };
  comparison: {
    title: string;
    withoutLabel: string;
    withLabel: string;
    readsLabel: string;
    precisionLabel: string;
    /** Use {scenario} e {repo}. */
    scenarioTemplate: string;
    totalsLabel: string;
    /** Unidade exibida depois dos números de tokens. */
    tokensUnit: string;
    totals: { scenarios: number; repos: number; withoutMapTokens: number; withMapTokens: number };
    source: string;
    caveats: string[];
  };
  algorithm: {
    title: string;
    steps: string[];
    weightsLabel: string;
    weights: { field: string; weight: number }[];
    tokenRule: string;
  };
  subsetNote: string;
}

export interface MethodStep {
  /** "1", "2"... */
  number: string;
  title: string;
  /** A regra do passo numa frase: é o texto da aba do protocolo (o painel não a repete). */
  rule: string;
  body: string;
  /** Regras do passo em linhas curtas, logo abaixo do corpo (para quem passa o olho). */
  points?: string[];
  /** Artefato concreto do passo (arquivo, comando). Mono. */
  artifact?: string;
  /** Esqueleto do artefato (só a forma, tirada do texto do passo), quando o passo não tem números. */
  outline?: string[];
  /** Números medidos deste passo, mostrados na margem ao lado dele. */
  notes?: Metric[];
  /** O passo é o gate: a coluna da direita mostra o gate rodando (`MethodSection.gate`). */
  runsGate?: boolean;
  /** Papel deste passo ("dono", "implementador"...). Aparece no rodapé do painel. */
  role: string;
  /** Quem ocupou o papel no Foco (agentes ou "eu"). Acende o passo quando o agente é escolhido. */
  agents?: string[];
}

/** Um agente de código da faixa do Método e do comando `agentes`. */
export interface AgentInfo {
  id: string;
  name: string;
  /** Monograma de 2–3 letras da ficha. */
  mono: string;
  /** Uma linha para a listagem curta do terminal. */
  short: string;
  /** "ok": integração homologada na memória do time; "testing": em homologação. */
  status: "ok" | "testing";
  /** Tipo de integração com a memória do time (o rótulo curto da ficha). */
  integration: string;
  /** Papéis que já ocupou. */
  roles: string[];
  /** Onde entra, uma linha por contexto ("Foco: …", "Empresa: …"). */
  where: { context: string; text: string }[];
}

export interface AgentRail {
  title: string;
  /** Convite antes da primeira escolha (a bancada abre recolhida: só as fichas). */
  prompt: string;
  hint: string;
  legend: { ok: string; testing: string };
  items: AgentInfo[];
  note: string;
  /** Dica quando o agente entrou em passos do Foco ({name}). */
  hintSteps: string;
  /** Rótulos fixos das duas linhas do detalhe (iguais para todos os agentes). */
  rows: { foco: string; company: string };
  /** Quando a linha não se aplica ao agente. */
  none: string;
  /** Linha "No Foco" de um agente que não entrou no Foco. */
  noneFoco: string;
}

export interface MethodSection {
  heading: SectionHeading;
  /** Logo abaixo do título: o que um time ganha, antes do mecanismo. */
  lead: string;
  steps: MethodStep[];
  /** Rótulo dos números de cada passo, ex.: "Medido no Foco". */
  measuredLabel: string;
  /** A bancada de agentes, depois do protocolo e recolhida até a primeira escolha. */
  agents: AgentRail;
  /**
   * Prova do Foco: uma manchete (o número com a melhor história e um exemplo concreto) e os
   * números de apoio, menores. O rótulo diz de onde vêm, com a escala.
   */
  proof: {
    label: string;
    headline: Metric;
    example: string;
    support: Metric[];
    link: LinkItem;
  };
  /** Bloco "na empresa": o que o time já usa, ao lado da prova do Foco. */
  team: {
    label: string;
    title: string;
    /** Número do time com o mesmo peso dos números de apoio do Foco (valor grande + como medi). */
    metric?: Metric;
    points: string[];
    link: LinkItem;
  };
  /** O gate rodando, na coluna da direita do passo marcado com `runsGate`. */
  gate: { title: string; sequence: string[] };
}

export interface Experience {
  id: string;
  /** Ex.: "2023–2025", "2026–", "jul 2026 – hoje". */
  period: string;
  /** Para <time>, quando houver ano. */
  startYear: number;
  role: string;
  org?: string;
  /** Descritor curto e neutro da organização (porte/setor), sem nome de produto. */
  orgNote?: string;
  summary: string;
  points: string[];
  /** Times e projetos, descritos só por função. */
  projects?: {
    title: string;
    items: {
      /** Domínio, em caixa-alta mono ("API · FIREBASE"). */
      label: string;
      what: string;
      /** As provas da frente, todas no próprio card (o item da frente, logo abaixo, fica só com o mecanismo). */
      stats?: Metric[];
      tags: string[];
      /** Tags que são diferencial (AWS, NFC-e): chip com acento. */
      key?: string[];
      /** Linha principal do cargo (ecossistema, mapas): vem primeiro, com acento. */
      highlight?: boolean;
      when?: string;
      link?: LinkItem;
    }[];
  };
  link?: LinkItem;
}

export interface StackGroup {
  id: "front" | "back" | "dados" | "mobile-desktop" | "ia" | "infra";
  title: string;
  /** Uma ou duas frases sobre onde usei; tecnologias entre crases viram mono. */
  body: string;
}

export interface Archive {
  id: string;
  title: string;
  period: string;
  stack: string[];
  line: string;
  links: LinkItem[];
}

export interface ContactFormContent {
  heading: SectionHeading;
  lead: string;
  directLinks: LinkItem[];
  fields: {
    name: { label: string; placeholder: string; optional: string };
    email: { label: string; placeholder: string };
    message: { label: string; placeholder: string; hint: string };
    /** Campo-isca escondido para robôs. */
    honeypot: { label: string };
  };
  submit: string;
  sending: string;
  success: { title: string; body: string };
  errors: {
    invalidEmail: string;
    messageTooShort: string;
    rateLimited: string;
    server: string;
    network: string;
  };
  privacyNote: { before: string; linkLabel: string; after: string };
}

/** "Quem sou": o retrato (planta → foto) e a ficha curta para quem recruta. */
export interface AboutContent {
  heading: SectionHeading;
  /** Uma frase, logo abaixo do título. */
  lead: string;
  /** Linhas da ficha: rótulo curto em mono + uma ou duas frases sobre como ele trabalha e pensa.
   *  Só o que o site já sustenta; a prova (números, nomes) fica no link, para não repetir o hero
   *  nem as seções seguintes. */
  facts: { id: string; label: string; text: string; link?: { label: string; case?: CaseId; section?: HomeSectionId } }[];
  /** Texto alternativo da foto (o que se vê nela). */
  photoAlt: string;
  /** Lido depois do alt: a planta técnica sobre a mesma foto e como alternar. */
  planNote: string;
}

export interface HomeContent {
  hero: HeroContent;
  about: AboutContent;
  work: { heading: SectionHeading; entries: WorkIndexEntry[] };
  query: QuerySection;
  method: MethodSection;
  trajectory: { heading: SectionHeading; items: Experience[] };
  stack: { heading: SectionHeading; groups: StackGroup[]; note: string };
  archive: { heading: SectionHeading; items: Archive[]; note: string };
  contact: ContactFormContent;
}

/* ------------------------------------------------------------------ */
/* Estudos de caso                                                     */
/* ------------------------------------------------------------------ */

export type CaseId = "foco-contabilidade" | "community-memory" | "mapa-de-projeto";

export interface CaseHeader {
  /** "Estudo 01". */
  kicker: string;
  title: string;
  /** Parágrafo de abertura (dek). */
  dek: string;
  marginalia: {
    role: string;
    /** Sem ele, a marginália pula a linha de período. */
    period?: string;
    status: string;
    stack: string[];
    links: LinkItem[];
    /** Linha usada quando não há link público. */
    linksNote?: string;
  };
}

export interface DiagramNode {
  id: string;
  label: string;
  sub?: string;
  /** Posição em grade: coluna 0..3 e linha 0..4 (meia linha vale, ex.: 1.5). */
  col: number;
  row: number;
  /** Nó tracejado = especificado/não implementado ou externo. */
  variant?: "default" | "external" | "planned" | "accent";
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
}

export interface Architecture {
  intro: string;
  caption: string;
  /** Legenda do layout empilhado do celular, quando a de cima fala de posições do desenho. */
  mobileCaption?: string;
  /** Descrição textual completa do diagrama, para leitores de tela. */
  summary: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  legend?: { variant: NonNullable<DiagramNode["variant"]>; label: string }[];
  /** No celular o diagrama vira blocos empilhados por coluna ou por linha da grade. */
  mobileFlow: "col" | "row";
  /**
   * Ordem do fluxo no celular, uma linha de blocos por item (ids de nós). Nós
   * que ficam de fora aparecem como ramo lateral junto do nó que alimentam.
   * Sem ela, vale `mobileFlow`.
   */
  mobileRows?: string[][];
  /**
   * "lanes": sem barramento de entrada (fan-in); cada ligação que chega a um
   * mesmo nó tem o próprio corredor, e o rótulo das retas fica junto do destino.
   */
  routing?: "lanes";
  notes: string[];
}

/** Registro de decisão (formato ADR). */
export interface Decision {
  id: string;
  title: string;
  context: string;
  decision: string;
  consequence: string;
  /** Onde a decisão está no código/documentos (sem caminhos absolutos). */
  evidence?: string;
}

/** Parágrafo com cabeça embutida opcional e, opcionalmente, uma nota de margem. */
export type Paragraph =
  | string
  | {
      head?: string;
      text: string;
      note?: string;
      /** Detalhe recolhido num <details> (o cartão fica com 2–3 linhas). */
      more?: string;
      /** Camada da abordagem; um subtítulo abre cada camada nova. */
      layer?: string;
      /** Marco da régua de evolução (índice em `evolution.steps`): os cartões ficam sob o marco. */
      stage?: number;
    };

export type Figure =
  /** Alt e legenda por idioma vêm de `figures.ts` (manifesto das capturas). */
  | { kind: "image"; key: string }
  | { kind: "code"; key: string; caption: string; language: string; code: string; /** Cabeçalho da janela no lugar da linguagem (ex.: "sessão · zsh"). */ title?: string };

export interface DataTable {
  caption: string;
  columns: string[];
  /** `cells` já formatadas; `values` crus para um gráfico opcional. */
  rows: { cells: string[]; values?: { without: number; with: number } }[];
  note: string;
}

export interface CaseStudy {
  id: CaseId;
  slug: string;
  meta: PageMeta;
  header: CaseHeader;
  problem: string[];
  approach: Paragraph[];
  /** Régua de evolução acima da abordagem (marcos em ordem). */
  evolution?: { title: string; steps: { label: string; sub?: string }[] };
  /** Rótulo do <details> dos cartões da abordagem. */
  approachMore?: string;
  architecture: Architecture;
  /** Grafo de camadas do motor (figura interativa), quando o estudo tem um. */
  layers?: { title: string; caption: string; nodes: DiagramNode[]; edges: DiagramEdge[] };
  decisions: Decision[];
  numbers: Metric[];
  /** Régua de números grandes (um número, uma legenda) antes dos cartões. */
  headline?: { stats: { value: string; unit: string; sub?: string }[]; method: string };
  numbersNote?: string;
  table?: DataTable;
  figures: Figure[];
  notYet: string[];
  next: { caseId: CaseId; label: string; title: string };
}

export interface CaseUi {
  backToIndex: string;
  onThisPage: string;
  sections: {
    problem: string;
    approach: string;
    architecture: string;
    decisions: string;
    numbers: string;
    figures: string;
    notYet: string;
    next: string;
  };
  marginalia: { role: string; period: string; status: string; stack: string; links: string };
  decision: { context: string; decision: string; consequence: string; evidence: string };
  metric: { method: string; more: string };
  figureLabel: string;
  diagramLabel: string;
  /** Título da lista de ligações (no celular, onde o desenho vira blocos). */
  diagramConnections: string;
  /** Rótulo do texto que descreve o diagrama por extenso. */
  diagramDescription: string;
  tableLabel: string;
}

/* ------------------------------------------------------------------ */
/* Páginas legais                                                      */
/* ------------------------------------------------------------------ */

export interface LegalSection {
  title: string;
  paragraphs: string[];
  list?: string[];
}

export interface LegalPage {
  id: "terms" | "privacy";
  slug: string;
  meta: PageMeta;
  title: string;
  updated: string;
  updatedIso: string;
  intro: string;
  sections: LegalSection[];
}

/* ------------------------------------------------------------------ */
/* Raiz                                                                */
/* ------------------------------------------------------------------ */

export interface SitePaths {
  /** "" para PT, "/en" para EN. */
  base: string;
  home: string;
  /** Segmento dos estudos: "trabalho" | "work". */
  workSegment: string;
  terms: string;
  privacy: string;
}

export interface SiteContent {
  locale: Locale;
  /** Valor para <html lang>. */
  htmlLang: string;
  /** Para og:locale. */
  ogLocale: string;
  paths: SitePaths;
  /** Âncora (atributo id) de cada seção da home neste idioma. */
  sectionAnchors: Record<HomeSectionId, string>;
  site: { name: string; url: string; author: string };
  meta: {
    home: PageMeta;
    titleTemplate: string;
    notFound: PageMeta;
  };
  nav: NavContent;
  footer: FooterContent;
  home: HomeContent;
  caseUi: CaseUi;
  cases: Record<CaseId, CaseStudy>;
  caseOrder: CaseId[];
  legal: { terms: LegalPage; privacy: LegalPage };
  notFound: { title: string; body: string; backLabel: string };
}
