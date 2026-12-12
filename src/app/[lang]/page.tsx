import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { About, ArchiveList, Contact, Method, QueryBlock, Stack, Trajectory, WorkIndex } from "@/components/home";
import { Hero } from "@/components/hero/hero";
import { PageShell } from "@/components/page-shell";
import { content } from "@/content";
import { hasLocale, pageMetadata } from "@/lib/i18n";
import { homeJsonLd, JsonLd } from "@/lib/json-ld";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return pageMetadata("home", lang, content[lang].meta.home, { absoluteTitle: true });
}

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  return (
    <PageShell lang={lang} page="home">
      <Hero lang={lang} dict={content[lang]} />
      <About lang={lang} />
      <WorkIndex lang={lang} />
      <QueryBlock lang={lang} />
      <Method lang={lang} />
      <Trajectory lang={lang} />
      <Stack lang={lang} />
      <ArchiveList lang={lang} />
      <Contact lang={lang} />
      <JsonLd data={homeJsonLd(lang)} />
    </PageShell>
  );
}
