import Link from "next/link";
import { content } from "@/content";
import { getPath, isSingleSegmentPtPath, otherLocale, sectionHref, type Locale, type PageKey } from "@/lib/i18n";
import { ThemeToggle } from "./theme-toggle";

type SiteHeaderProps = {
  lang: Locale;
  /** Página atual, para a troca de idioma levar à página equivalente. */
  page: PageKey | null;
};

export function SiteHeader({ lang, page }: SiteHeaderProps) {
  const c = content[lang];
  const target = otherLocale(lang);
  const alternate = getPath(page ?? "home", target);

  return (
    <header className="rule-bottom">
      <div className="grid-page items-baseline gap-y-2 py-4">
        <Link
          href={getPath("home", lang)}
          aria-label={c.nav.homeAriaLabel}
          className="col-span-6 font-serif text-[1.25rem] leading-none no-underline hover:text-ink lg:col-span-3"
        >
          {c.site.name}
        </Link>

        <nav
          aria-label={c.nav.primaryAriaLabel}
          className="order-last col-full lg:order-none lg:col-span-6 lg:col-start-4"
        >
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {c.nav.items.map((item) => (
              <li key={item.id}>
                <a href={sectionHref(lang, c.sectionAnchors[item.id])} className="nav-link">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="col-span-6 flex items-baseline justify-end gap-4 lg:col-span-3">
          <Link
            href={alternate}
            prefetch={isSingleSegmentPtPath(alternate) ? false : undefined}
            hrefLang={content[target].htmlLang}
            lang={content[target].htmlLang}
            className="header-control"
          >
            {c.nav.language.label}
            <span className="sr-only"> ({c.nav.language.ariaLabel})</span>
          </Link>
          <ThemeToggle labels={c.nav.theme} />
        </div>
      </div>
    </header>
  );
}
