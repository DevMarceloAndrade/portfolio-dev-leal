import { lang } from "next/root-params";
import { NotFoundView } from "@/components/not-found-view";
import { defaultLocale, hasLocale } from "@/lib/i18n";

export default async function NotFound() {
  const current = await lang();
  return <NotFoundView lang={hasLocale(current) ? current : defaultLocale} />;
}
