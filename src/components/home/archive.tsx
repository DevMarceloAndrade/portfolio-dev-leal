import type { CSSProperties } from "react";
import { content } from "@/content";
import type { Locale } from "@/lib/i18n";
import { Reveal, RevealItem } from "@/components/fx";
import { SmartLink } from "@/components/smart-link";
import { SectionHead } from "./section-head";
import { Glyph } from "@/components/icons";

export function ArchiveSection({ lang }: { lang: Locale }) {
  const c = content[lang];
  const a = c.home.archive;
  const anchor = c.sectionAnchors.arquivo;
  const titleId = `${anchor}-titulo`;

  return (
    <section id={anchor} aria-labelledby={titleId} className="cv-auto relative py-14 md:py-20" style={{ "--cv-h": "475px", "--cv-h-t": "490px", "--cv-h-m": "735px" } as CSSProperties}>
      <div className="container-page">
        <SectionHead heading={a.heading} titleId={titleId} variant="clip" accent="violet-text" compact />
        <Reveal as="ul" variant="up" stagger={0.1} className="mt-10 border-t border-border">
          {a.items.map((item) => (
            <RevealItem
              as="li"
              key={item.id}
              variant="left"
              className="group grid gap-3 border-b border-border py-6 transition-colors hover:bg-surface/40 md:grid-cols-12 md:items-baseline md:gap-6 md:px-4"
            >
              <p className="font-mono text-small text-text-3 tabular md:col-span-2">{item.period}</p>
              <div className="min-w-0 md:col-span-6">
                <h3 className="font-sans text-body-lg font-semibold tracking-normal text-text">{item.title}</h3>
                <p className="mt-1 text-small text-text-2">{item.line}</p>
              </div>
              {/* Stack como lista: um item por linha na coluna estreita, sem separadores soltos. */}
              <ul className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[0.75rem] leading-relaxed text-text-3 md:col-span-2 md:flex-col">
                {item.stack.map((t) => (
                  <li key={t} className="whitespace-nowrap">
                    {t}
                  </li>
                ))}
              </ul>
              <ul className="md:col-span-2 md:text-right">
                {item.links.map((link) => (
                  <li key={link.href}>
                    <SmartLink link={link} className="btn-link text-small">
                      {link.label}
                      <Glyph dir="out" />
                    </SmartLink>
                  </li>
                ))}
              </ul>
            </RevealItem>
          ))}
        </Reveal>
        <p className="mt-5 text-small text-text-3">{a.note}</p>
      </div>
    </section>
  );
}
