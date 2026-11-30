import { content } from "@/content";
import type { Locale } from "@/lib/i18n";
import { Reveal } from "@/components/fx";
import { SmartLink } from "@/components/smart-link";
import { SectionHead } from "./section-head";
import { TimelineTrack } from "./timeline-line";

const DOT = ["bg-violet shadow-glow-violet", "bg-cyan shadow-glow-cyan", "bg-lime shadow-glow-lime", "bg-magenta shadow-glow-magenta"];
const STROKE = ["var(--violet)", "var(--cyan)", "var(--lime)", "var(--magenta)"];
const PERIOD = ["text-violet-text", "text-cyan", "text-lime", "text-magenta"];

/**
 * Trajetória em coluna única: o ano enorme em contorno fica preso à esquerda
 * (sticky) enquanto o conteúdo passa à direita; a linha entre os dois se
 * desenha com a rolagem. Texto sempre alinhado à esquerda.
 */
export function TrajectorySection({ lang }: { lang: Locale }) {
  const c = content[lang];
  const t = c.home.trajectory;
  const anchor = c.sectionAnchors.trajetoria;
  const titleId = `${anchor}-titulo`;

  return (
    <section id={anchor} aria-labelledby={titleId} className="relative overflow-x-clip py-16 md:py-24">
      <div className="container-page">
        <SectionHead heading={t.heading} titleId={titleId} variant="scale" accent="magenta" outline numeral={false} />

        <TimelineTrack className="mt-12 md:mt-16" lineClassName="absolute left-[7px] top-3 bottom-3 w-[2px] md:left-[calc(33.333%+7px)]">
          <ol className="space-y-12 md:space-y-16">
            {t.items.map((item, i) => (
              <li key={item.id} className="relative grid gap-3 pl-9 md:grid-cols-12 md:gap-10 md:pl-0">
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-3 size-4 rounded-full ring-4 ring-bg md:left-[33.333%] ${DOT[i % 4]}`}
                />
                {/* Ano: grande, mono, em contorno; preso enquanto o item passa. */}
                <div className="md:col-span-4">
                  <p
                    className="font-mono text-[clamp(2.75rem,7vw,6.5rem)] font-bold leading-none tracking-[-0.04em] text-transparent tabular md:sticky md:top-[calc(var(--header-h)+2rem)]"
                    style={{ WebkitTextStroke: `1.5px ${STROKE[i % 4]}` }}
                  >
                    <time dateTime={String(item.startYear)}>{item.startYear}</time>
                  </p>
                </div>
                <Reveal variant="up" amount={0.2} duration={0.6} className="min-w-0 md:col-span-8 md:pl-10">
                  <p className={`font-mono text-small font-medium tabular ${PERIOD[i % 4]}`}>{item.period}</p>
                  <h3 className="mt-2 text-h2 font-bold">
                    {item.role}
                    {item.org ? <span className="font-medium text-text-3">, {item.org}</span> : null}
                  </h3>
                  <p className="mt-3 max-w-measure text-body-lg text-text-2">{item.summary}</p>
                  {item.points.length ? (
                    <ul className="mt-4 max-w-measure space-y-2 text-text-2">
                      {item.points.map((p) => (
                        <li key={p} className="flex gap-3">
                          <span aria-hidden="true" className={`mt-[0.75em] h-px w-3 shrink-0 ${DOT[i % 4].split(" ")[0]}`} />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {item.link ? (
                    <p className="mt-4">
                      <SmartLink
                        link={item.link}
                        className="link-underline inline-flex min-h-6 items-center font-mono text-small text-cyan"
                      >
                        {item.link.label} →
                      </SmartLink>
                    </p>
                  ) : null}
                </Reveal>
              </li>
            ))}
          </ol>
        </TimelineTrack>
      </div>
    </section>
  );
}
