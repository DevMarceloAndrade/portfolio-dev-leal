import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudy } from "@/components/case-study";
import { PageShell } from "@/components/page-shell";
import { content } from "@/content";
import { pageMetadata, workIdFromSlug, workIds, workSlug } from "@/lib/i18n";
import { caseJsonLd, JsonLd } from "@/lib/json-ld";

// Segmento "trabalho" existe só no idioma "pt"; qualquer outro slug ou idioma é 404.
const LANG = "pt" as const;

export const dynamicParams = false;

// Um array vazio para o outro idioma faz o Next descartar todos os caminhos
// (verificado no build 16.4.6). Por isso os slugs saem para os dois idiomas e a
// página responde 404 quando o idioma não é o deste segmento.
export function generateStaticParams() {
  return workIds.map((id) => ({ slug: workSlug(id, LANG) }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/trabalho/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const id = lang === LANG ? workIdFromSlug(slug, LANG) : undefined;
  if (!id) return {};
  return pageMetadata(id, LANG, content[LANG].cases[id].meta);
}

export default async function WorkPage({ params }: PageProps<"/[lang]/trabalho/[slug]">) {
  const { lang, slug } = await params;
  const id = lang === LANG ? workIdFromSlug(slug, LANG) : undefined;
  if (!id) notFound();
  return (
    <PageShell lang={LANG} page={id}>
      <CaseStudy lang={LANG} id={id} />
      <JsonLd data={caseJsonLd(LANG, id)} />
    </PageShell>
  );
}
