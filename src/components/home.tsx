import type { Locale } from "@/lib/i18n";
import { AboutSection } from "./home/about";
import { ArchiveSection } from "./home/archive";
import { ContactSection } from "./home/contact";
import { SectionDivider } from "./home/divider";
import { MethodSection } from "./home/method";
import { QuerySection } from "./home/query-section";
import { StackSection } from "./home/stack";
import { TrajectorySection } from "./home/trajectory";
import { WorkSection } from "./home/work";

/*
 * Seções da home abaixo do hero (redesign v2, "grafo vivo + terminal").
 * Cada seção vive em src/components/home/* e usa os primitivos de
 * src/components/fx. Os nomes exportados aqui são os que a página usa.
 */

type Props = { lang: Locale };

export function About({ lang }: Props) {
  return <AboutSection lang={lang} />;
}

export function WorkIndex({ lang }: Props) {
  return <WorkSection lang={lang} />;
}

export function QueryBlock({ lang }: Props) {
  return <QuerySection lang={lang} />;
}

export function Method({ lang }: Props) {
  return <MethodSection lang={lang} />;
}

export function Trajectory({ lang }: Props) {
  return <TrajectorySection lang={lang} />;
}

export function Stack({ lang }: Props) {
  return <StackSection lang={lang} />;
}

export function ArchiveList({ lang }: Props) {
  return <ArchiveSection lang={lang} />;
}

export function Contact({ lang }: Props) {
  return <ContactSection lang={lang} />;
}

/** Todas as seções, na ordem. */
export function HomeSections({ lang }: Props) {
  return (
    <>
      <AboutSection lang={lang} />
      <WorkSection lang={lang} />
      <SectionDivider />
      <QuerySection lang={lang} />
      <MethodSection lang={lang} />
      <TrajectorySection lang={lang} />
      <StackSection lang={lang} />
      <ArchiveSection lang={lang} />
      <SectionDivider flip />
      <ContactSection lang={lang} />
    </>
  );
}
