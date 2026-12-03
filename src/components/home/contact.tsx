import type { CSSProperties } from "react";
import { content } from "@/content";
import { homeUi } from "@/content/home-ui";
import { getPath, type Locale } from "@/lib/i18n";
import { Magnetic, PanBorder, Reveal } from "@/components/fx";
import { SmartLink } from "@/components/smart-link";
import { ContactForm } from "@/components/contact-form";
import { SectionHead } from "./section-head";
import { Glyph } from "@/components/icons";

export function ContactSection({ lang }: { lang: Locale }) {
  const c = content[lang];
  const ct = c.home.contact;
  const ui = homeUi[lang].contact;
  const anchor = c.sectionAnchors.contato;
  const titleId = `${anchor}-titulo`;

  return (
    <section id={anchor} aria-labelledby={titleId} className="cv-auto relative overflow-x-clip pb-16 pt-14 md:pb-24 md:pt-20" style={{ "--cv-h": "528px", "--cv-h-t": "868px", "--cv-h-m": "1055px" } as CSSProperties}>
      {/* Glow inteiro dentro da seção, esmaecendo em todas as direções: sem corte reto no fim. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[44rem] opacity-30"
        style={{
          background:
            "radial-gradient(56% 62% at 50% 70%, var(--violet), rgb(124 92 255 / 0.4) 45%, transparent 80%), radial-gradient(40% 46% at 62% 60%, var(--cyan), rgb(44 229 255 / 0.4) 45%, transparent 80%)",
          // Sem filter: blur(40px) (refeito pela GPU a cada quadro com a seção na tela): as
          // paradas intermediárias e a máscara já esmaecem as bordas.
          maskImage: "radial-gradient(60% 60% at 50% 60%, #000 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(60% 60% at 50% 60%, #000 30%, transparent 75%)",
        }}
      />
      <div className="container-page relative grid gap-12 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <SectionHead heading={ct.heading} titleId={titleId} variant="skew" accent="lime" numeral={false} />
          <Reveal variant="up" delay={0.08} duration={0.5}>
            <p className="mt-6 max-w-measure text-body-lg text-text-2">{ct.lead}</p>
          </Reveal>
          <Reveal variant="up" delay={0.25} className="mt-10">
            <p className="label-mono">{ui.directTitle}</p>
            <ul className="mt-4 flex flex-wrap gap-3">
              {ct.directLinks.map((link) => (
                <li key={link.href}>
                  <Magnetic>
                    <SmartLink link={link} className="btn btn-secondary">
                      {link.label}
                      <Glyph dir="out" />
                    </SmartLink>
                  </Magnetic>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal variant="right" delay={0.1} className="min-w-0 lg:col-span-7">
          <div className="relative rounded-panel gradient-border shadow-[0_40px_100px_-40px_rgb(44_229_255/0.5)]">
            <PanBorder />
            <div className="overflow-hidden rounded-[calc(1.5rem-1px)] bg-bg-2/95">
              <div className="flex items-center gap-2 border-b border-border px-4 py-3 font-mono text-[0.78rem] text-text-3">
                <span className="text-lime" aria-hidden="true">
                  {">_"}
                </span>
                <span className="truncate">{ui.consoleTitle}</span>
              </div>
              <div className="p-5 sm:p-8">
                <ContactForm strings={ct} privacyHref={getPath("privacy", lang)} />
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
