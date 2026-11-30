import Link from "next/link";
import { content } from "@/content";
import { getPath, type Locale } from "@/lib/i18n";
import { PageShell } from "./page-shell";

/** Corpo da página 404, igual no not-found do segmento e no global-not-found. */
export function NotFoundView({ lang }: { lang: Locale }) {
  const c = content[lang];

  return (
    <PageShell lang={lang} page={null}>
      <div className="grid-page gap-y-6 py-section">
        <p className="col-margin label-meta pt-2">404</p>
        <div className="col-text">
          <h1 className="text-h1">{c.notFound.title}</h1>
          <p className="mt-6 text-body-lg">{c.notFound.body}</p>
          <p className="mt-8">
            <Link href={getPath("home", lang)}>{c.notFound.backLabel}</Link>
          </p>
          <ol className="mt-10 rule-top pt-4">
            {c.caseOrder.map((id, i) => (
              <li key={id} className="flex gap-4 py-1">
                <span className="font-mono text-meta-lg tabular text-annotation">{String(i + 1).padStart(2, "0")}</span>
                <Link href={getPath(id, lang)}>{c.cases[id].header.title}</Link>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </PageShell>
  );
}
