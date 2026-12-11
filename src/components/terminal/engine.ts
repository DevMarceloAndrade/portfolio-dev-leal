import type { CommandName } from "@/content/terminal";
import type { TerminalData } from "./terminal-data";

/*
 * Motor do terminal: parse, autocomplete e saída estruturada. Puro (sem React,
 * sem DOM). Efeitos colaterais (navegar, limpar, consultar o índice) voltam
 * como `effect` para o componente executar.
 */

export type Tone = "text" | "dim" | "muted" | "lime" | "cyan" | "violet" | "magenta" | "error" | "head";

export type Seg = {
  t: string;
  tone?: Tone;
  /** Clicar roda este comando. */
  cmd?: string;
  /** Link (interno usa o router; externo abre em nova aba). */
  href?: string;
  external?: boolean;
  /** Papel no layout de colunas (help): no celular o pad some e a descrição desce. */
  part?: "pad" | "desc";
  /** Recuo pendurado: as linhas quebradas alinham depois deste segmento. */
  hang?: boolean;
};

export type Line = Seg[];

export type StackLayerEffectId = "agents" | "mcp" | "memory" | "rag";

export type Effect =
  | { type: "navigate"; href: string; close?: boolean; delayMs?: number }
  | { type: "clear" }
  | { type: "exit" }
  | { type: "query"; q: string }
  | { type: "layer"; layer: StackLayerEffectId };

export type CommandOutput = { lines: Line[]; effect?: Effect };

export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

export function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/** Converte `código` em segmentos ciano. */
function richTextSafe(text: string, tone: Tone = "text"): Seg[] {
  const out: Seg[] = [];
  text.split("`").forEach((p, i) => {
    if (p) out.push({ t: p, tone: i % 2 === 1 ? "cyan" : tone });
  });
  return out;
}

const ORDER: CommandName[] = [
  "help",
  "whoami",
  "projects",
  "agents",
  "mcp",
  "memory",
  "open",
  "stack",
  "timeline",
  "contact",
  "query",
  "lang",
  "clear",
  "history",
];

export function resolveCommand(data: TerminalData, word: string): CommandName | null {
  const w = fold(word);
  for (const [name, list] of Object.entries(data.strings.aliases) as [CommandName, string[]][]) {
    if (list.some((a) => fold(a) === w)) return name;
  }
  return null;
}

/** Todos os nomes digitáveis (para o Tab), sem repetir. */
function commandWords(data: TerminalData): string[] {
  const words = new Set<string>();
  for (const name of [...ORDER, "exit" as const]) for (const a of data.strings.aliases[name]) if (a !== "?") words.add(a);
  return [...words];
}

function argCandidates(data: TerminalData, name: CommandName | null): string[] {
  switch (name) {
    case "open":
      return data.cases.map((c) => c.slug);
    case "query":
      return data.query.suggestions;
    case "lang":
      return ["en", "pt"];
    case "agents":
      return data.agents.items.map((a) => a.id);
    default:
      return [];
  }
}

function commonPrefix(list: string[]): string {
  if (list.length === 0) return "";
  let p = list[0] ?? "";
  for (const s of list) while (!s.startsWith(p)) p = p.slice(0, -1);
  return p;
}

export type Completion = { value: string; options: string[] };

/** Tab: completa comando ou argumento. `options` > 1 quando é ambíguo. */
export function complete(data: TerminalData, input: string): Completion | null {
  const m = /^(\s*)(\S*)(\s+)?(.*)$/.exec(input);
  if (!m) return null;
  const [, lead = "", word = "", space, rest = ""] = m;
  if (!space) {
    const opts = commandWords(data).filter((w) => w.startsWith(fold(word)));
    if (opts.length === 0) return null;
    if (opts.length === 1) return { value: `${lead}${opts[0]} `, options: [] };
    const prefix = commonPrefix(opts);
    return { value: `${lead}${prefix.length > word.length ? prefix : word}`, options: opts };
  }
  const name = resolveCommand(data, word);
  const cands = argCandidates(data, name);
  const r = fold(rest);
  const opts = cands.filter((c) => fold(c).startsWith(r));
  if (opts.length === 0) return null;
  const head = `${lead}${word} `;
  if (opts.length === 1) return { value: `${head}${opts[0]}`, options: [] };
  const prefix = commonPrefix(opts.map(fold));
  return { value: `${head}${prefix.length > r.length ? prefix : rest}`, options: opts };
}

function findCase(data: TerminalData, arg: string) {
  const a = fold(arg.trim()).replace(/^\/+|\/+$/g, "");
  if (!a) return undefined;
  return (
    data.cases.find((c) => c.matches.some((m) => fold(m) === a)) ??
    data.cases.find((c) => c.matches.some((m) => fold(m).startsWith(a))) ??
    data.cases.find((c) => fold(c.title).includes(a))
  );
}

function normalizePath(pathname: string): string {
  const p = pathname.replace(/^\/pt(?=\/|$)/, "").replace(/\/+$/, "");
  return p === "" ? "/" : p;
}

export function run(
  data: TerminalData,
  raw: string,
  ctx: { pathname: string; history: string[]; overlay: boolean },
): CommandOutput {
  const s = data.strings;
  const input = raw.trim();
  const [word = "", ...restParts] = input.split(/\s+/);
  const arg = restParts.join(" ");
  const name = resolveCommand(data, word);

  switch (name) {
    case "help": {
      const lines: Line[] = [[{ t: s.helpTitle, tone: "head" }]];
      for (const n of ORDER) {
        const label = s.usage[n] ?? s.aliases[n][0] ?? n;
        // Clicar roda o comando sem argumento: open/consulta/lang mostram o uso e as opções.
        const runnable = s.aliases[n][0] ?? n;
        lines.push([
          { t: "  " },
          { t: label, tone: "lime", cmd: runnable },
          { t: " ".repeat(Math.max(2, 18 - label.length)), part: "pad" },
          { t: s.descriptions[n as keyof typeof s.descriptions], tone: "muted", part: "desc" },
        ]);
      }
      lines.push([{ t: s.helpFooter, tone: "dim" }]);
      return { lines };
    }
    case "whoami": {
      const p = data.profile;
      return {
        lines: [
          // Uma linha só de abertura (o parágrafo do hero já foi lido) e os contatos logo
          // abaixo: no celular eles ficavam sob o degradê do pé, depois do bloco longo.
          [
            // "full stack na SGA desde 2026" já diz o papel: sem repetir "full stack".
            { t: p.name, tone: "head" },
            { t: "  ·  ", tone: "dim" },
            { t: p.current, tone: "cyan" },
          ],
          [
            { t: "  " },
            ...p.links.flatMap((l, i) => [
              ...(i ? [{ t: "  ", tone: "dim" as Tone }] : []),
              { t: l.label, tone: "cyan" as Tone, href: l.href, external: true },
            ]),
          ],
          // Linhas semânticas curtas, cada uma com rótulo e recuo pendente (nada de nome órfão).
          [{ t: "▸ ", tone: "lime", hang: true }, { t: s.whoamiWork, tone: "muted" }],
          ...p.meta.map((row, i): Line => {
            const label = `${s.whoamiMeta[i] ?? ""}:`.padEnd(Math.max(...s.whoamiMeta.map((m) => m.length)) + 2, " ");
            // Nomes compostos (Claude Code) não quebram no meio. Cada item leva o próprio
            // marcador colado ("· React"), como as listas do hero: na quebra de linha
            // nenhum separador fica órfão no fim ou no começo.
            return [{ t: "  " }, { t: label, tone: "dim", hang: true }, { t: row.map((x) => `·\u00a0${x.replace(/ /g, "\u00a0")}`).join("  "), tone: "violet" }];
          }),
          [
            { t: "▸ ", tone: "lime" },
            { t: `${s.whoamiMore} `, tone: "muted" },
            { t: `${s.whoamiMoreLink} →`, tone: "lime", cmd: s.aliases.timeline[0] },
          ],
        ],
      };
    }
    case "projects": {
      const lines: Line[] = [[{ t: s.projectsTitle, tone: "head" }]];
      for (const c of data.cases) {
        lines.push([
          { t: c.number, tone: "magenta" },
          { t: "  " },
          { t: c.title, tone: "text", cmd: `open ${c.slug}` },
          { t: `  ${c.period}`, tone: "dim" },
        ]);
        lines.push([{ t: "    " }, { t: c.result, tone: "muted" }]);
        lines.push([{ t: "    " }, { t: c.tags.join(" · "), tone: "violet" }, { t: "   " }, { t: `open ${c.slug}`, tone: "lime", cmd: `open ${c.slug}` }]);
      }
      lines.push([{ t: s.projectsHint, tone: "dim" }]);
      return { lines };
    }
    case "agents": {
      const a = data.agents;
      const dot = (x: (typeof a.items)[number]): Seg => ({ t: x.status === "ok" ? "● " : "◌ ", tone: x.status === "ok" ? "lime" : "cyan" });
      if (arg) {
        const q = fold(arg.trim()).replace(/\s+/g, "-");
        const x =
          a.items.find((it) => it.id === q || fold(it.name).replace(/\s+/g, "-") === q) ??
          a.items.find((it) => it.id.startsWith(q) || fold(it.name).startsWith(fold(arg.trim())));
        if (!x)
          return {
            lines: [
              [{ t: fill(s.agentsUnknown, { arg }), tone: "error" }],
              [{ t: "  " }, ...a.items.flatMap((it) => [{ t: it.id, tone: "lime" as Tone, cmd: `${s.aliases.agents[0]} ${it.id}` }, { t: "  " }])],
            ],
          };
        const lines: Line[] = [
          [dot(x), { t: x.name, tone: "head" }, { t: "  " }, { t: x.roles.join(" · "), tone: "cyan" }, ...(x.status === "testing" ? [{ t: `  (${a.legend.testing})`, tone: "dim" as Tone }] : [])],
        ];
        const w = Math.max(...x.where.map((it) => it.context.length)) + 2;
        for (const it of x.where) {
          lines.push([{ t: "  " }, { t: it.context.padEnd(w, " "), tone: "violet", hang: true }, { t: it.text, tone: "muted" }]);
        }
        lines.push([{ t: `${s.agentsFooter} `, tone: "muted" }, { t: s.agentsMethod, tone: "lime", href: a.methodHref }]);
        return { lines, effect: { type: "layer", layer: "agents" } };
      }
      const width = Math.max(...a.items.map((x) => x.name.length)) + 2;
      const lines: Line[] = [[{ t: s.agentsTitle, tone: "head" }]];
      for (const x of a.items) {
        lines.push([
          dot(x),
          { t: x.name, tone: "text", cmd: `${s.aliases.agents[0]} ${x.id}` },
          { t: " ".repeat(width - x.name.length), hang: true },
          { t: x.short, tone: "muted" },
        ]);
      }
      lines.push([
        { t: "● ", tone: "lime" },
        { t: a.legend.ok, tone: "dim" },
        { t: "   ◌ ", tone: "cyan" },
        { t: a.legend.testing, tone: "dim" },
      ]);
      const example = `${s.aliases.agents[0]} ${a.items[0]?.id ?? ""}`;
      lines.push([{ t: `${s.agentsMore} `, tone: "dim" }, { t: example, tone: "lime", cmd: example }]);
      lines.push([{ t: `${s.agentsFooter} `, tone: "muted" }, { t: s.agentsMethod, tone: "lime", href: a.methodHref }]);
      return { lines, effect: { type: "layer", layer: "agents" } };
    }
    case "mcp": {
      const m = s.mcpSection;
      const width = Math.max(...m.rows.map((r) => r.label.length)) + 2;
      // o estudo de caso vem logo abaixo do título (quem clicou em MCP quer o estudo)
      const lines: Line[] = [
        [{ t: m.title, tone: "head" }],
        [{ t: "→ ", tone: "lime" }, { t: m.caseLabel, tone: "lime", cmd: m.caseCmd }, { t: `  ${m.caseHint}`, tone: "muted" }],
      ];
      for (const r of m.rows) {
        lines.push([{ t: "  " }, { t: `${r.label}:`.padEnd(width, " "), tone: "cyan", hang: true }, { t: r.value, tone: "muted" }]);
      }
      lines.push([
        { t: "→ ", tone: "lime" },
        { t: m.queryLabel, tone: "cyan", cmd: m.queryCmd },
      ]);
      return { lines, effect: { type: "layer", layer: "mcp" } };
    }
    case "memory": {
      const m = s.memorySection;
      const width = Math.max(...m.rows.map((r) => r.label.length)) + 2;
      const lines: Line[] = [[{ t: m.title, tone: "head" }]];
      for (const r of m.rows) {
        lines.push([{ t: "  " }, { t: `${r.label}:`.padEnd(width, " "), tone: "cyan", hang: true }, { t: r.value, tone: "muted" }]);
      }
      lines.push([
        { t: "→ ", tone: "lime" },
        { t: m.caseLabel, tone: "lime", cmd: m.caseCmd },
        { t: "   " },
        { t: m.agentsLabel, tone: "cyan", cmd: m.agentsCmd },
      ]);
      return { lines, effect: { type: "layer", layer: "memory" } };
    }
    case "open": {
      if (!arg)
        return {
          lines: [
            [{ t: s.openUsage, tone: "muted" }],
            ...data.cases.map((c) => [
              { t: "  " },
              { t: c.number, tone: "magenta" as Tone },
              { t: "  " },
              { t: `open ${c.slug}`, tone: "lime" as Tone, cmd: `open ${c.slug}` },
              { t: `  ${c.title}`, tone: "dim" as Tone },
            ]),
          ],
        };
      const found = findCase(data, arg);
      if (!found)
        return {
          lines: [
            [{ t: fill(s.openUnknown, { arg }), tone: "error" }],
            [{ t: "  " }, ...data.cases.flatMap((c) => [{ t: c.slug, tone: "lime" as Tone, cmd: `open ${c.slug}` }, { t: "  " }])],
          ],
        };
      return {
        lines: [[{ t: "→ ", tone: "lime" }, { t: fill(s.opening, { title: found.title }), tone: "text" }, { t: `  ${found.href}`, tone: "dim" }]],
        effect: { type: "navigate", href: found.href, close: true, delayMs: 380 },
      };
    }
    case "stack": {
      const lines: Line[] = [[{ t: s.stackTitle, tone: "head" }]];
      for (const g of data.stack) {
        lines.push([{ t: "▸ ", tone: "magenta" }, { t: g.title, tone: "lime" }]);
        lines.push([{ t: "  " }, ...richTextSafe(g.body, "muted")]);
      }
      return { lines };
    }
    case "timeline": {
      const lines: Line[] = [[{ t: s.timelineTitle, tone: "head" }]];
      if (!data.career) lines.push([{ t: s.careerLoading, tone: "dim" }]);
      for (const t of data.career?.timeline ?? []) {
        lines.push([
          { t: t.period.padEnd(14, " "), tone: "cyan" },
          { t: t.role, tone: "text" },
          ...(t.org ? [{ t: ` · ${t.org}`, tone: "violet" as Tone }] : []),
        ]);
        lines.push([{ t: " ".repeat(14) }, { t: t.summary, tone: "muted" }]);
        if (t.projects) {
          lines.push([{ t: " ".repeat(14) }, { t: t.projects.title, tone: "violet" }]);
          for (const p of t.projects.items) {
            lines.push([
              { t: " ".repeat(14) },
              { t: p.highlight ? "◆ " : "· ", tone: p.highlight ? "lime" : "dim", hang: true },
              { t: p.what, tone: p.highlight ? "text" : "muted" },
              { t: `  ${p.tags.join(" · ")}`, tone: "dim" },
            ]);
          }
        }
      }
      return { lines };
    }
    case "contact": {
      return {
        lines: [
          [{ t: s.contactTitle, tone: "head" }],
          [{ t: data.contact.lead, tone: "muted" }],
          [
            { t: "  " },
            ...data.contact.links.flatMap((l) => [{ t: l.label, tone: "cyan" as Tone, href: l.href, external: true }, { t: "   " }]),
            { t: `→ ${s.contactForm}`, tone: "lime", href: data.contact.href },
          ],
        ],
      };
    }
    case "query": {
      if (!arg)
        return {
          lines: [
            [{ t: s.queryUsage, tone: "muted" }],
            [
              { t: `${s.querySuggestions} `, tone: "dim" },
              ...data.query.suggestions.flatMap((q) => [{ t: q, tone: "lime" as Tone, cmd: `${word} ${q}` }, { t: "  " }]),
            ],
          ],
        };
      return { lines: [], effect: { type: "query", q: arg } };
    }
    case "lang": {
      const target = fold(arg);
      if (target !== "en" && target !== "pt")
        return {
          lines: [
            [
              { t: `${s.langUsage}  `, tone: "muted" },
              { t: `lang ${data.other}`, tone: "lime", cmd: `lang ${data.other}` },
            ],
          ],
        };
      if (target === data.lang) return { lines: [[{ t: s.langSame, tone: "muted" }]] };
      const here = normalizePath(ctx.pathname);
      const href = data.alternates[here] ?? data.alternates[data.homePath] ?? "/";
      return {
        lines: [[{ t: "→ ", tone: "lime" }, { t: s.langSwitching, tone: "text" }, { t: `  ${href}`, tone: "dim" }]],
        effect: { type: "navigate", href, close: false, delayMs: 380 },
      };
    }
    case "clear":
      return { lines: [], effect: { type: "clear" } };
    case "history": {
      if (ctx.history.length === 0) return { lines: [[{ t: s.historyEmpty, tone: "muted" }]] };
      return {
        lines: ctx.history.slice(-20).map((h, i, arr) => [
          { t: String(ctx.history.length - arr.length + i + 1).padStart(4, " "), tone: "dim" },
          { t: "  " },
          { t: h, tone: "text", cmd: h },
        ]),
      };
    }
    case "exit":
      return ctx.overlay ? { lines: [], effect: { type: "exit" } } : { lines: [[{ t: "logout", tone: "dim" }]] };
    case "sudo":
      return { lines: [[{ t: s.sudo[0] ?? "", tone: "muted" }], [{ t: s.sudo[1] ?? "", tone: "error" }]] };
    default:
      return {
        lines: [[{ t: fill(s.notFound, { cmd: word }), tone: "error" }], [{ t: s.notFoundHint, tone: "dim", cmd: "help" }]],
      };
  }
}

export function plainText(lines: Line[]): string {
  return lines.map((l) => l.map((s) => s.t).join("").trim()).filter(Boolean).join(" ");
}
