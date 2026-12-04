import { lang } from "next/root-params";
import { NotFoundView } from "@/components/not-found-view";
import { defaultLocale, hasLocale } from "@/lib/i18n";
// Os mesmos CSS que o layout de [lang] importa (estudos e divisores da home): no 404 do
// segmento o Next só os pré-carregava (rel=preload) sem aplicar, e o console avisava
// "preloaded but not used". Importados aqui, entram como stylesheet da própria página.
import "@/components/diagram.module.css";
import "@/components/figure-zoom.module.css";
import "@/components/home/divider.module.css";
import "@/components/home/method.module.css";

export default async function NotFound() {
  const current = await lang();
  return <NotFoundView lang={hasLocale(current) ? current : defaultLocale} />;
}
