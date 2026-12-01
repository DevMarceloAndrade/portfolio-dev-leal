import type { SiteContent } from "./types";

/**
 * Conteúdo em português (padrão, servido em `/`).
 * Números: estudo.json com as correções de results[].verdict.corrections.
 */
export const pt: SiteContent = {
  locale: "pt",
  htmlLang: "pt-BR",
  ogLocale: "pt_BR",
  paths: {
    base: "",
    home: "/",
    workSegment: "trabalho",
    terms: "/termos",
    privacy: "/privacidade",
  },
  sectionAnchors: {
    trabalho: "trabalho",
    consulta: "consulta",
    metodo: "metodo",
    trajetoria: "trajetoria",
    stack: "stack",
    arquivo: "arquivo",
    contato: "contato",
  },
  site: {
    name: "Marcelo Leal",
    url: "https://marceloandradedev.vercel.app",
    author: "Marcelo Leal",
  },
  meta: {
    home: {
      title: "Marcelo Leal — Desenvolvedor full stack",
      description:
        "Estudos de caso de um desenvolvedor full stack que trabalha com agentes de IA: seis aplicações para a Foco Contabilidade, uma memória técnica para agentes e um mapa de código que gastou ≈67× menos tokens estimados que uma linha de base ingênua sem mapa, num benchmark de 18 cenários com gabarito próprio.",
      ogAlt: "Marcelo Leal, desenvolvedor full stack. Índice de estudos de caso.",
    },
    titleTemplate: "%s · Marcelo Leal",
    notFound: {
      title: "Página não encontrada",
      description: "Este endereço não existe ou mudou de lugar.",
    },
  },

  /* ---------------------------------------------------------------- */
  nav: {
    skipToContent: "Pular para o conteúdo",
    homeAriaLabel: "Marcelo Leal, página inicial",
    primaryAriaLabel: "Seções",
    items: [
      { id: "trabalho", label: "Trabalho" },
      { id: "consulta", label: "Consulta" },
      { id: "metodo", label: "Método" },
      { id: "trajetoria", label: "Trajetória" },
      { id: "stack", label: "Stack" },
      { id: "contato", label: "Contato" },
    ],
    language: { label: "EN", ariaLabel: "Read this page in English", targetLocale: "en" },
    contactCta: "Contato",
  },

  footer: {
    updated: "Atualizado em 29/11/2026",
    updatedIso: "2026-11-29",
    copyright: "© 2026 Marcelo Leal",
    legalLinks: [
      { label: "Termos de uso", href: "/termos" },
      { label: "Privacidade", href: "/privacidade" },
    ],
    colophon: "Composto em Space Grotesk, Inter e JetBrains Mono.",
  },

  /* ---------------------------------------------------------------- */
  home: {
    hero: {
      name: "Marcelo Leal",
      role: "Desenvolvedor full stack",
      positioning:
        "Construo API, web, mobile e desktop trabalhando com agentes de IA, e as ferramentas que deixam esse trabalho verificável: uma memória técnica versionada para agentes e um mapa de código que entrega a evidência de uma tarefa dentro de um orçamento de 350 tokens.",
      positioningShort:
        "Construo API, web, mobile e desktop com agentes de IA, e as ferramentas que tornam esse trabalho verificável.",
      current: "Desenvolvedor na SGA desde 2026.",
      meta: [
        ["TypeScript", "NestJS", "Next.js", "Expo", "Electron"],
        ["LLM", "MCP", "RAG lexical", "agentes de código"],
      ],
      links: {
        contact: { label: "Escrever para mim", href: "#contato" },
        linkedin: {
          label: "LinkedIn",
          href: "https://www.linkedin.com/in/dev-marcelo-leal/",
          external: true,
        },
        github: { label: "GitHub", href: "https://github.com/DevMarceloAndrade", external: true },
      },
    },

    work: {
      heading: {
        id: "trabalho",
        label: "§ 1 · Trabalho",
        title: "Três estudos de caso",
        intro:
          "Cada estudo traz problema, arquitetura, decisões no formato ADR, números com o método de medição e o que ainda não está pronto.",
      },
      entries: [
        {
          number: "01",
          caseId: "foco-contabilidade",
          title: "Foco Contabilidade",
          period: "set–nov 2026",
          result:
            "Seis aplicações e 6.869 commits, quase todos em 85 dias, como único desenvolvedor trabalhando com agentes de IA. Em homologação.",
          resultMethod: "git log --all nos 6 repositórios",
          tags: ["NestJS", "Next.js 16", "Expo", "Electron", "agentes"],
          linkLabel: "Ler o estudo",
        },
        {
          number: "02",
          caseId: "community-memory",
          title: "Community Memory",
          period: "2026–",
          result:
            "Memória técnica para agentes de código: 271 arquivos Python, ≈2,2 mil casos de teste escritos e 4 tools MCP somente leitura.",
          resultMethod: "contagem sobre o manifesto do motor original",
          tags: ["Python", "MCP", "SQLite FTS5", "hooks"],
          linkLabel: "Ler o estudo",
        },
        {
          number: "03",
          caseId: "mapa-de-projeto",
          title: "Mapa de Projeto (RAG lexical)",
          period: "nov 2026",
          result:
            "408.035 → 6.072 tokens estimados para achar a evidência de 18 tarefas (≈67× menos que uma busca ingênua sem mapa), com precisão 1,00 contra gabarito próprio.",
          resultMethod: "benchmark_map.py em 4 repositórios do Foco",
          tags: ["RAG lexical", "Python", "Claude Code hooks"],
          linkLabel: "Ler o estudo",
        },
      ],
    },

    query: {
      heading: {
        id: "consulta",
        label: "§ 2 · Consulta",
        title: "Consulta ao mapa",
        intro:
          "O mesmo ranking do query_map.py, rodando no seu navegador sobre um recorte saneado do índice do app da equipe do Foco. A primeira consulta já vem respondida.",
      },
      prompt: {
        inputLabel: "Consulta ao mapa de código",
        placeholder: "descreva a tarefa em poucas palavras",
        submit: "Consultar",
        clear: "Limpar",
        suggestionsLabel: "Experimente",
      },
      initialQuery: "fila de atendimento",
      suggestions: [
        { query: "fila de atendimento" },
        {
          query: "sessão token renovação",
          benchmark: {
            scenario: "Sessão, token e renovação",
            repo: "app da equipe",
            withoutMapTokens: 19743,
            withMapTokens: 333,
            withoutMapReads: 574,
            withoutMapPrecision: 1,
          },
        },
        {
          query: "canais de notificação e som",
          benchmark: {
            scenario: "Canais de notificação e som",
            repo: "app da equipe",
            withoutMapTokens: 7765,
            withMapTokens: 338,
            withoutMapReads: 574,
            withoutMapPrecision: 1,
          },
        },
        {
          query: "atualização do apk",
          benchmark: {
            scenario: "Atualização do APK dentro do app",
            repo: "app da equipe",
            withoutMapTokens: 3216,
            withMapTokens: 339,
            withoutMapReads: 574,
            withoutMapPrecision: 0.8,
          },
        },
        {
          query: "abas e seções do painel",
          benchmark: {
            scenario: "Abas e seções do painel",
            repo: "app da equipe",
            withoutMapTokens: 59786,
            withMapTokens: 334,
            withoutMapReads: 574,
            withoutMapPrecision: 0.75,
          },
        },
      ],
      results: {
        caption: "Evidência ranqueada",
        columns: { rank: "#", kind: "tipo", key: "chave", path: "caminho", score: "pontos", tokens: "tokens" },
        empty: "Nenhum registro casou com esses termos. Tente o nome de uma tela, rota ou símbolo.",
        skipped: {
          one: "1 registro pulado por não caber no orçamento.",
          other: "{count} registros pulados por não caberem no orçamento.",
        },
        skippedItem: "pulado: {tokens} tokens, sobravam {left}",
        reservedTag: "fato reservado ↑",
        reservedNote:
          "↑ O melhor fato curado do MAP.md sobe para o 3º lugar quando tem ao menos 35% dos pontos do primeiro. É a regra de reserva do query_map.py, por isso a coluna de pontos não é monotônica.",
        units: { score: "pts", tokens: "tok" },
        expandLines: "Linhas completas",
        cutTag: "[limite de 110 caracteres do query_map]",
        loadError: "O índice não carregou. Confira a conexão e tente de novo.",
        budgetTemplate: "{used} / {budget} tokens",
        budgetLabel: "Orçamento",
        liveTemplate: "{count} resultados para “{query}”, {used} de {budget} tokens.",
        countTemplate: "{count} linhas",
      },
      comparison: {
        title: "O que o benchmark mediu",
        withoutLabel: "sem mapa ≈",
        withLabel: "com mapa ≈",
        readsLabel: "arquivos abertos sem mapa",
        precisionLabel: "precisão sem mapa",
        scenarioTemplate: "Cenário “{scenario}”, {repo}",
        totalsLabel: "Todos os cenários",
        tokensUnit: "tokens",
        totals: { scenarios: 18, repos: 4, withoutMapTokens: 408035, withMapTokens: 6072 },
        source: "Fonte: benchmark_map.py, rodado nos repositórios do Foco em 29/11/2026.",
        caveats: [
          "Tokens estimados como caracteres ÷ 3,8, não por tokenizador.",
          "Sem mapa = linha de base ingênua que abre inteiros os arquivos que citam os termos.",
          "Cenários e gabarito escritos por mim.",
        ],
      },
      algorithm: {
        title: "Como pontua, passo a passo",
        steps: [
          "Quebra a consulta em termos, tira stop words em português, expande aliases do domínio e singulariza.",
          "Soma pontos por campo em que cada termo aparece.",
          "Dá bônus a registros que levam direto ao arquivo e a quem cobre mais termos distintos.",
          "Preenche o orçamento na ordem do ranking. O item que não cabe é pulado, e a lista continua.",
        ],
        weightsLabel: "Pesos por campo",
        weights: [
          { field: "kind", weight: 8 },
          { field: "key", weight: 7 },
          { field: "symbol", weight: 6 },
          { field: "path", weight: 5 },
          { field: "scope", weight: 3 },
          { field: "methods", weight: 3 },
          { field: "text", weight: 2 },
        ],
        tokenRule: "tokens ≈ caracteres ÷ 3,8",
      },
      subsetNote:
        "O recorte é menor que o índice real (1.164 registros) e foi saneado: sem identificador de pacote, nome de cliente nem código de tarefa, e as rotas da API viraram <rota>. Por isso as pontuações não batem uma a uma com as do query_map.py rodando no índice completo.",
    },

    method: {
      heading: {
        id: "metodo",
        label: "§ 3 · Método",
        title: "Como trabalho com agentes",
        intro: "O processo que usei no Foco, de setembro a novembro de 2026.",
      },
      lead:
        "Trato os agentes de IA como um time pequeno com papéis fixos. Cada papel tem um contrato escrito, cada etapa roda isolada e nada chega à develop sem passar pelo mesmo gate.",
      notesTitle: "O que medi",
      measuredLabel: "Medido",
      steps: [
        {
          number: "1",
          title: "Plano",
          body:
            "Planos-mãe fixam marcos, decisões de arquitetura e critérios de aceite. Os cinco principais somam 2.902 linhas.",
          artifact: "PLANO-*.md",
          outline: ["# PLANO-<marco>.md", "## Marcos", "## Decisões de arquitetura", "## Critérios de aceite"],
        },
        {
          number: "2",
          title: "Etapas",
          body:
            "Cada plano vira arquivos de etapa com worktree, branch, horário de migração reservado e as regras que já custaram retrabalho. São 197 arquivos de etapa; contando filas e planos, a pasta tem 206 arquivos e 16.460 linhas. Cada etapa roda numa worktree própria, e as rodadas paralelas usam banco, porta e contêiner próprios.",
          artifact: "etapas/ETAPA-xx.md · git worktree",
          outline: ["# ETAPA-xx.md", "worktree: própria", "branch: própria", "migração: horário reservado", "## Regras que já custaram retrabalho"],
        },
        {
          number: "3",
          title: "Implementação",
          body:
            "Codex e agy (Gemini) implementam só dentro das worktrees da etapa e não fazem commit, push nem merge. A saída é um relatório JSON validado por schema: concluído, parcial ou bloqueado, testes rodados, dúvidas e riscos. “Parcial” honesto vale mais que “concluído” otimista.",
          artifact: "codex exec --output-schema relatorio.schema.json",
          notes: [
            {
              value: "107",
              label: "execuções do runner, com 50,9 h de agente e até 7 em paralelo, de 28/09 a 01/10/2026",
              method: "log do runner; início e fim pareados por script",
            },
            {
              value: "48 · 24 · 1",
              parts: [
                { value: "48", unit: "concluídos" },
                { value: "24", unit: "parciais" },
                { value: "1", unit: "bloqueado" },
              ],
              label: "relatórios dos implementadores, de 73 legíveis",
              method: "script sobre os JSON de saída",
            },
          ],
        },
        {
          number: "4",
          title: "Revisão",
          body:
            "O Claude Code revisa e grava as correções em commits separados do trabalho do implementador. Na API, o protocolo prevê 3 rodadas por item do inventário, cada uma com um agente novo que não viu as anteriores. O protocolo exige que cada correção comece por um teste que falha. Dúvida de regra fiscal ou trabalhista não é decidida pelo agente: vira severidade Q.",
          artifact: "revisao/PROTOCOLO.md",
          notes: [
            {
              value: "126",
              label: "rodadas de revisão em 55 itens da API, com 541 commits de correção",
              method: "relatórios de rodada versionados; git log por fix(rv-XX)",
            },
            {
              value: "≥\u200919",
              label: "achados P0 registrados nas rodadas",
              method: "piso: só 52 dos 126 relatórios têm tabela de severidade padronizada",
            },
            {
              value: "162 + 7",
              label: "decisões de regra de negócio tomadas pelo Claude com duas propostas independentes cada, mais itens reservados ao dono",
              method: "linhas das tabelas do documento de decisões",
            },
          ],
        },
        {
          number: "5",
          title: "Gate local",
          body:
            "Só mescla com “TUDO VERDE”. Um semáforo com flock deixa no máximo 2 passos pesados rodarem ao mesmo tempo, e só com 5 GB de RAM livres, numa máquina de 15 GB.",
          artifact: "verificar-develop.sh · pesado.sh",
          outline: ["$ verificar-develop.sh", "pesado.sh: flock, no máximo 2 passos pesados", "só com 5 GB de RAM livres", "→ TUDO VERDE: mescla"],
        },
      ],
      roles: [
        { who: "Claude Code", does: "planeja, revisa, corrige, mescla, promove e publica" },
        { who: "Codex e agy", does: "implementam etapas isoladas e entregam relatório com schema; não fazem commit" },
        {
          who: "Eu",
          does: "defino produto e arquitetura, decido o que é só do dono (pagamento, terceiros, publicação de APK) e respondo pelo resultado",
        },
      ],
      gate: {
        title: "O gate, em ordem",
        sequence: [
          "lint em 3 partes",
          "tsc",
          "build",
          "regra de arquitetura (dependency-cruiser)",
          "jest",
          "e2e com banco recriado",
          "TUDO VERDE",
        ],
        note:
          "O CI do GitHub existiu e chegou a ser ajustado (heap de 6 GB, e2e em 2 shards). Quando parou por cobrança, o gate virou um script local com os mesmos passos. O lint em 3 partes existe porque o projeto inteiro de uma vez passava de 6 GB de heap.",
      },
      evolution:
        "O método mudou no caminho. No fim de setembro, um runner em bash despachava Codex e agy em paralelo. De outubro em diante, as rodadas de revisão e os estudos passaram a ser conduzidos pelo Claude Code com subagentes. Defeito recorrente de agente vira regra escrita para o próximo: um `import type` que faz o Nest injetar undefined sem erro, uma migração regenerada por diff que apagou tabelas de outra etapa.",
      caseLink: { label: "Ver o método aplicado no estudo do Foco", href: "/trabalho/foco-contabilidade" },
    },

    trajectory: {
      heading: { id: "trajetoria", label: "§ 4 · Trajetória", title: "Trajetória" },
      items: [
        {
          id: "estudo",
          period: "2023–2025",
          startYear: 2023,
          role: "Estudo",
          summary: "Cerca de dois anos e meio de estudo, em três fases.",
          points: [
            "Front-end: JavaScript, TypeScript, React e Next.js.",
            "Back-end: Node, Express, Sequelize, NestJS, Prisma e SQL.",
            "Java e Spring Boot.",
            "Dois projetos completos desse período estão no Arquivo, no fim da página.",
          ],
        },
        {
          id: "sga",
          period: "2026–",
          startYear: 2026,
          role: "Desenvolvedor full stack",
          org: "SGA",
          summary: "Entrada no mercado, em time, logo antes da segunda onda de IA aplicada a código.",
          points: [
            "Tarefas no Jira, code review e Git com branches e revisão.",
            "Quando a segunda onda chegou, passei a trabalhar com LLM, MCP, RAG e agentes no dia a dia.",
          ],
        },
        {
          id: "memoria",
          period: "2026",
          startYear: 2026,
          role: "Da memória local ao Community Memory",
          summary: "A partir do segundo mês na SGA.",
          points: [
            "Comecei com uma pasta de .md para a IA não repetir o mesmo erro.",
            "Virou notas estruturadas para busca, conhecimento versionado e compartilhado, documentação viva e um mapa de código para economizar tokens de busca.",
            "Apresentei o conjunto à gestão como um ecossistema de desenvolvimento por IA.",
            "Separei o projeto como Community Memory, para não deixá-lo vinculado à empresa.",
          ],
          link: { label: "Ler o estudo: Community Memory", href: "/trabalho/community-memory" },
        },
        {
          id: "foco",
          period: "set–nov 2026",
          startYear: 2026,
          role: "Foco Contabilidade",
          org: "projeto independente",
          summary: "Seis aplicações para um escritório de contabilidade, como único desenvolvedor, com agentes de IA.",
          points: [
            "API NestJS, painel e portal em Next.js 16, dois apps Android em Expo e um desktop Electron.",
            "6.869 commits, quase todos em 85 dias; 90,8% com co-autoria do Claude.",
            "Em homologação.",
          ],
          link: { label: "Ler o estudo: Foco Contabilidade", href: "/trabalho/foco-contabilidade" },
        },
        {
          id: "mapa",
          period: "nov 2026",
          startYear: 2026,
          role: "Mapa de Projeto nos repositórios do Foco",
          summary:
            "Porte do mapa de código para os 6 repositórios em 07/11/2026, com um hook que, nas sessões do Claude Code, exige a consulta antes da primeira busca ampla.",
          points: [],
          link: { label: "Ler o estudo: Mapa de Projeto", href: "/trabalho/mapa-de-projeto" },
        },
      ],
    },

    stack: {
      heading: { id: "stack", label: "§ 5 · Stack", title: "Stack, por contexto de uso" },
      groups: [
        {
          id: "front",
          title: "Front-end",
          body: "Painel da equipe e portal do cliente do Foco: `Next.js 16` com App Router e `proxy.ts`, `React 19` com Server Components e Server Actions, `Tailwind CSS v4`. Cada resposta da API passa por `Zod`, e os testes são `Vitest` com Testing Library. Tudo em `TypeScript`.",
        },
        {
          id: "back",
          title: "Back-end",
          body: "A API do Foco é um monólito modular em `NestJS 11` com `Prisma 7` sobre `Node.js`: JWT, RBAC e SSE com ticket de uso único, testada com `Jest` e e2e com banco recriado. Nos projetos de estudo, `Express` com `Sequelize` e `Java` com `Spring Boot`.",
        },
        {
          id: "dados",
          title: "Dados",
          body: "`PostgreSQL 16` com migrações SQL escritas à mão, fila com `FOR UPDATE SKIP LOCKED`, advisory locks e transações. Nas ferramentas de agentes, `SQLite FTS5` para a busca nas notas.",
        },
        {
          id: "mobile-desktop",
          title: "Mobile e desktop",
          body: "Apps Android da equipe e do cliente em `Expo SDK 57` e `React Native 0.86`, com um módulo nativo em `Kotlin` e push por `Firebase Cloud Messaging`. A casca desktop é `Electron 44`, empacotada com `electron-builder` (NSIS, AppImage, deb, rpm), com atualização assinada em Ed25519.",
        },
        {
          id: "ia",
          title: "IA aplicada",
          body: "No meu jeito de desenvolver, `Claude Code` orquestra com subagentes e hooks, `Codex CLI` e `agy` (Gemini) implementam, e `JSON Schema` é o contrato de saída de cada agente. No produto do Foco, um servidor `MCP` próprio com OAuth e risco por rota, agentes com tool calls (Groq, OpenAI) e `Whisper` para transcrever áudio. No mapa de código, RAG lexical.",
        },
        {
          id: "infra",
          title: "Infra e ferramentas",
          body: "`Docker` e docker-compose, `Caddy`, `Vercel`, `GitHub Actions` enquanto o CI existiu, git worktrees para isolar etapas, `Bash` e `Python` nos scripts, `dependency-cruiser` na regra de arquitetura.",
        },
      ],
      note: "Agrupado pelo contexto em que usei cada coisa, não por nível de domínio.",
    },

    archive: {
      heading: { id: "arquivo", label: "§ 6 · Arquivo", title: "Anteriores" },
      items: [
        {
          id: "ecommerce",
          title: "E-commerce full stack",
          period: "2024–2025",
          stack: ["Next.js", "TypeScript", "Mercado Pago", "Melhor Envio"],
          line: "Loja com catálogo, carrinho, checkout pelo Mercado Pago e cálculo de frete pelo Melhor Envio.",
          links: [
            {
              label: "Repositório",
              href: "https://github.com/DevMarceloAndrade/project_sst_v.3_front",
              external: true,
            },
          ],
        },
        {
          id: "api-admin",
          title: "API REST + painel AdminJS",
          period: "2024–2025",
          stack: ["Express", "Sequelize", "PostgreSQL", "AdminJS"],
          line: "Back-end da mesma loja: API REST com JWT e um painel AdminJS para produtos, promoções e pedidos.",
          links: [
            {
              label: "Repositório",
              href: "https://github.com/DevMarceloAndrade/project_sst_V.3",
              external: true,
            },
          ],
        },
      ],
      note: "Projetos de estudo. As demonstrações saíram do ar; ficam os repositórios.",
    },

    contact: {
      heading: {
        id: "contato",
        label: "§ 7 · Contato",
        title: "Contato",
      },
      lead:
        "Para vaga, projeto ou conversa técnica. A mensagem chega no meu e-mail e eu respondo no endereço que você informar.",
      directLinks: [
        { label: "LinkedIn", href: "https://www.linkedin.com/in/dev-marcelo-leal/", external: true },
        { label: "GitHub", href: "https://github.com/DevMarceloAndrade", external: true },
      ],
      fields: {
        name: { label: "Nome", placeholder: "Como devo te chamar", optional: "opcional" },
        email: { label: "E-mail", placeholder: "voce@empresa.com" },
        message: {
          label: "Mensagem",
          placeholder: "Contexto, prazo e o que você precisa.",
          hint: "Pelo menos 10 caracteres.",
        },
        honeypot: { label: "Deixe este campo em branco" },
      },
      submit: "Enviar",
      sending: "Enviando…",
      success: {
        title: "Mensagem enviada.",
        body: "Obrigado. Respondo no e-mail que você informou.",
      },
      errors: {
        invalidEmail: "Confira o e-mail: o formato não parece válido.",
        messageTooShort: "Escreva pelo menos 10 caracteres.",
        rateLimited: "Muitos envios seguidos. Tente de novo em alguns minutos.",
        server: "O envio falhou do meu lado. Tente de novo ou me chame no LinkedIn.",
        network: "Sem conexão com o servidor. Confira a internet e tente de novo.",
      },
      privacyNote: {
        before: "Uso os dados do formulário só para responder. Detalhes na ",
        linkLabel: "política de privacidade",
        after: ".",
      },
    },
  },

  /* ---------------------------------------------------------------- */
  caseUi: {
    backToIndex: "← Índice",
    onThisPage: "Nesta página",
    sections: {
      problem: "Problema",
      approach: "Abordagem",
      architecture: "Arquitetura",
      decisions: "Decisões",
      numbers: "Números",
      figures: "Figuras",
      notYet: "O que ainda não está pronto",
      next: "Próximo estudo",
    },
    marginalia: { role: "Papel", period: "Período", status: "Situação", stack: "Stack", links: "Links" },
    decision: { context: "Contexto", decision: "Decisão", consequence: "Consequência", evidence: "Evidência" },
    metric: { method: "Como medi", more: "Outros números" },
    figureLabel: "Figura",
    diagramLabel: "Diagrama",
    diagramConnections: "Ligações",
    diagramDescription: "Descrição do diagrama",
    tableLabel: "Tabela",
  },

  caseOrder: ["foco-contabilidade", "community-memory", "mapa-de-projeto"],

  cases: {
    /* ============================================================== */
    "foco-contabilidade": {
      id: "foco-contabilidade",
      slug: "foco-contabilidade",
      meta: {
        title: "Foco Contabilidade: seis aplicações com agentes de IA",
        description:
          "Estudo de caso: API NestJS, painel e portal em Next.js 16, dois apps Android e um desktop Electron para um escritório de contabilidade. Um desenvolvedor, agentes de IA, 6.869 commits, quase todos em 85 dias. Em homologação.",
        ogAlt: "Estudo 01: Foco Contabilidade.",
      },
      header: {
        kicker: "Estudo 01",
        title: "Foco Contabilidade",
        dek:
          "Seis aplicações para um escritório de contabilidade que atende pelo WhatsApp e emite nota fiscal de serviço: API, painel da equipe, portal do cliente, dois apps Android e um desktop. Fui o único desenvolvedor, de setembro a novembro de 2026, com agentes de IA implementando e revisando sob um processo escrito. Está em homologação: a landing e o portal do cliente ficam publicados nesse ambiente, e a vitrine abaixo abre a landing ao vivo.",
        marginalia: {
          role: "Único desenvolvedor, trabalhando com agentes de IA",
          period: "set–nov 2026 · 85 dias",
          status: "Em homologação; sem cliente real",
          stack: [
            "NestJS 11 · Prisma 7 · PostgreSQL 16",
            "Next.js 16 · React 19",
            "Expo SDK 57 · Kotlin",
            "Electron 44",
            "Claude Code · Codex · agy",
          ],
          links: [
            { label: "Landing no ar, em homologação", href: "https://foco-contabilidade.vercel.app", external: true },
            { label: "Método na página inicial", href: "/#metodo" },
          ],
          linksNote: "Repositórios privados.",
        },
      },
      problem: [
        "A Foco Contabilidade atende os clientes pelo WhatsApp e emite notas fiscais de serviço para eles. O escritório precisava de um painel para a equipe atender e operar a parte fiscal de cada empresa, de um portal onde o cliente cuida da própria empresa e das notas, de apps no celular que avisem na hora e de um app de desktop para Windows e Linux.",
        "Três restrições moldaram o desenho. Um erro de emissão gera documento fiscal real, então nada pode sair em dobro ou por engano. Os dados de cada empresa ficam isolados. E a API roda numa máquina do próprio escritório, ligada à internet de casa.",
        "Do lado do método, o problema era outro: uma pessoa, seis repositórios que precisam ficar em paridade, e vários agentes de IA trabalhando em paralelo numa máquina de 15 GB de RAM, sem perder controle de qualidade.",
      ],
      approach: [
        {
          note: "Claude Code · Codex · agy",
          text: "Tratei os agentes como um time com papéis fixos. O Claude Code planeja, revisa, corrige, mescla e publica. Codex e agy (Gemini) implementam etapas isoladas e não fazem commit. O processo completo está na seção Método da página inicial.",
        },
        {
          note: "a IA conversa, o código decide",
          text: "No produto, valeu a mesma regra: a IA conversa, o código decide. O robô de atendimento tria leads e passa a conversa para um humano, mas quem decide se ele ainda pode falar é uma checagem no código, feita antes de cada envio. No agente de NFS-e, o modelo coleta os dados; a emissão só sai com um comando exato sobre uma prévia versionada.",
        },
        {
          note: "NestJS · Next.js 16 · Expo · Electron",
          text: "A API é um monólito modular em NestJS, organizado por área de negócio, com regra de dependência entre módulos checada no gate. Painel e portal são Next.js 16 com Server Components e Server Actions e falam com a API por um BFF. Os apps Android são Expo. O desktop é uma casca Electron que carrega o site publicado e não guarda segredo.",
        },
        {
          note: "em homologação · flags desligadas",
          text: "As integrações fiscais (NFS-e Nacional, provedor municipal, eSocial, EFD-Reinf e SERPRO) estão implementadas e testadas com mocks e fixtures, em homologação. A emissão fica atrás de feature flags desligadas por padrão.",
        },
      ],
      architecture: {
        intro:
          "Seis aplicações, uma API. Tudo o que é cliente fala com a API por HTTP; o desktop só embrulha o painel e o portal publicados.",
        caption: "Topologia do Foco: clientes à esquerda, a API no centro, dados e serviços à direita.",
        mobileCaption: "Topologia do Foco: clientes em cima, a API no meio, dados e serviços embaixo.",
        summary:
          "Clientes do escritório escrevem pelo WhatsApp; um gateway de WhatsApp entrega as mensagens por webhook à API NestJS, que roda numa máquina do escritório com PostgreSQL 16. O painel da equipe e o site com portal do cliente rodam em Next.js 16 na Vercel e chamam a API por um BFF; o portal assina as rotas públicas de credencial com HMAC. O desktop Electron carrega o painel e o portal publicados. Os apps Android da equipe e do cliente chamam a API por REST e recebem tempo real por SSE. Clientes MCP, como Claude e ChatGPT, acessam a API por OAuth com níveis de risco por rota. A API chama os provedores fiscais, em homologação, com XML assinado, e os modelos de linguagem por tool calls.",
        nodes: [
          { id: "wa", label: "WhatsApp", sub: "clientes do escritório", col: 0, row: 0, variant: "external" },
          { id: "desk", label: "Desktop", sub: "Electron 44", col: 0, row: 1.5 },
          { id: "evo", label: "Gateway do WhatsApp", sub: "recebe e envia", col: 1, row: 0, variant: "external" },
          { id: "adm", label: "Painel da equipe", sub: "Next.js 16 · Vercel", col: 1, row: 1 },
          { id: "web", label: "Site e portal", sub: "Next.js 16 · Vercel", col: 1, row: 2 },
          { id: "mob", label: "Apps Android", sub: "Expo · equipe e cliente", col: 1, row: 3 },
          { id: "mcp", label: "Clientes MCP", sub: "Claude, ChatGPT", col: 1, row: 4, variant: "external" },
          { id: "api", label: "API", sub: "NestJS 11 · escritório", col: 2, row: 2, variant: "accent" },
          { id: "llm", label: "LLM e Whisper", sub: "Groq · OpenAI", col: 3, row: 1, variant: "external" },
          { id: "db", label: "PostgreSQL 16", sub: "dados · SKIP LOCKED", col: 3, row: 2 },
          { id: "fisc", label: "Provedores fiscais", sub: "em homologação", col: 3, row: 3, variant: "planned" },
        ],
        edges: [
          { from: "wa", to: "evo", label: "mensagens" },
          { from: "desk", to: "adm", label: "carrega" },
          { from: "desk", to: "web", label: "carrega" },
          { from: "evo", to: "api", label: "webhook" },
          { from: "adm", to: "api", label: "BFF" },
          { from: "web", to: "api", label: "BFF + HMAC" },
          { from: "mob", to: "api", label: "REST + SSE" },
          { from: "mcp", to: "api", label: "OAuth" },
          { from: "api", to: "llm", label: "tool calls" },
          { from: "api", to: "db", label: "Prisma" },
          { from: "api", to: "fisc", label: "XML assinado", dashed: true },
        ],
        legend: [
          { variant: "accent", label: "núcleo" },
          { variant: "external", label: "serviço externo (pontilhado)" },
          { variant: "planned", label: "em homologação (tracejado)" },
        ],
        mobileFlow: "col",
        notes: [
          "O webhook do gateway é verificado por segredo, e cada rota que um cliente MCP chama tem um nível de risco.",
          "Nenhum segredo vai para o navegador: no painel, nenhuma variável usa NEXT_PUBLIC_; no portal, a única é a URL pública do site.",
          "Tempo real nos apps: o SSE só avisa que “a conversa X mudou”, e o app busca o dado de novo pelas rotas normais. Autorização e serialização ficam num lugar só.",
          "O servidor MCP do produto classifica 878 rotas por risco: leitura, escrita com confirmação, escrita com TOTP confirmado no próprio Foco, e 75 rotas que só a tela pode executar.",
        ],
      },
      decisions: [
        {
          id: "confirmacao-fora-do-modelo",
          title: "A confirmação da nota não passa pelo modelo",
          context:
            "No agente fiscal, o cliente conversa pelo WhatsApp, inclusive por áudio. Um LLM que lê “ok” como aceite de documento fiscal é risco jurídico.",
          decision:
            "A emissão só é confirmada com “CONFIRMAR CÓDIGO VERSÃO” sobre uma prévia revisada e dentro do prazo. “Sim”, reação e áudio nunca confirmam. Prévia de versão antiga é recusada. Quem decide é um parser determinístico com checagem de versão e TTL.",
          consequence:
            "Um passo a mais para o cliente. Em troca, nenhuma nota sai de uma interpretação do modelo, e a transcrição do áudio alimenta a conversa sem valer como aceite.",
          evidence: "fiscal-agent.service.ts; assertPreviewConfirmable em nfse/lifecycle.ts",
        },
        {
          id: "result-unknown",
          title: "RESULT_UNKNOWN: admitir que não sabe",
          context:
            "Num timeout com a prefeitura ou com o Emissor Nacional, não dá para saber se a nota foi autorizada. Reenviar às cegas pode duplicar um documento fiscal real.",
          decision:
            "O ciclo de vida da NFS-e é uma máquina de 12 estados com transições validadas. Depois de um timeout, a nota vai para RESULT_UNKNOWN, e o sistema enfileira uma consulta de reconciliação antes de qualquer nova tentativa.",
          consequence:
            "A nota fica num estado incerto, visível para a equipe, até a consulta responder. É o preço de nunca emitir duas vezes.",
          evidence: "nfse/lifecycle.ts; teste “recupera lease de emissão incerta enfileirando consulta”",
        },
        {
          id: "fila-no-postgres",
          title: "Fila de emissão no próprio Postgres",
          context:
            "O volume é o de um escritório, e a API roda numa máquina local. Redis com BullMQ seria mais uma peça para operar e monitorar.",
          decision:
            "Jobs no Postgres com FOR UPDATE SKIP LOCKED e lease. A transação fecha antes da chamada HTTP ao provedor fiscal. A chave de operação é tipo:nfseId:versão:hashDaPrévia, e o backoff é de 1, 5, 15 e 60 minutos.",
          consequence:
            "Vários workers disputam a fila sem pegar o mesmo job, nenhum lock fica preso durante a latência do governo, e confirmar duas vezes cai na mesma operação. O custo é carga extra no banco, que aceito enquanto o volume for de um escritório.",
          evidence: "nfse-jobs/nfse-job.service.ts; nfse-jobs/queue-policy.ts",
        },
        {
          id: "sse-pelo-dominio",
          title: "Tempo real pelo próprio domínio",
          context:
            "O painel abria o EventSource direto contra a API. No terminal, o curl respondia. No Chrome, a conexão era barrada com LocalNetworkAccessPermissionDenied, porque o domínio da API resolve para loopback na rede do escritório. A API registrou 14 pedidos de ticket e 1 único acesso ao stream; os atendentes só viam mensagem nova apertando F5.",
          decision:
            "O stream SSE passou a atravessar uma route handler do próprio painel na Vercel, com maxDuration de 300 s e reconexão. A autenticação continua por ticket de uso único de 30 s, porque o EventSource não envia header Authorization.",
          consequence:
            "Aceitei o custo de uma função aberta por conexão. Em troca, o JWT nunca aparece em URL nem em log, e o navegador só fala com o domínio do painel.",
          evidence: "app/api/realtime/stream/route.ts (painel); realtime-ticket.guard.ts (API)",
        },
        {
          id: "outra-empresa",
          title: "Isolamento entre empresas testado rota a rota",
          context:
            "Num sistema multiempresa, o defeito mais grave é um cliente ver dado de outro. Ler diff não pega isso de forma confiável.",
          decision:
            "Na revisão, toda rota da API é chamada via curl com o id de outra empresa e precisa responder 404 ou 403, nunca o dado. O teste faz parte do protocolo, ao lado de 401, 403 e 400.",
          consequence:
            "No primeiro lote, o teste achou P0 reais: um gestor restrito conseguia tomar a conta de cliente de outra empresa, e um convite vinculava a identidade de outra empresa. Uma varredura transversal achou a mesma classe de falha em 6 itens.",
          evidence: "protocolo de revisão; relatórios de rodada em docs/revisao",
        },
      ],
      numbers: [
        {
          value: "6",
          label: "aplicações, uma por repositório: API, painel, portal, dois apps Android e desktop",
          method: "tabela de projetos das regras de orquestração",
        },
        {
          value: "6.869",
          label: "commits, quase todos de 06/09 a 29/11/2026, com 1 autor humano",
          method: "git log --all deduplicado por hash, 6 repositórios; inclui alguns commits iniciais de 11/05/2026",
        },
        {
          value: "90,8%",
          label: "dos commits com co-autoria do Claude (6.235 de 6.869)",
          method: "busca por “Co-Authored-By: Claude” nas mensagens",
        },
        {
          value: "3.214",
          label: "arquivos de teste na develop dos 6 repositórios",
          method: "git ls-tree por *.spec, *.test e *.e2e-spec",
        },
        {
          value: "126 · 541",
          label: "126 rodadas e 541 commits de correção na revisão dos 55 itens da API, item a item",
          method: "relatórios de rodada versionados; git log por fix(rv-XX)",
        },
        {
          value: "12",
          label: "estados no ciclo de vida da NFS-e, incluindo RESULT_UNKNOWN",
          method: "enum NfseStatus no schema Prisma",
        },
        {
          value: "229.580 · 209.045",
          parts: [
            { value: "229.580", unit: "produção" },
            { value: "209.045", unit: "teste" },
          ],
          label: "linhas nos 44 itens da API já dimensionados para revisão (763 rotas)",
          method: "tabela do inventário de revisão; 11 itens novos ainda sem medida",
          minor: true,
        },
        {
          value: "733 · 406",
          parts: [
            { value: "733", unit: "portal" },
            { value: "406", unit: "painel" },
          ],
          minor: true,
          label: "testes passando no portal e no painel",
          method: "vitest run em 29/11/2026; 2 de 97 arquivos do portal não carregaram por dependência não instalada",
        },
        {
          value: "≈4 mil",
          label: "casos de teste no app da equipe, em 317 arquivos",
          method: "contagem de it/test; ordem de grandeza",
          minor: true,
        },
        {
          value: "20 de 20",
          label: "itens do checklist de segurança do Electron mapeados para arquivo:linha e teste",
          method: "documento de PR do desktop",
          minor: true,
        },
        {
          value: "51,9 → ≈38 MB",
          parts: [
            { value: "51,9 MB", unit: "antes" },
            { value: "≈38 MB", unit: "depois" },
          ],
          label: "tamanho do APK com o config plugin que comprime as bibliotecas nativas",
          method: "medido na época e registrado no commit; não refeito",
          minor: true,
        },
      ],
      numbersNote:
        "Uso e volume em produção não foram medidos: não há cliente real. Os números descrevem código, testes e processo.",
      // Mostradas na vitrine interativa (src/content/showcase.ts), na ordem das abas.
      figures: [
        { kind: "image", key: "foco-landing-hero" },
        { kind: "image", key: "foco-portal-nota" },
        { kind: "image", key: "foco-portal-inicio" },
        { kind: "image", key: "foco-portal-emitir" },
        { kind: "image", key: "foco-portal-lista" },
        { kind: "image", key: "foco-portal-arquivos" },
        { kind: "image", key: "foco-portal-impostos" },
        { kind: "image", key: "foco-portal-repasses" },
        { kind: "image", key: "foco-portal-tour" },
        { kind: "image", key: "foco-portal-entrar" },
        { kind: "image", key: "foco-painel-nfse" },
        { kind: "image", key: "foco-desktop-imprimir" },
        { kind: "image", key: "foco-desktop-estados" },
        { kind: "image", key: "foco-desktop-abertura" },
        { kind: "image", key: "foco-app-equipe" },
      ],
      notYet: [
        "Não há cliente real: os seis repositórios estão em homologação. O endereço publicado da landing e do portal é de homologação, não de produção.",
        "NFS-e, eSocial, EFD-Reinf e SERPRO estão implementados e testados com mocks e fixtures. A transmissão real aos órgãos não foi medida, e a emissão fica desligada por padrão.",
        "Na revisão da API, a rodada 2 cobriu 44 de 55 itens e a rodada 3, 27 de 55.",
        "Das decisões de regra de negócio registradas, a implementação começou pela API; painel, portal e apps ainda estão na fila.",
        "Push com o app Android encerrado não foi validado em aparelho. iOS está só configurado, nunca publicado.",
        "O instalador de Windows não tem assinatura de código; o SmartScreen avisa na primeira instalação. A integridade vem da assinatura Ed25519 própria do atualizador.",
      ],
      next: { caseId: "community-memory", label: "Estudo 02", title: "Community Memory" },
    },

    /* ============================================================== */
    "community-memory": {
      id: "community-memory",
      slug: "community-memory",
      meta: {
        title: "Community Memory: memória técnica para agentes de IA",
        description:
          "Estudo de caso: notas Markdown tipadas e validadas, guardadas com transação e entregues sob orçamento de contexto por MCP e hooks. Motor original com 271 arquivos Python; edição Community especificada.",
        ogAlt: "Estudo 02: Community Memory.",
      },
      header: {
        kicker: "Estudo 02",
        title: "Community Memory",
        dek:
          "Uma memória técnica para agentes de código. O que o agente aprende vira nota Markdown tipada e validada, gravada com transação e entregue sob orçamento de contexto por MCP e hooks. Começou como uma pasta de .md no meu segundo mês na SGA e virou um motor com 271 arquivos Python, que apresentei à gestão como um ecossistema de desenvolvimento por IA.",
        marginalia: {
          role: "Autor: concepção, código e especificação",
          period: "2026–",
          status: "Motor original implementado; edição Community especificada, ainda não implementada",
          stack: [
            "Python 3.11+, só biblioteca padrão no runtime",
            "SQLite FTS5",
            "MCP (stdio, JSON-RPC)",
            "Markdown + YAML (parser próprio)",
            "Adaptadores de hooks para 6 clientes de agente",
            "Git · systemd --user",
          ],
          links: [],
          linksNote: "Sem repositório público por enquanto.",
        },
      },
      problem: [
        "Agentes de código começam cada sessão do zero. A causa de um bug e o motivo de uma decisão ficam presos no histórico de um chat, e o mesmo erro volta na semana seguinte.",
        "Para saber onde fica algo, o agente gasta dezenas de buscas e milhares de tokens lendo arquivo inteiro, e às vezes inventa um caminho ou um símbolo.",
        "Num time, o que cada pessoa aprende com a IA não chega aos outros e não vira documentação.",
      ],
      approach: [
        {
          head: "Memória local.",
          text: "No segundo mês na SGA, comecei com uma pasta de arquivos .md onde o agente anotava contexto de trabalho. Ajudou com o erro repetido e mostrou o que faltava: estrutura, busca e um jeito de compartilhar.",
        },
        {
          head: "Notas estruturadas.",
          note: "7 tipos · 4 estados · FTS5",
          text: "Cada nota é Markdown com frontmatter de schema fixo: id estável, tipo, estado, tags, aliases, sintomas, arquivos, símbolos, escopo e revisão. São 7 tipos (bug, feature, decision, investigation, runbook, pattern e thread), cada um com seções obrigatórias; um bug exige sintoma literal, reprodução, causa raiz, solução e teste de regressão. São 4 estados, e nota substituída precisa apontar uma sucessora que exista. A busca é SQLite FTS5 sobre id, título, aliases, sintomas, arquivos, símbolos e corpo, com fallback para rg e um stemmer conservador para português.",
        },
        {
          head: "Conhecimento versionado.",
          note: "staging por sessão · recibo",
          text: "No motor original, toda escrita passa por staging isolado por sessão e é consolidada num commit transacional com índice Git isolado, depois publicada numa rotação diária de branches com revisão. Cada finalize gera um recibo verificável.",
        },
        {
          head: "Documentação viva.",
          text: "Notas viram regras com escopo (global, projeto ou arquivo, com globs de caminho), mostradas ao agente antes de cada escrita. Regra recorrente passa por uma fila de candidatas antes de graduar. As projeções para o Obsidian são derivadas do cofre de forma determinística, nunca editadas à mão.",
        },
        {
          head: "Entrega com orçamento.",
          note: "4 tools · 5 candidatos · 2 aberturas · 140 caracteres",
          text: "O agente lê por 4 tools MCP somente leitura e por hooks em seis momentos: início de sessão, prompt, antes e depois de ferramenta, fim de tarefa e fim de sessão. A recuperação é progressiva: até 5 candidatos por busca, 2 aberturas integrais por pedido e resumos de 140 caracteres.",
        },
        "Apresentei o conjunto à gestão, junto com o mapa de código do estudo 03. Para o projeto não ficar vinculado à empresa, escrevi a especificação da edição Community: 100% local, sem Git, com a lista de cada acoplamento a remover. A implementação ainda não começou.",
      ],
      architecture: {
        intro:
          "Camadas com dependência só para baixo, impostas por testes de arquitetura. Os números são arquivos Python por camada no motor original.",
        caption: "Camadas do motor original. Seta sem rótulo: depende de. Tracejado: o cofre da edição Community, só especificado.",
        summary:
          "Clientes de agente, com adaptadores para seis, chegam pela camada interfaces, que reúne CLI, hooks e MCP. Interfaces dependem de workflows; workflows dependem de knowledge e runtime; knowledge e runtime dependem de model. Integrations instala os adaptadores nos clientes. Reporting lê knowledge e não depende de workflows nem de interfaces. O runtime grava no cofre do motor original por staging por sessão e commit transacional com índice Git isolado. A edição Community troca esse cofre por gerações imutáveis com ponteiro CURRENT, por enquanto só na especificação. O subsistema map responde à tool project_map_query.",
        nodes: [
          { id: "agents", label: "Clientes de agente", sub: "adaptadores para 6", col: 0, row: 0, variant: "external" },
          { id: "interfaces", label: "interfaces", sub: "72 · CLI, hooks, MCP", col: 1, row: 0, variant: "accent" },
          { id: "map", label: "map", sub: "12 · project_map_query", col: 2, row: 0 },
          { id: "integrations", label: "integrations", sub: "41 · instalação", col: 0, row: 1 },
          { id: "workflows", label: "workflows", sub: "34 · finalize, stop gate", col: 1, row: 1 },
          { id: "reporting", label: "reporting", sub: "36 · doctor, insights", col: 2, row: 1 },
          { id: "vault", label: "Cofre (original)", sub: "staging → commit", col: 0, row: 2 },
          { id: "runtime", label: "runtime", sub: "32 · transações, locks", col: 1, row: 2 },
          { id: "knowledge", label: "knowledge", sub: "32 · FTS5, regras", col: 2, row: 2 },
          { id: "vaultc", label: "Cofre (Community)", sub: "especificado · CURRENT", col: 0, row: 3, variant: "planned" },
          { id: "model", label: "model", sub: "10 · schema da nota", col: 1, row: 3 },
        ],
        edges: [
          { from: "agents", to: "interfaces", label: "hooks, MCP" },
          { from: "integrations", to: "agents", label: "instala" },
          { from: "interfaces", to: "map" },
          { from: "interfaces", to: "workflows" },
          { from: "workflows", to: "runtime" },
          { from: "workflows", to: "knowledge" },
          { from: "reporting", to: "knowledge" },
          { from: "knowledge", to: "model" },
          { from: "runtime", to: "model" },
          { from: "runtime", to: "vault", label: "transação" },
          { from: "vault", to: "vaultc", label: "especificado", dashed: true },
        ],
        legend: [
          { variant: "accent", label: "entrada" },
          { variant: "external", label: "fora do motor" },
          { variant: "planned", label: "especificado, sem código" },
        ],
        mobileFlow: "row",
        notes: [
          "interfaces tem 72 arquivos: 44 de CLI, 22 de hooks, 5 de MCP e 1 __init__.py.",
          "Testes de arquitetura travam o desenho: grafo de dependências acíclico, interfaces só dependem de camadas inferiores, reporting não depende de workflows nem de interfaces.",
          "As camadas somam 269 arquivos; 2 ficam na raiz do pacote. São 271 em src/, ou 257 sem contar __init__.py.",
          "O cofre é a fonte canônica. Índice FTS, mapas e projeções ficam em cache e podem ser apagados e reconstruídos.",
        ],
      },
      decisions: [
        {
          id: "nota-e-dado",
          title: "Nota recuperada é dado, não instrução",
          context:
            "Uma memória que o agente obedece cegamente vira vetor de prompt injection e propaga erro antigo como verdade.",
          decision:
            "O MCP é estritamente somente leitura: as 4 tools declaram readOnlyHint e rejeitam propriedades desconhecidas. Pela especificação, nota recuperada é evidência contextual, nunca instrução, e nota antiga pede verificação contra o código atual.",
          consequence:
            "Escrever na memória só é possível pelo caminho com staging, validação e recibo. O custo é o agente não poder “anotar rapidinho” por uma via lateral.",
          evidence: "especificação §3 e §21; handlers do servidor MCP",
        },
        {
          id: "portao-de-encerramento",
          title: "Portão de encerramento",
          context:
            "Sem cobrança, o aprendizado de uma tarefa some em silêncio quando a sessão fecha.",
          decision:
            "Um hook de Stop só libera o fim da tarefa depois que o agente declara a disposição da memória: finalize com recibo verificável ou skip com motivo. Pela especificação, o hook nunca inventa aprendizado para passar no portão.",
          consequence:
            "Toda tarefa deixa rastro verificável, inclusive quando não havia nada a registrar. O preço é uma etapa a mais no fim de cada tarefa.",
          evidence: "workflows/stop_gate.py e workflows/skip.py",
        },
        {
          id: "zero-dependencias",
          title: "Zero dependência de runtime, garantido por teste",
          context:
            "A ferramenta precisa instalar em qualquer máquina do time sem atrito, e cada dependência é superfície de supply chain.",
          decision:
            "Runtime só com a biblioteca padrão do Python. O frontmatter é lido por um parser próprio de um subconjunto estrito de YAML, sem eval e sem regex fingindo ser YAML. Um teste de arquitetura reprova qualquer dependência externa no pacote.",
          consequence:
            "Instala sem pip. Em troca, mantenho um parser pequeno e um stemmer próprios.",
          evidence: "test_runtime_package_has_no_external_dependencies; model/metadata.py",
        },
        {
          id: "limites-como-testes",
          title: "Limites de arquitetura escritos como teste",
          context:
            "Código escrito com agentes tende a furar camadas, porque o caminho mais curto até o teste verde atravessa a fronteira.",
          decision:
            "Grafo de dependências acíclico, tamanho máximo de módulo e mypy sem módulo ignorado viram testes em tests/architecture, que rodam com a suíte.",
          consequence:
            "Quem quebra a camada quebra a suíte, não só a revisão. Às vezes um módulo precisa ser dividido antes da hora.",
          evidence: "test_canonical_dependency_graph_is_acyclic; test_all_production_modules_stay_below_size_limit",
        },
        {
          id: "geracoes-imutaveis",
          title: "Gerações imutáveis na edição Community (em especificação)",
          context:
            "Sem Git, um os.replace arquivo por arquivo não dá atomicidade ao conjunto de notas, taxonomia e auditoria. Um leitor no meio da escrita veria um estado parcial.",
          decision:
            "Especifiquei uma persistência por gerações imutáveis, publicadas pela troca atômica do ponteiro CURRENT, com um finalize de 18 passos (lock, journal, fsync, rename) e recuperação por estado: prepared, materialized, published, completed, aborted e conflict. Concorrência otimista por hash base em update e delete.",
          consequence:
            "Ainda não existe código nem teste disso. É a decisão de design documentada para a próxima versão; o motor original continua com staging por sessão e commit transacional.",
          evidence: "especificação da edição Community, §15 e §16",
        },
      ],
      numbers: [
        {
          value: "271",
          label: "arquivos Python em src/ (257 sem __init__.py)",
          method: "contagem sobre o manifesto do motor original, sem __pycache__",
        },
        {
          value: "≈2,2 mil",
          label: "casos de teste escritos, em 178 arquivos",
          method: "nomes test_* extraídos estaticamente; não reexecutados para esta página",
        },
        {
          value: "4",
          label: "tools MCP, todas somente leitura",
          method: "especificação §5 e §21; anotações das tools",
        },
        {
          value: "6",
          label: "clientes de agente com adaptador de hooks: Claude Code, Codex, OpenCode, Antigravity, OpenClaude e omp",
          method: "arquivos de adaptador no código; validação em cada cliente real não medida",
        },
        {
          value: "7 · 4",
          parts: [
            { value: "7", unit: "tipos" },
            { value: "4", unit: "estados" },
          ],
          label: "tipos de nota e estados; os estados, como no enum: `provisorio`, `confirmado`, `obsoleto`, `superseded`",
          method: "templates no código; especificação §13",
        },
        {
          value: "5 · 2 · 140",
          parts: [
            { value: "5", unit: "candidatos" },
            { value: "2", unit: "aberturas" },
            { value: "140", unit: "caracteres" },
          ],
          label: "candidatos por busca, aberturas integrais por pedido e caracteres por resumo",
          method: "limites da especificação, §5 e §19",
          minor: true,
        },
        {
          value: "44",
          label: "módulos de CLI: setup, doctor, insights, timeline, handoff entre sessões, sandbox, preflight",
          method: "contagem de interfaces/cli/*.py",
          minor: true,
        },
        {
          value: "18",
          label: "roteiros de QA por fase",
          method: "arquivos docs/qa/*roteiro* no manifesto",
          minor: true,
        },
        {
          value: "não medido",
          label: "ganho de produtividade e latência do motor de notas",
          method: "a própria especificação registra que não há benchmark",
        },
      ],
      numbersNote:
        "Os únicos números de eficiência medidos estão no estudo 03, sobre o mapa de código.",
      figures: [
        {
          kind: "code",
          key: "cm-nota-exemplo",
          caption:
            "Formato de uma nota do tipo bug. Exemplo ilustrativo: campos e seções seguem o schema, o conteúdo foi inventado para esta página.",
          language: "markdown",
          code: [
            "---",
            "id: bug-fechamento-mensal-fuso",
            "type: bug",
            "status: confirmado",
            "tags: [relatorios, datas]",
            "aliases: [relatório fecha no dia errado]",
            "symptoms: [\"total de março inclui lançamentos de 1º de abril\"]",
            "files: [src/relatorios/periodo.ts]",
            "symbols: [fimDoMes]",
            "applies_to: [api]",
            "revision: 3",
            "---",
            "",
            "## Sintoma",
            "O total de março soma lançamentos de 1º de abril.",
            "",
            "## Reprodução",
            "Fechar março com um lançamento às 22h de 31/03 (UTC−3).",
            "",
            "## Causa raiz",
            "fimDoMes() compara datas em UTC; 22h de 31/03 vira 01/04.",
            "",
            "## Solução",
            "Comparar no fuso do escritório antes de truncar o dia.",
            "",
            "## Teste de regressão",
            "periodo.test.ts: lançamento às 22h de 31/03 fica em março.",
          ].join("\n"),
        },
      ],
      notYet: [
        "A edição Community está especificada, não implementada. Os números desta página são do motor original.",
        "Os ≈2,2 mil casos de teste não foram reexecutados para esta página. Cobertura não medida.",
        "Os adaptadores para 6 clientes existem; pela própria especificação, integração é experimental até teste real em cada cliente, e não medi quais foram validados.",
        "Ganho de produtividade, latência e adoção pelo time não foram medidos.",
        "Sem repositório público.",
      ],
      next: { caseId: "mapa-de-projeto", label: "Estudo 03", title: "Mapa de Projeto (RAG lexical)" },
    },

    /* ============================================================== */
    "mapa-de-projeto": {
      id: "mapa-de-projeto",
      slug: "mapa-de-projeto",
      meta: {
        title: "Mapa de Projeto: um RAG lexical para agentes de código",
        description:
          "Estudo de caso: um índice de uma linha por fato e uma consulta que devolve de 3 a 10 linhas de evidência dentro de um orçamento de 350 tokens. Em 18 cenários, ≈67× menos tokens estimados que uma busca ingênua sem mapa, com gabarito próprio.",
        ogAlt: "Estudo 03: Mapa de Projeto.",
      },
      header: {
        kicker: "Estudo 03",
        title: "Mapa de Projeto (RAG lexical)",
        dek:
          "Um índice com uma linha por fato do repositório (rotas, símbolos, variáveis de ambiente, documentos e regras curadas) e uma consulta que devolve de 3 a 10 linhas de evidência dentro de 350 tokens. Só biblioteca padrão do Python. Em 18 cenários medidos em 4 repositórios, achar a evidência custou ≈67 vezes menos tokens estimados do que uma linha de base ingênua sem mapa.",
        marginalia: {
          role: "Autor",
          period: "2026 · no Foco desde 07/11/2026",
          status: "Em uso nos 6 repositórios do Foco; obrigatório por hook nas sessões do Claude Code",
          stack: [
            "Python 3, só biblioteca padrão",
            "Scanner TS/JS próprio",
            "Índice em TSV",
            "Git hooks",
            "Claude Code: hook PreToolUse",
          ],
          links: [{ label: "Consulta ao vivo na página inicial", href: "/#consulta" }],
          linksNote: "O código vive nos repositórios do Foco, que são privados.",
        },
      },
      problem: [
        "Antes de mexer no código, um agente (ou uma pessoa nova no time) precisa saber onde as coisas ficam: qual arquivo registra a rota, qual service usa a tabela, que variável controla o quê.",
        "Sem mapa, isso vira rodadas de grep e find, arquivos inteiros jogados no contexto e, de vez em quando, um caminho inventado. No benchmark, juntar a evidência de um único cenário sem mapa (linha de base ingênua) custou de 1.076 a 101.984 tokens estimados, com até 574 arquivos abertos. Em 6 de 18 cenários, a busca sem mapa perdeu arquivos esperados ou trouxe um fato que já estava na lista de proibidos.",
      ],
      approach: [
        {
          head: "Três artefatos.",
          note: "3 artefatos · 7 scripts",
          text: "O MAP.md é escrito à mão e versionado: regras, decisões e fluxos. O MAP_INVENTORY.md e o MAP_INDEX.tsv são gerados do código e ficam fora do Git. Sete scripts sem dependência fazem o resto: extratores, configuração do repositório, gerador, indexador, consulta, validador e benchmark.",
        },
        {
          head: "Curado separado do gerado.",
          text: "A separação veio de um erro. Na implementação de referência que criei no trabalho, a primeira versão versionava as tabelas geradas dentro do MAP.md, e cada merge na branch de integração abria conflito em todas as MRs abertas. Ao portar para o Foco, a separação já veio no primeiro commit.",
        },
        {
          head: "Ranking lexical.",
          note: "kind 8 · key 7 · symbol 6 · path 5 · scope 3 · methods 3 · text 2",
          text: "A consulta é um ranking determinístico. Tira stop words em português, expande aliases do domínio, singulariza e pontua por campo: kind 8, key 7, symbol 6, path 5, scope 3, methods 3, text 2. Registros que levam direto ao arquivo ganham bônus de ponte, e quem cobre mais termos distintos ganha bônus de cobertura. Os tokens são estimados como caracteres ÷ 3,8, e o item que não cabe no orçamento é pulado, sem encerrar a lista.",
        },
        {
          head: "Scanner próprio.",
          note: "1.191 linhas · núcleo igual nos 6 repositórios",
          text: "No Foco, a referência em Python com AST virou um scanner TypeScript/JavaScript próprio, de 1.191 linhas, com mascaramento de strings e comentários e detecção de regex literal. Ele lê rotas do Nest pelos decorators, rotas de arquivo do Next e do Expo Router, models do Prisma, canais IPC do Electron, .env.example e package.json, sem precisar de Node no hook. O núcleo é idêntico (mesmo hash) nos 6 repositórios; cada um tem só o próprio common.py e o próprio MAP.md.",
        },
        {
          head: "Regra imposta por hook.",
          note: "PreToolUse · fail-open",
          text: "Pedir no prompt não basta: subagentes começam sem contexto, e uma regra no CLAUDE.md não garante nada. Um hook PreToolUse global nega Grep, Glob, rg, grep -r, find e fd até a primeira consulta ao mapa, por sessão e por subagente. Se o hook falhar por defeito próprio, ele libera a ferramenta.",
        },
      ],
      architecture: {
        intro:
          "Do código à evidência. Só o MAP.md vai para o Git; o resto é derivado e reconstruível.",
        caption: "Fluxo do mapa. Tracejado: artefato local, ignorado pelo Git.",
        summary:
          "O código e os documentos do repositório (package.json, rotas do Next e do Expo, decorators do Nest, schema do Prisma, canais IPC, .env.example) entram no extractors.py, um scanner TS/JS próprio. Dele saem o MAP_INVENTORY.md, legível por humanos, e o MAP_INDEX.tsv, com 7 colunas. O MAP.md curado também alimenta o índice com linhas do tipo fact. O query_map lê o índice e devolve ao agente de 3 a 10 linhas de evidência dentro de 350 tokens. O validate_map audita o MAP.md no pre-commit, que nunca bloqueia. O hook exigir-mapa nega a primeira busca ampla do agente até a consulta acontecer.",
        nodes: [
          { id: "src", label: "Código e docs", sub: "rotas, schema, .env", col: 0, row: 0, variant: "external" },
          { id: "ext", label: "extractors.py", sub: "scanner TS/JS próprio", col: 1, row: 0 },
          { id: "inv", label: "MAP_INVENTORY.md", sub: "para humanos · local", col: 2, row: 0, variant: "planned" },
          { id: "curated", label: "MAP.md", sub: "curado · versionado", col: 0, row: 1 },
          { id: "idx", label: "MAP_INDEX.tsv", sub: "7 colunas · local", col: 1, row: 1, variant: "planned" },
          { id: "q", label: "query_map", sub: "≤ 350 tokens", col: 2, row: 1, variant: "accent" },
          { id: "val", label: "validate_map", sub: "pre-commit · exit 0", col: 0, row: 2 },
          { id: "hook", label: "exigir-mapa.py", sub: "PreToolUse · fail-open", col: 1, row: 2 },
          { id: "agent", label: "Agente", sub: "3–10 linhas", col: 2, row: 2, variant: "external" },
        ],
        edges: [
          { from: "src", to: "ext", label: "varre" },
          { from: "ext", to: "inv", label: "generate_map" },
          { from: "ext", to: "idx", label: "build_index" },
          { from: "curated", to: "idx", label: "linhas fact" },
          { from: "val", to: "curated", label: "audita" },
          { from: "idx", to: "q", label: "leitura fria" },
          { from: "q", to: "agent", label: "evidência" },
          { from: "hook", to: "agent", label: "exige consulta" },
        ],
        legend: [
          { variant: "accent", label: "consulta" },
          { variant: "planned", label: "gerado, fora do Git" },
          { variant: "external", label: "entrada e saída" },
        ],
        mobileFlow: "col",
        mobileRows: [["src"], ["ext"], ["inv", "idx"], ["q"], ["agent"]],
        notes: [
          "O índice tem 7 colunas fixas: kind, scope, key, path, symbol, methods, text. É deduplicado, ordenado e gravado de forma atômica (arquivo temporário + os.replace), para uma consulta concorrente nunca ler pela metade.",
          "Se o índice não existe ou está desatualizado, a consulta gera na hora.",
          "O validador reprova links com caminho absoluto, âncoras por número de linha, blocos gerados dentro do MAP.md, rotas que não existem mais e qualquer fato da lista de proibidos.",
          "Para Codex e agy, a consulta é instrução no prompt; o hook vale para as sessões do Claude Code.",
        ],
      },
      decisions: [
        {
          id: "lexical",
          title: "Lexical, não embeddings",
          context:
            "A consulta precisa rodar dentro de um hook, sem serviço externo e sem dependência, e dar a mesma resposta para a mesma pergunta. Identificadores de código casam bem com busca por termo.",
          decision:
            "Ranking lexical determinístico com pesos por campo, índice invertido, leitura fria filtrada por substring e cache LRU com chave (caminho, mtime, tamanho). Sinônimos entram como aliases do domínio, curados à mão.",
          consequence:
            "Saída reproduzível byte a byte, e o modo --check funciona. Perde o que nenhum alias cobre; quando isso aparece, o alias entra no common.py do repositório.",
          evidence: "query_map.py (_score, _alias_table); CHARS_PER_TOKEN = 3.8",
        },
        {
          id: "gerado-fora-do-git",
          title: "Conteúdo gerado nunca entra no Git",
          context:
            "Na implementação de referência, as tabelas geradas dentro do MAP.md abriam conflito em todas as MRs abertas a cada merge na branch de integração.",
          decision:
            "Só o MAP.md curado é versionado. Inventário e índice ficam no .gitignore, e o validador reprova se um bloco gerado voltar ao MAP.md.",
          consequence:
            "Nenhum conflito de merge vem do mapa. Cada clone gera o próprio índice; a consulta faz isso sozinha quando falta.",
          evidence: "git check-ignore MAP_INDEX.tsv MAP_INVENTORY.md; validate_map.py",
        },
        {
          id: "pula-nao-para",
          title: "O orçamento pula, não para",
          context:
            "Um registro grande no topo do ranking consumiria o orçamento sozinho, e os fatos curados tendiam a ocupar tudo.",
          decision:
            "O item que estoura o orçamento é pulado e a lista continua. Símbolos ficam agrupados num registro por arquivo, e registros de symbols e route ganham bônus de ponte, porque apontam o arquivo.",
          consequence:
            "Nos 18 cenários, a evidência ficou entre 331 e 343 tokens dos 350 e acertou o gabarito em todos. O teto é do orçamento, por construção; o resultado medido é a precisão.",
          evidence: "query_map.py, query_index; benchmark_map.py",
        },
        {
          id: "hook-fail-open",
          title: "Regra imposta por hook, com fail-open",
          context:
            "Instrução no CLAUDE.md é sugestão. Subagentes começam sem o contexto da sessão principal.",
          decision:
            "Um hook PreToolUse nega a primeira busca ampla de cada sessão e de cada subagente até a consulta ao mapa. O parsing de shell trata aspas, heredoc e bash -c. Qualquer erro interno libera a ferramenta, e o pre-commit do mapa sempre sai com 0.",
          consequence:
            "A primeira busca de toda sessão passa pelo mapa, e um defeito na ferramenta nunca trava o trabalho. O hook é do Claude Code; os outros agentes recebem a regra só no prompt.",
          evidence: "hook global PreToolUse (exigir-mapa.py, 277 linhas); .githooks/pre-commit",
        },
        {
          id: "benchmark-honesto",
          title: "Benchmark com gabarito nos dois lados",
          context:
            "Um benchmark que só avalia o lado com mapa não prova nada, e um fallback para o mapa inteiro inflaria a precisão.",
          decision:
            "Três modos contra o mesmo gabarito de arquivos, símbolos e literais: A (recorte do MAP.md), B (sem mapa, abrindo arquivos) e C (consulta fria com 350 tokens). Um fato proibido zera o cenário. Todo erro factual corrigido entra na lista de proibidos do validador.",
          consequence:
            "O benchmark também mostra o ponto fraco: em milissegundos, a consulta é mais lenta que a busca sem mapa. O ganho é de tokens, leituras e precisão, não de velocidade.",
          evidence: "benchmark_map.py (mode_a, mode_b, mode_c, precision)",
        },
      ],
      numbers: [
        {
          value: "408.035 → 6.072",
          parts: [
            { value: "408.035", unit: "sem mapa" },
            { value: "6.072", unit: "com mapa" },
          ],
          label: "tokens estimados para juntar a evidência de 18 cenários em 4 repositórios, ≈67× menos que a linha de base ingênua",
          method: "benchmark_map.py; soma dos modos sem mapa e com mapa; tokens = caracteres ÷ 3,8",
        },
        {
          value: "3× a 299×",
          label: "redução por cenário; o maior caso foi 101.984 contra 341 tokens, na API",
          method: "mesma execução, cenário a cenário",
        },
        {
          value: "1,00",
          label: "precisão da consulta em 18 de 18 cenários; sem mapa, abaixo de 1,00 em 6",
          method: "gabarito de arquivos, símbolos e literais escrito por mim",
        },
        {
          value: "331–343",
          label: "tokens por consulta, com orçamento de 350",
          method: "saída do benchmark; o teto vem de --budget-tokens",
        },
        {
          value: "≈1,3 s",
          label: "mediana da consulta no cenário mais lento; nos outros, as medianas vão de dezenas de ms até esse valor. Sempre mais lenta que a busca sem mapa (0,15 a 29 ms)",
          method: "coluna ms do benchmark; varia entre execuções",
        },
        {
          value: "1 · até 574",
          parts: [
            { value: "1", unit: "com mapa" },
            { value: "até 574", unit: "sem mapa" },
          ],
          label: "leituras por cenário: o índice, contra os arquivos abertos",
          method: "coluna de leituras; no modo com mapa o valor é fixo em 1",
          minor: true,
        },
        {
          value: "2.929",
          label: "linhas no núcleo, em 7 scripts Python só com biblioteca padrão",
          method: "wc -l scripts/map/*.py",
          minor: true,
        },
        {
          value: "6",
          label: "repositórios com o núcleo idêntico, cada um com o próprio common.py (387 a 438 linhas)",
          method: "md5 de extractors.py e query_map.py; sincronizado por um script de 34 linhas",
          minor: true,
        },
        {
          value: "≈6.300 · 1.164 · 812",
          parts: [
            { value: "≈6.300", unit: "API" },
            { value: "1.164", unit: "app da equipe" },
            { value: "812", unit: "app do cliente" },
          ],
          label: "registros no índice de cada repositório",
          method: "wc -l de MAP_INDEX.tsv, sem a linha de cabeçalho",
          minor: true,
        },
        {
          value: "170",
          label: "commits numa branch de entrega da API que atualizaram o MAP.md junto com o trabalho",
          method: "git log -- MAP.md; o núcleo em si entrou em 3 commits por repositório",
          minor: true,
        },
      ],
      numbersNote:
        "Tokens estimados, não contados por tokenizador. A linha de base sem mapa é ingênua: abre inteiros os arquivos que citam qualquer termo, e um agente real com leitura parcial gastaria menos.",
      table: {
        caption: "Benchmark por cenário: tokens estimados para juntar a evidência.",
        columns: ["Repositório", "Cenário", "Sem mapa", "Com mapa", "Redução", "Precisão sem mapa"],
        rows: [
          { cells: ["API", "Transmissão fiscal via API do governo", "101.984", "341", "299×", "1,00"], values: { without: 101984, with: 341 } },
          { cells: ["API", "Fila durável da automação", "18.889", "343", "55×", "1,00"], values: { without: 18889, with: 343 } },
          { cells: ["API", "Trava das rotinas periódicas", "15.372", "339", "45×", "1,00"], values: { without: 15372, with: 339 } },
          { cells: ["API", "Webhook de mensageria", "5.762", "339", "17×", "1,00"], values: { without: 5762, with: 339 } },
          { cells: ["API", "Escopos de consentimento do MCP", "20.299", "338", "60×", "1,00"], values: { without: 20299, with: 338 } },
          { cells: ["App da equipe", "Sessão, token e renovação", "19.743", "333", "59×", "1,00"], values: { without: 19743, with: 333 } },
          { cells: ["App da equipe", "Canais de notificação e som", "7.765", "338", "23×", "1,00"], values: { without: 7765, with: 338 } },
          { cells: ["App da equipe", "Atualização do APK dentro do app", "3.216", "339", "9,5×", "0,80"], values: { without: 3216, with: 339 } },
          { cells: ["App da equipe", "Abas e seções do painel", "59.786", "334", "179×", "0,75"], values: { without: 59786, with: 334 } },
          { cells: ["App do cliente", "Credencial, refresh e renovação da sessão", "22.927", "331", "69×", "1,00"], values: { without: 22927, with: 331 } },
          { cells: ["App do cliente", "Canal de push do cliente", "6.714", "338", "20×", "1,00"], values: { without: 6714, with: 338 } },
          { cells: ["App do cliente", "Envio de arquivo em partes", "28.497", "342", "83×", "1,00"], values: { without: 28497, with: 342 } },
          { cells: ["App do cliente", "Mapa de rotas e abas", "20.307", "339", "60×", "1,00"], values: { without: 20307, with: 339 } },
          { cells: ["Portal web", "Renovação da sessão do portal na borda", "2.052", "336", "6,1×", "0,50"], values: { without: 2052, with: 336 } },
          { cells: ["Portal web", "Interruptor da plataforma", "1.081", "333", "3,2×", "1,00"], values: { without: 1081, with: 333 } },
          { cells: ["Portal web", "Chat público repassado pelo próprio domínio", "1.264", "335", "3,8×", "0,75"], values: { without: 1264, with: 335 } },
          { cells: ["Portal web", "Cache e revalidação do conteúdo do site", "1.076", "335", "3,2×", "0,60"], values: { without: 1076, with: 335 } },
          { cells: ["Portal web", "Cliente da API do portal", "71.301", "339", "210×", "0,00*"], values: { without: 71301, with: 339 } },
          { cells: ["Total", "18 cenários", "408.035", "6.072", "67×", "—"], values: { without: 408035, with: 6072 } },
        ],
        note:
          "Com mapa, a precisão foi 1,00 em todos os cenários. * Zerado porque a busca sem mapa trouxe um fato da lista de proibidos. Painel da equipe e desktop não entraram no benchmark. Nomes de cenário da API generalizados para não expor integrações.",
      },
      figures: [
        {
          kind: "code",
          key: "mapa-consulta-fila",
          caption:
            "Trecho de 5 das 7 linhas da consulta “fila de atendimento” no app da equipe: 1.284 caracteres, ≈338 tokens, de 0,11 a 0,18 s em 3 execuções. Uma rota interna virou <rota>, duas linhas foram omitidas e duas foram encurtadas.",
          language: "text",
          code: [
            "$ python3 scripts/map/query_map.py \"fila de atendimento\" --budget-tokens 350",
            "symbols fila -> src/componentes/fila.tsx::Fila | doc=A FILA DE ATENDIMENTO.",
            "symbols bloco-da-fila -> src/componentes/rotinas/bloco-da-fila.tsx::BlocoDaFila | doc=O BLOCO \"FILA\" DA SAÚDE DAS ROTINAS …",
            "symbols fila-compartilhada -> src/lib/fila-compartilhada.tsx::JANELA,useFila,ProvedorFila | doc=Quantas conversas a fila carrega.; paths=<rota>",
            "symbols fila-visoes -> src/lib/fila-visoes.ts::AbaDaFila,filtrosDaFilaParaVisao,estadoDaFilaDaVisao",
            "fact Fila e conversa | src/app/(painel)/conversas.tsx, src/app/conversa/[id].tsx | atendimento do WhatsApp",
          ].join("\n"),
        },
        {
          kind: "code",
          key: "mapa-indice-formato",
          caption: "O formato do índice: cabeçalho e três registros reais do app da equipe, separados por tabulação.",
          language: "tsv",
          code: [
            "kind\tscope\tkey\tpath\tsymbol\tmethods\ttext",
            "route\tapp\t/\tsrc/app/_layout.tsx\tRaiz\tLAYOUT\tdoc=A RAIZ DO APLICATIVO.",
            "symbols\tcomponentes\tfila\tsrc/componentes/fila.tsx\tFila\t\tdoc=A FILA DE ATENDIMENTO.",
            "dependency\tdev\t@types/jest\tpackage.json\t\t\t29.5.14",
          ].join("\n"),
        },
      ],
      notYet: [
        "A linha de base sem mapa é ingênua. Um agente real com grep e leitura parcial gastaria menos; a comparação com esse agente não foi medida.",
        "Cenários e gabarito foram escritos por mim, 4 ou 5 por repositório. Painel da equipe e desktop não entraram.",
        "A consulta é mais lenta que grep em milissegundos, até ≈1,3 s no pior caso medido.",
        "Para Codex e agy, a consulta ao mapa é só instrução no prompt; não há hook equivalente.",
        "Aliases e fatos curados são manuais. Termo que nenhum alias cobre não é achado até alguém registrar.",
      ],
      next: { caseId: "foco-contabilidade", label: "Estudo 01", title: "Foco Contabilidade" },
    },
  },

  /* ---------------------------------------------------------------- */
  legal: {
    terms: {
      id: "terms",
      slug: "termos",
      meta: {
        title: "Termos de uso",
        description: "Condições de uso do site pessoal de Marcelo Leal.",
      },
      title: "Termos de uso",
      updated: "Atualizado em 29 de novembro de 2026",
      updatedIso: "2026-11-29",
      intro:
        "Este é o site pessoal de Marcelo Leal, desenvolvedor full stack. Ele existe para apresentar trabalho e receber contato profissional. Não há venda, cadastro nem área logada.",
      sections: [
        {
          title: "1. Uso do conteúdo",
          paragraphs: [
            "Você pode ler, citar e linkar o conteúdo, com referência à fonte. Para reproduzir por inteiro textos, diagramas ou capturas, peça antes pelo formulário de contato.",
            "Marcas e nomes de terceiros citados nos estudos de caso, como Foco Contabilidade, pertencem aos seus donos e aparecem como referência a trabalho que fiz.",
          ],
        },
        {
          title: "2. Números e estudos de caso",
          paragraphs: [
            "Os números dos estudos de caso foram medidos por mim, com o método indicado ao lado de cada um. Eles descrevem o estado dos projetos na data de atualização e não são promessa de resultado.",
            "As capturas de tela usam dados fictícios ou de demonstração. Nenhuma mostra dado de cliente real.",
          ],
        },
        {
          title: "3. Formulário de contato",
          paragraphs: [
            "O formulário serve para contato profissional. Não use para enviar spam, conteúdo ilegal ou envios automatizados. Envios abusivos podem ser bloqueados.",
          ],
        },
        {
          title: "4. Links externos",
          paragraphs: [
            "Links para LinkedIn, GitHub e outros sites seguem as regras desses serviços. Não controlo o conteúdo nem a disponibilidade deles.",
          ],
        },
        {
          title: "5. Segurança",
          paragraphs: [
            "Não tente sobrecarregar o site, explorar falhas ou contornar limites. Se encontrar uma vulnerabilidade, me avise pelo formulário; respondo e corrijo.",
          ],
        },
        {
          title: "6. Alterações",
          paragraphs: ["Posso atualizar estes termos. A data no topo indica a versão em vigor."],
        },
      ],
    },
    privacy: {
      id: "privacy",
      slug: "privacidade",
      meta: {
        title: "Política de privacidade",
        description:
          "Que dados o site pessoal de Marcelo Leal coleta (formulário de contato e estatísticas de visita), com quem compartilha e como pedir remoção.",
      },
      title: "Política de privacidade",
      updated: "Atualizado em 30 de novembro de 2026",
      updatedIso: "2026-11-30",
      intro:
        "Este site coleta pouco: o que você escreve no formulário de contato e estatísticas de visita. Esta página diz o quê, para quê, com quem é compartilhado e como pedir remoção.",
      sections: [
        {
          title: "1. Responsável",
          paragraphs: [
            "Marcelo Leal, pessoa física, é o responsável pelo site e pelo tratamento dos dados descritos aqui, nos termos da Lei Geral de Proteção de Dados (Lei 13.709/2018).",
          ],
        },
        {
          title: "2. Formulário de contato",
          paragraphs: [
            "Quando você envia o formulário, recebo o nome (se informado), o e-mail e a mensagem. O envio passa pelo Resend, serviço de entrega de e-mail, que encaminha a mensagem para a minha caixa de entrada.",
            "Uso o seu e-mail só para responder ao contato que você iniciou. Não cadastro o endereço em lista nem envio newsletter.",
          ],
        },
        {
          title: "3. Estatísticas de visita",
          paragraphs: [
            "Uso o Google Analytics 4, carregado pelo Google Tag Manager, para saber quantas pessoas visitam o site, de onde chegam (país, região aproximada, site de origem), com que tipo de dispositivo e quais páginas leem. Para isso, o Google Analytics usa cookies e identificadores do navegador.",
            "Não envio ao Google nome, e-mail nem o conteúdo do formulário.",
            "Para não ser contado, você pode bloquear cookies de terceiros no navegador, usar um bloqueador de rastreamento ou instalar o complemento oficial de desativação do Google Analytics.",
          ],
        },
        {
          title: "4. Hospedagem",
          paragraphs: [
            "O site roda na Vercel, que registra dados técnicos de acesso (endereço IP, navegador, data e hora) para operar e proteger o serviço.",
          ],
        },
        {
          title: "5. Com quem os dados são compartilhados",
          paragraphs: [
            "Só com os serviços necessários para o site funcionar. Não vendo nem cedo dados a mais ninguém. Esses serviços podem processar dados fora do Brasil.",
          ],
          list: [
            "Resend: entrega das mensagens do formulário.",
            "Google (Analytics e Tag Manager): estatísticas de visita.",
            "Vercel: hospedagem e registros técnicos.",
          ],
        },
        {
          title: "6. Por quanto tempo",
          paragraphs: [
            "Mensagens de contato ficam no meu e-mail enquanto forem úteis para a conversa, e você pode pedir a remoção a qualquer momento. As estatísticas seguem o prazo de retenção configurado no Google Analytics.",
          ],
        },
        {
          title: "7. Armazenamento no navegador",
          paragraphs: [
            "Além dos cookies do Google Analytics, o site guarda na sessão do navegador (sessionStorage) se a animação de abertura já foi exibida e os últimos comandos digitados no terminal, para o histórico com ↑/↓. Esses dados não saem do seu aparelho e somem quando a aba é fechada.",
          ],
        },
        {
          title: "8. Seus direitos",
          paragraphs: [
            "Pela LGPD, você pode pedir confirmação de que trato seus dados, acesso, correção, anonimização ou eliminação, informação sobre com quem foram compartilhados e revogação de consentimento. Faça o pedido pelo formulário de contato, informando o e-mail que usou.",
          ],
        },
        {
          title: "9. Alterações",
          paragraphs: ["Posso atualizar esta política. A data no topo indica a versão em vigor."],
        },
      ],
    },
  },

  notFound: {
    title: "Página não encontrada",
    body: "Este endereço não existe ou mudou de lugar. Os estudos de caso ficam no índice da página inicial.",
    backLabel: "Voltar ao índice",
  },
};

export default pt;
