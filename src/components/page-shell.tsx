import type { ReactNode } from "react";
import type { Locale, PageKey } from "@/lib/i18n";

type PageShellProps = {
  lang: Locale;
  page: PageKey | null;
  children: ReactNode;
};

/**
 * <main id="conteudo"> (alvo do skip link). Header, rodapé, terminal, paleta
 * e boot vivem no layout (SiteChrome). `lang` e `page` ficam como dados do
 * <main> para estilos/telemetria por página.
 */
export function PageShell({ lang, page, children }: PageShellProps) {
  return (
    <main id="conteudo" tabIndex={-1} data-page={page ?? "none"} data-lang={lang} className="relative outline-none">
      {children}
    </main>
  );
}
