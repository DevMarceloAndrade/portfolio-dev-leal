"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { pagesUi } from "@/content/pages-ui";
import type { Locale } from "@/content/types";
import { useTerminal } from "./terminal/terminal-provider";
// O mesmo chip de comando do terminal da Consulta e do drawer (mono 400, text-2, acende em lima).
import termStyles from "./terminal/terminal.module.css";

type CaseLink = { slug: string; title: string; href: string };

type Line = { id: number; node: ReactNode };

let seq = 0;

function shorten(path: string) {
  return path.length > 48 ? `${path.slice(0, 45)}...` : path;
}

/**
 * Terminal do 404: mostra o caminho pedido como um comando que o shell não
 * conhece ("command not found"), lista os estudos e aceita alguns comandos
 * (help, ls, open, cd ~, terminal, clear). O terminal completo do site abre
 * pelo provider global.
 */
export function NotFoundTerminal({ lang, cases, homeHref }: { lang: Locale; cases: CaseLink[]; homeHref: string }) {
  const ui = pagesUi[lang].notFound;
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const { openTerminal } = useTerminal();
  const [typed, setTyped] = useState("");
  const [ready, setReady] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [value, setValue] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const cmd = shorten(pathname.replace(/^\/en(?=\/|$)/, "") || "/");

  // Digita o caminho pedido; com movimento reduzido, mostra tudo de uma vez.
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      const t = window.setTimeout(() => {
        setTyped(cmd);
        setReady(true);
      }, 0);
      return () => window.clearTimeout(t);
    }
    let i = 0;
    const step = Math.max(12, Math.min(40, 520 / Math.max(1, cmd.length)));
    const t = window.setInterval(() => {
      i += 1;
      setTyped(cmd.slice(0, i));
      if (i >= cmd.length) {
        window.clearInterval(t);
        window.setTimeout(() => setReady(true), 180);
      }
    }, step);
    return () => window.clearInterval(t);
  }, [cmd]);

  useEffect(() => {
    screen.current?.scrollTo({ top: screen.current.scrollHeight });
  }, [lines, ready]);

  const list = (
    <ul className="grid gap-0.5">
      {cases.map((c, i) => (
        <li key={c.slug}>
          <a href={c.href} className="group inline-flex flex-wrap gap-x-3 text-text-2 hover:text-text">
            <span className="text-violet-text tabular">{String(i + 1).padStart(2, "0")}</span>
            <span className="text-cyan group-hover:underline">{c.slug}/</span>
            <span className="text-text-3">{c.title}</span>
          </a>
        </li>
      ))}
    </ul>
  );

  function print(node: ReactNode) {
    setLines((l) => [...l, { id: ++seq, node }]);
  }

  function run(raw: string) {
    const text = raw.trim();
    print(
      <p>
        <span className="text-lime">{ui.prompt}</span> <span className="text-text">{text}</span>
      </p>,
    );
    if (!text) return;
    const [name = "", ...args] = text.split(/\s+/);
    const arg = args.join(" ");
    switch (name.toLowerCase()) {
      case "help":
        print(
          <pre className="whitespace-pre-wrap text-text-2">{ui.help.join("\n")}</pre>,
        );
        return;
      case "ls":
        print(list);
        return;
      case "clear":
        setLines([]);
        return;
      case "cd":
      case "home":
        if (!arg || arg === "~" || arg === "/" || name === "home") {
          print(<p className="text-cyan">{ui.goingHome}</p>);
          router.push(homeHref);
          return;
        }
        print(<p className="text-magenta">{ui.unknown(`${name} ${arg}`)}</p>);
        return;
      case "open": {
        const n = Number(arg);
        const target = Number.isInteger(n) && n >= 1 ? cases[n - 1] : cases.find((c) => c.slug === arg.replace(/\/$/, ""));
        if (target) {
          print(<p className="text-cyan">{ui.opening(target.title)}</p>);
          router.push(target.href);
          return;
        }
        print(<p className="text-magenta">{ui.unknown(text)}</p>);
        return;
      }
      case "terminal":
        openTerminal();
        return;
      default:
        print(<p className="text-magenta">{ui.unknown(name)}</p>);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    run(value);
    setValue("");
  }

  const suggestions = ["help", "ls", "open 1", ui.homeCmd];

  return (
    <div className="overflow-hidden rounded-md border border-border-strong bg-bg-2 shadow-[0_24px_60px_-30px_rgb(0_0_0/0.85)]">
      <div className="flex items-center gap-3 border-b border-border bg-surface/80 px-4 py-3">
        <span className="font-mono text-label text-text-3">
          <span className="text-lime" aria-hidden="true">
            {">_ "}
          </span>
          zsh · 404
        </span>
      </div>

      <div
        ref={screen}
        className="max-h-[26rem] min-h-[16rem] overflow-y-auto px-4 py-4 font-mono text-[0.8125rem] leading-relaxed md:px-5 md:text-[0.875rem]"
        onClick={() => input.current?.focus()}
        role="presentation"
      >
        <p className="break-all">
          <span className="text-lime">{ui.prompt}</span> <span className="text-text">{typed}</span>
          {!ready ? <span className="caret ml-0.5" aria-hidden="true" /> : null}
        </p>
        <div aria-live="polite" className="space-y-1">
          {ready ? (
            <>
              <p className="break-all text-magenta">{ui.commandNotFound(cmd)}</p>
              <p className="text-text-3">{ui.hint}</p>
              <p className="mt-3">
                <span className="text-lime">{ui.prompt}</span> <span className="text-text">{ui.listCases}</span>
              </p>
              {list}
            </>
          ) : null}
          {lines.map((l) => (
            <div key={l.id} className="break-words">
              {l.node}
            </div>
          ))}
        </div>

        <form onSubmit={submit} className="mt-3 -mx-2 flex items-center gap-2 rounded-sm px-2 py-0.5 transition-colors focus-within:bg-violet/10">
          <label htmlFor="nf-cmd" className="shrink-0 text-lime">
            {ui.prompt}
            <span className="sr-only"> {ui.inputLabel}</span>
          </label>
          <input
            id="nf-cmd"
            ref={input}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="go"
            className="min-w-0 flex-1 rounded-sm bg-transparent text-base text-text caret-lime outline-none focus-visible:shadow-none focus-visible:outline-none md:text-[0.875rem]"
          />
        </form>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-border bg-surface/50 px-4 py-3">
        <span className="sr-only">{ui.suggestions}</span>
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => run(s)}
            className={`${termStyles.chip} shrink-0 rounded-xs border border-border bg-bg-2/60 px-2 py-1 font-mono text-[12px] font-normal text-text-2`}
          >
            {s}
          </button>
        ))}
        <button
          type="button"
          onClick={() => openTerminal()}
          className="btn btn-terminal btn-sm ml-auto"
        >
          {ui.openFullTerminal}
        </button>
      </div>
    </div>
  );
}
