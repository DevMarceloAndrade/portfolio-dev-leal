import { content } from "@/content";
import { heroStrings } from "@/content/hero";
import { homeUi } from "@/content/home-ui";
import { getPath, sectionHref, type Locale } from "@/lib/i18n";
import { Glyph } from "@/components/icons";
import { Reveal, RevealItem } from "@/components/fx";
import { AboutPortrait } from "./about-portrait";
import { RunCommandButton } from "./run-command-button";
import { SectionHead, splitLabel } from "./section-head";
import styles from "./about.module.css";

/**
 * § 1 Quem sou, logo depois do hero: "da planta ao real". À esquerda, a folha 01 da prancha
 * (o retrato entra como planta técnica e uma linha de varredura revela a foto; depois a lente e
 * os botões mostram a planta por baixo). À direita, a ficha curta para quem recruta: título
 * (trajetória: estudo → cargo, o que o hero não diz), uma frase (rotina e base) e três linhas
 * curtas com link para o detalhe (sem repetir os números do hero), mais a stack do hero e três
 * saídas (estudos, whoami, contato). Tudo tirado do que o site já diz.
 *
 * Abaixo de 1024 a ordem é título → frase → folha → ficha: cargo, empregador e rotina vêm antes
 * do retrato, que ocupa quase uma tela no celular.
 *
 * Componente do servidor; só o retrato (about-portrait.tsx) vai ao cliente.
 */
export function AboutSection({ lang }: { lang: Locale }) {
  const c = content[lang];
  const a = c.home.about;
  const ui = homeUi[lang].about;
  const anchor = c.sectionAnchors.sobre;
  const titleId = `${anchor}-titulo`;
  const stack = heroStrings[lang].stack;

  return (
    // a região leva o nome curto do menu e da paleta ("Quem sou"), não o título longo
    <section id={anchor} aria-label={splitLabel(a.heading.label).name} className={styles.section}>
      {/* a folha da planta continua do hero: grade iso 2:1 bem baixa atrás do retrato */}
      <div className={styles.paper} aria-hidden="true" />
      <div className={`container-page ${styles.grid}`}>
        <div className={styles.head}>
          <SectionHead heading={a.heading} titleId={titleId} variant="up" compact highlight={a.heading.highlight} />
        </div>

        <div className={styles.sheetCol}>
          <AboutPortrait strings={ui} alt={a.photoAlt} planNote={a.planNote} />
        </div>

        <Reveal variant="up" delay={0.08} className={styles.leadCell}>
          <p className={styles.lead}>{a.lead}</p>
        </Reveal>

        <div className={styles.body}>
          {/* A ficha: rótulo em mono à esquerda, uma ou duas frases à direita, fios de 1 px. */}
          <Reveal as="dl" variant="up" stagger={0.05} amount={0.15} className={styles.facts}>
            {a.facts.map((f) => (
              <RevealItem key={f.id} variant="up" className={styles.fact}>
                <dt className={styles.factLabel}>{f.label}</dt>
                <dd className={styles.factText}>
                  {f.text}
                  {f.link ? (
                    <>
                      {" "}
                      <a
                        className={styles.factLink}
                        href={f.link.case ? getPath(f.link.case, lang) : sectionHref(lang, c.sectionAnchors[f.link.section ?? "trabalho"])}
                      >
                        {f.link.label}
                        <Glyph dir="right" />
                      </a>
                    </>
                  ) : null}
                </dd>
              </RevealItem>
            ))}
          </Reveal>

          {/* cada item leva o separador colado (sem quebra entre os dois): a linha nunca
              começa com "·" */}
          <p className={styles.stack}>
            <span className={styles.stackLabel}>{ui.stackLabel}:</span>{" "}
            {stack.map((t, i) => (
              <span key={t}>
                <span className={styles.stackItem}>
                  {t}
                  {i < stack.length - 1 ? (
                    <>
                      <span className="sr-only">,</span>
                      <span aria-hidden="true" className={styles.stackSep}>
                        {" ·"}
                      </span>
                    </>
                  ) : null}
                </span>{" "}
              </span>
            ))}
          </p>

          <div className={styles.actions}>
            <a href={sectionHref(lang, c.sectionAnchors.trabalho)} className="btn btn-secondary">
              {ui.actions.work}
              <Glyph dir="down" />
            </a>
            <RunCommandButton cmd="whoami" label={ui.actions.terminal} className="btn btn-terminal" />
            <a href={sectionHref(lang, c.sectionAnchors.contato)} className="btn-link" data-contact="">
              {ui.actions.contact}
              <Glyph dir="right" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
