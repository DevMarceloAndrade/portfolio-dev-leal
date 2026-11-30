import Link from "next/link";
import { content } from "@/content";
import { getPath, type Locale } from "@/lib/i18n";
import { Magnetic } from "./fx";
import { NotFoundTerminal } from "./not-found-terminal";
import { PageShell } from "./page-shell";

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
        <div aria-hidden="true" className="absolute inset-x-[-20%] bottom-0 -z-10 h-[50%] overflow-hidden">
          <div className="grid-floor absolute inset-0" />
        </div>
        <div
          aria-hidden="true"
          className="absolute top-[-10rem] left-1/2 -z-10 h-[30rem] w-[50rem] max-w-[120vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_61_154/0.28),rgb(124_92_255/0.18)_55%,transparent)] blur-3xl"
        />

        <div className="container-page grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
          <div>
            <p
              aria-hidden="true"
              className="font-display text-[clamp(6rem,3rem+16vw,12rem)] leading-[0.8] font-bold tracking-[-0.06em]"
            >
              <span className="gradient-text animate-gradient-pan">404</span>
            </p>
            <p className="mt-8 inline-flex items-center gap-2 font-mono text-label tracking-[0.08em] text-magenta uppercase">
              <span className="size-2 rounded-full bg-magenta shadow-glow-magenta animate-pulse-glow" aria-hidden="true" />
              exit 127
            </p>
            <h1 className="mt-3 text-h1">{c.notFound.title}</h1>
            <p className="mt-5 max-w-measure text-body-lg text-text-2">{c.notFound.body}</p>
            <div className="mt-9">
              <Magnetic>
                <Link
                  href={getPath("home", lang)}
                  className="group inline-flex items-center gap-3 rounded-full gradient-bg px-6 py-3 font-display font-semibold text-bg transition-shadow duration-300 hover:shadow-glow-cyan"
                >
                  <span aria-hidden="true" className="transition-transform duration-200 group-hover:-translate-x-1">
                    ←
                  </span>
                  {c.notFound.backLabel}
                </Link>
              </Magnetic>
            </div>
          </div>

          <NotFoundTerminal lang={lang} cases={cases} homeHref={getPath("home", lang)} />
        </div>
      </section>
    </PageShell>
  );
}
