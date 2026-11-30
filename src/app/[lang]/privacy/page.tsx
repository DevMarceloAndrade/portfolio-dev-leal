import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalPage } from "@/components/legal-page";
import { PageShell } from "@/components/page-shell";
import { content } from "@/content";
import { pageMetadata } from "@/lib/i18n";

// Segmento "privacy" existe só no idioma "en".
const LANG = "en" as const;

export async function generateMetadata({ params }: PageProps<"/[lang]/privacy">): Promise<Metadata> {
  const { lang } = await params;
  if (lang !== LANG) return {};
  return pageMetadata("privacy", LANG, content[LANG].legal.privacy.meta, { ogImage: true });
}

export default async function Page({ params }: PageProps<"/[lang]/privacy">) {
  const { lang } = await params;
  if (lang !== LANG) notFound();
  return (
    <PageShell lang={LANG} page="privacy">
      <LegalPage lang={LANG} page={content[LANG].legal.privacy} />
    </PageShell>
  );
}
