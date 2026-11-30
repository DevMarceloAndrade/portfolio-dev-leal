import type { LegalPage as LegalData, Locale } from "@/content/types";
import { pagesUi } from "@/content/pages-ui";
import { Reveal } from "./fx";

/** "1. Uso do conteúdo" → ["01", "Uso do conteúdo"]. */
function splitNumber(title: string, i: number): [string, string] {
  const m = /^(\d+)\.\s*(.+)$/.exec(title);
  return m ? [m[1]!.padStart(2, "0"), m[2]!] : [String(i + 1).padStart(2, "0"), title];
}

/** Termos e privacidade: cabeçalho com gradiente, índice fixo e seções em cartões numerados. */
export function LegalPage({ page, lang: langProp }: { page: LegalData; lang?: Locale }) {
  // As rotas chamam só com `page`; o idioma sai do slug ("termos"/"privacidade" são PT).
  const lang: Locale = langProp ?? (page.slug === "termos" || page.slug === "privacidade" ? "pt" : "en");
  const ui = pagesUi[lang].legal;
  const sections = page.sections.map((s, i) => {
    const [num, title] = splitNumber(s.title, i);
    return { ...s, num, label: title, id: `${page.slug}-${num}` };
  });

  return (
    <article aria-labelledby="legal-titulo">
      <header className="relative isolate overflow-hidden border-b border-border pt-12 pb-14 md:pt-20 md:pb-20">
        <div aria-hidden="true" className="grid-bg absolute inset-0 -z-10 opacity-80" />
        <div
          aria-hidden="true"
          className="absolute -top-40 right-[-10%] -z-10 h-[28rem] w-[40rem] max-w-[90vw] rounded-full bg-[radial-gradient(closest-side,rgb(124_92_255/0.4),transparent)] blur-3xl"
        />
        <div className="container-page">
          <p className="font-mono text-label text-text-3">
            <span className="text-lime">~/</span>
            {page.slug}
          </p>
          <h1 id="legal-titulo" className="mt-5 text-display font-bold">
            <span className="gradient-text animate-gradient-pan">{page.title}</span>
          </h1>
          <p className="mt-6 max-w-measure text-body-lg text-text-2">{page.intro}</p>
          <p className="mt-8 inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 px-3.5 py-1.5 font-mono text-label text-text-2">
            <span className="size-1.5 rounded-full bg-lime shadow-glow-lime" aria-hidden="true" />
            <span className="sr-only">{ui.updated}: </span>
            <time dateTime={page.updatedIso}>{page.updated}</time>
          </p>
        </div>
      </header>

      <div className="container-page grid gap-x-16 overflow-x-clip py-14 md:py-20 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label={ui.contents} className="hidden lg:block">
          <div className="sticky top-[calc(var(--header-h)+2rem)]">
            <p className="label-mono">{ui.contents}</p>
            <ol className="mt-4 space-y-1 border-l border-border-strong">
              {sections.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="-ml-px flex gap-3 border-l border-transparent py-1 pl-4 text-small text-text-3 transition-colors hover:border-cyan hover:text-text"
                  >
                    <span className="font-mono text-label tabular pt-[0.2em] text-violet-text">{s.num}</span>
                    {s.label}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <div className="min-w-0 max-w-[52rem] space-y-4">
          {sections.map((s, i) => (
            <Reveal key={s.id} variant={i % 2 ? "right" : "left"} amount={0.15}>
              <section
                id={s.id}
                aria-labelledby={`${s.id}-t`}
                className="group scroll-mt-[calc(var(--header-h)+1.5rem)] rounded-card border border-border bg-surface/50 p-6 transition-[border-color,background-color] duration-300 hover:border-border-strong hover:bg-surface/80 md:p-8"
              >
                <h2 id={`${s.id}-t`} className="flex items-baseline gap-4 text-h3">
                  <span className="font-mono text-small text-cyan tabular transition-colors group-hover:text-lime">{s.num}</span>
                  <span>{s.label}</span>
                </h2>
                <div className="mt-4 space-y-3 text-text-2 md:pl-[2.6rem]">
                  {s.paragraphs.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                  {s.list ? (
                    <ul className="space-y-1.5">
                      {s.list.map((item) => (
                        <li key={item} className="grid grid-cols-[1.25rem_minmax(0,1fr)]">
                          <span aria-hidden="true" className="font-mono text-cyan">
                            ▸
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </section>
            </Reveal>
          ))}
        </div>
      </div>
    </article>
  );
}
