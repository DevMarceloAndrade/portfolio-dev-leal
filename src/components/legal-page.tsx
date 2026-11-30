import type { LegalPage as LegalData } from "@/content/types";

/** Termos e privacidade: data na margem, seções numeradas na coluna de texto. */
export function LegalPage({ page }: { page: LegalData }) {
  return (
    <article aria-labelledby="legal-titulo" className="case-header">
      <div className="grid-page gap-y-8">
        <p className="col-margin font-mono text-meta-lg text-annotation lg:pt-4">
          <time dateTime={page.updatedIso}>{page.updated}</time>
        </p>
        <div className="col-text">
          <h1 id="legal-titulo" className="text-h1">
            {page.title}
          </h1>
          <p className="mt-6 text-body-lg">{page.intro}</p>

          <div className="mt-12 space-y-10">
            {page.sections.map((s) => (
              <section key={s.title} aria-label={s.title} className="rule-top pt-6">
                <h2 className="text-h3">{s.title}</h2>
                <div className="mt-3 space-y-3">
                  {s.paragraphs.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
                {s.list ? (
                  <ul className="mt-3 list-dash space-y-1">
                    {s.list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
