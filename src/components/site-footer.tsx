import { content } from "@/content";
import type { Locale } from "@/lib/i18n";
import { SmartLink } from "./smart-link";

export function SiteFooter({ lang }: { lang: Locale }) {
  const f = content[lang].footer;

  return (
    <footer className="rule-top">
      <div className="grid-page gap-y-3 py-8 text-meta-lg text-annotation">
        <p className="col-full font-mono lg:col-span-3">
          <time dateTime={f.updatedIso} className="whitespace-nowrap">
            {f.updated}
          </time>
        </p>
        <div className="col-full space-y-2 lg:col-span-7 lg:col-start-4">
          <p>{f.colophon}</p>
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {f.legalLinks.map((link) => (
              <li key={link.href}>
                <SmartLink link={link} />
              </li>
            ))}
            {f.sourceLink ? (
              <li>
                <SmartLink link={f.sourceLink} />
              </li>
            ) : null}
          </ul>
        </div>
        <p className="col-full font-mono lg:col-span-2 lg:text-right">{f.copyright}</p>
      </div>
    </footer>
  );
}
