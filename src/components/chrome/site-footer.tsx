import { content } from "@/content";
import { sectionHref, type Locale } from "@/lib/i18n";
import { latestUpdateIso } from "@/lib/json-ld";
import { SmartLink } from "../smart-link";

/**
 * Rodapé: fecha a sessão como um terminal de verdade (`exit` → `logout` → processo
 * concluído) e traz os links principais. Sem o nome gigante vazado (r1, lente autoral:
 * recurso de template que disputava com o conteúdo).
 */
export function SiteFooter({ lang }: { lang: Locale }) {
  const c = content[lang];
  const f = c.footer;
  // A mesma data do lastmod do sitemap e do dateModified do JSON-LD (uma fonte só).
  const updatedIso = latestUpdateIso();
  const [y, m, d] = updatedIso.split("-").map(Number) as [number, number, number];
  const updated =
    lang === "pt"
      ? `Atualizado em ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`
      : `Updated ${new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(Date.UTC(y, m - 1, d))}`;
  const anchors = c.sectionAnchors as Record<string, string>;

  return (
    <footer className="relative mt-8 overflow-hidden border-t border-border">
      <div className="container-page pt-12">
        <p className="font-mono text-small text-text-2" aria-hidden="true">
          <span className="text-lime">marcelo@leal</span>
          <span className="text-text-3">:</span>
          <span className="text-cyan">~</span>
          <span className="text-text-3">$ </span>
          exit
          <br />
          <span className="text-text-3">logout</span>
          <br />
          <span className="text-text-3">{lang === "en" ? "[Process completed]" : "[Processo concluído]"}</span>{" "}
          <span className="caret" />
        </p>

        <nav aria-label={lang === "en" ? "Footer" : "Rodapé"} className="mt-6">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-small">
            {c.nav.items.map((item) => (
              <li key={item.id}>
                <a
                  href={sectionHref(lang, anchors[item.id] ?? item.id)}
                  className="link-underline inline-flex min-h-6 items-center pointer-coarse:min-h-11 text-text-2 hover:text-text"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {/* O fio fica dentro do container, na largura do conteúdo. */}
      <div className="container-page">
      <div className="mt-12 grid gap-6 border-t border-border py-8 text-small text-text-2 md:grid-cols-[auto_1fr_auto] md:items-start md:gap-10">
        <p className="font-mono text-label tracking-[0.05em] text-text-3 uppercase">
          <time dateTime={updatedIso} className="whitespace-nowrap">
            {updated}
          </time>
        </p>
        <div className="space-y-3">
          <p className="max-w-measure">{f.colophon}</p>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-label tracking-[0.04em]">
            {f.legalLinks.map((link) => (
              <li key={link.href}>
                <SmartLink link={link} className="link-underline inline-flex min-h-6 items-center pointer-coarse:min-h-11" />
              </li>
            ))}
            {f.sourceLink ? (
              <li>
                <SmartLink link={f.sourceLink} className="link-underline inline-flex min-h-6 items-center pointer-coarse:min-h-11" />
              </li>
            ) : null}
          </ul>
        </div>
        <p className="font-mono text-label text-text-3 md:text-right">{f.copyright}</p>
      </div>
      </div>
    </footer>
  );
}
