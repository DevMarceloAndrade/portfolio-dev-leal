import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalPage } from "@/components/legal-page";
import { PageShell } from "@/components/page-shell";
import { content } from "@/content";
import { pageMetadata } from "@/lib/i18n";

// Segmento "privacidade" existe só no idioma "pt".
const LANG = "pt" as const;

export async function generateMetadata({ params }: PageProps<"/[lang]/privacidade">): Promise<Metadata> {
  const { lang } = await params;
  if (lang !== LANG) return {};
  return pageMetadata("privacy", LANG, content[LANG].legal.privacy.meta, { ogImage: true });
}

export default async function Page({ params }: PageProps<"/[lang]/privacidade">) {
  const { lang } = await params;
  if (lang !== LANG) notFound();
  return (
    <PageShell lang={LANG} page="privacy">
      <LegalPage lang={LANG} page={content[LANG].legal.privacy} />
    </PageShell>
  );
}
