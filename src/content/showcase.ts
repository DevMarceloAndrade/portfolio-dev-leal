import type { Locale } from "./types";

/**
 * Vitrine interativa do Foco (home e estudo de caso). As imagens, o alt e a
 * legenda vêm de figures.ts pela chave; aqui ficam só a organização em abas,
 * os capítulos da landing e as anotações (hotspots).
 *
 * Coordenadas: x e y são frações (0..1) da imagem inteira. Na landing, os
 * marcadores ficam na margem esquerda (x ≈ 0,03), fora do texto. Nos capítulos,
 * `y` é a posição na captura de desktop e `my` na do celular; a rolagem do
 * celular acompanha a do desktop interpolando entre capítulos.
 *
 * As anotações só afirmam o que aparece na tela ou o que está no estudo de
 * caso (pt.ts/en.ts). Telas com dados fictícios da fixture de desenvolvimento.
 */

type L = Record<Locale, string>;

/** x/y: onde o marcador fica (num espaço vazio ao lado); tx/ty: o ponto que ele explica (realçado ao abrir). */
export type ShowcaseHotspot = { x: number; y: number; tx?: number; ty?: number; title: L; text: L };
export type ShowcaseChapter = { y: number; my: number; label: L };

export type ShowcaseScreen = {
  id: string;
  label: L;
  /** Chave em figures.ts. */
  desktop: string;
  dark?: string;
  mobile?: string;
  /** Captura de celular no tema escuro. */
  mobileDark?: string;
  /** Caminho de exibição no topo da moldura (não é um endereço real). */
  path: string;
  /**
   * Capa leve do celular (o topo da captura longa): aparece até o visitante
   * mexer na vitrine; só então as fatias longas são baixadas.
   */
  mobileCover?: string;
  /** Captura com a barra lateral do portal: os ícones dela viram atalhos. */
  sidebar?: boolean;
  video?: { src: string; poster: string };
  /** "scroll": a captura rola dentro da moldura; "contain": cabe inteira. */
  fit?: "scroll" | "contain";
  chapters?: ShowcaseChapter[];
  hotspots?: ShowcaseHotspot[];
  /** Links desta tela (botões e linhas da captura), além dos atalhos da aba. */
  links?: ShowcaseHotlink[];
  /** Layout "studio": a moldura que combina com a tela (celular, janela ou diálogo sobre o painel). */
  frame?: "phone" | "window" | "dialog";
  /** Layout "studio": escala da captura na moldura (capturas pequenas crescem um pouco). */
  scale?: number;
  /** Layout "studio": o que olhar nesta tela, ao lado da moldura. */
  points?: L[];
};

/**
 * Atalho desenhado sobre a captura (ícone da barra lateral, seletor de tema):
 * em px de CSS da captura de 1440 de largura, medidos nas imagens.
 */
export type ShowcaseHotlink = { x: number; y: number; w: number; h: number; to: string; label: L };

export type ShowcaseTab = {
  id: "landing" | "portal" | "painel" | "app";
  label: L;
  /** Rótulo curto (celular). */
  short: L;
  hotlinks?: ShowcaseHotlink[];
  blurb: L;
  layout: "browser+phone" | "browser" | "phone" | "studio";
  screens: ShowcaseScreen[];
};

export const focoShowcase: ShowcaseTab[] = [
  {
    id: "landing",
    label: { pt: "Landing", en: "Landing" },
    short: { pt: "Landing", en: "Landing" },
    blurb: {
      pt: "Site comercial para médicos PJ. Uma página longa, com explicações fiscais desenhadas como peças de papel.",
      en: "Marketing site for doctors who run their own company. One long page, with tax explanations drawn as paper pieces.",
    },
    layout: "browser+phone",
    screens: [
      {
        id: "landing-full",
        label: { pt: "Página inteira", en: "Whole page" },
        desktop: "foco-landing-full",
        mobile: "foco-landing-full-m",
        mobileCover: "/work/foco/landing-hero-m.webp",
        path: "foco / landing",
        fit: "scroll",
        chapters: [
          { y: 0, my: 0, label: { pt: "Abertura", en: "Hero" } },
          { y: 0.125, my: 0.148, label: { pt: "Fator R", en: "Factor R" } },
          { y: 0.231, my: 0.26, label: { pt: "Equiparação", en: "Hospital regime" } },
          { y: 0.375, my: 0.374, label: { pt: "Como funciona", en: "How it works" } },
          { y: 0.558, my: 0.568, label: { pt: "Planos", en: "Plans" } },
          { y: 0.73, my: 0.763, label: { pt: "Dúvidas", en: "FAQ" } },
          { y: 0.836, my: 0.847, label: { pt: "Contato", en: "Contact" } },
        ],
        hotspots: [
          {
            x: 0.03,
            y: 0.03,
            title: { pt: "Mensagem → lançamento → NFS-e", en: "Message → entry → invoice" },
            text: {
              pt: "A abertura conta o serviço como um fluxo: a mensagem do cliente vira lançamento contábil e depois nota fiscal, com revisão humana no meio.",
              en: "The hero tells the service as a flow: the client's message becomes a bookkeeping entry and then an invoice, with human review in between.",
            },
          },
          {
            x: 0.03,
            y: 0.155,
            title: { pt: "Fator R com um caso simulado", en: "Factor R with a simulated case" },
            text: {
              pt: "O mesmo faturamento no Anexo III e no Anexo V, lado a lado, com alíquota efetiva e DAS do mês. A seção avisa que é uma simulação.",
              en: "The same revenue under Annex III and Annex V, side by side, with the effective rate and the monthly tax. The section says it is a simulation.",
            },
          },
          {
            x: 0.03,
            y: 0.259,
            title: { pt: "Equiparação hospitalar", en: "Hospital-equivalence regime" },
            text: {
              pt: "Tabela de IRPJ, CSLL, PIS e COFINS com e sem o benefício, com a base legal e os requisitos logo abaixo.",
              en: "A table of the four federal taxes with and without the benefit, with the legal basis and requirements right below.",
            },
          },
          {
            x: 0.03,
            y: 0.596,
            title: { pt: "Planos como fichas impressas", en: "Plans as printed cards" },
            text: {
              pt: "MEI, Essencial e Empresa como cartões de papel, com uma régua de porte que marca “você aqui”.",
              en: "Three plans as paper cards, with a company-size scale that marks “you are here”.",
            },
          },
          {
            x: 0.03,
            y: 0.861,
            title: { pt: "Contato mascarado", en: "Masked contact details" },
            text: {
              pt: "Nesta captura, telefone e e-mail reais foram trocados por exemplos e os links, desativados.",
              en: "In this capture, the real phone and e-mail were replaced with placeholders and the links disabled.",
            },
          },
        ],
      },
    ],
  },
  {
    id: "portal",
    label: { pt: "Portal do cliente", en: "Client portal" },
    short: { pt: "Portal", en: "Portal" },
    // Ícones da barra lateral (x 30, a cada 54 px) e o seletor de tema do topo.
    hotlinks: [
      { x: 30, y: 158, w: 44, h: 44, to: "inicio", label: { pt: "Visão geral", en: "Overview" } },
      { x: 30, y: 212, w: 44, h: 44, to: "lista", label: { pt: "Notas", en: "Invoices" } },
      { x: 30, y: 266, w: 44, h: 44, to: "repasses", label: { pt: "Repasses", en: "Payouts" } },
      { x: 30, y: 320, w: 44, h: 44, to: "impostos", label: { pt: "Impostos e prazos", en: "Taxes" } },
      { x: 30, y: 428, w: 44, h: 44, to: "arquivos", label: { pt: "Arquivos", en: "Files" } },
      { x: 1061, y: 43, w: 36, h: 36, to: "theme:light", label: { pt: "Tema claro", en: "Light theme" } },
      { x: 1105, y: 43, w: 36, h: 36, to: "theme:dark", label: { pt: "Tema escuro", en: "Dark theme" } },
    ],
    blurb: {
      pt: "Onde o cliente cuida da empresa e das notas. Next.js 16 com Server Components e Server Actions, falando com a API por um BFF.",
      en: "Where clients run their company and invoices. Next.js 16 with Server Components and Server Actions, talking to the API through a BFF.",
    },
    layout: "browser+phone",
    screens: [
      {
        id: "inicio",
        label: { pt: "Visão geral", en: "Overview" },
        desktop: "foco-portal-inicio",
        sidebar: true,
        dark: "foco-portal-inicio-escuro",
        mobile: "foco-portal-inicio-m",
        mobileDark: "foco-portal-inicio-m-escuro",
        path: "portal / início",
        fit: "scroll",
        links: [
          { x: 1296, y: 282, w: 172, h: 48, to: "emitir", label: { pt: "Nova emissão", en: "New invoice" } },
          { x: 524, y: 682, w: 196, h: 36, to: "impostos", label: { pt: "Impostos e prazos", en: "Taxes and deadlines" } },
          { x: 1318, y: 874, w: 116, h: 36, to: "impostos", label: { pt: "Abrir agenda", en: "Open the calendar" } },
          { x: 828, y: 1120, w: 84, h: 36, to: "lista", label: { pt: "Ver todas as notas", en: "See all invoices" } },
          { x: 510, y: 1220, w: 740, h: 118, to: "nota", label: { pt: "Abrir a nota de setembro", en: "Open the September invoice" } },
        ],
        hotspots: [
          {
            x: 0.77,
            y: 0.076,
            tx: 0.77,
            ty: 0.035,
            title: { pt: "Claro, escuro ou sistema", en: "Light, dark or system" },
            text: {
              pt: "O portal tem os dois temas. Use o seletor no topo desta moldura para trocar.",
              en: "The portal ships both themes. Use the switch at the top of this frame to flip it.",
            },
          },
          {
            x: 0.755,
            y: 0.372,
            tx: 0.7,
            ty: 0.395,
            title: { pt: "Imposto e reserva do mês", en: "This month's tax and reserve" },
            text: {
              pt: "O resumo estima o imposto do mês e sugere quanto guardar, com as retenções já descontadas. A guia conferida pela equipe continua sendo o valor oficial. Valores fictícios, preenchidos para a captura.",
              en: "The summary estimates the month's tax and suggests how much to set aside, net of withholdings. The slip checked by the team is still the official amount. Fictitious values, filled in for the capture.",
            },
          },
          {
            // Na faixa vazia à direita do título "Guias e próximos prazos", sem cobrir texto.
            x: 0.45,
            y: 0.596,
            tx: 0.2,
            ty: 0.62,
            title: { pt: "Guias e prazos", en: "Payments and deadlines" },
            text: {
              pt: "Guias a vencer e obrigações em aberto aparecem logo na visão geral.",
              en: "Upcoming tax payments and open obligations show up on the overview.",
            },
          },
          {
            // No vão entre "Apuração fiscal…" e o status da nota.
            x: 0.405,
            y: 0.811,
            tx: 0.3,
            ty: 0.83,
            title: { pt: "Simulação marcada", en: "Simulations are labeled" },
            text: {
              pt: "Cada nota simulada traz “Simulação · sem validade fiscal”: simulação e emissão real são modalidades separadas.",
              en: "Every simulated invoice reads “Simulação · sem validade fiscal”: simulation and real issuing are separate modes.",
            },
          },
        ],
      },
      {
        id: "emitir",
        label: { pt: "Emitir", en: "New invoice" },
        desktop: "foco-portal-emitir",
        sidebar: true,
        mobile: "foco-portal-emitir-m",
        path: "portal / notas / emitir",
        fit: "scroll",
        hotspots: [
          {
            x: 0.5,
            y: 0.332,
            tx: 0.5,
            ty: 0.315,
            title: { pt: "Começa como rascunho", en: "Starts as a draft" },
            text: {
              pt: "A nota nasce rascunho e passa pela revisão da Foco antes de qualquer emissão.",
              en: "An invoice starts as a draft and goes through the firm's review before anything is issued.",
            },
          },
          {
            x: 0.74,
            y: 0.527,
            tx: 0.62,
            ty: 0.53,
            title: { pt: "Retenções na fonte", en: "Withholdings" },
            text: {
              pt: "O cliente registra só o que foi de fato retido; a prévia mostra o valor esperado em caixa.",
              en: "The client records only what was actually withheld; the preview shows the expected cash amount.",
            },
          },
          {
            x: 0.75,
            y: 0.91,
            tx: 0.75,
            ty: 0.86,
            title: { pt: "Simulação sem certificado", en: "Simulation without a certificate" },
            text: {
              pt: "O modo simulação testa o ciclo completo antes do certificado A1.",
              en: "Simulation mode runs the whole cycle before the A1 digital certificate exists.",
            },
          },
        ],
      },
      {
        id: "nota",
        label: { pt: "Conferência da nota", en: "Invoice check" },
        desktop: "foco-portal-nota",
        sidebar: true,
        dark: "foco-portal-nota-escuro",
        mobile: "foco-portal-nota-m",
        mobileDark: "foco-portal-nota-m-escuro",
        path: "portal / notas / nota",
        fit: "scroll",
        links: [
          { x: 224, y: 273, w: 184, h: 46, to: "lista", label: { pt: "Voltar para notas", en: "Back to invoices" } },
        ],
        hotspots: [
          {
            x: 0.46,
            y: 0.571,
            tx: 0.46,
            ty: 0.548,
            title: { pt: "Homologação, em simulação", en: "Test environment, simulated" },
            text: {
              pt: "Ambiente de homologação e modo simulação: a nota não tem validade fiscal, e a tela diz isso.",
              en: "Test environment and simulation mode: the invoice has no tax validity, and the screen says so.",
            },
          },
          {
            x: 0.29,
            y: 0.695,
            tx: 0.27,
            ty: 0.695,
            title: { pt: "Prévia aprovada pela Foco", en: "Preview approved by the firm" },
            text: {
              pt: "A equipe aprova uma prévia com código e versão antes de qualquer emissão.",
              en: "The team approves a preview, with a code and a version, before anything is issued.",
            },
          },
          {
            x: 0.075,
            y: 0.883,
            tx: 0.18,
            ty: 0.883,
            title: { pt: "Confirmação explícita", en: "Explicit confirmation" },
            text: {
              pt: "A nota só vai para a fila depois que o cliente confirma esta versão. Prévia de versão antiga é recusada.",
              en: "The invoice is queued only after the client confirms this version. A preview of an older version is refused.",
            },
          },
        ],
      },
      {
        id: "lista",
        label: { pt: "Notas", en: "Invoices" },
        desktop: "foco-portal-lista",
        sidebar: true,
        path: "portal / notas",
        fit: "scroll",
        links: [
          { x: 1289, y: 300, w: 140, h: 48, to: "emitir", label: { pt: "Nova emissão", en: "New invoice" } },
          { x: 758, y: 573, w: 1244, h: 120, to: "nota", label: { pt: "Abrir a nota de setembro", en: "Open the September invoice" } },
        ],
        hotspots: [
          {
            x: 0.86,
            y: 0.605,
            tx: 0.86,
            ty: 0.645,
            title: { pt: "Estado de cada emissão", en: "Each invoice's state" },
            text: {
              pt: "Aguardando confirmação, autorizada: o status vem do ciclo de vida da NFS-e, que tem 12 estados na API.",
              en: "Awaiting confirmation, authorized: the status comes from the invoice lifecycle, which has 12 states in the API.",
            },
          },
          {
            x: 0.75,
            y: 0.55,
            tx: 0.75,
            ty: 0.47,
            title: { pt: "Filtros por status e modalidade", en: "Status and type filters" },
            text: {
              pt: "Simulação e emissão real são modalidades distintas, filtráveis.",
              en: "Simulation and real issuing are separate modes you can filter by.",
            },
          },
        ],
      },
      {
        id: "impostos",
        label: { pt: "Impostos e prazos", en: "Taxes" },
        desktop: "foco-portal-impostos",
        sidebar: true,
        path: "portal / impostos",
        fit: "scroll",
        hotspots: [
          {
            x: 0.41,
            y: 0.653,
            tx: 0.42,
            ty: 0.665,
            title: { pt: "Comprovante e conferência", en: "Receipt, then review" },
            text: {
              pt: "O cliente envia o comprovante; a guia fica aguardando até a equipe confirmar o pagamento.",
              en: "The client uploads the receipt; the payment stays pending until the team confirms it.",
            },
          },
          {
            x: 0.36,
            y: 0.835,
            tx: 0.36,
            ty: 0.835,
            title: { pt: "Validade de certidões", en: "Certificate expiry" },
            text: {
              pt: "Certidões e licenças com validade acompanhada pela Foco.",
              en: "Certificates and licences with expiry dates tracked by the firm.",
            },
          },
        ],
      },
      {
        id: "repasses",
        label: { pt: "Repasses", en: "Payouts" },
        desktop: "foco-portal-repasses",
        sidebar: true,
        mobile: "foco-portal-repasses-m",
        path: "portal / repasses",
        fit: "scroll",
        hotspots: [
          {
            x: 0.23,
            y: 0.57,
            tx: 0.22,
            ty: 0.57,
            title: { pt: "Repasse ligado à nota", en: "Payout linked to its invoice" },
            text: {
              pt: "Cada repasse médico mostra a competência e a nota vinculada.",
              en: "Each doctor payout shows its period and the linked invoice.",
            },
          },
        ],
      },
      {
        id: "arquivos",
        label: { pt: "Arquivos", en: "Files" },
        desktop: "foco-portal-arquivos",
        sidebar: true,
        dark: "foco-portal-arquivos-escuro",
        mobile: "foco-portal-arquivos-m",
        mobileDark: "foco-portal-arquivos-m-escuro",
        path: "portal / arquivos",
        fit: "scroll",
        hotspots: [
          {
            x: 0.42,
            y: 0.174,
            tx: 0.42,
            ty: 0.19,
            title: { pt: "Documento pelo WhatsApp", en: "Documents over WhatsApp" },
            text: {
              pt: "Com o WhatsApp vinculado, a IA da Foco guarda o documento aqui, já com nome e categoria.",
              en: "With WhatsApp linked, the firm's AI files the document here, already named and categorized.",
            },
          },
          {
            x: 0.607,
            y: 0.692,
            tx: 0.5,
            ty: 0.72,
            title: { pt: "Origem de cada arquivo", en: "Where each file came from" },
            text: {
              pt: "Enviado pelo cliente, recebido pelo WhatsApp ou enviado pela Foco.",
              en: "Uploaded by the client, received over WhatsApp or sent by the firm.",
            },
          },
          {
            x: 0.84,
            y: 0.83,
            tx: 0.84,
            ty: 0.79,
            title: { pt: "Só leitura", en: "Read-only" },
            text: {
              pt: "O que veio da Foco o cliente abre e baixa, mas não edita nem apaga.",
              en: "What the firm sent can be opened and downloaded, not edited or deleted.",
            },
          },
        ],
      },
      {
        id: "tour",
        label: { pt: "Apresentação guiada", en: "Guided tour" },
        desktop: "foco-portal-tour",
        path: "portal / início · tour",
        fit: "contain",
        video: { src: "/work/foco/portal-tour.webm", poster: "/work/foco/portal-tour-poster.webp" },
      },
      {
        id: "entrar",
        label: { pt: "Entrar", en: "Sign in" },
        desktop: "foco-portal-entrar",
        mobile: "foco-portal-entrar-m",
        path: "portal / entrar",
        fit: "contain",
        hotspots: [
          {
            x: 0.79,
            y: 0.384,
            tx: 0.79,
            ty: 0.34,
            title: { pt: "Sem cadastro aberto", en: "No open sign-up" },
            text: {
              pt: "O acesso é criado pela Foco, por convite ou código.",
              en: "Accounts are created by the firm, by invitation or code.",
            },
          },
        ],
      },
    ],
  },
  {
    id: "painel",
    label: { pt: "Equipe: painel, desktop e app", en: "Staff: panel, desktop, app" },
    short: { pt: "Equipe", en: "Staff" },
    blurb: {
      pt: "O lado da equipe: emissão assistida no painel, o app desktop em Electron, com impressão e atualização próprias, e o app Android em Expo, com tempo real por SSE.",
      en: "The staff side: assisted invoicing in the panel, the Electron desktop app with its own printing and updates, and the Expo Android app with real-time updates over SSE.",
    },
    layout: "studio",
    screens: [
      {
        id: "app-equipe",
        label: { pt: "App Android", en: "Android app" },
        desktop: "foco-app-equipe",
        path: "app / visão fiscal",
        fit: "contain",
        frame: "phone",
        points: [
          {
            pt: "A visão fiscal do dia numa tela: cronômetro, tarefas e a fila de emissão.",
            en: "The day's fiscal view on one screen: time tracker, tasks and the issuing queue.",
          },
          {
            pt: "Vencimentos dos próximos 60 dias da carteira: certificados, procurações e documentos.",
            en: "What falls due in the next 60 days across the portfolio: certificates, powers of attorney, documents.",
          },
          {
            pt: "Expo no Android, com atualização em tempo real por SSE.",
            en: "Expo on Android, with real-time updates over SSE.",
          },
        ],
      },
      {
        id: "painel-nfse",
        label: { pt: "Emissão assistida", en: "Assisted invoicing" },
        desktop: "foco-painel-nfse",
        path: "painel / nfs-e / nova",
        fit: "contain",
        frame: "dialog",
        points: [
          {
            pt: "Três etapas: contexto fiscal, valores e serviço, revisão.",
            en: "Three steps: tax context, amounts and service, review.",
          },
          {
            pt: "Só avança com estabelecimento ativo, perfil fiscal vigente, serviço aprovado e tomador ativo.",
            en: "It only moves on with an active establishment, a current tax profile, an approved service and an active customer.",
          },
          {
            pt: "O fim é um rascunho de NFS-e: a equipe revisa o resumo antes de criá-lo.",
            en: "It ends in an NFS-e draft: the team reviews the summary before creating it.",
          },
        ],
      },
      {
        id: "imprimir",
        label: { pt: "Impressão no desktop", en: "Desktop printing" },
        desktop: "foco-desktop-imprimir",
        path: "desktop / imprimir",
        fit: "contain",
        frame: "window",
        points: [
          {
            pt: "Diálogo de impressão do próprio app Electron, com prévia do DANFSe.",
            en: "The Electron app's own print dialog, with a DANFSe preview.",
          },
          {
            pt: "Impressora, cópias, intervalo de páginas e cor, sem passar pelo diálogo do sistema.",
            en: "Printer, copies, page range and color, without the system dialog.",
          },
          {
            pt: "Documento de teste, sem valor fiscal; tomador apagado da captura.",
            en: "A test document with no fiscal value; the customer was blanked out.",
          },
        ],
      },
      {
        id: "estados",
        label: { pt: "Atualização", en: "Updates" },
        desktop: "foco-desktop-estados",
        path: "desktop / atualização",
        fit: "contain",
        frame: "window",
        points: [
          {
            pt: "Os nove estados da abertura: procurar, baixar, instalar, falhar e iniciar.",
            en: "All nine splash states: checking, downloading, installing, failing and starting.",
          },
          {
            pt: "Com o download adiantado, dá para abrir o app sem esperar.",
            en: "Once the download is far enough along, the app can open without waiting.",
          },
          {
            pt: "Se o pacote não instala sozinho, ele fica salvo em Downloads com o passo seguinte escrito.",
            en: "If the package can't install itself, it is saved to Downloads with the next step spelled out.",
          },
        ],
      },
      {
        id: "abertura",
        label: { pt: "Abertura animada", en: "Animated splash" },
        desktop: "foco-desktop-abertura",
        path: "desktop / abertura",
        fit: "contain",
        frame: "window",
        scale: 1.6,
        points: [
          {
            pt: "O símbolo se desenha em laço enquanto a atualização baixa e instala.",
            en: "The logo draws itself in a loop while the update downloads and installs.",
          },
          {
            pt: "Laço de ≈8,9 s; com movimento reduzido, fica um quadro parado.",
            en: "An ≈8.9 s loop; with reduced motion, a still frame stays instead.",
          },
        ],
      },
    ],
  },
];

export type ShowcaseUi = {
  label: string;
  tabsLabel: string;
  screensLabel: string;
  fictitious: string;
  theme: { label: string; light: string; dark: string };
  zoom: string;
  close: string;
  /** Lightbox: volta ao topo da captura alta. */
  toTop: string;
  /** Lightbox: rótulo da posição na captura (leitor de tela). */
  position: string;
  prev: string;
  next: string;
  play: string;
  pause: string;
  scrubber: string;
  chapters: string;
  notes: string;
  notesHint: string;
  noMobile: string;
  viewport: string;
  phone: string;
  loading: string;
  dragHint: string;
  desktop: string;
  mobile: string;
  playVideo: string;
  wheelHint: string;
  phoneHint: string;
  noteNone: string;
  noteNoneTouch: string;
  armIdle: string;
  armOn: string;
  armEdge: string;
  phoneScroll: string;
  phoneScrollExit: string;
  /** Rótulos curtos da barra do aparelho (telas estreitas). */
  short: { play: string; phoneScroll: string; phoneScrollExit: string };
  phoneScrollHint: string;
  goTo: string;
  phoneLightOnly: string;
  /** "{n}" vira o número de áreas clicáveis da captura. */
  clickable: string;
  closeNote: string;
  prevNote: string;
  nextNote: string;
};

export const showcaseUi: Record<Locale, ShowcaseUi> = {
  pt: {
    label: "Vitrine interativa do Foco",
    tabsLabel: "Aplicações",
    screensLabel: "Telas",
    fictitious: "dados fictícios",
    theme: { label: "Tema da captura", light: "Claro", dark: "Escuro" },
    zoom: "Ampliar",
    close: "Fechar",
    toTop: "Topo",
    position: "Posição na captura",
    prev: "Tela anterior",
    next: "Próxima tela",
    play: "Percorrer a página",
    pause: "Pausar",
    scrubber: "Posição na página",
    chapters: "Ir para a seção",
    notes: "Anotações",
    notesHint: "Clique num ponto numerado da tela, ou numa anotação, para ver o detalhe.",
    noMobile: "sem captura no celular",
    viewport: "Captura de tela; use as setas para rolar",
    phone: "Versão de celular",
    loading: "carregando",
    dragHint: "arraste ou use a régua",
    wheelHint: "Role, arraste ou use as setas dentro da tela",
    phoneHint: "Role dentro do celular",
    noteNone: "Escolha um número para ler a anotação daquele ponto da tela.",
    noteNoneTouch: "Escolha um número para ler a anotação daquele ponto da tela.",
    armIdle: "Pare o ponteiro ou clique para rolar a captura",
    armOn: "Roda rola a captura · Esc solta",
    armEdge: "Fim da tela · role de novo para sair",
    phoneScroll: "Rolar a captura",
    phoneScrollExit: "Soltar a página",
    short: { play: "Percorrer", phoneScroll: "Rolar", phoneScrollExit: "Soltar" },
    phoneScrollHint: "Arraste · toque fora p/ sair",
    goTo: "Ir para",
    phoneLightOnly: "No celular, só o tema claro foi capturado",
    clickable: "{n} áreas clicáveis nesta tela",
    closeNote: "Fechar anotação",
    prevNote: "Anotação anterior",
    nextNote: "Próxima anotação",
    desktop: "Desktop",
    mobile: "Celular",
    playVideo: "Tocar",
  },
  en: {
    label: "Interactive Foco showcase",
    tabsLabel: "Apps",
    screensLabel: "Screens",
    fictitious: "fictitious data",
    theme: { label: "Capture theme", light: "Light", dark: "Dark" },
    zoom: "Enlarge",
    close: "Close",
    toTop: "Top",
    position: "Position in the capture",
    prev: "Previous screen",
    next: "Next screen",
    play: "Scroll through the page",
    pause: "Pause",
    scrubber: "Position on the page",
    chapters: "Jump to section",
    notes: "Notes",
    notesHint: "Click a numbered point on the screen, or a note, to see the detail.",
    noMobile: "no mobile capture",
    viewport: "Screenshot; use the arrow keys to scroll",
    phone: "Mobile version",
    loading: "loading",
    dragHint: "drag or use the rail",
    wheelHint: "Scroll, drag or use the arrow keys inside the screen",
    phoneHint: "Scroll inside the phone",
    noteNone: "Pick a number to read the note for that spot on the screen.",
    noteNoneTouch: "Pick a number to read the note for that spot on the screen.",
    armIdle: "Rest the pointer or click to scroll the capture",
    armOn: "Wheel scrolls the capture · Esc releases",
    armEdge: "End of screen · scroll again to leave",
    phoneScroll: "Scroll the capture",
    phoneScrollExit: "Release the page",
    short: { play: "Play", phoneScroll: "Scroll", phoneScrollExit: "Release" },
    phoneScrollHint: "Drag · tap outside to exit",
    goTo: "Go to",
    phoneLightOnly: "Only the light theme was captured on mobile",
    clickable: "{n} clickable areas on this screen",
    closeNote: "Close note",
    prevNote: "Previous note",
    nextNote: "Next note",
    desktop: "Desktop",
    mobile: "Mobile",
    playVideo: "Play",
  },
};

/** Simulador do Fator R (a conta da seção da landing, recriada para mexer). */
export const fatorRLab = {
  pt: {
    locale: "pt",
    kicker: "Experimente · Fator R",
    title: "A conta da landing, com os seus números",
    lead: "Mexa na receita e na folha: o Fator R decide o anexo, e o anexo decide quanto sai de DAS. O caso inicial é o mesmo da captura acima.",
    revenue: "Receita bruta por mês",
    payroll: "Folha por mês",
    payrollHint: "(pró-labore incluído)",
    factor: "Fator R (folha ÷ receita):",
    threshold: "28%",
    annexIII: "Anexo III",
    annexV: "Anexo V",
    rate: "Alíquota efetiva",
    das: "DAS no mês",
    here: "você está aqui",
    needMore: "Para chegar a 28%, a folha precisa somar mais {v} por mês. Abaixo disso, vale o Anexo V.",
    saving: "Com Fator R de 28% ou mais, vale o Anexo III: {v} a menos de DAS por mês do que no Anexo V.",
    note: "Simulação ilustrativa: Anexos III e V da LC 123/2006, com a mesma receita nos 12 meses. Não considera outros custos de subir a folha (INSS, IRPF) e não substitui a análise do caso concreto.",
  },
  en: {
    locale: "en",
    kicker: "Try it · Factor R",
    title: "The landing's math, with your numbers",
    lead: "Move revenue and payroll: Factor R picks the annex, and the annex sets the monthly tax. The starting case is the same as in the capture above.",
    revenue: "Gross revenue per month",
    payroll: "Payroll per month",
    payrollHint: "(owner's salary included)",
    factor: "Factor R (payroll ÷ revenue):",
    threshold: "28%",
    annexIII: "Annex III",
    annexV: "Annex V",
    rate: "Effective rate",
    das: "Monthly tax (DAS)",
    here: "you are here",
    needMore: "To reach 28%, payroll needs {v} more per month. Below that, Annex V applies.",
    saving: "With Factor R at 28% or more, Annex III applies: {v} less tax per month than under Annex V.",
    note: "Illustrative simulation: Annexes III and V of Brazil's Simples Nacional (LC 123/2006), with the same revenue over 12 months. It ignores the other costs of raising payroll (social security, income tax) and is not advice for a real case.",
  },
} as const satisfies Record<Locale, import("@/components/showcase/fator-r-lab").FatorRStrings>;
