import { content } from "@/content";
import { getPath, type Locale } from "@/lib/i18n";
import { Magnetic } from "./fx";
import { IntentLink } from "./intent-link";
import { NotFoundTerminal } from "./not-found-terminal";
import { PageShell } from "./page-shell";
import { Glyph } from "@/components/icons";

/** Corpo da página 404, igual no not-found do segmento e no global-not-found. */
export function NotFoundView({ lang }: { lang: Locale }) {
  const c = content[lang];
  const cases = c.caseOrder.map((id) => ({
    slug: c.cases[id].slug,
    title: c.cases[id].header.title,
    href: getPath(id, lang),
  }));

  return (
    <PageShell lang={lang} page={null}>
      <section className="relative isolate overflow-hidden">
        <div className="container-page grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
          <div>
            <p
              aria-hidden="true"
              className="font-display text-[clamp(6rem,3rem+16vw,12rem)] leading-[0.8] font-bold tracking-[-0.06em]"
            >
              <span className="text-text">404</span>
            </p>
            <p className="mt-8 inline-flex items-center gap-2 font-mono text-label tracking-[0.05em] text-magenta uppercase">
              <span className="size-1.5 rounded-xs bg-magenta" aria-hidden="true" />
              exit 127
            </p>
            <h1 className="mt-3 text-h1">{c.notFound.title}</h1>
            <p className="mt-5 max-w-measure text-body-lg text-text-2">{c.notFound.body}</p>
            <div className="mt-9">
              <Magnetic>
                {/* Prefetch só com intenção: o da viewport pré-carregava o CSS do hero e o
                    console da 404 avisava "preloaded but not used". */}
                <IntentLink href={getPath("home", lang)} className="btn btn-primary btn-lg">
                  <Glyph dir="left" start />
                  {c.notFound.backLabel}
                </IntentLink>
              </Magnetic>
            </div>
          </div>

          <NotFoundTerminal lang={lang} cases={cases} homeHref={getPath("home", lang)} />
        </div>
      </section>
    </PageShell>
  );
}
