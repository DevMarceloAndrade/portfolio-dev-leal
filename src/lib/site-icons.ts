import type { Metadata } from "next";

/**
 * Ícones da aba, declarados à mão (não pela convenção de arquivo do app/): a convenção marca o
 * .ico com sizes="48x48" (o tamanho da 1ª camada), e quem escolhe pelo atributo reduzia o
 * quadro de 48 em vez de usar o de 16 desenhado à mão. Assim o .ico anuncia as três camadas
 * e o SVG (o vetor de chanfro 45°, o mesmo dos PNG e do header) vem como "any". Tudo em
 * public/, gerado por scripts/brand/build-icons.mjs; sem as rotas de convenção icon/apple-icon
 * em src/app (um arquivo só por ícone).
 */
export const siteIcons: Metadata["icons"] = {
  icon: [
    { url: "/favicon.ico", type: "image/x-icon", sizes: "16x16 32x32 48x48" },
    { url: "/icon.svg", type: "image/svg+xml", sizes: "any" },
  ],
  // Declarar `icons` à mão desliga o link automático do apple-icon: vai junto aqui.
  apple: [{ url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" }],
};
