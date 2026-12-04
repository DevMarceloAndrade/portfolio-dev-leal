"use client";

import { useEffect, useSyncExternalStore } from "react";
import { BrandMark } from "@/components/brand-mark";
import { errorStrings } from "@/content/errors";
import { fontVariables } from "@/lib/fonts";

/*
 * Erro no próprio layout raiz: este arquivo substitui o documento inteiro, sem o CSS
 * global. Os estilos são inline e mínimos (mesmas cores e raios do site), mas as fontes
 * são as da marca (next/font, as mesmas instâncias do layout: Space Grotesk no título,
 * Inter no texto, JetBrains Mono nos rótulos e no terminal) e a marca do header volta no
 * topo como link para o início. O idioma vem do caminho (/en…).
 */

const subscribe = () => () => {};
const pathLocale = () => (window.location.pathname === "/en" || window.location.pathname.startsWith("/en/") ? "en" : "pt");

const css = `
*{box-sizing:border-box}
html{background:#05060b;color:#eef0ff;color-scheme:dark}
body{margin:0;min-height:100vh;display:grid;grid-template-rows:auto 1fr;padding:16px 24px 24px;font:16px/1.6 var(--ff-sans),ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
.top{display:flex;align-items:center;max-width:72rem;width:100%;margin:0 auto;padding:8px 0}
.brand{display:inline-flex;align-items:center;gap:10px;min-height:44px;color:#eef0ff;text-decoration:none;font:600 17px/1 var(--ff-display),ui-sans-serif,system-ui,sans-serif;letter-spacing:-.02em;border-radius:4px}
.brand svg{width:34px;height:34px;flex:none}
.brand:focus-visible{outline:2px solid #2ce5ff;outline-offset:2px}
main{width:100%;max-width:36rem;align-self:center;justify-self:center;padding:32px 0}
.label{font:500 12px/1 var(--ff-mono),ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.05em;text-transform:uppercase;color:#ff3d9a}
h1{margin:12px 0 0;font-family:var(--ff-display),ui-sans-serif,system-ui,sans-serif;font-size:clamp(1.75rem,1.2rem + 2vw,2.5rem);line-height:1.1;letter-spacing:-.03em;font-weight:700}
p{margin:16px 0 0;color:#a3a9c7}
.term{margin-top:28px;border:1px solid rgba(148,163,255,.28);border-radius:6px;background:#0f1220;font:14px/1.6 var(--ff-mono),ui-monospace,SFMono-Regular,Menlo,monospace}
.term>div{padding:10px 16px}
.term>div:first-child{border-bottom:1px solid rgba(148,163,255,.14);color:#7a80a6}
.term p{margin:0}
.dim{color:#7a80a6}
.row{display:flex;flex-wrap:wrap;gap:12px;margin-top:32px}
.btn{display:inline-flex;align-items:center;min-height:48px;padding:0 20px;border-radius:4px;font:600 15px/1 var(--ff-sans),ui-sans-serif,system-ui,sans-serif;text-decoration:none;cursor:pointer;border:1px solid rgba(148,163,255,.28);background:#0f1220;color:#eef0ff}
.btn.primary{background:#eef0ff;color:#05060b;border-color:#eef0ff}
.btn:focus-visible{outline:2px solid #2ce5ff;outline-offset:2px}
`;

export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const lang = useSyncExternalStore(subscribe, pathLocale, () => "pt" as const);
  const t = errorStrings[lang];
  const digest = error instanceof Error ? error.digest : undefined;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang={lang === "en" ? "en" : "pt-BR"} className={fontVariables}>
      <head>
        <title>{t.docTitle}</title>
        <meta name="robots" content="noindex" />
        <meta name="theme-color" content="#05060b" />
        <style>{css}</style>
      </head>
      <body>
        <div className="top">
          <a className="brand" href={t.homeHref}>
            <BrandMark />
            Marcelo Leal
          </a>
        </div>
        <main>
          <div className="label">exit 1</div>
          <h1>{t.title}</h1>
          <p>{t.body}</p>
          <div className="term" role="status">
            <div>&gt;_ marcelo@leal — zsh</div>
            <div>
              <p>
                <span style={{ color: "#ff3d9a" }}>✗</span> {t.status}
              </p>
              {digest ? (
                <p className="dim">
                  {t.digest}: {digest}
                </p>
              ) : null}
            </div>
          </div>
          <div className="row">
            <button type="button" className="btn primary" onClick={() => retry()}>
              {t.retry}
            </button>
            <a className="btn" href={t.homeHref}>
              {t.home}
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
