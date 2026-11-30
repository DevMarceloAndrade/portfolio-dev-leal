import type { ReactNode } from "react";
import type { Locale, PageKey } from "@/lib/i18n";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

type PageShellProps = {
  lang: Locale;
  page: PageKey | null;
  children: ReactNode;
};

/** Cabeçalho, <main id="conteudo"> (alvo do skip link) e rodapé. */
export function PageShell({ lang, page, children }: PageShellProps) {
  return (
    <>
      <SiteHeader lang={lang} page={page} />
      <main id="conteudo" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
