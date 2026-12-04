import type { Locale } from "./types";

/**
 * Textos das telas de erro (src/app/[lang]/error.tsx e src/app/global-error.tsx).
 * Arquivo pequeno de propósito: as telas são client components e não podem levar o
 * dicionário inteiro (@/content) para o bundle.
 */
export type ErrorStrings = {
  title: string;
  docTitle: string;
  body: string;
  status: string;
  retry: string;
  home: string;
  homeHref: string;
  digest: string;
};

export const errorStrings: Record<Locale, ErrorStrings> = {
  pt: {
    title: "Algo quebrou nesta página",
    docTitle: "Erro · Marcelo Leal",
    body: "O erro foi meu, não seu. Tente de novo; se continuar, a página inicial e os estudos de caso seguem no ar.",
    status: "processo encerrado com erro",
    retry: "Tentar de novo",
    home: "Voltar ao início",
    homeHref: "/",
    digest: "código",
  },
  en: {
    title: "Something broke on this page",
    docTitle: "Error · Marcelo Leal",
    body: "The fault is mine, not yours. Try again; if it keeps failing, the home page and the case studies are still up.",
    status: "process exited with an error",
    retry: "Try again",
    home: "Back to home",
    homeHref: "/en",
    digest: "code",
  },
};
