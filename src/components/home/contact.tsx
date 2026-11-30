import { content } from "@/content";
import { homeUi } from "@/content/home-ui";
import { getPath, type Locale } from "@/lib/i18n";
import { Magnetic, Reveal } from "@/components/fx";
import { SmartLink } from "@/components/smart-link";
import { ContactForm } from "@/components/contact-form";
import { SectionHead } from "./section-head";

export function ContactSection({ lang }: { lang: Locale }) {
  const c = content[lang];
  const ct = c.home.contact;
  const ui = homeUi[lang].contact;
  const anchor = c.sectionAnchors.contato;
  const titleId = `${anchor}-titulo`;

  return (
    <section id={anchor} aria-labelledby={titleId} className="relative overflow-x-clip pb-16 pt-14 md:pb-24 md:pt-20">
      {/* Glow inteiro dentro da seção, esmaecendo em todas as direções: sem corte reto no fim. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[44rem] opacity-30"
        style={{
          background:
            "radial-gradient(50% 55% at 50% 70%, var(--violet), transparent 70%), radial-gradient(35% 40% at 62% 60%, var(--cyan), transparent 70%)",
          maskImage: "radial-gradient(60% 60% at 50% 60%, #000 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(60% 60% at 50% 60%, #000 30%, transparent 75%)",
          filter: "blur(40px)",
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
                    <SmartLink
                      link={link}
                      className="group inline-flex items-center gap-2 rounded-full border border-border-strong bg-bg/60 px-5 py-2.5 font-medium text-text transition-[box-shadow,border-color] duration-200 hover:border-cyan hover:glow-cyan"
                    >
                      {link.label}
                      <span aria-hidden="true" className="text-cyan transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                        ↗
                      </span>
                    </SmartLink>
                  </Magnetic>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal variant="right" delay={0.1} className="min-w-0 lg:col-span-7">
          <div className="rounded-panel gradient-border animate-gradient-pan shadow-[0_40px_100px_-40px_rgb(44_229_255/0.5)]">
            <div className="overflow-hidden rounded-[calc(1.5rem-1px)] bg-bg-2/95">
              <div className="flex items-center gap-2 border-b border-border px-4 py-3 font-mono text-[0.78rem] text-text-3">
                <span className="size-2.5 rounded-full bg-magenta/80" aria-hidden="true" />
                <span className="size-2.5 rounded-full bg-cyan/70" aria-hidden="true" />
                <span className="size-2.5 rounded-full bg-lime/80" aria-hidden="true" />
                <span className="ml-2 truncate">{ui.consoleTitle}</span>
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
