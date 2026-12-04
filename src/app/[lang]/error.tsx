"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { Glyph } from "@/components/icons";
import { PageShell } from "@/components/page-shell";
import { errorStrings } from "@/content/errors";

/**
 * Erro de renderização dentro do layout (header, rodapé e terminal continuam): por
 * exemplo, uma falha do WebGL no grafo ou do terminal. Mostra só o digest, nunca a
 * mensagem do erro (em produção o Next já a troca por uma genérica).
 */
export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const params = useParams<{ lang?: string }>();
  const lang = params?.lang === "en" ? "en" : "pt";
  const t = errorStrings[lang];
  const digest = error instanceof Error ? error.digest : undefined;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <PageShell lang={lang} page={null}>
      <section className="container-page py-20 md:py-28">
        <div className="max-w-measure">
          <p className="inline-flex items-center gap-2 font-mono text-label tracking-[0.05em] text-magenta uppercase">
            <span className="size-1.5 rounded-xs bg-magenta" aria-hidden="true" />
            exit 1
          </p>
          <h1 className="mt-3 text-h1">{t.title}</h1>
          <p className="mt-5 text-body-lg text-text-2">{t.body}</p>

          <div
            className="mt-8 rounded-md border border-border-strong bg-surface font-mono text-small"
            role="status"
          >
            <p className="border-b border-border px-4 py-2 text-text-3">&gt;_ marcelo@leal — zsh</p>
            <div className="px-4 py-3">
              <p className="text-text-2">
                <span className="text-magenta">✗</span> {t.status}
              </p>
              {digest ? (
                <p className="mt-1 text-text-3">
                  {t.digest}: <span className="text-text-2">{digest}</span>
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-9 flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary btn-lg" onClick={() => retry()}>
              {t.retry}
              <Glyph />
            </button>
            <Link href={t.homeHref} className="btn btn-secondary btn-lg">
              <Glyph dir="left" start />
              {t.home}
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
