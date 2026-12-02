import type { SiteContent } from "./types";

/**
 * English content (served under `/en`).
 * Numbers: estudo.json with results[].verdict.corrections applied.
 * Map queries stay in Portuguese: the index and the code are in Portuguese.
 */
export const en: SiteContent = {
  locale: "en",
  htmlLang: "en",
  ogLocale: "en_US",
  paths: {
    base: "/en",
    home: "/en",
    workSegment: "work",
    terms: "/en/terms",
    privacy: "/en/privacy",
  },
  sectionAnchors: {
    trabalho: "work",
    consulta: "query",
    metodo: "method",
    trajetoria: "background",
    stack: "stack",
    arquivo: "archive",
    contato: "contact",
  },
  site: {
    name: "Marcelo Leal",
    url: "https://marceloandradedev.vercel.app",
    author: "Marcelo Leal",
  },
  meta: {
    home: {
      title: "Marcelo Leal — Full-stack developer",
      description:
        "Case studies from a full-stack developer who works with several AI coding agents: six apps for an accounting firm, an AI-assisted development ecosystem built for a team (technical memory, code maps and 7 integrated agents), and a code map that used about 67× fewer estimated tokens than a naive no-map baseline, in an 18-scenario benchmark scored against my own answer key.",
      ogAlt: "Marcelo Leal, full-stack developer. Index of case studies.",
    },
    titleTemplate: "%s · Marcelo Leal",
    notFound: {
      title: "Page not found",
      description: "This address doesn't exist or has moved.",
    },
  },

  /* ---------------------------------------------------------------- */
  nav: {
    skipToContent: "Skip to content",
    homeAriaLabel: "Marcelo Leal, home",
    primaryAriaLabel: "Sections",
    items: [
      { id: "trabalho", label: "Work" },
      { id: "consulta", label: "Query" },
      { id: "metodo", label: "Method" },
      { id: "trajetoria", label: "Background" },
      { id: "stack", label: "Stack" },
      { id: "contato", label: "Contact" },
    ],
    language: { label: "PT", ariaLabel: "Ler esta página em português", targetLocale: "pt" },
    contactCta: "Contact",
  },

  footer: {
    updated: "Updated Nov 29, 2026",
    updatedIso: "2026-11-29",
    copyright: "© 2026 Marcelo Leal",
    legalLinks: [
      { label: "Terms of use", href: "/en/terms" },
      { label: "Privacy", href: "/en/privacy" },
    ],
    colophon: "Set in Space Grotesk, Inter and JetBrains Mono.",
  },

  /* ---------------------------------------------------------------- */
  home: {
    hero: {
      name: "Marcelo Leal",
      role: "Full-stack developer",
      positioning:
        "I build APIs, web, mobile and desktop apps with several AI coding agents, and I built my team's AI dev ecosystem at work: a versioned technical memory, code maps, hooks and an MCP server shared by seven agents.",
      positioningShort: "Full stack with several AI agents. I built my team's AI dev ecosystem at work: memory, maps and MCP.",
      current: "full stack at SGA since 2026",
      meta: [
        ["TypeScript", "NestJS", "Next.js", "Expo", "Electron"],
        ["Codex", "agy", "opencode", "omp", "Claude Code", "OpenClaude", "Hermes"],
        ["LLMs", "MCP", "lexical RAG"],
        ["AWS EC2", "DynamoDB", "Cognito", "Firebase"],
      ],
      links: {
        contact: { label: "Get in touch", href: "#contact" },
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
        label: "§ 1 · Work",
        title: "Three case studies",
        intro:
          "Each one covers the problem, the architecture, the decisions as ADRs, the numbers with how I measured them, and what isn't done yet.",
      },
      entries: [
        {
          number: "01",
          caseId: "community-memory",
          title: "Team AI ecosystem",
          period: "Jul 2026–",
          result:
            "The AI-assisted development ecosystem I built at the company: memory versioned in Git with a daily merge request, hooks that decide who writes, code maps per stack and an MCP server for 7 agents, across 11 repositories.",
          resultMethod: "inventory manifest and engine spec, Dec 1, 2026",
          tags: ["Python", "MCP", "Git + GitLab", "hooks", "7 agents"],
          linkLabel: "Read the case study",
        },
        {
          number: "02",
          caseId: "foco-contabilidade",
          title: "Foco Contabilidade",
          period: "Sep–Nov 2026",
          result:
            "Six apps and 6,869 commits, nearly all within 85 days, as the sole developer working with AI agents. In staging.",
          resultMethod: "git log --all across the 6 repositories",
          tags: ["NestJS", "Next.js 16", "Expo", "Electron", "agents"],
          linkLabel: "Read the case study",
        },
        {
          number: "03",
          caseId: "mapa-de-projeto",
          title: "Project Map (lexical RAG)",
          period: "Nov 2026",
          result:
            "408,035 → 6,072 estimated tokens to gather the evidence for 18 tasks (about 67× fewer than a naive no-map search), with 1.00 precision against my own answer key.",
          resultMethod: "benchmark_map.py across 4 Foco repositories",
          tags: ["lexical RAG", "Python", "agent hooks"],
          linkLabel: "Read the case study",
        },
      ],
    },

    query: {
      heading: {
        id: "consulta",
        label: "§ 2 · Query",
        title: "Query the map",
        intro:
          "The same ranking as query_map.py, running in your browser over a sanitized slice of the index from Foco's staff app. The first query is already answered.",
      },
      prompt: {
        inputLabel: "Code map query",
        placeholder: "describe the task in a few words (Portuguese)",
        submit: "Run",
        clear: "Clear",
        suggestionsLabel: "Try",
        languageNote:
          "The index and the code are in Portuguese, so queries are too. The suggestions below work as is.",
      },
      initialQuery: "fila de atendimento",
      suggestions: [
        { query: "fila de atendimento" },
        {
          query: "sessão token renovação",
          benchmark: {
            scenario: "Session, token and refresh",
            repo: "staff app",
            withoutMapTokens: 19743,
            withMapTokens: 333,
            withoutMapReads: 574,
            withoutMapPrecision: 1,
          },
        },
        {
          query: "canais de notificação e som",
          benchmark: {
            scenario: "Notification channels and sound",
            repo: "staff app",
            withoutMapTokens: 7765,
            withMapTokens: 338,
            withoutMapReads: 574,
            withoutMapPrecision: 1,
          },
        },
        {
          query: "atualização do apk",
          benchmark: {
            scenario: "In-app APK update",
            repo: "staff app",
            withoutMapTokens: 3216,
            withMapTokens: 339,
            withoutMapReads: 574,
            withoutMapPrecision: 0.8,
          },
        },
        {
          query: "abas e seções do painel",
          benchmark: {
            scenario: "Dashboard tabs and sections",
            repo: "staff app",
            withoutMapTokens: 59786,
            withMapTokens: 334,
            withoutMapReads: 574,
            withoutMapPrecision: 0.75,
          },
        },
      ],
      results: {
        caption: "Ranked evidence",
        columns: { rank: "#", kind: "kind", key: "key", path: "path", score: "score", tokens: "tokens" },
        empty: "No record matched those terms. Try the name of a screen, route or symbol.",
        skipped: {
          one: "1 record skipped because it didn't fit the budget.",
          other: "{count} records skipped because they didn't fit the budget.",
        },
        skippedItem: "skipped: {tokens} tokens, {left} left",
        reservedTag: "reserved fact ↑",
        reservedNote:
          "↑ The best curated fact from MAP.md moves up to 3rd place when it has at least 35% of the top score. That's query_map.py's reservation rule, which is why the score column isn't monotonic.",
        units: { score: "pts", tokens: "tok" },
        expandLines: "Full lines",
        cutTag: "[query_map 110-char limit]",
        loadError: "The index didn't load. Check your connection and try again.",
        budgetTemplate: "{used} / {budget} tokens",
        budgetLabel: "Budget",
        liveTemplate: "{count} results for “{query}”, {used} of {budget} tokens.",
        countTemplate: "{count} lines",
      },
      comparison: {
        title: "What the benchmark measured",
        withoutLabel: "without the map ≈",
        withLabel: "with the map ≈",
        readsLabel: "files opened without the map",
        precisionLabel: "precision without the map",
        scenarioTemplate: "Scenario “{scenario}”, {repo}",
        totalsLabel: "All scenarios",
        tokensUnit: "tokens",
        totals: { scenarios: 18, repos: 4, withoutMapTokens: 408035, withMapTokens: 6072 },
        source: "Source: benchmark_map.py, run on the Foco repositories on Nov 29, 2026.",
        caveats: [
          "Tokens are estimated as characters ÷ 3.8, not counted by a tokenizer.",
          "“Without the map” is a naive baseline that reads every file mentioning a term, in full.",
          "I wrote both the scenarios and the answer key.",
        ],
      },
      algorithm: {
        title: "How it scores, step by step",
        steps: [
          "Splits the query into terms, drops Portuguese stop words, expands domain aliases and singularizes.",
          "Adds points for each field a term appears in.",
          "Boosts records that point straight to a file, and records that cover more distinct terms.",
          "Fills the budget in rank order. A record that doesn't fit is skipped, and the list keeps going.",
        ],
        weightsLabel: "Field weights",
        weights: [
          { field: "kind", weight: 8 },
          { field: "key", weight: 7 },
          { field: "symbol", weight: 6 },
          { field: "path", weight: 5 },
          { field: "scope", weight: 3 },
          { field: "methods", weight: 3 },
          { field: "text", weight: 2 },
        ],
        tokenRule: "tokens ≈ characters ÷ 3.8",
      },
      subsetNote:
        "The slice is smaller than the real index (1,164 records) and has been sanitized: no package identifiers, client names or task codes, and API routes were replaced with <rota>. So scores won't match query_map.py on the full index one for one.",
    },

    method: {
      heading: {
        id: "metodo",
        label: "§ 3 · Method",
        title: "How I work with agents",
        intro: "Seven agents, one protocol. Below, the Foco pipeline (September to November 2026) as the example; at the end, what holds for the agents at work.",
      },
      lead:
        "The role is fixed; the agent is swappable. Every role has a written contract (its own worktree, a schema-checked report, who may commit), so swapping agy for Codex on a stage changes nothing else. Nothing reaches develop without passing the same gate.",
      agents: {
        title: "Agents I work with",
        hint: "Click, tap or use the arrow keys to switch agents.",
        hintSteps: "The Foco steps {name} took part in light up in the pipeline right below.",
        hintNoSteps: "{name} wasn't part of Foco: it uses the team memory and maps through the hooks and the MCP server.",
        legend: { ok: "integrated and validated in the team memory", testing: "in validation" },
        rows: { role: "Role", foco: "At Foco", company: "At work" },
        none: "—",
        noneFoco: "not used on Foco · only at work",
        items: [
          {
            id: "codex",
            name: "Codex",
            mono: "CX",
            status: "ok",
            integration: "global hooks",
            roles: ["implementation"],
            short: "lead implementer at Foco; global hooks at work",
            where: [
              { context: "Foco", text: "lead implementer: delivered 53 of the 73 stage reports and was dispatched 90 times by the pipeline, Sep 28 to Oct 1, 2026." },
              { context: "Work", text: "wired in through global hooks that apply to every repository on the machine, or through system-managed config." },
            ],
          },
          {
            id: "agy",
            name: "agy",
            mono: "AG",
            status: "ok",
            integration: "project hooks",
            roles: ["implementation"],
            short: "parallel implementer at Foco, on Gemini",
            where: [
              { context: "Foco", text: "parallel implementer, on Gemini: 20 stage reports and 32 dispatches. Stage 03B came out of agy and was redone in Codex." },
              { context: "Work", text: "Antigravity adapter; reloads the rules after the context gets compacted." },
            ],
          },
          {
            id: "opencode",
            name: "opencode",
            mono: "OC",
            status: "ok",
            integration: "JS plugin",
            roles: ["use", "integration"],
            short: "my own JS plugin, wired to the team memory",
            where: [{ context: "Work", text: "my own JS plugin, compatible with the 1.x and 2.x APIs, with an isolated QA harness." }],
          },
          {
            id: "omp",
            name: "omp",
            mono: "OMP",
            status: "ok",
            integration: "JS extension",
            roles: ["use", "integration"],
            short: "my own JS extension: one process, many sessions",
            where: [{ context: "Work", text: "my own JS extension: one process serves several sessions and subagents, each event carrying identity and parentage." }],
          },
          {
            id: "claude-code",
            name: "Claude Code",
            mono: "CC",
            status: "ok",
            integration: "project hooks",
            roles: ["review", "integration"],
            short: "reviewer and integrator at Foco; project hooks at work",
            where: [
              { context: "Foco", text: "reviewer and integrator: reviews with subagents, fixes from a failing test, commits, merges and ships." },
              { context: "Work", text: "adapter with project hooks; the agent with the most sessions." },
            ],
          },
          {
            id: "openclaude",
            name: "OpenClaude",
            mono: "OCL",
            status: "ok",
            integration: "adapter",
            roles: ["integration"],
            short: "its own adapter, wired to the team memory",
            where: [{ context: "Work", text: "its own adapter: the payload carries no prompt or turn id, and the adapter never makes one up." }],
          },
          {
            id: "hermes",
            name: "Hermes",
            mono: "HE",
            status: "testing",
            integration: "Python plugin",
            roles: ["use", "integration in validation"],
            short: "Python plugin, still in validation",
            where: [{ context: "Work", text: "Python plugin with pre_tool_call and pre_llm_call; in validation, left out of the automatic install." }],
          },
        ],
        note: "Details on each integration in case study 01.",
      },
      notesTitle: "What I measured",
      measuredLabel: "Measured",
      steps: [
        {
          number: "1",
          title: "Plan",
          body:
            "Master plans set milestones, architecture decisions and acceptance criteria. The five main ones add up to 2,902 lines.",
          artifact: "PLANO-*.md",
          role: "owner",
          agents: ["me"],
          outline: ["# PLANO-<milestone>.md", "## Milestones", "## Architecture decisions", "## Acceptance criteria"],
        },
        {
          number: "2",
          title: "Stages",
          body:
            "Each plan is broken into stage files that name the worktree, the branch, a reserved migration timestamp and the rules that have already caused rework. There are 197 stage files; counting queues and plans, the folder holds 206 files and 16,460 lines. Each stage runs in its own worktree, and parallel review rounds each get their own database, port and container.",
          artifact: "etapas/ETAPA-xx.md · git worktree",
          role: "owner",
          agents: ["me"],
          outline: ["# ETAPA-xx.md", "worktree: its own", "branch: its own", "migration: reserved timestamp", "## Rules that already caused rework"],
        },
        {
          number: "3",
          title: "Implementation",
          body:
            "Codex and agy (Gemini) work only inside the stage's worktrees and never commit, push or merge. Both return the same JSON report validated against a schema: done, partial or blocked, tests run, open questions, risks. That's why a stage can switch agents without switching contracts. An honest “partial” beats an optimistic “done”.",
          artifact: "codex exec --output-schema relatorio.schema.json",
          role: "implementer",
          agents: ["Codex", "agy"],
          notes: [
            {
              value: "107",
              label: "runner executions, 50.9 agent-hours, up to 7 in parallel, Sep 28 to Oct 1, 2026",
              method: "runner log; start and end paired by script",
            },
            {
              value: "48 · 24 · 1",
              parts: [
                { value: "48", unit: "done" },
                { value: "24", unit: "partial" },
                { value: "1", unit: "blocked" },
              ],
              label: "implementer reports, out of 73 readable",
              method: "script over the JSON output",
            },
            {
              value: "53 · 20",
              parts: [
                { value: "53", unit: "Codex" },
                { value: "20", unit: "agy" },
              ],
              label: "readable reports per implementer",
              method: "the runner's JSON output, split by agent",
            },
          ],
        },
        {
          number: "4",
          title: "Review",
          body:
            "The reviewer, an agent with subagents, commits its fixes separately from the implementer's work. On the API, the protocol calls for 3 review rounds per inventory item, each by a fresh agent that hasn't seen the previous ones. The protocol requires every fix to start with a failing test. Tax or labor-law questions are never settled by the agent; they're filed as severity Q.",
          artifact: "revisao/PROTOCOLO.md",
          role: "reviewer and integrator",
          agents: ["Claude Code"],
          notes: [
            {
              value: "126",
              label: "review rounds across 55 API items, producing 541 fix commits",
              method: "versioned round reports; git log for fix(rv-XX)",
            },
            {
              value: "≥\u200919",
              label: "P0 findings logged in the rounds",
              method: "lower bound: only 52 of 126 reports have a standard severity table",
            },
            {
              value: "162 + 7",
              label: "business-rule decisions made by the reviewing agent, each from two independent proposals, plus items reserved for the owner",
              method: "rows in the decision log's tables",
            },
          ],
        },
        {
          number: "5",
          title: "Local gate",
          body:
            "Nothing merges without “TUDO VERDE” (all green). A flock semaphore allows at most 2 heavy steps at once, and only with 5 GB of RAM free, on a 15 GB machine.",
          artifact: "verificar-develop.sh · pesado.sh",
          role: "a script, no agent",
          outline: ["$ verificar-develop.sh", "pesado.sh: flock, at most 2 heavy steps", "only with 5 GB of RAM free", "→ TUDO VERDE (all green): merge"],
        },
      ],
      roles: [
        {
          who: "Implementer",
          does: "implements one isolated stage in a worktree and returns a schema-checked report; never commits",
        },
        {
          who: "Reviewer and integrator",
          does: "reviews in rounds with a fresh agent, fixes from a failing test, commits, merges and ships",
        },
        {
          who: "Owner",
          does: "own product and architecture, decide what only the owner can decide (payments, third parties, publishing the APK) and answer for the result",
        },
      ],
      rolesNote:
        "At work, all seven agents on the bench follow the same ownership contract: one writer per worktree, the rest observers, all wired to the same memory and maps.",
      gate: {
        title: "The gate, in order",
        sequence: [
          "lint in 3 parts",
          "tsc",
          "build",
          "architecture rule (dependency-cruiser)",
          "jest",
          "e2e on a fresh database",
          "all green",
        ],
        note:
          "GitHub CI existed and had been tuned (6 GB heap, e2e in 2 shards). When it stopped over billing, the gate became a local script with the same steps. Lint runs in 3 parts because linting the whole project at once needed more than 6 GB of heap.",
      },
      evolution:
        "The method changed along the way. In late September, a bash runner dispatched Codex and agy in parallel. From October on, review rounds and design studies moved to a single reviewing agent with subagents. When one implementer didn't deliver, the stage went back to the other: 03B came out of agy and was redone in Codex. Any defect an agent repeats becomes a written rule for the next one: an `import type` that makes Nest inject undefined without an error, a migration regenerated by diff that dropped another stage's tables.",
      caseLink: { label: "See the method applied in the Foco case study", href: "/en/work/foco-contabilidade" },
    },

    trajectory: {
      heading: { id: "trajetoria", label: "§ 4 · Background", title: "Background" },
      items: [
        {
          id: "estudo",
          period: "2023–2025",
          startYear: 2023,
          role: "Study",
          summary: "About two and a half years, in three phases.",
          points: [
            "Front end: JavaScript, TypeScript, React and Next.js.",
            "Back end: Node, Express, Sequelize, NestJS, Prisma and SQL.",
            "Java and Spring Boot.",
            "Two complete projects from that period are in the Archive at the bottom of the page.",
          ],
        },
        {
          id: "sga",
          period: "2026–",
          startYear: 2026,
          role: "Full-stack developer",
          org: "SGA",
          orgNote: "software company with several products",
          summary:
            "Full stack across several teams and projects: APIs, authentication and plans, dashboards on AWS, the product updater and an order app with NFC-e. Along the way, I built the AI ecosystem the team uses to develop.",
          points: [
            "I work with several coding agents; all 7 and the role each one plays are in the Method section.",
            "Team routine: Jira for tasks, code review, and Git with branches and review.",
          ],
          projects: {
            title: "Teams and projects I worked on",
            items: [
              {
                label: "AI ecosystem",
                what: "Built the team's AI development ecosystem: memory versioned in Git, hooks and an MCP server for 7 agents, across 11 repositories.",
                tags: ["Python", "MCP", "hooks", "Git + GitLab"],
                highlight: true,
                when: "Jul 2026–",
                link: { label: "Read case study 01", href: "/en/work/team-ai-ecosystem" },
              },
              {
                label: "Code maps",
                what: "Rolled out per-stack code maps across the team's projects; the agents query them through MCP, with ≈67× fewer tokens than naive search (estimated).",
                tags: ["8 per-stack adapters", "lexical RAG", "MCP"],
                highlight: true,
                link: { label: "Read case study 03", href: "/en/work/project-map" },
              },
              { label: "API · Firebase", what: "Development on the API that connects the products to Firebase.", tags: ["API", "Firebase"], key: ["Firebase"] },
              { label: "Management & security", what: "Authentication and plan control, on the management and security API.", tags: ["API", "auth", "plans"], key: ["auth"] },
              {
                label: "Dashboards · AWS",
                what: "On the dashboards web app, I also worked on the AWS infrastructure: EC2, DynamoDB and Cognito.",
                tags: ["AWS", "EC2", "DynamoDB", "Cognito"],
                key: ["AWS"],
              },
              { label: "Updater", what: "Took part in the updater that ships new versions of every product the company makes.", tags: ["distribution", "every product"], key: ["distribution"] },
              {
                label: "Orders · NFC-e",
                what: "A restaurant order-management web app, with receipt printing and NFC-e.",
                tags: ["web", "printing", "NFC-e"],
                key: ["NFC-e"],
              },
            ],
          },
        },
        {
          id: "foco",
          period: "Sep–Nov 2026",
          startYear: 2026,
          role: "Foco Contabilidade",
          org: "independent project",
          summary: "Six apps for an accounting firm, as the sole developer, working with AI agents.",
          points: [
            "NestJS API, staff dashboard and client portal in Next.js 16, two Android apps in Expo, and an Electron desktop app.",
            "6,869 commits, nearly all within 85 days, with Codex and agy implementing and an integrating agent reviewing and committing.",
            "In staging.",
          ],
          link: { label: "Read the case study: Foco Contabilidade", href: "/en/work/foco-contabilidade" },
        },
        {
          id: "mapa",
          period: "Nov 2026",
          startYear: 2026,
          role: "Project Map in Foco",
          summary:
            "Ported the code map to all 6 repositories on Nov 7, 2026, with a map query required before the first broad search, by hook or by instruction depending on the agent.",
          points: [],
          link: { label: "Read the case study: Project Map", href: "/en/work/project-map" },
        },
      ],
    },

    stack: {
      heading: { id: "stack", label: "§ 5 · Stack", title: "Stack, by where I used it" },
      groups: [
        {
          id: "front",
          title: "Front end",
          body: "Foco's staff dashboard and client portal: `Next.js 16` with the App Router and `proxy.ts`, `React 19` with Server Components and Server Actions, `Tailwind CSS v4`. Every API response goes through `Zod`, and tests run on `Vitest` with Testing Library. All of it in `TypeScript`. At work, two web apps: a dashboards app with `Cognito` authentication, and a restaurant order-management app with receipt printing.",
        },
        {
          id: "back",
          title: "Back end",
          body: "Foco's API is a modular monolith in `NestJS 11` with `Prisma 7` on `Node.js`: JWT, RBAC and SSE with single-use tickets, tested with `Jest` and e2e runs on a fresh database. At work, I worked on an API that connects the products to `Firebase` and on the management and security API (authentication and plan control). Tax documents on both sides: `NFC-e` receipts in a restaurant order app, with printing, and `NFS-e` invoices at Foco.",
        },
        {
          id: "dados",
          title: "Data",
          body: "`PostgreSQL 16` with hand-written SQL migrations, a job queue on `FOR UPDATE SKIP LOCKED`, advisory locks and transactions. At work, `DynamoDB` in the dashboards app and `Firebase` in the API that connects the products. In the agent tooling, `SQLite FTS5` for searching notes.",
        },
        {
          id: "mobile-desktop",
          title: "Mobile and desktop",
          body: "Android apps for staff and clients in `Expo SDK 57` and `React Native 0.86`, with a native module in `Kotlin` and push through `Firebase Cloud Messaging`. The desktop shell is `Electron 44`, packaged with `electron-builder` (NSIS, AppImage, deb, rpm), with Ed25519-signed updates.",
        },
        {
          id: "ia",
          title: "Applied AI",
          body: "I work with seven coding agents, in the Method's order: `Codex`, `agy`, `opencode`, `omp`, `Claude Code`, `OpenClaude` and `Hermes` (the last one in validation). The protocol is the same for all of them: fixed role, swappable agent, output validated by `JSON Schema`, and a shared memory and code maps served through `MCP` and hooks. Inside Foco's product, my own MCP server with OAuth and per-route risk levels, tool-calling agents (Groq, OpenAI) and `Whisper` for audio transcription.",
        },
        {
          id: "infra",
          title: "Infra and tooling",
          body: "At work, the dashboards app's infrastructure on `AWS`: `EC2`, `DynamoDB` and `Cognito`; and `GitLab` with the team memory's daily merge request. On Foco, `Docker` and docker-compose, `Caddy`, `Vercel`, `GitHub Actions` while CI lasted, git worktrees to isolate stages, `Bash` and `Python` for scripts.",
        },
      ],
      note: "Grouped by where I used each tool, not by skill level.",
    },

    archive: {
      heading: { id: "arquivo", label: "§ 6 · Archive", title: "Earlier work" },
      items: [
        {
          id: "ecommerce",
          title: "Full-stack e-commerce",
          period: "2024–2025",
          stack: ["Next.js", "TypeScript", "Mercado Pago", "Melhor Envio"],
          line: "Online store with catalog, cart, Mercado Pago checkout and Melhor Envio shipping quotes.",
          links: [
            {
              label: "Repository",
              href: "https://github.com/DevMarceloAndrade/project_sst_v.3_front",
              external: true,
            },
          ],
        },
        {
          id: "api-admin",
          title: "REST API + AdminJS panel",
          period: "2024–2025",
          stack: ["Express", "Sequelize", "PostgreSQL", "AdminJS"],
          line: "Back end for the same store: a REST API with JWT and an AdminJS panel for products, promotions and orders.",
          links: [
            {
              label: "Repository",
              href: "https://github.com/DevMarceloAndrade/project_sst_V.3",
              external: true,
            },
          ],
        },
      ],
      note: "Study projects. The demos are offline; the repositories remain.",
    },

    contact: {
      heading: {
        id: "contato",
        label: "§ 7 · Contact",
        title: "Contact",
      },
      lead:
        "For a role, a project or a technical conversation. Your message lands in my inbox, and I reply to the address you give.",
      directLinks: [
        { label: "LinkedIn", href: "https://www.linkedin.com/in/dev-marcelo-leal/", external: true },
        { label: "GitHub", href: "https://github.com/DevMarceloAndrade", external: true },
      ],
      fields: {
        name: { label: "Name", placeholder: "What should I call you", optional: "optional" },
        email: { label: "Email", placeholder: "you@company.com" },
        message: {
          label: "Message",
          placeholder: "Context, timeline and what you need.",
          hint: "At least 10 characters.",
        },
        honeypot: { label: "Leave this field empty" },
      },
      submit: "Send",
      sending: "Sending…",
      success: {
        title: "Message sent.",
        body: "Thanks. I'll reply to the email you gave.",
      },
      errors: {
        invalidEmail: "Check the email address; it doesn't look valid.",
        messageTooShort: "Write at least 10 characters.",
        rateLimited: "Too many attempts in a row. Try again in a few minutes.",
        server: "Sending failed on my end. Try again, or reach me on LinkedIn.",
        network: "Couldn't reach the server. Check your connection and try again.",
      },
      privacyNote: {
        before: "I use what you send only to reply. Details in the ",
        linkLabel: "privacy policy",
        after: ".",
      },
    },
  },

  /* ---------------------------------------------------------------- */
  caseUi: {
    backToIndex: "← Index",
    onThisPage: "On this page",
    sections: {
      problem: "Problem",
      approach: "Approach",
      architecture: "Architecture",
      decisions: "Decisions",
      numbers: "Numbers",
      figures: "Figures",
      notYet: "What isn't done yet",
      next: "Next case study",
    },
    marginalia: { role: "Role", period: "Period", status: "Status", stack: "Stack", links: "Links" },
    decision: { context: "Context", decision: "Decision", consequence: "Consequence", evidence: "Evidence" },
    metric: { method: "How I measured", more: "More numbers" },
    figureLabel: "Figure",
    diagramLabel: "Diagram",
    diagramConnections: "Connections",
    diagramDescription: "Diagram description",
    tableLabel: "Table",
  },

  caseOrder: ["community-memory", "foco-contabilidade", "mapa-de-projeto"],

  cases: {
    /* ============================================================== */
    "foco-contabilidade": {
      id: "foco-contabilidade",
      slug: "foco-contabilidade",
      meta: {
        title: "Foco Contabilidade: six apps built with AI agents",
        description:
          "Case study: a NestJS API, a staff dashboard and client portal in Next.js 16, two Android apps and an Electron desktop app for an accounting firm. One developer, AI agents, 6,869 commits, nearly all within 85 days. In staging.",
        ogAlt: "Case study 02: Foco Contabilidade.",
      },
      header: {
        kicker: "Case study 02",
        title: "Foco Contabilidade",
        dek:
          "Six apps for an accounting firm that serves its clients over WhatsApp and issues Brazilian service invoices (NFS-e) for them: an API, a staff dashboard, a client portal, two Android apps and a desktop app. I was the only developer, from September to November 2026, with AI agents implementing and reviewing under a written process. It is in staging: the landing page and the client portal are deployed there, and the showcase below opens the landing page live.",
        marginalia: {
          role: "Sole developer, working with AI agents",
          period: "Sep–Nov 2026 · 85 days",
          status: "In staging; no live clients",
          stack: [
            "NestJS 11 · Prisma 7 · PostgreSQL 16",
            "Next.js 16 · React 19",
            "Expo SDK 57 · Kotlin",
            "Electron 44",
            "Codex · agy (Gemini) · Claude Code",
          ],
          links: [
            { label: "Live landing page, in staging", href: "https://foco-contabilidade.vercel.app", external: true },
            { label: "Method, on the home page", href: "/en#method" },
          ],
          linksNote: "Private repositories.",
        },
      },
      problem: [
        "Foco Contabilidade talks to its clients on WhatsApp and issues service invoices on their behalf. The firm needed a dashboard where staff handle conversations and each company's tax work, a portal where clients manage their own company and invoices, phone apps that notify people right away, and a desktop app for Windows and Linux.",
        "Three constraints shaped the design. A bad submission produces a real tax document, so nothing can go out twice or by mistake. Each company's data stays isolated. And the API runs on a machine inside the office, on a home internet connection.",
        "The process had its own problem: one person, six repositories that must stay in step, and several AI agents working in parallel on a 15 GB machine, without losing control of quality.",
      ],
      approach: [
        {
          note: "Codex · agy · Claude Code",
          text: "I ran the agents as a team with fixed roles and swappable agents. Codex and agy (Gemini) implemented isolated stages and never committed; when one didn't deliver, the stage could be redone with the other (03B came out of agy and was redone in Codex). Claude Code reviewed, fixed, committed and shipped. The full process is in the Method section on the home page.",
        },
        {
          note: "the AI talks, the code decides",
          text: "The product follows the same rule: the AI talks, the code decides. The support bot qualifies leads and hands the conversation to a person, but whether it may still speak is a check in code, run before every message. In the invoicing agent, the model collects the details; an invoice only goes out on an exact command against a versioned preview.",
        },
        {
          note: "NestJS · Next.js 16 · Expo · Electron",
          text: "The API is a NestJS modular monolith split by business area, with a module dependency rule enforced at the gate. The dashboard and portal are Next.js 16 with Server Components and Server Actions, and talk to the API through a BFF. The Android apps are Expo. The desktop app is an Electron shell that loads the deployed site and holds no secrets.",
        },
        {
          note: "in staging · flags off by default",
          text: "The government integrations (national NFS-e, a municipal provider, eSocial, EFD-Reinf and SERPRO) are implemented and tested against mocks and fixtures, in staging. Invoice submission sits behind feature flags that are off by default.",
        },
      ],
      architecture: {
        intro:
          "Six apps, one API. Every client talks to the API over HTTP; the desktop app just wraps the deployed dashboard and portal.",
        caption: "Foco's topology: clients on the left, the API in the middle, data and services on the right.",
        mobileCaption: "Foco's topology: clients at the top, the API in the middle, data and services at the bottom.",
        summary:
          "The firm's clients write on WhatsApp; a WhatsApp gateway delivers the messages by webhook to the NestJS API, which runs on an office machine with PostgreSQL 16. The staff dashboard and the site with the client portal run on Next.js 16 on Vercel and call the API through a BFF; the portal signs its public credential routes with HMAC. The Electron desktop app loads the deployed dashboard and portal. The staff and client Android apps call the API over REST and get real-time updates over SSE. MCP clients such as Claude and ChatGPT reach the API through OAuth, with a risk level per route. The API calls the tax providers, in staging, with signed XML, and calls language models through tool calls.",
        nodes: [
          { id: "wa", label: "WhatsApp", sub: "the firm's clients", col: 0, row: 0, variant: "external" },
          { id: "desk", label: "Desktop", sub: "Electron 44", col: 0, row: 1.5 },
          { id: "evo", label: "WhatsApp gateway", sub: "receives and sends", col: 1, row: 0, variant: "external" },
          { id: "adm", label: "Staff dashboard", sub: "Next.js 16 · Vercel", col: 1, row: 1 },
          { id: "web", label: "Site and portal", sub: "Next.js 16 · Vercel", col: 1, row: 2 },
          { id: "mob", label: "Android apps", sub: "Expo · staff and client", col: 1, row: 3 },
          { id: "mcp", label: "MCP clients", sub: "Claude, ChatGPT", col: 1, row: 4, variant: "external" },
          { id: "api", label: "API", sub: "NestJS 11 · in the office", col: 2, row: 2, variant: "accent" },
          { id: "llm", label: "LLMs and Whisper", sub: "Groq · OpenAI", col: 3, row: 1, variant: "external" },
          { id: "db", label: "PostgreSQL 16", sub: "data · SKIP LOCKED", col: 3, row: 2 },
          { id: "fisc", label: "Tax providers", sub: "in staging", col: 3, row: 3, variant: "planned" },
        ],
        edges: [
          { from: "wa", to: "evo", label: "messages" },
          { from: "desk", to: "adm", label: "loads" },
          { from: "desk", to: "web", label: "loads" },
          { from: "evo", to: "api", label: "webhook" },
          { from: "adm", to: "api", label: "BFF" },
          { from: "web", to: "api", label: "BFF + HMAC" },
          { from: "mob", to: "api", label: "REST + SSE" },
          { from: "mcp", to: "api", label: "OAuth" },
          { from: "api", to: "llm", label: "tool calls" },
          { from: "api", to: "db", label: "Prisma" },
          { from: "api", to: "fisc", label: "signed XML", dashed: true },
        ],
        legend: [
          { variant: "accent", label: "core" },
          { variant: "external", label: "external service (dotted)" },
          { variant: "planned", label: "in staging (dashed)" },
        ],
        mobileFlow: "col",
        notes: [
          "The gateway's webhook is checked against a secret, and every route an MCP client calls has a risk level.",
          "No secret reaches the browser: the dashboard has no NEXT_PUBLIC_ variables at all; the portal has one, the site's public URL.",
          "Real time in the apps: SSE only says “conversation X changed”, and the app refetches through the normal routes. Authorization and serialization live in one place.",
          "The product's own MCP server rates 878 routes by risk: read, write with confirmation, write with a TOTP confirmed inside Foco, and 75 routes that only the UI can run.",
        ],
      },
      decisions: [
        {
          id: "confirmacao-fora-do-modelo",
          title: "Invoice confirmation never goes through the model",
          context:
            "In the invoicing agent, the client chats on WhatsApp, voice notes included. An LLM that reads “ok” as consent to a tax document is a legal risk.",
          decision:
            "An invoice is confirmed only by “CONFIRMAR CÓDIGO VERSÃO” (confirm, code, version) against a reviewed preview that hasn't expired. “Yes”, a reaction or a voice note never confirms. A preview from an older version is rejected. A deterministic parser makes the call, checking version and TTL.",
          consequence:
            "One extra step for the client. In exchange, no invoice comes out of the model's interpretation, and a transcribed voice note feeds the conversation without counting as consent.",
          evidence: "fiscal-agent.service.ts; assertPreviewConfirmable in nfse/lifecycle.ts",
        },
        {
          id: "result-unknown",
          title: "RESULT_UNKNOWN: admitting it doesn't know",
          context:
            "When the city or the national issuer times out, there's no way to know whether the invoice was authorized. Retrying blind can duplicate a real tax document.",
          decision:
            "The NFS-e lifecycle is a 12-state machine with validated transitions. After a timeout the invoice moves to RESULT_UNKNOWN, and the system queues a reconciliation query before any new attempt.",
          consequence:
            "The invoice stays in an uncertain state, visible to staff, until the query comes back. That's the price of never issuing twice.",
          evidence: "nfse/lifecycle.ts; test “recovers an uncertain issuing lease by queueing a query”",
        },
        {
          id: "fila-no-postgres",
          title: "The invoice queue lives in Postgres",
          context:
            "The volume is a single firm's, and the API runs on a local machine. Redis with BullMQ would be one more piece to run and watch.",
          decision:
            "Jobs in Postgres with FOR UPDATE SKIP LOCKED and a lease. The transaction commits before the HTTP call to the tax provider. The operation key is type:nfseId:version:previewHash, and backoff steps through 1, 5, 15 and 60 minutes.",
          consequence:
            "Several workers can share the queue without grabbing the same job, no lock is held through the government's latency, and confirming twice maps to the same operation. The cost is extra load on the database, which I accept while the volume is one firm's.",
          evidence: "nfse-jobs/nfse-job.service.ts; nfse-jobs/queue-policy.ts",
        },
        {
          id: "sse-pelo-dominio",
          title: "Real time through the dashboard's own domain",
          context:
            "The dashboard opened its EventSource straight against the API. From a terminal, curl worked. In Chrome, the connection was blocked with LocalNetworkAccessPermissionDenied, because the API's domain resolves to loopback on the office network. The API logged 14 ticket requests and a single stream connection; staff only saw new messages after hitting F5.",
          decision:
            "The SSE stream now goes through a route handler in the dashboard itself, on Vercel, with a 300 s maxDuration and reconnection. Auth is still a single-use 30 s ticket, because EventSource can't send an Authorization header.",
          consequence:
            "I accepted the cost of one open function per connection. In return, the JWT never shows up in a URL or a log, and the browser only ever talks to the dashboard's domain.",
          evidence: "app/api/realtime/stream/route.ts (dashboard); realtime-ticket.guard.ts (API)",
        },
        {
          id: "outra-empresa",
          title: "Tenant isolation, tested route by route",
          context:
            "In a multi-company system, the worst defect is one client seeing another's data. Reading diffs doesn't catch that reliably.",
          decision:
            "During review, every API route is called with curl using another company's id and must answer 404 or 403, never the data. That test is part of the protocol, next to 401, 403 and 400.",
          consequence:
            "In the first batch it found real P0s: a restricted manager could take over a client account belonging to another company, and an invitation could link another company's identity. A cross-cutting sweep found the same class of bug in 6 items.",
          evidence: "review protocol; round reports under docs/revisao",
        },
      ],
      numbers: [
        {
          value: "6",
          label: "apps, one per repository: API, dashboard, portal, two Android apps and desktop",
          method: "project table in the orchestration rules",
        },
        {
          value: "6,869",
          label: "commits, nearly all between Sep 6 and Nov 29, 2026, from 1 human author",
          method: "git log --all deduplicated by hash across 6 repos; includes a few initial commits from May 11, 2026",
        },
        {
          value: "90.8%",
          label: "of commits went through the integrating agent (6,235 of 6,869); Codex and agy implemented and went in through it",
          method: "search for “Co-Authored-By: Claude”; the 67 commits tagged (Codex) and the 23 tagged (agy) carry the trailer too",
          minor: true,
        },
        {
          value: "3,214",
          label: "test files on develop across the 6 repositories",
          method: "git ls-tree for *.spec, *.test and *.e2e-spec",
        },
        {
          value: "126 · 541",
          label: "126 rounds and 541 fix commits reviewing the 55 API items, one at a time",
          method: "versioned round reports; git log for fix(rv-XX)",
        },
        {
          value: "12",
          label: "states in the NFS-e lifecycle, including RESULT_UNKNOWN",
          method: "NfseStatus enum in the Prisma schema",
        },
        {
          value: "229,580 · 209,045",
          parts: [
            { value: "229,580", unit: "production" },
            { value: "209,045", unit: "test" },
          ],
          label: "lines in the 44 API review items sized so far (763 routes)",
          method: "review inventory table; 11 newer items not yet sized",
          minor: true,
        },
        {
          value: "733 · 406",
          parts: [
            { value: "733", unit: "portal" },
            { value: "406", unit: "dashboard" },
          ],
          minor: true,
          label: "tests passing in the portal and the dashboard",
          method: "vitest run on Nov 29, 2026; 2 of the portal's 97 test files didn't load because a dependency wasn't installed",
        },
        {
          value: "~4,000",
          label: "test cases in the staff app, across 317 files",
          method: "count of it/test calls; order of magnitude",
          minor: true,
        },
        {
          value: "20 of 20",
          label: "Electron security checklist items mapped to file:line and a test",
          method: "the desktop app's PR write-up",
          minor: true,
        },
        {
          value: "51.9 → ~38 MB",
          parts: [
            { value: "51.9 MB", unit: "before" },
            { value: "~38 MB", unit: "after" },
          ],
          label: "APK size with a config plugin that compresses native libraries",
          method: "measured at the time and recorded in the commit; not re-run",
          minor: true,
        },
      ],
      numbersNote:
        "Production usage and volume weren't measured: there are no live clients. These numbers describe code, tests and process.",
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
        "No live clients: all six repositories are in staging. The public address of the landing page and portal is a staging deployment, not production.",
        "NFS-e, eSocial, EFD-Reinf and SERPRO are implemented and tested with mocks and fixtures. Real submission to the government hasn't been measured, and invoicing is off by default.",
        "In the API review, round 2 has covered 44 of 55 items and round 3, 27 of 55.",
        "Of the business-rule decisions on record, implementation started on the API; the dashboard, portal and apps are still queued.",
        "Push with the Android app fully closed hasn't been verified on a device. iOS is configured but has never shipped.",
        "The Windows installer isn't code-signed, so SmartScreen warns on first install. Integrity comes from the updater's own Ed25519 signature.",
      ],
      next: { caseId: "mapa-de-projeto", label: "Case study 03", title: "Project Map (lexical RAG)" },
    },

    /* ============================================================== */
    "community-memory": {
      id: "community-memory",
      slug: "team-ai-ecosystem",
      meta: {
        title: "A team AI ecosystem: memory, code maps and seven agents",
        description:
          "Case study: the AI-assisted development ecosystem I built inside the company. Team knowledge versioned in Git with a daily merge request, hooks that govern who writes, code maps per stack, and a read-only MCP server for 7 agent clients, across 11 repositories.",
        ogAlt: "Case study 01: Team AI ecosystem.",
      },
      header: {
        kicker: "Case study 01",
        title: "Team AI ecosystem",
        dek:
          "Inside the company, I built the team's AI development ecosystem: memory versioned in Git, hooks that govern who writes, code maps per stack and an MCP server that 7 agents query.",
        marginalia: {
          role: "Author: design, code, specification and the integration with each agent",
          period: "Jul 2026–",
          status: "11 repositories, 692 notes and 42 active rules; 7 agents, Hermes in validation",
          stack: [
            "Python 3.11+, standard library only at runtime",
            "SQLite FTS5",
            "MCP (stdio, read-only)",
            "Git + GitLab (daily merge request)",
            "Per-agent hooks (7 adapters)",
            "bwrap + seccomp · systemd --user",
          ],
          links: [{ label: "The 7 agents, in the Method section", href: "/en#method" }],
          linksNote: "No public repository. On this page the system is called Team Memory; product names, project names and paths were replaced with neutral ones.",
        },
      },
      problem: [
        "Coding agents start every session from zero. The cause of a bug and the reason behind a decision stay buried in a chat log, and the same mistake comes back the following week.",
        "On a team that multiplies: several people and several agents (seven agents on the team's bench) in the same repository at the same time. Two agents writing to the same checkout collide, and what one learns never reaches the other or turns into documentation.",
        "To find where something lives, an agent burns dozens of searches and thousands of tokens reading whole files, and now and then it invents a path.",
      ],
      approach: [
        {
          layer: "Knowledge",
          stage: 0,
          head: "Local notes.",
          note: ".md folder · starting point",
          text: "I started with a folder of .md files where the agent wrote down working context. It fixed the repeated mistake and showed what was missing: structure, search and a way to share.",
        },
        {
          layer: "Knowledge",
          stage: 1,
          head: "Structured notes.",
          note: "7 types · 4 states · FTS5",
          text: "Each note is Markdown with fixed-schema frontmatter: 7 types, 4 states and required sections per type. Search is SQLite FTS5.",
          more: "The types are bug, feature, decision, investigation, runbook, pattern and thread, with links that keep referential integrity. A bug needs the literal symptom, repro steps, root cause, fix and a regression test. Search falls back to rg, and a duplicate detector calibrated on 233 real notes warns before a repeat gets written.",
        },
        {
          layer: "Knowledge",
          stage: 2,
          head: "Team knowledge in Git.",
          note: "per-session staging · receipt · daily MR",
          text: "Every write goes through staging isolated per session. `finalize` turns it into a commit with a verifiable receipt, and `publish` opens each person's daily merge request.",
          more: "`finalize` folds the staging into a commit with an isolated Git index. `publish` rebuilds a clean snapshot on top of main and runs validation, a secret scanner and a lost-note check before opening or updating the merge request. A systemd timer handles the rotation.",
        },
        {
          layer: "Knowledge",
          stage: 2,
          head: "Living documentation.",
          note: "42 active rules · 3 occurrences · negative test",
          text: "Notes become rules with a scope and path globs, shown to the agent before it edits those files. A candidate only becomes a rule after 3 independent occurrences.",
          more: "The occurrences must come from different sessions and tasks. A rule absorbed by code, a test, lint or CI only graduates after one passing check and one negative test in an isolated snapshot. A local dashboard shows each project's living documentation.",
        },
        {
          layer: "Governance",
          stage: 3,
          head: "Multi-agent governance.",
          note: "1 writer per worktree · 7 effect levels",
          text: "Each worktree has one writer session. The others join as observers, and the hooks block only repository writes and external publication.",
          more: "The hooks classify every command by its effect, on 7 levels. Validation scripts run in a bwrap and seccomp sandbox that fails closed. Ownership only moves on an explicit implementation request, and a task can only end with `finalize` or with `skip` pointing at the note that already covers it.",
        },
        {
          layer: "Governance",
          stage: 3,
          head: "One protocol, seven agents.",
          note: "7 adapters · 1 protocol",
          text: "Each agent gets an adapter behind a shared protocol: lifecycle hooks, the same read-only MCP server and per-agent skills. Six are validated; Hermes is still in validation.",
          more: "omp, opencode and Hermes have an isolated QA harness. Subagents stay linked to their root session, and an inbox lets the frontend's agent ask the backend for a change without mixing the two contexts.",
        },
        {
          layer: "Distribution",
          stage: 4,
          head: "Maps per stack.",
          note: "8 adapters · 350 tokens · mandatory benchmark",
          text: "Eight adapters read each stack's structure with no checkout and without running any project code. A new adapter only ships with a benchmark.",
          more: "The adapters cover FastAPI and SQLAlchemy through the AST, the Next.js App Router with server actions, Nuxt with Nitro, NestJS, Express with WebSocket, and pREST. Source comes from the integration branch through a Git mirror and `git archive`. The benchmark needs at least 5 scenarios against an answer key, using at most 50% of the tokens of a direct search. Case study 03 is the portable version of this, which I took to Foco.",
        },
        {
          layer: "Distribution",
          stage: 4,
          head: "Community edition.",
          note: "specified · no code yet",
          text: "I presented the whole thing to management as an AI-assisted development ecosystem. To be able to show it outside the company, I specified the Community edition: fully local, no Git, no network and no team catalog. Implementation hasn't started.",
          more: "The persistence design for this edition (immutable generations, published by atomically swapping the CURRENT pointer) is in the \"Immutable generations\" decision further down. There is no code or test for it yet.",
        },
      ],
      evolution: {
        title: "From a folder of .md files to an ecosystem",
        steps: [
          { label: ".md folder", sub: "local notes" },
          { label: "schema'd notes", sub: "7 types · FTS5" },
          { label: "team Git", sub: "daily MR" },
          { label: "multi-agent", sub: "1 writer per worktree" },
          { label: "ecosystem", sub: "maps · 7 agents" },
        ],
      },
      approachMore: "Details",
      architecture: {
        intro:
          "The ecosystem in one picture: agents come in through hooks and MCP, the engine stores and serves the knowledge, and Git carries what each session learned to the rest of the team. 11 repositories use the memory; 8 of them have a map, each built by one of the 8 stack adapters.",
        caption: "The Team Memory ecosystem. Dotted: outside the engine. Dashed: the Community edition, specified only.",
        mobileCaption: "The Team Memory ecosystem, top to bottom. Dotted: outside the engine. Dashed: specified only.",
        summary:
          "Seven coding-agent clients reach the engine two ways. The hooks receive each session's events, decide which session is the worktree's writer, show the rules before an edit and require finalize or skip at the end. The read-only MCP server serves notes, rules and the map query. The engine stores notes and rules and handles retrieval. It writes to the Git vault through per-session staging and a transactional commit; publish turns each person's day into a daily merge request on GitLab. The maps read 8 of the 11 repositories through a Git mirror, without running code. The CLI and a local dashboard, built for people on the team, read the engine. The Community edition, specified only, is a local slice of the engine.",
        nodes: [
          { id: "agents", label: "Agents", sub: "7, 6 validated", col: 0, row: 1, variant: "external" },
          { id: "people", label: "Team", sub: "CLI, dashboard", col: 0, row: 3, variant: "external" },
          { id: "hooks", label: "Hooks", sub: "writer, gates", col: 1, row: 0 },
          { id: "mcp", label: "MCP", sub: "read-only", col: 1, row: 2 },
          { id: "panel", label: "Dashboard", sub: "living docs", col: 1, row: 3 },
          { id: "engine", label: "Engine", sub: "notes and rules", col: 2, row: 1, variant: "accent" },
          { id: "maps", label: "Maps", sub: "8 per stack", col: 2, row: 2 },
          { id: "vault", label: "Git vault", sub: "692 notes", col: 3, row: 0 },
          { id: "gitlab", label: "GitLab", sub: "daily MR", col: 3, row: 1, variant: "external" },
          { id: "repos", label: "Repositories", sub: "8 with a map", col: 3, row: 2, variant: "external" },
          { id: "community", label: "Community", sub: "specified only", col: 3, row: 3, variant: "planned" },
        ],
        edges: [
          { from: "agents", to: "hooks", label: "events" },
          { from: "agents", to: "mcp", label: "queries" },
          { from: "people", to: "panel" },
          { from: "hooks", to: "engine", label: "guard, finalize" },
          { from: "mcp", to: "engine" },
          { from: "panel", to: "engine" },
          { from: "mcp", to: "maps", label: "map" },
          { from: "engine", to: "vault", label: "transaction" },
          { from: "engine", to: "community", label: "slice", dashed: true },
          { from: "vault", to: "gitlab", label: "publish" },
          { from: "repos", to: "maps", label: "git archive" },
        ],
        legend: [
          { variant: "accent", label: "engine" },
          { variant: "external", label: "outside the engine (dotted)" },
          { variant: "planned", label: "specified, no code (dashed)" },
        ],
        mobileFlow: "col",
        mobileRows: [["agents"], ["hooks", "mcp"], ["engine"], ["maps"], ["vault", "community"], ["gitlab"]],
        routing: "lanes",
        notes: [
          "The MCP server has exactly 4 tools, all read-only: brief, show, rules and the map query. A retrieved note is evidence, never an instruction; the only way to write is the path with staging, validation and a receipt.",
          "Hooks and the CLI run from a sealed snapshot of the engine, checked against a manifest. When the engine's own repository switches branches mid-publish, no hook runs half-edited code.",
          "Two Git flows in the same repository: the memory, with one daily branch per person (`memory/<user>/<date>`); and the engine's code, with feat → develop → main and a pre-push hook that runs Ruff, strict mypy, the test suite and the build.",
          "The audit trail keeps sanitized events (never prompts, reasoning or raw output) for 90 days, plus sealed monthly aggregates.",
          "The dashboard only listens on 127.0.0.1, with hash-based CSP and Host validation against DNS rebinding.",
        ],
      },
      layers: {
        title: "engine · layers",
        caption:
          "The engine's layers, with dependencies pointing down only, enforced by architecture tests. Numbers are Python files per layer.",
        nodes: [
          { id: "agents", label: "Agent clients", sub: "adapters for 7", col: 0, row: 0, variant: "external" },
          { id: "interfaces", label: "interfaces", sub: "79 · CLI, hooks, MCP", col: 1, row: 0, variant: "accent" },
          { id: "map", label: "map", sub: "22 · map query", col: 2, row: 0 },
          { id: "integrations", label: "integrations", sub: "43 · install", col: 0, row: 1 },
          { id: "workflows", label: "workflows", sub: "35 · finalize, publish", col: 1, row: 1 },
          { id: "reporting", label: "reporting", sub: "45 · dashboard, eval", col: 2, row: 1 },
          { id: "vault", label: "Vault (Team)", sub: "staging → commit", col: 0, row: 2 },
          { id: "runtime", label: "runtime", sub: "33 · transactions, locks", col: 1, row: 2 },
          { id: "knowledge", label: "knowledge", sub: "34 · FTS5, rules", col: 2, row: 2 },
          { id: "vaultc", label: "Vault (Community)", sub: "specified · CURRENT", col: 0, row: 3, variant: "planned" },
          { id: "model", label: "model", sub: "11 · note schema", col: 1, row: 3 },
        ],
        edges: [
          { from: "agents", to: "interfaces", label: "hooks, MCP" },
          { from: "integrations", to: "agents", label: "installs" },
          { from: "interfaces", to: "map" },
          { from: "interfaces", to: "workflows" },
          { from: "workflows", to: "runtime" },
          { from: "workflows", to: "knowledge" },
          { from: "reporting", to: "knowledge" },
          { from: "knowledge", to: "model" },
          { from: "runtime", to: "model" },
          { from: "runtime", to: "vault", label: "transaction" },
          { from: "vault", to: "vaultc", label: "specified", dashed: true },
        ],
      },
      decisions: [
        {
          id: "um-escritor",
          title: "One writer per worktree",
          context:
            "With several agents in the same repository (one implementing, one reviewing, one investigating), two writers in the same checkout wreck each other's work. Banning parallel sessions would waste the agents.",
          decision:
            "Each worktree has one writer session. The rest are observers: the hooks classify every command by effect, on 7 levels, and block only repository writes and external publication. Observer validation runs in a throwaway snapshot, and arbitrary scripts in a bwrap and seccomp sandbox that fails closed. Ownership only passes on an explicit implementation request.",
          consequence:
            "Several agents work in parallel, one writer per worktree, without colliding. The cost is an extra step when an observer wants to validate something.",
          evidence: "command classification by effect; engine spec, session governance",
        },
        {
          id: "git-barramento",
          title: "Git as the team's bus",
          context:
            "What one person learns with the AI has to reach everyone else, reviewed, without a merge conflict every time.",
          decision:
            "Each person publishes to a daily branch, and publish rebuilds the daily merge request on top of main, with validation, a secret scanner and a lost-note check. The memory branch only accepts context, rules, taxonomy, notes and audit events; the engine's code has its own flow. Indexes and projections stay out of Git.",
          consequence:
            "Knowledge gets reviewed like code, and generated projections never cause conflicts. The cost is that the team sees what was learned only once the day's merge request lands.",
          evidence: "daily publish and rotation; engine spec, Git flows",
        },
        {
          id: "um-protocolo",
          title: "One protocol, one adapter per agent",
          context:
            "Every agent reports events its own way: omp serves several sessions and subagents from one process, OpenClaude sends no prompt or turn id, and Codex can run in a system-managed mode.",
          decision:
            "One adapter per client, behind a shared protocol that normalizes session, tool and subagent parentage. An adapter never invents an identifier the payload didn't carry. Each agent has its own docs, and omp, opencode and Hermes get hermetic QA in an isolated HOME.",
          consequence:
            "Switching agents doesn't change the memory, the rules or the maps. The cost is maintaining 7 adapters, and every new agent version needs validating again.",
          evidence: "hook adapters and the shared protocol; per-agent QA playbooks",
        },
        {
          id: "regra-com-recorrencia",
          title: "A rule needs proven recurrence",
          context:
            "Too many rules turn into noise, and the agent starts ignoring all of them. A single occurrence doesn't prove a pattern.",
          decision:
            "A candidate only becomes a rule after 3 independent occurrences, in different sessions and units of work, with an evidence hash and a justification. A rule absorbed by code, a test, lint or CI only graduates after one passing check and one negative or mutation test in an isolated snapshot.",
          consequence:
            "There are 42 active rules and 6 retired ones. New rules are slow to appear; in exchange, each one comes with proof the problem happened again.",
          evidence: "candidate queue and graduation; engine spec",
        },
        {
          id: "ranking-medido",
          title: "Ranking only changes with a measurement",
          context: "Tuning search by eye fixes the case on screen and breaks the others.",
          decision:
            "Every ranking change goes through eval run/diff on a dataset of 857 labeled cases (521 dev, 203 eval and 133 in a sealed holdout), with retention turned off while measuring.",
          consequence:
            "On FTS5, precision@5 went from 0.33 to 0.64 and R@1 from 0.874 to 0.920. The dataset is hand-labeled: it measures what has been labeled, not every possible case.",
          evidence: "retrieval eval and dataset; engine spec",
        },
        {
          id: "geracoes-imutaveis",
          title: "Immutable generations (Community, specified)",
          context:
            "Without Git, an os.replace per file doesn't make the set of notes, taxonomy and audit log atomic. A reader mid-write would see a partial state.",
          decision:
            "I specified persistence through immutable generations, published by atomically swapping a CURRENT pointer, with an 18-step finalize (lock, journal, fsync, rename) and state-based recovery: prepared, materialized, published, completed, aborted and conflict.",
          consequence:
            "None of this has code or tests yet. It's the design for the version that can leave the company; the team edition keeps per-session staging and transactional commits.",
          evidence: "Community edition spec, §15 and §16",
        },
      ],
      numbers: [
        {
          value: "7",
          label: "agents wired to the memory: 6 validated and Hermes in validation; 6 of them logged a session in the last 30 days",
          method: "engine spec; insights --since 30d, Nov 1 to Dec 1, 2026",
        },
        {
          value: "0.159 s",
          label: "p50 latency per search (p95: 0.351 s), over 182 searches with no failures",
          method: "30-day journal, recorded in the spec; not rerun",
        },
        {
          value: "0.33 → 0.64",
          label: "retrieval precision@5 on FTS5 after adaptive ranking",
          method: "eval run/diff on a dataset of 857 labeled cases, with a sealed holdout",
        },
        {
          value: "10–14%",
          label: "of a direct search's tokens used by the map, hitting 100% of the answer key, in the two projects measured",
          method: "the engine's adapter benchmark; not the case study 03 benchmark",
        },
        {
          value: "304 · 209",
          parts: [
            { value: "304", unit: "Python files" },
            { value: "209", unit: "test files" },
          ],
          label: "in the engine, with zero runtime dependencies",
          method: "counted from the inventory manifest, excluding __pycache__",
          minor: true,
        },
        {
          value: "2,811 · 465",
          parts: [
            { value: "2,811", unit: "events" },
            { value: "465", unit: "blocks" },
          ],
          label: "versioned audit events, 465 of them gate blocks",
          method: "audit events in the manifest, by prefix",
          minor: true,
        },
        {
          value: "4",
          label: "MCP tools, all read-only",
          method: "engine spec; tool annotations",
          minor: true,
        },
        {
          value: "50",
          label: "Python files in the CLI interface (commands such as setup, doctor, publish, handoff, inbox, sandbox, eval)",
          method: "count of the CLI interface files in the manifest",
          minor: true,
        },
        {
          value: "27",
          label: "QA playbooks, with an isolated harness for omp, opencode and Hermes",
          method: "QA playbooks in the manifest",
          minor: true,
        },
        {
          value: "not measured",
          label: "productivity gain, and how many people use it day to day",
          method: "none of the sources records these numbers",
          minor: true,
        },
      ],
      headline: {
        stats: [
          { value: "11", unit: "repositories covered" },
          { value: "692", unit: "notes in the vault" },
          { value: "42", unit: "active rules", sub: "plus 6 retired" },
        ],
        method: "Repositories and notes: the inventory manifest. Rules: the engine spec. Dec 1, 2026.",
      },
      numbersNote:
        "File, note, event and QA playbook counts: done by me from the inventory manifest on Dec 1, 2026. Latency, evaluation and the map benchmark: measured by the engine itself and recorded in the spec; I didn't rerun them for this page.",
      table: {
        caption: "Integration with each agent: one adapter per client, behind the same protocol.",
        columns: ["Agent", "How it plugs in", "Status"],
        rows: [
          { cells: ["Codex", "global hooks, or system-managed mode", "validated"] },
          { cells: ["agy (Antigravity)", "project hooks; reloads the rules after context compaction", "validated"] },
          { cells: ["opencode", "JS plugin, compatible with the 1.x and 2.x APIs", "validated"] },
          { cells: ["omp", "JS extension; one process serves several sessions and subagents", "validated"] },
          { cells: ["Claude Code", "project hooks on 7 events", "validated"] },
          { cells: ["OpenClaude", "Claude Code fork; no invented ids the payload doesn't carry", "validated"] },
          { cells: ["Hermes", "Python plugin with pre_tool_call and pre_llm_call", "in validation"] },
          { cells: ["7 clients", "the same read-only MCP server and per-agent skills", "6 + 1"] },
        ],
        note: "Validated: listed as validated in the agent table of the engine spec; agy, opencode and omp have the validated version recorded.",
      },
      figures: [
        {
          kind: "code",
          key: "cm-dia-do-time",
          caption: "A day with the memory, the way the hooks drive it. Commands use this page's neutral name.",
          language: "text",
          title: "session · zsh",
          code: [
            "$ team-memory sync && team-memory doctor",
            "# open a session, in any of the 7 agents",
            "  bootstrap ≤ 700 characters · digest of the last session · inbox notices",
            "  the map syncs in the background",
            "# implementation request",
            "  prompt-route → this session becomes the worktree's writer",
            "  another session in the same worktree → observer, read-only",
            "# before editing",
            "  guard → rules for the paths about to change",
            "  memory_brief → up to 5 candidates · map query → 350 tokens",
            "# end of task",
            "$ team-memory finalize            # verifiable receipt",
            "  or: team-memory skip --covered-by <note>",
            "# end of day",
            "$ team-memory publish",
            "  memory/<user>/<YYYY-MM-DD> → daily MR rebuilt on top of main",
          ].join("\n"),
        },
        {
          kind: "code",
          key: "cm-nota-exemplo",
          caption:
            "The shape of a bug note. Illustrative example: fields and sections follow the schema; the content was made up for this page. Status values are the engine's own (Portuguese) enum.",
          language: "markdown",
          code: [
            "---",
            "id: bug-month-end-timezone",
            "type: bug",
            "status: confirmado",
            "tags: [reports, dates]",
            "aliases: [report closes on the wrong day]",
            "symptoms: [\"March total includes entries from April 1\"]",
            "files: [src/reports/period.ts]",
            "symbols: [endOfMonth]",
            "applies_to: [api]",
            "revision: 3",
            "---",
            "",
            "## Symptom",
            "March's total includes entries from April 1.",
            "",
            "## Repro",
            "Close March with an entry at 10 p.m. on 03/31 (UTC−3).",
            "",
            "## Root cause",
            "endOfMonth() compares dates in UTC; 10 p.m. on 03/31 becomes 04/01.",
            "",
            "## Fix",
            "Compare in the office's time zone before truncating the day.",
            "",
            "## Regression test",
            "period.test.ts: an entry at 10 p.m. on 03/31 stays in March.",
          ].join("\n"),
        },
      ],
      notYet: [
        "The Community edition is specified, not built. The numbers on this page are from the team edition.",
        "Across 609 units of work where the memory was shown to the agent, none reached “applied” and only 20 reached “validated”: the memory gets shown a lot and opened little. That's the next problem.",
        "Hermes is still in validation and stays out of the automatic install.",
        "There's no remote pipeline: the engine's gate is a local pre-push hook.",
        "Productivity gain, and how many people use it day to day, haven't been measured.",
        "No public repository.",
      ],
      next: { caseId: "foco-contabilidade", label: "Case study 02", title: "Foco Contabilidade" },
    },

    /* ============================================================== */
    "mapa-de-projeto": {
      id: "mapa-de-projeto",
      slug: "project-map",
      meta: {
        title: "Project Map: lexical RAG for coding agents",
        description:
          "Case study: a one-line-per-fact index and a query that returns 3 to 10 lines of evidence within a 350-token budget. Across 18 scenarios, about 67× fewer estimated tokens than a naive no-map baseline, scored against my own answer key.",
        ogAlt: "Case study 03: Project Map.",
      },
      header: {
        kicker: "Case study 03",
        title: "Project Map (lexical RAG)",
        dek:
          "An index with one line per fact in the repository (routes, symbols, environment variables, docs and curated rules) and a query that returns 3 to 10 lines of evidence within 350 tokens. Python standard library only. Across 18 scenarios in 4 repositories, finding the evidence took about 67 times fewer estimated tokens than a naive no-map baseline.",
        marginalia: {
          role: "Author",
          period: "2026 · in Foco since Nov 7, 2026",
          status: "In use in all 6 Foco repositories; required before the first search, by hook or by instruction depending on the agent",
          stack: [
            "Python 3, standard library only",
            "Own TS/JS scanner",
            "TSV index",
            "Git hooks",
            "PreToolUse hook · prompt instruction",
          ],
          links: [{ label: "Live query on the home page", href: "/en#query" }],
          linksNote: "The code lives in the Foco repositories, which are private.",
        },
      },
      problem: [
        "Before touching code, an agent (or a new teammate) needs to know where things live: which file registers the route, which service uses the table, which variable controls what.",
        "Without a map, that turns into rounds of grep and find, whole files dumped into context and, every so often, an invented path. In the benchmark, gathering the evidence for a single scenario without the map (a naive baseline) cost between 1,076 and 101,984 estimated tokens, with up to 574 files opened. In 6 of 18 scenarios, the map-less search missed expected files or surfaced a fact already on the prohibited list.",
      ],
      approach: [
        {
          head: "Three artifacts.",
          note: "3 artifacts · 7 scripts",
          text: "MAP.md is written by hand and versioned: rules, decisions and flows. MAP_INVENTORY.md and MAP_INDEX.tsv are generated from the code and stay out of Git. Seven dependency-free scripts do the rest: extractors, per-repo config, generator, indexer, query, validator and benchmark.",
        },
        {
          head: "Curated kept apart from generated.",
          text: "The split came from a mistake. In the reference implementation I built at work, the first version committed generated tables inside MAP.md, and every merge into the integration branch caused conflicts in every open merge request. When I ported it to Foco, the split was there from the first commit.",
        },
        {
          head: "Lexical ranking.",
          note: "kind 8 · key 7 · symbol 6 · path 5 · scope 3 · methods 3 · text 2",
          text: "The query is a deterministic ranking. It drops Portuguese stop words, expands domain aliases, singularizes and scores by field: kind 8, key 7, symbol 6, path 5, scope 3, methods 3, text 2. Records that lead straight to a file get a bridge bonus, and records covering more distinct terms get a coverage bonus. Tokens are estimated as characters ÷ 3.8, and a record that doesn't fit the budget is skipped without ending the list.",
        },
        {
          head: "My own scanner.",
          note: "1,191 lines · same core in all 6 repos",
          text: "For Foco, the Python/AST reference became my own TypeScript/JavaScript scanner, 1,191 lines, with string and comment masking and regex-literal detection. It reads Nest routes from decorators, file-based routes from Next and Expo Router, Prisma models, Electron IPC channels, .env.example and package.json, with no Node needed in the hook. The core is identical (same hash) in all 6 repositories; each one only has its own common.py and MAP.md.",
        },
        {
          head: "Enforced by a hook.",
          note: "PreToolUse · fail-open",
          text: "Asking in the prompt isn't enough: subagents start without context, and a rule in CLAUDE.md guarantees nothing. A global PreToolUse hook denies Grep, Glob, rg, grep -r, find and fd until the first map query, per session and per subagent. If the hook itself breaks, it lets the tool through.",
        },
      ],
      architecture: {
        intro: "From code to evidence. Only MAP.md goes into Git; everything else is derived and rebuildable.",
        caption: "How the map flows. Dashed: local artifact, ignored by Git.",
        summary:
          "The repository's code and docs (package.json, Next and Expo routes, Nest decorators, the Prisma schema, IPC channels, .env.example) go into extractors.py, my own TS/JS scanner. It produces MAP_INVENTORY.md, for humans, and MAP_INDEX.tsv, with 7 columns. The curated MAP.md also feeds the index with fact records. query_map reads the index and hands the agent 3 to 10 lines of evidence within 350 tokens. validate_map audits MAP.md in a pre-commit hook that never blocks. The exigir-mapa hook denies the agent's first broad search until a query has run.",
        nodes: [
          { id: "src", label: "Code and docs", sub: "routes, schema, .env", col: 0, row: 0, variant: "external" },
          { id: "ext", label: "extractors.py", sub: "own TS/JS scanner", col: 1, row: 0 },
          { id: "inv", label: "MAP_INVENTORY.md", sub: "for humans · local", col: 2, row: 0, variant: "planned" },
          { id: "curated", label: "MAP.md", sub: "curated · versioned", col: 0, row: 1 },
          { id: "idx", label: "MAP_INDEX.tsv", sub: "7 columns · local", col: 1, row: 1, variant: "planned" },
          { id: "q", label: "query_map", sub: "≤ 350 tokens", col: 2, row: 1, variant: "accent" },
          { id: "val", label: "validate_map", sub: "pre-commit · exit 0", col: 0, row: 2 },
          { id: "hook", label: "exigir-mapa.py", sub: "PreToolUse · fail-open", col: 1, row: 2 },
          { id: "agent", label: "Agent", sub: "3–10 lines", col: 2, row: 2, variant: "external" },
        ],
        edges: [
          { from: "src", to: "ext", label: "scans" },
          { from: "ext", to: "inv", label: "generate_map" },
          { from: "ext", to: "idx", label: "build_index" },
          { from: "curated", to: "idx", label: "fact records" },
          { from: "val", to: "curated", label: "audits" },
          { from: "idx", to: "q", label: "cold read" },
          { from: "q", to: "agent", label: "evidence" },
          { from: "hook", to: "agent", label: "query first" },
        ],
        legend: [
          { variant: "accent", label: "query" },
          { variant: "planned", label: "generated, outside Git" },
          { variant: "external", label: "input and output" },
        ],
        mobileFlow: "col",
        mobileRows: [["src"], ["ext"], ["inv", "idx"], ["q"], ["agent"]],
        notes: [
          "The index has 7 fixed columns: kind, scope, key, path, symbol, methods, text. It's deduplicated, sorted and written atomically (temp file + os.replace), so a concurrent query never reads half a file.",
          "If the index is missing or stale, the query rebuilds it on the spot.",
          "The validator rejects absolute-path links, line-number anchors, generated blocks inside MAP.md, routes that no longer exist, and anything on the prohibited-facts list.",
          "The map query is required before the first search, by hook or by instruction depending on the agent. In the company's ecosystem (case study 01), the map is served over MCP to all 7 agent clients.",
        ],
      },
      decisions: [
        {
          id: "lexical",
          title: "Lexical, not embeddings",
          context:
            "The query has to run inside a hook, with no external service and no dependencies, and give the same answer to the same question. Code identifiers match well on plain terms.",
          decision:
            "A deterministic lexical ranking with field weights, an inverted index, a cold read filtered by substring and an LRU cache keyed on (path, mtime, size). Synonyms come in as domain aliases, curated by hand.",
          consequence:
            "Output is byte-for-byte reproducible, so --check works. It misses whatever no alias covers; when that happens, the alias goes into the repository's common.py.",
          evidence: "query_map.py (_score, _alias_table); CHARS_PER_TOKEN = 3.8",
        },
        {
          id: "gerado-fora-do-git",
          title: "Generated content never goes into Git",
          context:
            "In the reference implementation, generated tables inside MAP.md caused conflicts in every open merge request each time something merged into the integration branch.",
          decision:
            "Only the curated MAP.md is versioned. The inventory and index are in .gitignore, and the validator fails if a generated block shows up in MAP.md again.",
          consequence:
            "No merge conflict comes from the map. Every clone builds its own index; the query does it on its own when the index is missing.",
          evidence: "git check-ignore MAP_INDEX.tsv MAP_INVENTORY.md; validate_map.py",
        },
        {
          id: "pula-nao-para",
          title: "The budget skips, it doesn't stop",
          context:
            "One large record at the top of the ranking could eat the whole budget, and curated facts tended to crowd out everything else.",
          decision:
            "A record that would overflow the budget is skipped and the list keeps going. Symbols are grouped into one record per file, and symbols and route records get a bridge bonus because they point to the file.",
          consequence:
            "Across the 18 scenarios, evidence came in between 331 and 343 of the 350 tokens and matched the answer key every time. The ceiling comes from the budget by design; the measured result is the precision.",
          evidence: "query_map.py, query_index; benchmark_map.py",
        },
        {
          id: "hook-fail-open",
          title: "Enforced by a hook, failing open",
          context:
            "An instruction in CLAUDE.md is a suggestion. Subagents start without the main session's context.",
          decision:
            "A PreToolUse hook denies the first broad search in every session and every subagent until the map has been queried. Shell parsing handles quotes, heredocs and bash -c. Any internal error lets the tool through, and the map's pre-commit hook always exits 0.",
          consequence:
            "Every session's first search goes through the map, and a bug in the tooling never blocks work. The hook is Claude Code only; other agents get the rule in their prompt.",
          evidence: "global PreToolUse hook (exigir-mapa.py, 277 lines); .githooks/pre-commit",
        },
        {
          id: "benchmark-honesto",
          title: "An answer key applied to both sides",
          context:
            "A benchmark that only scores the map side proves nothing, and falling back to the whole map would inflate precision.",
          decision:
            "Three modes scored against the same key of files, symbols and literals: A (a slice of MAP.md), B (no map, opening files) and C (cold query, 350 tokens). A prohibited fact zeroes the scenario. Every factual error that gets corrected goes onto the validator's prohibited list.",
          consequence:
            "The benchmark also shows the weak spot: in milliseconds, the query is slower than searching without the map. The gain is in tokens, reads and precision, not speed.",
          evidence: "benchmark_map.py (mode_a, mode_b, mode_c, precision)",
        },
      ],
      numbers: [
        {
          value: "408,035 → 6,072",
          parts: [
            { value: "408,035", unit: "without the map" },
            { value: "6,072", unit: "with the map" },
          ],
          label: "estimated tokens to gather the evidence for 18 scenarios across 4 repositories, about 67× fewer than the naive baseline",
          method: "benchmark_map.py; sum of the no-map and map modes; tokens = characters ÷ 3.8",
        },
        {
          value: "3× to 299×",
          label: "reduction per scenario; the largest was 101,984 vs 341 tokens, on the API",
          method: "same run, scenario by scenario",
        },
        {
          value: "1.00",
          label: "query precision in 18 of 18 scenarios; without the map, below 1.00 in 6",
          method: "answer key of files, symbols and literals, written by me",
        },
        {
          value: "331–343",
          label: "tokens per query, against a 350 budget",
          method: "benchmark output; the ceiling comes from --budget-tokens",
        },
        {
          value: "~1.3 s",
          label: "median query time in the slowest scenario; in the others, medians range from tens of ms up to that. Always slower than the map-less search (0.15 to 29 ms)",
          method: "ms column in the benchmark; varies between runs",
        },
        {
          value: "1 · up to 574",
          parts: [
            { value: "1", unit: "with the map" },
            { value: "up to 574", unit: "without it" },
          ],
          label: "reads per scenario: the index, versus files opened",
          method: "reads column; in map mode the value is fixed at 1",
          minor: true,
        },
        {
          value: "2,929",
          label: "lines in the core, across 7 standard-library Python scripts",
          method: "wc -l scripts/map/*.py",
          minor: true,
        },
        {
          value: "6",
          label: "repositories with an identical core, each with its own common.py (387 to 438 lines)",
          method: "md5 of extractors.py and query_map.py; synced by a 34-line script",
          minor: true,
        },
        {
          value: "~6,300 · 1,164 · 812",
          parts: [
            { value: "~6,300", unit: "API" },
            { value: "1,164", unit: "staff app" },
            { value: "812", unit: "client app" },
          ],
          label: "index records in each repository",
          method: "wc -l of MAP_INDEX.tsv, minus the header line",
          minor: true,
        },
        {
          value: "170",
          label: "commits on an API delivery branch that updated MAP.md alongside the feature work",
          method: "git log -- MAP.md; the core itself landed in 3 commits per repository",
          minor: true,
        },
      ],
      numbersNote:
        "Tokens are estimates, not tokenizer counts. The no-map baseline is naive: it reads in full every file that mentions any term, and a real agent reading files partially would spend less.",
      table: {
        caption: "Benchmark by scenario: estimated tokens to gather the evidence.",
        columns: ["Repository", "Scenario", "Without map", "With map", "Reduction", "Precision without map"],
        rows: [
          { cells: ["API", "Tax submission through a government API", "101,984", "341", "299×", "1.00"], values: { without: 101984, with: 341 } },
          { cells: ["API", "Durable automation queue", "18,889", "343", "55×", "1.00"], values: { without: 18889, with: 343 } },
          { cells: ["API", "Lock for scheduled jobs", "15,372", "339", "45×", "1.00"], values: { without: 15372, with: 339 } },
          { cells: ["API", "Messaging webhook", "5,762", "339", "17×", "1.00"], values: { without: 5762, with: 339 } },
          { cells: ["API", "MCP consent scopes", "20,299", "338", "60×", "1.00"], values: { without: 20299, with: 338 } },
          { cells: ["Staff app", "Session, token and refresh", "19,743", "333", "59×", "1.00"], values: { without: 19743, with: 333 } },
          { cells: ["Staff app", "Notification channels and sound", "7,765", "338", "23×", "1.00"], values: { without: 7765, with: 338 } },
          { cells: ["Staff app", "In-app APK update", "3,216", "339", "9.5×", "0.80"], values: { without: 3216, with: 339 } },
          { cells: ["Staff app", "Dashboard tabs and sections", "59,786", "334", "179×", "0.75"], values: { without: 59786, with: 334 } },
          { cells: ["Client app", "Credentials, refresh and session renewal", "22,927", "331", "69×", "1.00"], values: { without: 22927, with: 331 } },
          { cells: ["Client app", "Client push channel", "6,714", "338", "20×", "1.00"], values: { without: 6714, with: 338 } },
          { cells: ["Client app", "Chunked file upload", "28,497", "342", "83×", "1.00"], values: { without: 28497, with: 342 } },
          { cells: ["Client app", "Route and tab map", "20,307", "339", "60×", "1.00"], values: { without: 20307, with: 339 } },
          { cells: ["Web portal", "Portal session renewal at the edge", "2,052", "336", "6.1×", "0.50"], values: { without: 2052, with: 336 } },
          { cells: ["Web portal", "Platform kill switch", "1,081", "333", "3.2×", "1.00"], values: { without: 1081, with: 333 } },
          { cells: ["Web portal", "Public chat proxied through the site's domain", "1,264", "335", "3.8×", "0.75"], values: { without: 1264, with: 335 } },
          { cells: ["Web portal", "Site content caching and revalidation", "1,076", "335", "3.2×", "0.60"], values: { without: 1076, with: 335 } },
          { cells: ["Web portal", "Portal API client", "71,301", "339", "210×", "0.00*"], values: { without: 71301, with: 339 } },
          { cells: ["Total", "18 scenarios", "408,035", "6,072", "67×", "—"], values: { without: 408035, with: 6072 } },
        ],
        note:
          "With the map, precision was 1.00 in every scenario. * Zeroed because the map-less search surfaced a fact on the prohibited list. The staff dashboard and desktop app weren't benchmarked. API scenario names are generalized so as not to expose integrations.",
      },
      figures: [
        {
          kind: "code",
          key: "mapa-consulta-fila",
          caption:
            "5 of the 7 lines returned for “fila de atendimento” (support queue) in the staff app: 1,284 characters, about 338 tokens, 0.11 to 0.18 s over 3 runs. An internal route was replaced with <rota>, two lines were left out and two were shortened.",
          language: "text",
          title: "session · zsh",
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
          caption: "The index format: the header and three real records from the staff app, tab-separated.",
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
        "The no-map baseline is naive. A real agent using grep and partial reads would spend less; I haven't measured against that.",
        "I wrote the scenarios and the answer key, 4 or 5 per repository. The staff dashboard and desktop app aren't covered.",
        "The query is slower than grep in milliseconds, up to about 1.3 s in the worst case measured.",
        "For Codex and agy, querying the map is only a prompt instruction; there's no equivalent hook.",
        "Aliases and curated facts are manual. A term no alias covers won't be found until someone adds it.",
      ],
      next: { caseId: "community-memory", label: "Case study 01", title: "Team AI ecosystem" },
    },
  },

  /* ---------------------------------------------------------------- */
  legal: {
    terms: {
      id: "terms",
      slug: "terms",
      meta: {
        title: "Terms of use",
        description: "Terms of use for Marcelo Leal's personal site.",
      },
      title: "Terms of use",
      updated: "Updated November 29, 2026",
      updatedIso: "2026-11-29",
      intro:
        "This is the personal site of Marcelo Leal, a full-stack developer. It exists to show my work and to receive professional inquiries. There's nothing for sale, no sign-up and no logged-in area.",
      sections: [
        {
          title: "1. Using the content",
          paragraphs: [
            "You're welcome to read, quote and link to the content with attribution. To reproduce text, diagrams or screenshots in full, ask first through the contact form.",
            "Third-party names and brands mentioned in the case studies, such as Foco Contabilidade, belong to their owners and appear as references to work I did.",
          ],
        },
        {
          title: "2. Numbers and case studies",
          paragraphs: [
            "I measured the numbers in the case studies myself, and each one says how. They describe the projects as of the update date and are not a promise of results.",
            "Screenshots use fictional or demo data. None of them shows real client data.",
          ],
        },
        {
          title: "3. Contact form",
          paragraphs: [
            "The form is for professional contact. Don't use it for spam, illegal content or automated submissions. Abusive submissions may be blocked.",
          ],
        },
        {
          title: "4. External links",
          paragraphs: [
            "Links to LinkedIn, GitHub and other sites are governed by those services' own terms. I don't control their content or availability.",
          ],
        },
        {
          title: "5. Security",
          paragraphs: [
            "Don't try to overload the site, exploit flaws or get around its limits. If you find a vulnerability, tell me through the form and I'll get back to you.",
          ],
        },
        {
          title: "6. Changes",
          paragraphs: ["I may update these terms. The date at the top shows the version in effect."],
        },
      ],
    },
    privacy: {
      id: "privacy",
      slug: "privacy",
      meta: {
        title: "Privacy policy",
        description:
          "What Marcelo Leal's personal site collects (the contact form and visit statistics), who it's shared with, and how to ask for deletion.",
      },
      title: "Privacy policy",
      updated: "Updated November 30, 2026",
      updatedIso: "2026-11-30",
      intro:
        "This site collects very little: what you type into the contact form, and visit statistics. This page covers what, why, who it's shared with and how to have it deleted.",
      sections: [
        {
          title: "1. Who is responsible",
          paragraphs: [
            "Marcelo Leal, as an individual, is responsible for this site and for processing the data described here, under Brazil's General Data Protection Law (LGPD, Law 13.709/2018).",
          ],
        },
        {
          title: "2. Contact form",
          paragraphs: [
            "When you submit the form, I receive your name (if you give one), your email address and your message. It's sent through Resend, an email delivery service, which forwards it to my inbox.",
            "I use your email address only to reply to the conversation you started. I don't add it to any list or send newsletters.",
          ],
        },
        {
          title: "3. Visit statistics",
          paragraphs: [
            "I use Google Analytics 4, loaded through Google Tag Manager, to see how many people visit, where they come from (country, approximate region, referring site), what kind of device they use and which pages they read. Google Analytics uses cookies and browser identifiers to do this.",
            "I don't send your name, email address or form contents to Google.",
            "To opt out, you can block third-party cookies in your browser, use a tracker blocker, or install Google's official Analytics opt-out add-on.",
          ],
        },
        {
          title: "4. Hosting",
          paragraphs: [
            "The site runs on Vercel, which logs technical access data (IP address, browser, date and time) to operate and protect the service.",
          ],
        },
        {
          title: "5. Who the data is shared with",
          paragraphs: [
            "Only the services the site needs to work. I don't sell or hand over data to anyone else. These services may process data outside Brazil.",
          ],
          list: [
            "Resend: delivers contact form messages.",
            "Google (Analytics and Tag Manager): visit statistics.",
            "Vercel: hosting and technical logs.",
          ],
        },
        {
          title: "6. How long it's kept",
          paragraphs: [
            "Contact messages stay in my inbox for as long as they're useful to the conversation, and you can ask me to delete them at any time. Statistics follow the retention period set in Google Analytics.",
          ],
        },
        {
          title: "7. Browser storage",
          paragraphs: [
            "Besides Google Analytics cookies, the site stores in your browser session (sessionStorage) whether the opening animation has played and the last commands you typed in the terminal, for ↑/↓ history. That data never leaves your device and is gone when you close the tab.",
          ],
        },
        {
          title: "8. Your rights",
          paragraphs: [
            "Under the LGPD, you can ask for confirmation that I process your data, access, correction, anonymization or deletion, information on who it was shared with, and withdrawal of consent. Send the request through the contact form, with the email address you used.",
          ],
        },
        {
          title: "9. Changes",
          paragraphs: ["I may update this policy. The date at the top shows the version in effect."],
        },
      ],
    },
  },

  notFound: {
    title: "Page not found",
    body: "This address doesn't exist or has moved. The case studies are listed on the home page.",
    backLabel: "Back to the index",
  },
};

export default en;
