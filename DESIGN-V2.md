# DESIGN-V2: contrato entre agentes

Redesign v2, "grafo vivo + terminal". Tema escuro único. O briefing completo está no BRIEF-v2 do orquestrador. Aqui ficam só o contrato técnico e quem é dono de cada arquivo.

Next 16.4.6, React 19.3, Tailwind v4, TypeScript estrito. Use Node 22 (`export PATH=~/.nvm/versions/node/v22.13.1/bin:$PATH`). Antes de usar qualquer API do Next, leia `node_modules/next/dist/docs/`. `npm run lint` e `npm run build` precisam passar.

## 1. Regras de CSS

- **Não edite `src/app/globals.css`.** Ele é da fundação. Se faltar um token ou utilitário, peça à fundação.
- Estilize com utilitários do Tailwind e/ou com **CSS Modules** (`*.module.css`) no diretório do próprio componente. Dentro do módulo, use os tokens via `var(--…)`.
- Se o módulo precisar de keyframes, declare-os no próprio módulo. Os keyframes globais disponíveis são `gradient-pan`, `blink`, `pulse-glow`, `marquee` e `float`.
- Camadas: use as variáveis `--z-*` ou os valores equivalentes (`z-[40]`, etc.). Não invente números soltos.
- `prefers-reduced-motion`: o global já zera durações de CSS. Animações em JS (three, WAAPI, contadores, scramble) precisam checar `matchMedia("(prefers-reduced-motion: reduce)")` por conta própria. Com movimento reduzido, mostre o estado final.
- Não use emoji. Não use as classes antigas (`grid-page`, `col-text`, `rule-top`, `text-annotation`, `bg-paper`...). Elas são aliases temporários e vão sumir.

## 2. Tokens (`:root`) e utilitários Tailwind

| Papel | Variável | Utilitário |
|---|---|---|
| fundo | `--bg` #05060B | `bg-bg` |
| fundo 2 | `--bg-2` #0A0C14 | `bg-bg-2` |
| superfície | `--surface` #0F1220 | `bg-surface` |
| superfície translúcida (sobre o grafo) | `--surface-glass` | `bg-surface-glass` ou `.glass` |
| borda | `--border` rgba(148,163,255,.14) | `border-border` |
| borda forte | `--border-strong` (.28) | `border-border-strong` |
| texto | `--text` #EEF0FF (17,9:1) | `text-text` |
| texto 2 | `--text-2` #A3A9C7 (8,7:1) | `text-text-2` |
| texto 3 | `--text-3` **#7A80A6** (5,3:1) | `text-text-3` |
| violeta | `--violet` #7C5CFF | `bg-violet`, `border-violet` |
| violeta para texto pequeno | `--violet-text` #9580FF | `text-violet-text` |
| ciano | `--cyan` #2CE5FF | `text-cyan` ... |
| lima (hits, sucesso, cursor) | `--lime` #C6FF3D | `text-lime` ... |
| magenta (uso pontual) | `--magenta` #FF3D9A | `text-magenta` ... |
| gradiente-assinatura | `--gradient-signature`, `--gradient-signature-wide` (versão em loop, para animar) | `.gradient-text` **sem uso desde a r2**: o nome do hero é branco sólido com o cursor-bloco lima depois de "Leal" (o mesmo do favicon), que pisca 4 vezes e fica aceso. Racionado na r1 da fase "sem cara de IA": nada de arco-íris em barra de dado, fio, borda, marca, ícone, OG, progresso ou scrollbar. Dado usa cor sólida semântica (lima = acerto/dentro do orçamento, a cor do tipo do registro como na legenda do grafo); fios e réguas são neutros (`--border*`). `.gradient-bg` e `.gradient-border` ficaram sem uso |
| glow | `--glow-violet/cyan/lime/magenta` | `shadow-glow-violet` ... Reservado ao grafo (nós acesos); não use em pontos, barras, botões nem foco |
| curvas | `--curve-out-expo`, `--curve-in-out-quart`, `--curve-spring` | `ease-out-expo`, `ease-in-out-quart`, `ease-spring` |
| layout | `--gutter` (16px no celular, até 40px), `--page-max` 80rem, `--measure` 68ch, `--header-h` 4rem, `--header-h-compact` 3.25rem | `px-gutter`, `max-w-page`, `max-w-measure`, `.container-page` |
| camadas | `--z-header` 40, `--z-progress` 50, `--z-overlay` 70 (terminal e paleta), `--z-boot` 90, `--z-grain` 100 | `z-[40]` etc. |

O `--text-3` do brief (#6B7194) foi ajustado para #7A80A6, porque o original dava 4,26:1 e não passava AA. O `--violet` puro dá 4,66:1 sobre `--bg`: use-o como texto só em tamanho grande. Para texto pequeno, use `--violet-text`.

**Rótulos (r2):** o eyebrow mono em caixa alta (`.label-mono`, tracking .05em, nunca acima de .06em) fica para abertura de seção (`[01] TRABALHO`) e metadados (PAPEL, PERÍODO...). Sub-bloco abre com `.block-title` (sentence case) ou com um prompt mono minúsculo (`$ fator-r --simular`). Ponto colorido antes do rótulo só quando indica estado real (ao vivo, integrado, em andamento).

**Escala tipográfica:** `text-mega` (hero, até 120px, tracking −0.045em), `text-display`, `text-h1`, `text-h2`, `text-h3`, `text-body-lg`, `text-body`, `text-small` e `text-label` (12px, tracking .05em). `text-mega`, `text-display` e os `h*` já vêm com line-height e tracking.

**Raios (escala curta, sem pílula).** O exagero de arredondamento era a maior "cara de feito por IA" do site. A escala vive em `:root` (`--radius-*`) e no `@theme` (utilitários `rounded-*`); os tamanhos acima de `lg` foram desligados (`--radius-*: initial`).

| Token | Valor | Utilitário | Onde |
|---|---|---|---|
| `--radius-0` | 0 | `rounded-none` | barras de progresso, trilhas, medidores, scrollbar, fios |
| `--radius-xs` | 2px | `rounded-xs` | tags, chips de stack, kbd, contadores, selos, etiquetas do grafo, ícone do botão |
| `--radius-sm` | 4px | `rounded-sm` | botões (`--btn-r`), inputs, links da nav, abas, segmentos, itens de lista/paleta, ícone-botão |
| `--radius-md` | 6px | `rounded-md` | cards, terminal, paleta, popovers, tooltips, molduras de figura, cápsula do header achatada |
| `--radius-lg` | 8px (teto) | `rounded-lg` | cápsula do header no topo, painéis grandes (contato, marginália, legenda/toolbar do grafo), molduras de navegador e estúdio, dock |
| `--radius-dot` | 50% | `rounded-dot` | só pontos de status, nós de grafo/timeline e pontos de legenda |

Regras:
- **Pílula proibida.** Zero `999px` e zero `rounded-full`: nenhum elemento do site é pílula. Ponto de status usa `rounded-dot`.
- **Aninhamento:** raio interno = externo − recuo, nunca maior que o pai (ex.: toolbar 8px com 4px de recuo → itens 4px; moldura de figura 6px com 6px de recuo → imagem 2px).
- No CSS Module, use `var(--radius-*)`; literais permitidos só `0`, `1px` e `inherit`.
- **Exceção física:** o mock de celular do showcase (`.phone`, `.notch`, `.pvp`, `.studioShot[data-frame=phone]`, retratos): representa um aparelho real.
- **Guarda-corpo:** `scripts/check-radius.mjs` roda no `npm run lint` (também `npm run check:radius`) e falha em raio literal fora da escala, `999px`/`50%` soltos, `--btn-r` redefinido fora do `globals.css`, `rounded-full`, `rounded` puro, `rounded-xl+` e `rounded-[…]` (exceto `rounded-[inherit]`).

**Acabamento (o que não volta):** sem `gradient-border` em painéis (a moldura neutra `border-border-strong` + `<PanBorder/>`, que agora é um fio neutro e parado de 1px no topo); sem brilho que segue o cursor (o CursorGlow saiu e o `<SpotlightCard>` virou um `<div>` sem efeito) e sem halo radial colorido no canto de cards (o acento de um estudo é um fio sólido de 2px no topo do card, na cor dele: 01 ciano, 02 violeta, 03 lima); no máximo 2 níveis de caixa com borda (dentro de um card, separe com espaço e régua `--border`, não com outra moldura); chip com borda só para o que é clicável (stack e tags são texto mono com ` / `); sem faixa inclinada com ✦, sem nome gigante vazado no rodapé e sem numeral gigante em contorno (o número do estudo é `[02]` em mono); sem sombra colorida de 100px (sombras são pretas, de profundidade); sem `backdrop-filter` fora do header, do véu do terminal/paleta e do lightbox; sem ponto pulsando decorativo (o pulso fica só no live-frame da vitrine, que indica estado real); sem glow em pontos, barras, foco e texto (o glow é do grafo, nos nós acesos); sem os três pontos de semáforo em terminais próprios (barra de título em mono, `>_ marcelo@leal — zsh`; os pontos ficam só nos mocks de navegador e de janela de app); sem `//` nos cabeçalhos de seção (`[03] MÉTODO` com fio neutro); sem bolhas radiais desfocadas no fundo.

**Animações:** `animate-gradient-pan` (junto com `.gradient-text` ou `.gradient-border`), `animate-blink`, `animate-pulse-glow`, `animate-marquee` (o conteúdo precisa estar duplicado; anima até −50%) e `animate-float`.

**Utilitários próprios** (todos aceitam variantes, por exemplo `hover:glow-cyan`):
`.container-page`, `.gradient-text`, `.gradient-bg`, `.gradient-border`, `.text-outline` (sem uso desde a r1), `.glow*`, `.text-glow`, `.grid-bg` (grade plana que esmaece nas bordas; é a única textura de fundo: o `.grid-floor`, piso em perspectiva synthwave, saiu na r2), `.block-title` (título de sub-bloco em sentence case, Space Grotesk 600), `.glass` (evite: superfície sólida é a regra), `.label-mono`, `.link-underline` (sublinhado na cor do texto que cresce), `.tabular`, `.caret` (cursor de terminal lima piscando), `.skip-link`.

**Base:** o fundo fica no `<html>` e o `<body>` é transparente. Os títulos `h1–h4` já saem em `font-display` 600, com `text-wrap: balance`. Os demais elementos de base:

- seleção em lima;
- foco visível com anel ciano de 2px, sem glow (`:focus-visible`; o contorno segue o raio do elemento);
- scrollbar neutra (#2A2F4A), thumb reto (raio 0);
- grão em `body::after`;
- `scroll-padding-top` igual à altura do header.

**Botões (v4, `@layer components` em `globals.css`):** use sempre o sistema; nada de pílula nem botão feito à mão. Cantos de 4px (`--btn-r: var(--radius-sm)`) em todos os tamanhos; o módulo não redefine `--btn-r`. `.btn` + uma variante: `.btn-primary` (cor plana #EEF0FF, sem degradê nem chanfro; no hover vira branco), `.btn-secondary` (escuro com borda, borda ciano no hover), `.btn-terminal` (mesma forma, ícone `>_` lima: ações que abrem o terminal), `.btn-ghost` (sem moldura) ou `.btn-link` (texto com sublinhado que cresce). Tamanhos `.btn-sm` / `.btn-lg`; `.btn-icon` para botão só de ícone (com `aria-label`). O ícone à direita vai num `<span class="btn-glyph">`: a seta fica **solta**, sem caixinha nem fundo, e desliza 3px no hover. Rotação automática (ecossistema, demo do Mapa, pipeline do Método): sempre o `<AutoToggle>` (`src/components/showcase/auto-toggle.tsx`), glifo ⏸/▶ de 28 px no canto direito da barra de título do bloco, rótulo no `aria-label`/`title`; o "Rodar de novo" do Mapa usa o mesmo formato (↻). Estados prontos: `:active` afunda 1px, `:disabled`/`aria-disabled`, `[data-loading]` vira spinner no lugar da seta. CSS Modules não têm camada e vencem o `.btn`: no módulo, só layout (margem, `display`), nunca a aparência.

## 3. Fontes (`src/lib/fonts.ts`)

| Família | Variável next/font | Utilitário | Uso |
|---|---|---|---|
| Space Grotesk 500/600/700 | `--ff-display` | `font-display` | títulos, nome do hero (LCP, com preload) |
| Inter (variável) | `--ff-sans` | `font-sans` (padrão do body) | texto corrido (com preload) |
| JetBrains Mono 400/500/700 | `--ff-mono` | `font-mono` | terminal, rótulos, números, tags (sem preload) |

As três são arquivos próprios (`next/font/local`, `src/assets/fonts`): os variáveis "latin" do Google recortados para os caracteres do site e o intervalo de peso usado (60 KB em vez de 102 KB, no caminho do LCP). Texto novo com caractere fora do ASCII e do português cai na fonte do sistema: refaça o recorte com `scripts/fonts/subset.sh` e atualize o `unicode-range` em `fonts.ts`.

As imagens OG (`src/lib/og.tsx`) usam WOFF em `src/assets/og`: Space Grotesk 500/700 e um recorte próprio da JetBrains Mono 500 (`jetbrains-mono-og-500.woff`, com `≈` e `→`). **Marca:** o prompt `>` em escada de pixels e um bloco quadrado na linha de base (o cursor, que também é um nó do grafo), em lima sobre placa sólida #0A0C14 de **cantos cortados** (chanfro de 1/16 do lado, a linguagem do pixel-art; não usa a escala de raio) com aro fino #4A4D5C. **Um desenho só**, na grade de 16 de `src/lib/brand-mark.json` (`pixels16.rows` é a fonte; `platePath`, `ringPath`, `chevron` e `cursor` são as mesmas formas em vetor): o header usa `<BrandMark>` (`src/components/brand-mark.tsx`, o bloco pisca 4 vezes e fica aceso; volta a piscar no hover/foco, e o `>` anda 1 pixel da grade), as OGs desenham a mesma no canto e o `global-error` a repete no topo. Os ícones saem de `scripts/brand/build-icons.mjs`: a camada de 16 do favicon é a própria grade (pixel a pixel); o `icon.svg` ("any") é o mesmo vetor de chanfro 45° do header e dos PNG, sem crispEdges, com aro de 1 unidade em tamanho de aba e um `@media (min-width:64px)` interno que troca pelo aro fino de 1/32 (sem "cruz" de cantos entalhados a 180/512 nem degraus desiguais a 20/24 px); 32/48 do `.ico` e icon-192/512 são o vetor com o único hinting por tamanho no aro (1/32 do lado: 1 px a 32, 6 px a 192, 16 px a 512); apple-touch-icon (só em `public/`, sem a rota de convenção) sangra até a borda, sem chanfro nem aro (o iOS aplica a máscara); maskable com o glifo na zona segura; atalhos do manifest com ícone de 96 px por estudo, o glifo na cor do estudo, e `short_name` escrito à mão (`appShortName` em `seo.ts`, ≤ 12 caracteres, sem cortar palavra). O `.ico` e o `icon.svg` vão para `public/` e são declarados em `src/lib/site-icons.ts`, com o `.ico` anunciando `sizes="16x16 32x32 48x48"`. Manifest por idioma (`src/lib/manifest.ts`): PT em `/manifest.webmanifest`, EN em `/en/manifest.webmanifest` (start_url `/en`), com atalhos para os três estudos e capturas wide/narrow em `public/screenshots/` (refazer quando o hero mudar). As URLs das OGs levam `?v=<hash>` do texto que desenham e da marca (`ogVersion` em `src/lib/i18n.ts`; suba `OG_DESIGN_REV` ao mudar só o layout). A silhueta do grafo das OGs e do topo dos estudos (`src/lib/og-graph.json`, ~235 nós do layout real do hero, com o nó de cada estudo) sai de `scripts/brand/build-og-graph.mjs`: rode de novo quando o índice do mapa mudar; SEO, datas dos estudos e textos de compartilhamento ficam em `src/content/seo.ts`.

## 4. Conteúdo

- Use `import { content, type SiteContent } from "@/content"`. `content[lang]` é o dicionário, igual nos dois idiomas, factual e revisado. Ele inclui `home.hero`, `home.work`, `home.query`, `home.method`, `home.trajectory`, `home.stack`, `home.archive`, `home.contact`, `cases`, `caseOrder`, `nav`, `footer`, `sectionAnchors` e `legal`. Não invente números nem mude afirmações. Valem as seções "Honestidade" e "Voz" do BRIEF.
- **Strings novas** (rótulos de UI, comandos, boot) ficam num arquivo próprio do agente, no formato `Record<Locale, …>` com `pt` e `en`. Exemplos: `src/content/terminal.ts`, `src/content/hero.ts`, `src/content/chrome.ts` (este é da fundação). Não edite `pt.ts`, `en.ts` nem `types.ts`.
- Rotas e links: use `getPath(pageKey, lang)`, `sectionHref(lang, anchor)` e `casePath(lang, id)` de `@/lib/i18n` e `@/content`.
- **Âncoras da home:** as seções novas precisam usar `id={content[lang].sectionAnchors[<id>]}`, com os ids `trabalho`, `consulta`, `metodo`, `trajetoria`, `stack`, `arquivo` e `contato`. O header (indicador de seção ativa) e a paleta dependem disso.
- **Peso no cliente:** importar `@/content` num client component leva os dois idiomas para o bundle, umas 3 mil linhas. Prefira montar os dados no servidor e passá-los por props. Outra opção é um import dinâmico no cliente, como já se faz com `index.json` em `map-query.tsx`.
- Algoritmo real do mapa: `query(index, texto, { budgetTokens: 350 })` em `src/lib/map/query.ts`, sobre `src/content/map/index.json` (448 registros). Carregue o JSON com import dinâmico no cliente.

## 5. Contratos

### Layout (fundação)

`src/app/[lang]/layout.tsx` renderiza `<SiteChrome lang>` (`src/components/chrome/site-chrome.tsx`), nesta ordem:

```text
TerminalProvider
  skip-link · ProgressBar · SiteHeader
  {children}          ← cada página põe <PageShell> = <main id="conteudo">
  SiteFooter
  <Terminal variant="overlay" />  · <CommandPalette /> · <BootSequence />
```

O `global-not-found.tsx` usa o mesmo `SiteChrome`, com `boot={false}`. As páginas continuam envolvendo o conteúdo em `<PageShell lang page>`, que agora renderiza só o `<main>`. O header é sticky: o hero em tela cheia deve começar embaixo dele, ou usar `-mt-[var(--header-h)]` se precisar ir até o topo.

### Segurança e cabeçalhos (decisões conhecidas)

- **CSP com `script-src 'self' 'unsafe-inline'`**, sem nonce nem hash: nonce obriga renderização dinâmica (as 42 páginas deixam de ser estáticas), e os scripts inline do Next/RSC mudam a cada build. A mitigação é `script-src-attr 'none'` (nada de `onclick=` inline), `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'` e o `report-to` em `/api/csp-report`. Um scanner (Observatory, securityheaders) rebaixa só por isso; para A+ sem perder o estático, o caminho seria um pós-build que calcule os `sha256-` dos scripts inline. Aceito como está.
- **`x-middleware-rewrite`** aparece nas respostas reescritas pelo `proxy.ts` (PT em `/` → `/pt/…`). É do runtime do Next, não sai pelo `next.config`; inofensivo (não expõe nada além do prefixo `/pt`). Conferir num preview da Vercel com `curl -I`; se continuar, é conhecido e aceito.
- **Clique num registro do mapa**: `src/lib/map/click-query.ts` (`clickQuery` + `pinResult`) garante que todo registro clicado volte em primeiro (◆ "você clicou"), mesmo sem casamento no ranking. `npm run check:click-query` percorre os 448 registros e falha se algum ficar mudo.

### Hero (dono: agente do hero)

- `src/components/hero/hero.tsx`, com `export function Hero({ lang, dict }: { lang: Locale; dict: SiteContent })`. É um Server Component, e o texto (LCP) sai no HTML.
- A home chama `<Hero lang={lang} dict={content[lang]} />`.
- O visual do hero (Pilha Arquitetural Isométrica, three.js) fica em `src/components/hero/hero-stack.tsx` + `src/components/hero/stack/*`, com import dinâmico de `./stack/scene` dentro de um efeito (desktop: ociosidade depois do `load`; celular/tablet: com o palco ≥ 15 % à vista).
- Pôsteres estáticos da pilha (`public/hero/stack-{pt,en}-{wide,wide@2x,narrow}.avif`): quadro real da cena, mostrado antes dela carregar e no lugar dela sem WebGL / com Save-Data. Regerar sempre que o visual ou o enquadramento (`stack/layers.ts`, `FRAMES`) mudar: `npx next dev -p 3132` e, noutro terminal, `PLAYWRIGHT_MODULE=<…/playwright/index.mjs> npm run poster:stack -- http://localhost:3132` (usa `sharp`, que vem com o Next, e o Playwright com Chromium; o gancho `#stack-poster` só existe no `next dev`).
- Nomes do barramento: `highlightNodes`/`nodeId`/`GraphNodeId` são legados do grafo antigo e valem para o visual do hero; a visibilidade já tem nome neutro: `setHeroVisualVisible`/`isHeroVisualVisible`/`onHeroVisualVisibility` (ver o cabeçalho de `src/lib/graph-bus.ts`).

### Boot (dono: agente do hero)

- `src/components/boot-sequence.tsx`, com `export function BootSequence({ lang })`. É client e é montado uma vez no layout.
- Overlay em `z-[90]`, só na primeira visita da sessão, pulável e nunca com movimento reduzido. Dura no máximo 2,2 s.
- Não esconda o `<main>`: o LCP não pode depender do boot.

### Terminal e paleta (dono: agente do terminal)

- `src/components/terminal/terminal.tsx`, com `export function Terminal({ lang, variant: "inline" | "overlay" })`.
  - `overlay` é montado uma vez no layout e só aparece com `isOpen`.
  - `inline` é a seção da home: quem monta a home a inclui.
- `src/components/terminal/terminal-provider.tsx` exporta `TerminalProvider` e `useTerminal()`. O hook devolve:

  ```ts
  {
    lang; isOpen;
    openTerminal(cmd?: string); closeTerminal(); toggleTerminal();
    runCommand(cmd: string);              // abre o overlay e enfileira o comando em `pending`
    pending: { id: number; cmd: string } | null;
    consumeCommand(id: number);           // o <Terminal> que executar chama isto
    isPaletteOpen; openPalette(); closePalette(); togglePalette();
  }
  ```

  Atalhos globais (já implementados no provider): `` ` `` alterna o terminal (fora de campos de texto), Ctrl/⌘+K alterna a paleta e Esc fecha os dois. O agente pode mudar a implementação interna e acrescentar campos, mas **não pode remover nem renomear** os existentes. O header usa `openTerminal` e `openPalette`.
- `src/components/command-palette.tsx`, com `export function CommandPalette({ lang })`. É montada no layout e abre por `isPaletteOpen`. No celular, abre pelo botão "comandos" do header.

### Barramento do grafo (fundação, pronto): `src/lib/graph-bus.ts`

- **Id de nó:** `nodeId({ kind, path, key })`, que gera `` `${kind}:${path}:${key}` ``. Os registros do `index.json` não têm id. `kind:key` se repete (por exemplo, há dois `domain:empresa`), mas a tripla é única nos 448 registros. `QueryLine` de `query.ts` tem `kind`, `path` e `key`, então `nodeId(line)` funciona direto.
- Formato do registro: `{ kind, scope, key, path, symbol, methods, text }`. Os `kind` são `symbols` (245), `fact` (48), `route` (44), `dependency` (30), `domain` (25), `doc` (24), `script` (15), `section` (14) e `env` (3).
- API:
  - `highlightNodes(ids, { weights?, source?, durationMs? })`: com `ids` vazio, equivale a `clearHighlight()`.
  - `clearHighlight()`.
  - `onHighlight(cb: (e | null) => void) => unsubscribe`.
  - `getLastHighlight()`: o grafo que montar depois do pedido aplica o último destaque.
  - `setHeroVisualVisible(bool)`: a pilha do hero chama a partir do IntersectionObserver.
  - `isHeroVisualVisible()` e `onHeroVisualVisibility(cb)`.
- Fluxo: o terminal roda `query`, chama `highlightNodes(result.lines.map(nodeId), { weights: scores normalizados, source: "terminal" })` e, se `isHeroVisualVisible()`, avisa na saída. O grafo assina `onHighlight` e acende os nós.

## 6. Donos dos arquivos

| Arquivos | Dono |
|---|---|
| `package.json`, `src/app/globals.css`, `src/lib/fonts.ts`, `src/app/[lang]/layout.tsx`, `src/app/global-not-found.tsx`, `src/components/chrome/*`, `src/components/page-shell.tsx`, `src/lib/graph-bus.ts`, `src/content/chrome.ts`, `DESIGN-V2.md` | fundação |
| `src/components/hero/*`, `src/components/boot-sequence.tsx`, `src/content/hero.ts` (se precisar) | agente do hero |
| `src/components/terminal/*`, `src/components/command-palette.tsx`, `src/content/terminal.ts` | agente do terminal |
| demais seções da home, estudos, 404, legais (`home.tsx`, `case-study.tsx`, `not-found-view.tsx`...) | os agentes respectivos, definidos pelo orquestrador |

Dependências instaladas em versões exatas: `three@0.187.0` e `@types/three@0.187.0` (dev). O `motion` saiu (rodada v7): levava ~45 KB ao JS inicial de todas as páginas só para `useInView`, uma mola e uma troca de painel; use `useInView` de `@/components/fx/use-in-view`, WAAPI (`el.animate`) e o `<Reveal>`. Não adicione outras sem combinar.

Removidos: `theme-toggle.tsx`, o tema claro, o script anti-flash (`themeScript`) e os antigos `site-header.tsx` e `site-footer.tsx`. Os campos `nav.theme` em `types.ts` ficaram sem uso.
