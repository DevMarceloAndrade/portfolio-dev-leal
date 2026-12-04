import type { CSSProperties } from "react";
import { content } from "@/content";
import { homeUi } from "@/content/home-ui";
import type { Locale } from "@/lib/i18n";
import { Reveal, RevealItem } from "@/components/fx";
import { SectionHead } from "./section-head";
import styles from "./stack.module.css";

/** Tecnologias entre crases nos textos, sem repetição. */
function terms(bodies: string[]) {
  const out: string[] = [];
  for (const b of bodies) {
    b.split("`").forEach((part, i) => {
      if (i % 2 === 1 && !out.includes(part)) out.push(part);
    });
  }
  return out;
}

/** Texto corrido numa cor só: as crases do conteúdo só marcam os termos da linha mono. */
function StackText({ text }: { text: string }) {
  return <>{text.replaceAll("`", "")}</>;
}

export function StackSection({ lang }: { lang: Locale }) {
  const c = content[lang];
  const s = c.home.stack;
  const ui = homeUi[lang];
  const anchor = c.sectionAnchors.stack;
  const titleId = `${anchor}-titulo`;

  return (
    <section id={anchor} aria-labelledby={titleId} className="cv-auto relative overflow-hidden bg-bg-2 py-16 md:py-24" style={{ "--cv-h": "1115px", "--cv-h-t": "1460px", "--cv-h-m": "1450px" } as CSSProperties}>
      {/* Emenda com a seção anterior (fundo mais escuro): degradê, sem corte reto. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-bg to-transparent" />
      <div className="container-page relative">
        <SectionHead heading={s.heading} titleId={titleId} accent="cyan" compact numeral={false} />
      </div>

      <div className="container-page mt-8">
        {/* Lista de definição, não grade de cartões: o grupo à esquerda, as tecnologias e o
            contexto à direita, separados por fios de 1px. Sem caixa e sem número no canto.
            Sem a faixa inclinada com ✦ (r1, lente autoral: clichê de landing que só repetia
            os termos) e sem chips com borda: no desktop os termos vêm realçados no próprio
            texto; no celular, onde o texto fica recolhido, uma linha mono sem moldura. */}
        <p className="font-mono text-small text-text-3" aria-hidden="true">
          <span className="text-lime">$</span> cat stack.lock
        </p>
        <Reveal as="ul" variant="up" stagger={0.06} amount={0.1} className="mt-3 grid border-t border-border lg:grid-cols-2 lg:gap-x-12">
          {s.groups.map((g) => {
            const chips = terms([g.body]);
            return (
              <RevealItem as="li" key={g.id} variant="up" className={`${styles.row} min-w-0 border-b border-border`}>
                <div className="grid gap-x-8 gap-y-4 py-6 sm:grid-cols-[9.5rem_minmax(0,1fr)] md:py-8 lg:grid-cols-1 xl:grid-cols-[9.5rem_minmax(0,1fr)]">
                  <h3 className={`${styles.term} text-h3 font-bold text-text`}>{g.title}</h3>
                  <div className="flex min-w-0 flex-col">
                    <ul className={styles.terms}>
                      {chips.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                    <p className="hidden text-text-2 md:block">
                      <StackText text={g.body} />
                    </p>
                    <details className={`${styles.details} mt-3 md:hidden`}>
                      <summary className="inline-flex min-h-9 cursor-pointer items-center gap-2 font-mono text-small text-text-2">
                        <span aria-hidden="true" className={styles.chev}>
                          ›
                        </span>
                        {ui.stack.context}
                      </summary>
                      <p className="mt-2 text-text-2">
                        <StackText text={g.body} />
                      </p>
                    </details>
                  </div>
                </div>
              </RevealItem>
            );
          })}
        </Reveal>
        <p className="mt-6 text-small text-text-3">{s.note}</p>
      </div>
    </section>
  );
}
