import type { CaseId, Locale } from "./types";

/**
 * Textos de busca e compartilhamento: descrições curtas (140–160 caracteres, o que o
 * Google mostra), resumos e números das imagens OG, alt das imagens e datas reais dos
 * estudos (sitemap, JSON-LD e og:article). Sem meta keywords (o Google a ignora). Os títulos continuam em
 * pt.ts/en.ts (`meta.title`), que seguem a fonte única do conteúdo.
 *
 * Nada aqui pode citar cliente interno, nome de projeto da empresa, número de
 * repositórios da empresa, e-mail ou repositório privado.
 */

export type CaseSeo = {
  /** Meta description (≤ 160). */
  description: string;
  /** Linha de resumo da imagem OG. */
  ogSummary: string;
  /** Número-chave da imagem OG, em lima. */
  ogMetric: string;
  ogAlt: string;
  /** Seção do og:article e do JSON-LD. */
  section: string;
  /** Nome curto do atalho do app instalado (manifest shortcuts[].short_name): ≤ 12
   *  caracteres, escrito à mão, sem cortar palavra. */
  appShortName: string;
};

export type SeoStrings = {
  home: { description: string; ogSummary: string; ogMetric: string; ogAlt: string; ogKicker: string };
  /** Alt da imagem genérica usada por termos e privacidade. */
  pageOgAlt: string;
  cases: Record<CaseId, CaseSeo>;
  jobTitle: string;
  breadcrumbHome: string;
  breadcrumbWork: string;
  /** Rodapé das imagens OG. */
  ogByline: string;
};

/** Datas de publicação e da última revisão de conteúdo de cada estudo (ISO, fuso de Brasília). */
export const caseDates: Record<CaseId, { publishedIso: string; updatedIso: string }> = {
  "community-memory": { publishedIso: "2026-12-02", updatedIso: "2026-12-03" },
  "foco-contabilidade": { publishedIso: "2026-11-30", updatedIso: "2026-12-03" },
  "mapa-de-projeto": { publishedIso: "2026-11-30", updatedIso: "2026-12-03" },
};

/**
 * Data de conteúdo (AAAA-MM-DD) como data e hora ISO 8601 com fuso de Brasília: o mesmo
 * formato no article:published_time e no JSON-LD (uma fonte só para as duas).
 */
export const isoDateTime = (date: string) => `${date}T12:00:00-03:00`;

/** Tecnologias públicas para o `knowsAbout` do JSON-LD (as mesmas do hero). */
export const knowsAbout = [
  "TypeScript",
  "Node.js",
  "NestJS",
  "Next.js",
  "React",
  "React Native (Expo)",
  "Electron",
  "Python",
  "PostgreSQL",
  "AI coding agents",
  "Model Context Protocol (MCP)",
  "Retrieval-augmented generation (RAG)",
];

/** Perfis públicos (sameAs do JSON-LD). */
export const sameAs = ["https://github.com/DevMarceloAndrade", "https://www.linkedin.com/in/dev-marcelo-leal/"];

export const seo: Record<Locale, SeoStrings> = {
  pt: {
    home: {
      description:
        "Full stack que trabalha com agentes de IA. Três estudos de caso: seis apps para a Foco Contabilidade, o ecossistema de IA de um time e um mapa de código.",
      ogSummary: "Construo APIs e apps web, mobile e desktop com agentes de IA.",
      ogMetric: "3 estudos de caso · 7 agentes · 6 apps",
      ogAlt: "Marcelo Leal, desenvolvedor full stack que trabalha com agentes de IA, e os três estudos de caso do site.",
      ogKicker: "portfólio",
    },
    pageOgAlt: "Marcelo Leal, desenvolvedor full stack: cartão do site com os três estudos de caso.",
    cases: {
      "community-memory": {
        description:
          "Estudo de caso: o ecossistema de IA que criei para um time. Memória versionada em Git, hooks que decidem quem escreve, mapas de código e um MCP para 7 agentes.",
        ogSummary: "Memória versionada em Git, hooks, mapas de código e um MCP que os agentes consultam.",
        ogMetric: "7 agentes integrados",
        ogAlt: "Estudo 01, Ecossistema de IA do time: memória, mapas de código e um MCP para 7 agentes.",
        section: "Estudo de caso",
        appShortName: "Ecossistema",
      },
      "foco-contabilidade": {
        description:
          "Estudo de caso: seis apps para um escritório de contabilidade (API NestJS, Next.js, Android e desktop), por um desenvolvedor com agentes de IA. 6.869 commits.",
        ogSummary: "API, painel, portal, dois apps Android e um desktop, com agentes de IA.",
        ogMetric: "6.869 commits · 85 dias",
        ogAlt: "Estudo 02, Foco Contabilidade: seis aplicações feitas com agentes de IA, 6.869 commits.",
        section: "Estudo de caso",
        appShortName: "Foco",
      },
      "mapa-de-projeto": {
        description:
          "RAG lexical para agentes de código: uma linha por fato, consultas de até 350 tokens e, em 18 cenários, ≈67× menos tokens estimados que sem o mapa.",
        ogSummary: "Uma linha por fato do repositório; a evidência volta em até 350 tokens.",
        ogMetric: "≈67× menos tokens",
        ogAlt: "Estudo 03, Mapa de Projeto: RAG lexical para agentes de código, cerca de 67 vezes menos tokens.",
        section: "Estudo de caso",
        appShortName: "Mapa",
      },
    },
    jobTitle: "Desenvolvedor full stack",
    breadcrumbHome: "Início",
    breadcrumbWork: "Trabalho",
    ogByline: "Marcelo Leal · Desenvolvedor full stack",
  },
  en: {
    home: {
      description:
        "Full-stack developer who works with AI coding agents. Three case studies: six apps for an accounting firm, a team's AI dev ecosystem and a code map for agents.",
      ogSummary: "I build APIs and web, mobile and desktop apps with AI coding agents.",
      ogMetric: "3 case studies · 7 agents · 6 apps",
      ogAlt: "Marcelo Leal, a full-stack developer who works with AI coding agents, and the site's three case studies.",
      ogKicker: "portfolio",
    },
    pageOgAlt: "Marcelo Leal, full-stack developer: the site card with the three case studies.",
    cases: {
      "community-memory": {
        description:
          "Case study: the AI dev ecosystem I built for a team. Memory versioned in Git, hooks that govern who writes, code maps and a read-only MCP server for 7 agents.",
        ogSummary: "Memory versioned in Git, hooks, code maps and an MCP server the agents query.",
        ogMetric: "7 agents integrated",
        ogAlt: "Case study 01, Team AI ecosystem: memory, code maps and an MCP server for 7 agents.",
        section: "Case study",
        appShortName: "AI ecosystem",
      },
      "foco-contabilidade": {
        description:
          "Case study: six apps for an accounting firm (NestJS API, Next.js, Android and desktop), by one developer with AI agents: 6,869 commits, nearly all in 85 days.",
        ogSummary: "API, dashboard, portal, two Android apps and a desktop app, with AI agents.",
        ogMetric: "6,869 commits · 85 days",
        ogAlt: "Case study 02, Foco Contabilidade: six apps built with AI agents, 6,869 commits.",
        section: "Case study",
        appShortName: "Foco",
      },
      "mapa-de-projeto": {
        description:
          "Case study: lexical RAG for coding agents. One line per fact and queries within 350 tokens; in 18 scenarios, ≈67× fewer estimated tokens than with no map.",
        ogSummary: "One line per fact in the repository; evidence comes back within 350 tokens.",
        ogMetric: "≈67× fewer tokens",
        ogAlt: "Case study 03, Project Map: lexical RAG for coding agents, about 67 times fewer tokens.",
        section: "Case study",
        appShortName: "Project Map",
      },
    },
    jobTitle: "Full-stack developer",
    breadcrumbHome: "Home",
    breadcrumbWork: "Work",
    ogByline: "Marcelo Leal · Full-stack developer",
  },
};
