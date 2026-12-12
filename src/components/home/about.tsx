import { content } from "@/content";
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
 * os botões mostram a planta por baixo). À direita, quem ele é, não o que faz (isso é o hero):
 * no título, o caminho (da tela à API, depois o time); na frase, as fases do estudo, em ordem;
 * na ficha, como trabalha (resume, com outras palavras, a regra da etapa Plano do Método e linka
 * para ela) e como pensa (o princípio de medir, com link para os estudos de caso, onde cada
 * número diz como foi medido; o hero não entra nessa frase). Nada de frase, número ou lista do
 * hero aqui, nem frases inteiras do Método ou da Trajetória. Saídas: trajetória completa (botão), whoami e
 * contato (links de texto: o hero já tem o botão do terminal, aqui ele não disputa com o dele).
 *
 * A partir de 1024 a coluna de texto ocupa a altura da folha e as saídas vão para o pé dela: as
 * duas colunas fecham juntas qualquer que seja o tamanho do texto (PT ou EN).
 * De 640 a 1023 a ordem é título → frase → folha → ficha; abaixo de 640 a folha sobe para logo
 * depois do título, para o retrato entrar na primeira tela do celular.
 *
 * Componente do servidor; só o retrato (about-portrait.tsx) vai ao cliente.
 */
export function AboutSection({ lang }: { lang: Locale }) {
  const c = content[lang];
  const a = c.home.about;
  const ui = homeUi[lang].about;
  const anchor = c.sectionAnchors.sobre;
  const titleId = `${anchor}-titulo`;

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

          <div className={styles.actions}>
            <a href={sectionHref(lang, c.sectionAnchors.trajetoria)} className="btn btn-secondary">
              {ui.actions.trajectory}
              <Glyph dir="down" />
            </a>
            <RunCommandButton cmd="whoami" label={ui.actions.terminal} className={`btn-link ${styles.termLink}`} />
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
