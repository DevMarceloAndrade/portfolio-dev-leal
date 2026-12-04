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
  /**
   * Captura longa demais para um WebP só (limite de 16383 px): fatias de
   * mesma altura, empilhadas na ordem. `src` aponta para a primeira.
   */
  parts?: string[];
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
  /* ---------------------------------------------------------------- *
   * Landing (v4): gravadas da homologação no ar (foco-contabilidade.vercel.app)
   * em 1/dez/2026, em escala 2×. Os vídeos (v2-landing-*, v2-tino-chat,
   * v3-tino-loop e portal-tour) foram regravados em 3/dez/2026 quadro a
   * quadro, com tempo virtual (relógio, rAF e animações CSS andando 1/60 s
   * por quadro), capturados em escala 2× (3× no celular e no recorte do Tino)
   * e reduzidos com lanczos: 60 fps, sem quadro repetido no movimento, VP9 e
   * MP4 (H.264) em faixa de cor tv/BT.709. Sem screencast, que descartava
   * quadros. Os exemplos que aparecem
   * ("Hospital São Lucas", "DAS de setembro") são os ilustrativos da própria
   * landing. Nenhum enquadramento mostra telefone, e-mail ou dado de cliente.
   * ---------------------------------------------------------------- */
  "foco-landing-hero": {
    src: "/work/foco/v2-landing-hero.webp",
    width: 2880,
    height: 1800,
    display: "wide",
    alt: {
      pt: "Abertura da landing da Foco: título “A agilidade da IA. A segurança de ter um contador por perto.”, o fluxo mensagem do cliente, lançamento contábil conferido por dois olhos de IA e NFS-e emitida, o Tino com o balão “Oi, eu sou o Tino!” e a fita da NFS-e saindo da impressora à direita.",
      en: "The Foco landing hero: the headline “A agilidade da IA. A segurança de ter um contador por perto.”, the flow from client message to a bookkeeping entry checked by two AI reviewers to an issued invoice, Tino with the bubble “Oi, eu sou o Tino!” and the invoice tape coming out of the printer on the right.",
    },
    caption: {
      pt: "A landing abre com uma NFS-e de exemplo já impressa na fita, e o Tino pula para o hero. Da mensagem do cliente à nota, com dois olhos de IA conferindo o lançamento.",
      en: "The landing opens with a sample invoice already printed on the tape, and Tino hops into the hero. From the client's message to the invoice, with two AI reviewers checking the entry.",
    },
  },
  "foco-landing-hero-m": {
    src: "/work/foco/v2-landing-hero-m.webp",
    width: 780,
    height: 1688,
    display: "phone",
    alt: { pt: "A abertura da landing no celular, em uma coluna.", en: "The landing hero on a phone, in a single column." },
    caption: { pt: "Abertura no celular.", en: "Hero on mobile." },
  },
  "foco-landing-fator-r": {
    src: "/work/foco/v2-fator-r.webp",
    width: 2880,
    height: 1800,
    display: "wide",
    alt: {
      pt: "Seção do Fator R na landing: Anexo III e Anexo V lado a lado, com alíquota efetiva e DAS do mês, os controles de receita e folha e o Tino no canto inferior direito com o balão “Vamos conversar?”.",
      en: "The Factor R section of the landing: Annex III and Annex V side by side, with the effective rate and the monthly tax, the revenue and payroll sliders, and Tino in the bottom-right corner saying “Vamos conversar?”.",
    },
    caption: {
      pt: "Rolando a página, cada seção anima sozinha: o chat de exemplo se digita, os controles do Fator R se mexem e os números recalculam. O Tino desce para o canto.",
      en: "As the page scrolls, each section plays its own demo: the sample chat types itself, the Factor R sliders move and the numbers recalculate. Tino settles in the corner.",
    },
  },
  "foco-landing-mobile": {
    src: "/work/foco/v2-landing-mobile-poster.webp",
    width: 540,
    height: 1168,
    display: "phone",
    alt: { pt: "A landing no celular, com o Tino acompanhando a rolagem.", en: "The landing on a phone, with Tino following the scroll." },
    caption: {
      pt: "No celular, o mesmo fluxo em coluna, com o Tino acompanhando a rolagem.",
      en: "On mobile, the same flow in a single column, with Tino following the scroll.",
    },
  },
  "foco-tino-chat": {
    src: "/work/foco/v2-tino-chat.webp",
    width: 2880,
    height: 1800,
    display: "wide",
    alt: {
      pt: "Chat de pré-atendimento aberto na landing: painel “Tino, da Foco” com a pergunta “Como podemos ajudar?”, campo de mensagem e o botão Fechar.",
      en: "The pre-sales chat open on the landing: a “Tino, da Foco” panel asking “Como podemos ajudar?” (how can we help?), a message field and a Close button.",
    },
    caption: {
      pt: "Clique no Tino: ele pula para dentro do chat de pré-atendimento. Feche, e ele volta ao canto com “Oi! Bora conversar?”. Nenhuma mensagem foi enviada na gravação.",
      en: "Click Tino and he jumps into the pre-sales chat. Close it and he goes back to the corner saying “Oi! Bora conversar?”. No message was sent in the recording.",
    },
  },
  "foco-tino-chat-m": {
    src: "/work/foco/v2-tino-chat-m.webp",
    width: 780,
    height: 1688,
    display: "phone",
    alt: { pt: "O chat do Tino aberto no celular.", en: "Tino's chat open on a phone." },
    caption: { pt: "Chat do Tino no celular.", en: "Tino's chat on mobile." },
  },
  "foco-tino-faz": {
    src: "/work/foco/v2-tino-faz.webp",
    width: 2880,
    height: 1800,
    display: "wide",
    alt: {
      pt: "Seção “É só pedir ao Tino” da landing: três passos (você pede, o Tino prepara, você confirma) e um chat de exemplo em que o pedido “O DAS de setembro venceu. Consegue a segunda via pra mim?” leva o Tino a consultar as guias e preparar o chamado.",
      en: "The “É só pedir ao Tino” (just ask Tino) section: three steps (you ask, Tino prepares, you confirm) and a sample chat where the request for a copy of an overdue tax slip makes Tino check the slips and draft a ticket.",
    },
    caption: {
      pt: "Exemplo ilustrativo da própria landing: o cliente pede, o Tino consulta o portal e prepara o chamado, e nada muda sem um “sim” escrito.",
      en: "An illustrative example from the landing itself: the client asks, Tino checks the portal and drafts the ticket, and nothing changes without a written “yes”.",
    },
  },
  /* ---------------------------------------------------------------- *
   * Portal do cliente (v3). Capturas locais com dados fictícios da
   * fixture de desenvolvimento do próprio projeto.
   * ---------------------------------------------------------------- */
  "foco-portal-entrar": {
    src: "/work/foco/portal-entrar.webp",
    width: 2880,
    height: 1800,
    display: "wide",
    alt: {
      pt: "Tela de entrada do portal do cliente: e-mail, senha e links para código de convite e recuperação de senha. Não há cadastro aberto.",
      en: "Client portal sign-in: e-mail, password and links for an invitation code and password recovery. There is no open sign-up.",
    },
    caption: {
      pt: "Entrada do portal: o acesso é criado pela Foco, por convite.",
      en: "Portal sign-in: accounts are created by the firm, by invitation.",
    },
  },
  "foco-portal-entrar-m": {
    src: "/work/foco/portal-entrar-m.webp",
    width: 780,
    height: 1688,
    display: "phone",
    alt: { pt: "Entrada do portal no celular.", en: "Portal sign-in on mobile." },
    caption: { pt: "Entrada do portal no celular.", en: "Portal sign-in on mobile." },
  },
  "foco-portal-inicio": {
    src: "/work/foco/portal-inicio-v2.webp",
    width: 2880,
    height: 3000,
    display: "wide",
    alt: {
      pt: "Visão geral do portal para a usuária fictícia Ana Cliente: resumo financeiro do mês (faturado, a receber, retenções, imposto estimado e reserva sugerida), guias e próximos prazos, notas recentes simuladas e atalhos para organizar a empresa.",
      en: "Portal overview for the fictitious user Ana Cliente: a monthly financial summary (billed, receivable, withholdings, estimated tax and suggested reserve), upcoming tax payments, recent simulated invoices and shortcuts to set up the company.",
    },
    caption: {
      pt: "Visão geral da empresa: resumo financeiro do mês, guias a vencer, notas recentes e atalhos. Dados fictícios. Os valores do resumo foram preenchidos à mão para esta captura (o ambiente de teste não gera esse relatório).",
      en: "Company overview: the month's financial summary, upcoming tax payments, recent invoices and shortcuts. Fictitious data. The summary values were filled in by hand for this capture (the test environment doesn't generate that report).",
    },
  },
  "foco-portal-inicio-escuro": {
    src: "/work/foco/portal-inicio-escuro-v2.webp",
    width: 2880,
    height: 3000,
    display: "wide",
    alt: {
      pt: "A mesma visão geral do portal no tema escuro.",
      en: "The same portal overview in the dark theme.",
    },
    caption: { pt: "Visão geral no tema escuro.", en: "Overview in the dark theme." },
  },
  "foco-portal-inicio-m-escuro": {
    src: "/work/foco/portal-inicio-m-escuro-v2.webp",
    width: 780,
    height: 1688,
    display: "phone",
    alt: { pt: "Visão geral do portal no celular, tema escuro.", en: "Portal overview on mobile, dark theme." },
    caption: { pt: "Visão geral no celular, tema escuro.", en: "Overview on mobile, dark theme." },
  },
  "foco-portal-inicio-m": {
    src: "/work/foco/portal-inicio-m-v2.webp",
    width: 780,
    height: 1688,
    display: "phone",
    alt: { pt: "Visão geral do portal no celular.", en: "Portal overview on mobile." },
    caption: { pt: "Visão geral no celular.", en: "Overview on mobile." },
  },
  "foco-portal-lista": {
    src: "/work/foco/portal-notas.webp",
    width: 2880,
    height: 1800,
    display: "wide",
    alt: {
      pt: "Lista de notas do portal: busca, filtros por status e modalidade e duas notas simuladas, uma aguardando confirmação e outra autorizada.",
      en: "Portal invoice list: search, status and type filters, and two simulated invoices, one awaiting confirmation and one authorized.",
    },
    caption: {
      pt: "Lista de notas com o estado de cada emissão; notas simuladas aparecem marcadas. Dados fictícios.",
      en: "Invoice list with each one's status; simulated invoices are labeled. Fictitious data.",
    },
  },
  "foco-portal-nota": {
    src: "/work/foco/portal-nota-conferencia.webp",
    width: 2880,
    height: 2500,
    display: "wide",
    alt: {
      pt: "Detalhe de uma NFS-e simulada: dados da nota em homologação, a prévia aprovada pela Foco com código de confirmação e versão, e o botão “Confirmar emissão”.",
      en: "Detail of a simulated service invoice: invoice data in the test environment, the preview approved by the firm with a confirmation code and version, and the “Confirmar emissão” (confirm issuing) button.",
    },
    caption: {
      pt: "A nota só vai para a fila de emissão depois que a Foco aprova a prévia e o cliente confirma. Dados fictícios.",
      en: "An invoice is queued only after the firm approves the preview and the client confirms it. Fictitious data.",
    },
  },
  "foco-portal-nota-escuro": {
    src: "/work/foco/portal-nota-conferencia-escuro.webp",
    width: 2880,
    height: 2500,
    display: "wide",
    alt: { pt: "O mesmo detalhe da nota no tema escuro.", en: "The same invoice detail in the dark theme." },
    caption: { pt: "Detalhe da nota no tema escuro.", en: "Invoice detail in the dark theme." },
  },
  "foco-portal-nota-m-escuro": {
    src: "/work/foco/portal-nota-conferencia-m-escuro.webp",
    width: 780,
    height: 1688,
    display: "phone",
    alt: { pt: "Conferência da nota no celular, tema escuro.", en: "Invoice check on mobile, dark theme." },
    caption: { pt: "Conferência da nota no celular, tema escuro.", en: "Invoice check on mobile, dark theme." },
  },
  "foco-portal-nota-m": {
    src: "/work/foco/portal-nota-conferencia-m.webp",
    width: 780,
    height: 1688,
    display: "phone",
    alt: { pt: "Detalhe da nota no celular.", en: "Invoice detail on mobile." },
    caption: { pt: "Detalhe da nota no celular.", en: "Invoice detail on mobile." },
  },
  "foco-portal-emitir": {
    src: "/work/foco/portal-emitir.webp",
    width: 2880,
    height: 2900,
    display: "wide",
    alt: {
      pt: "Formulário de emissão preenchido com valores fictícios: estabelecimento, tomador, serviço aprovado, competência, valor, retenções na fonte, ambiente de homologação e modo simulação.",
      en: "Invoice form filled with fictitious values: establishment, customer, approved service, period, amount, withholdings, test environment and simulation mode.",
    },
    caption: {
      pt: "Formulário de emissão: rascunho com retenções, em homologação e em modo simulação. Dados fictícios.",
      en: "Invoice form: a draft with withholdings, in the test environment and simulation mode. Fictitious data.",
    },
  },
  "foco-portal-emitir-m": {
    src: "/work/foco/portal-emitir-m.webp",
    width: 780,
    height: 1688,
    display: "phone",
    alt: { pt: "Formulário de emissão no celular.", en: "Invoice form on mobile." },
    caption: { pt: "Emissão no celular.", en: "Invoice form on mobile." },
  },
  "foco-portal-arquivos": {
    src: "/work/foco/portal-arquivos.webp",
    width: 2880,
    height: 1800,
    display: "wide",
    alt: {
      pt: "Arquivos da empresa por categoria, com a origem de cada documento: enviado pelo cliente, recebido pelo WhatsApp ou enviado pela Foco, este só para leitura.",
      en: "Company files by category, each showing where it came from: uploaded by the client, received over WhatsApp or sent by the firm, the latter read-only.",
    },
    caption: {
      pt: "Arquivos por categoria, com a origem de cada documento, inclusive os que chegam pelo WhatsApp. Dados fictícios.",
      en: "Files by category, each showing where it came from, including WhatsApp. Fictitious data.",
    },
  },
  "foco-portal-arquivos-escuro": {
    src: "/work/foco/portal-arquivos-escuro.webp",
    width: 2880,
    height: 1800,
    display: "wide",
    alt: { pt: "Os mesmos arquivos no tema escuro.", en: "The same files screen in the dark theme." },
    caption: { pt: "Arquivos no tema escuro.", en: "Files in the dark theme." },
  },
  "foco-portal-arquivos-m-escuro": {
    src: "/work/foco/portal-arquivos-m-escuro.webp",
    width: 780,
    height: 1688,
    display: "phone",
    alt: { pt: "Arquivos da empresa no celular, tema escuro.", en: "Company files on mobile, dark theme." },
    caption: { pt: "Arquivos no celular, tema escuro.", en: "Files on mobile, dark theme." },
  },
  "foco-portal-arquivos-m": {
    src: "/work/foco/portal-arquivos-m.webp",
    width: 780,
    height: 1688,
    display: "phone",
    alt: { pt: "Arquivos no celular.", en: "Files on mobile." },
    caption: { pt: "Arquivos no celular.", en: "Files on mobile." },
  },
  "foco-portal-impostos": {
    src: "/work/foco/portal-impostos.webp",
    width: 2880,
    height: 3000,
    display: "wide",
    alt: {
      pt: "Impostos e prazos: guia do DAS com vencimento e envio de comprovante, licença pendente, certidões e licenças com validade.",
      en: "Taxes and deadlines: a DAS payment slip with its due date and receipt upload, a pending licence, and certificates and licences with expiry dates.",
    },
    caption: {
      pt: "Impostos e prazos: guias enviadas pela equipe, comprovantes e validade de licenças. Dados fictícios.",
      en: "Taxes and deadlines: payment slips from the team, receipts and licence expiry dates. Fictitious data.",
    },
  },
  "foco-portal-repasses": {
    src: "/work/foco/portal-repasses.webp",
    width: 2880,
    height: 2300,
    display: "wide",
    alt: {
      pt: "Repasses médicos a pagar e a receber por competência, cada um com a nota vinculada.",
      en: "Doctor payouts to pay and to receive by period, each linked to its invoice.",
    },
    caption: {
      pt: "Repasses médicos por competência, ligados às notas. Dados fictícios.",
      en: "Doctor payouts by period, linked to their invoices. Fictitious data.",
    },
  },
  "foco-portal-repasses-m": {
    src: "/work/foco/portal-repasses-m.webp",
    width: 780,
    height: 1688,
    display: "phone",
    alt: { pt: "Repasses no celular.", en: "Payouts on mobile." },
    caption: { pt: "Repasses no celular.", en: "Payouts on mobile." },
  },
  "foco-portal-tour": {
    src: "/work/foco/portal-tour.webp",
    width: 2880,
    height: 1800,
    display: "wide",
    poster: "/work/foco/portal-tour-poster.webp",
    alt: {
      pt: "Apresentação guiada do portal no passo 4 de 25, com um recorte iluminado destacando o painel “Organize sua empresa”.",
      en: "The portal's guided tour at step 4 of 25, with a spotlight on the “Organize sua empresa” (set up your company) panel.",
    },
    caption: {
      pt: "Apresentação guiada do portal, que destaca cada área da tela. O vídeo mostra os passos 1 a 5. Dados fictícios.",
      en: "The portal's guided tour, which spotlights each area of the screen. The video shows steps 1 to 5. Fictitious data.",
    },
  },
};
