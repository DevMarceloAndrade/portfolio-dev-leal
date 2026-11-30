import type { Locale } from "./types";

/**
 * Capturas usadas nos estudos de caso, por chave de figura.
 *
 * Origem: o manifesto das capturas (dimensões, alt e legenda por idioma). Só
 * entram aqui imagens conferidas uma a uma: dados de fixture ou demonstração,
 * sem nome de empresa cliente, CNPJ, CPF, e-mail ou telefone. Uma chave de
 * figura sem entrada aqui não é renderizada.
 */

export type FigureDisplay = "wide" | "natural" | "compact" | "phone" | "small";

export interface FigureImage {
  /** Caminho público em /public. */
  src: string;
  width: number;
  height: number;
  /**
   * Largura de exibição: "wide" ocupa a coluna larga; "natural" também, mas
   * nunca passa da largura real da captura (texto de interface nítido, 1:1);
   * os demais têm teto e se alinham lado a lado.
   */
  display: FigureDisplay;
  /** Quadro parado para quem pede movimento reduzido (imagens animadas). */
  poster?: string;
  animated?: boolean;
  alt: Record<Locale, string>;
  caption: Record<Locale, string>;
}

export const figureImages: Record<string, FigureImage> = {
  "foco-portal-notas": {
    src: "/work/foco/foco-portal-notas.webp",
    width: 1160,
    height: 644,
    display: "natural",
    alt: {
      pt: "Portal do cliente, lista de notas: busca, filtros por status e modalidade e duas notas simuladas com valor e status (aguardando confirmação e autorizada).",
      en: "Client portal invoice list: search, status and type filters, and two simulated invoices with amount and status (awaiting confirmation, authorized).",
    },
    caption: {
      pt: "Portal do cliente, lista de notas, recortada do resto da tela. Dados de fixture: cada nota simulada traz “sem validade fiscal”, porque simulação e emissão real são modalidades distintas no produto.",
      en: "Client portal, invoice list, cropped from the rest of the screen. Fixture data: every simulated invoice reads “sem validade fiscal” (no tax validity), because simulation and real submission are separate modes in the product.",
    },
  },
  "foco-painel-nfse": {
    src: "/work/foco/foco-painel-nfse.webp",
    width: 528,
    height: 666,
    display: "compact",
    alt: {
      pt: "Painel da equipe, diálogo “Nova emissão assistida” no passo 1 de 3: estabelecimento fiscal, perfil fiscal vigente, serviço aprovado e tomador ativo antes de criar o rascunho da NFS-e.",
      en: "Staff panel, “Nova emissão assistida” dialog at step 1 of 3: fiscal establishment, current tax profile, approved service and active customer before the NFS-e draft is created.",
    },
    caption: {
      pt: "Painel da equipe: emissão de NFS-e guiada em três etapas. Recorte do diálogo, com os campos vazios.",
      en: "Staff panel: guided NFS-e issuing in three steps. Cropped to the dialog, with empty fields.",
    },
  },
  "foco-app-equipe": {
    src: "/work/foco/foco-app-equipe.webp",
    width: 540,
    height: 1200,
    display: "phone",
    alt: {
      pt: "App da equipe (Android), Visão fiscal: cronômetro, minhas tarefas, fila de emissão vazia, vencimentos dos próximos 60 dias e o botão flutuante do assistente.",
      en: "Staff app (Android), Visão fiscal: time tracker, my tasks, an empty issuing queue, items due in the next 60 days and the assistant floating button.",
    },
    caption: {
      pt: "App da equipe (Android): a visão fiscal do dia. Usuária de demonstração.",
      en: "Staff app (Android): the fiscal view for the day. Demo user.",
    },
  },
  "foco-desktop-imprimir": {
    src: "/work/foco/foco-desktop-imprimir.webp",
    width: 880,
    height: 640,
    display: "natural",
    alt: {
      pt: "Janela “Imprimir” do app desktop com a prévia de um DANFSe de teste (“sem valor fiscal”), escolha de impressora, cópias, páginas e cor.",
      en: "Desktop app “Imprimir” dialog with a preview of a test DANFSe (“sem valor fiscal”, no fiscal value), printer, copies, pages and color options.",
    },
    caption: {
      pt: "App desktop: impressão própria com prévia do documento de teste, recortada no diálogo. O nome e o CNPJ do tomador de teste foram apagados desta captura.",
      en: "Desktop app: custom print dialog with a preview of the test document, cropped to the dialog. The test customer's name and tax ID were blanked out of this capture.",
    },
  },
  "foco-desktop-abertura": {
    src: "/work/foco/foco-desktop-abertura.webp",
    width: 240,
    height: 282,
    display: "small",
    animated: true,
    poster: "/work/foco/foco-desktop-abertura-poster.webp",
    alt: {
      pt: "Animação da tela de abertura do Foco Painel no desktop: o símbolo se desenha em laço enquanto a atualização baixa e instala.",
      en: "Animated splash screen of the Foco Painel desktop app: the logo draws itself in a loop while the update downloads and installs.",
    },
    caption: {
      pt: "App desktop: abertura com atualização, em laço de ≈8,9 s. Com movimento reduzido, aparece um quadro parado.",
      en: "Desktop app: splash screen with update, an ≈8.9 s loop. With reduced motion, a still frame is shown.",
    },
  },
  "foco-desktop-estados": {
    src: "/work/foco/foco-desktop-estados.webp",
    width: 492,
    height: 636,
    display: "natural",
    alt: {
      pt: "Grade de 3 por 3 com os nove estados da janela de abertura do Foco Painel no tema escuro: procurando, baixando (42%), baixando com a opção de abrir sem esperar (87%), instalando, nova versão disponível, baixando o pacote, pacote salvo, falha ao baixar e iniciando.",
      en: "3-by-3 grid of the nine states of the Foco Painel splash window in dark theme: checking, downloading (42%), downloading with the option to open without waiting (87%), installing, new version available, downloading the package, package saved, download failed and starting.",
    },
    caption: {
      pt: "App desktop: os 9 estados da abertura e da atualização, no tema escuro, em tamanho real. Lidos da esquerda para a direita, de cima para baixo.",
      en: "Desktop app: all 9 splash and update states, in dark theme, at actual size. Read left to right, top to bottom.",
    },
  },
};
