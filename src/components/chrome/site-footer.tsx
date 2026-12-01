import { content } from "@/content";
import { sectionHref, type Locale } from "@/lib/i18n";
import { SmartLink } from "../smart-link";

/**
 * Rodapé: fecha a página com o nome em largura total (assinatura em contorno
 * com o gradiente aparecendo), um `exit` com cursor e os links principais.
 */
export function SiteFooter({ lang }: { lang: Locale }) {
  const c = content[lang];
  const f = c.footer;
  const anchors = c.sectionAnchors as Record<string, string>;

  return (
    <footer className="relative mt-8 overflow-hidden border-t border-border">
      <div aria-hidden="true" className="gradient-bg absolute inset-x-0 -top-px h-px opacity-60" />

      <div className="container-page pt-12">
        <p className="font-mono text-small text-text-2" aria-hidden="true">
          <span className="text-lime">marcelo@leal</span>
          <span className="text-text-3">:</span>
          <span className="text-cyan">~</span>
          <span className="text-text-3">$ </span>
          exit <span className="caret" />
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

      {/* Assinatura alinhada à margem do container (o -0.04em compensa o respiro lateral do "M"). */}
      <div className="container-page">
      <p
        aria-hidden="true"
        className="pointer-events-none mt-6 ml-[-0.04em] select-none whitespace-nowrap text-left font-display text-[min(15vw,14rem)] font-bold leading-[0.85] tracking-[-0.06em] text-transparent [-webkit-text-stroke:1.5px_rgb(148_163_255/0.35)]"
        style={{
          backgroundImage: "linear-gradient(120deg, rgb(124 92 255 / 0.35), rgb(44 229 255 / 0.18) 55%, rgb(198 255 61 / 0.25))",
          WebkitBackgroundClip: "text",
          backgroundClip: "text",
          maskImage: "linear-gradient(to bottom, #000 40%, transparent 95%)",
          WebkitMaskImage: "linear-gradient(to bottom, #000 40%, transparent 95%)",
        }}
      >
        {c.site.name}
      </p>
      </div>

      {/* O fio fica dentro do container, na largura do conteúdo. */}
      <div className="container-page">
      <div className="grid gap-6 border-t border-border py-8 text-small text-text-2 md:grid-cols-[auto_1fr_auto] md:items-start md:gap-10">
        <p className="font-mono text-label tracking-[0.08em] text-text-3 uppercase">
          <span className="text-lime" aria-hidden="true">
            ●{" "}
          </span>
          <time dateTime={f.updatedIso} className="whitespace-nowrap">
            {f.updated}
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
