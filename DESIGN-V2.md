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
| gradiente-assinatura | `--gradient-signature`, `--gradient-signature-wide` (versão em loop, para animar) | `.gradient-bg`, `.gradient-text`, `.gradient-border` |
| glow | `--glow-violet/cyan/lime/magenta` | `shadow-glow-violet` ... ou `.glow`, `.glow-cyan` ... |
| curvas | `--curve-out-expo`, `--curve-in-out-quart`, `--curve-spring` | `ease-out-expo`, `ease-in-out-quart`, `ease-spring` |
| layout | `--gutter` (16px no celular, até 40px), `--page-max` 80rem, `--measure` 68ch, `--header-h` 4rem, `--header-h-compact` 3.25rem | `px-gutter`, `max-w-page`, `max-w-measure`, `.container-page` |
| camadas | `--z-header` 40, `--z-progress` 50, `--z-overlay` 70 (terminal e paleta), `--z-boot` 90, `--z-grain` 100 | `z-[40]` etc. |
| cursor | `--cursor-x`, `--cursor-y` no `<html>`, em px da viewport, escritos pelo CursorGlow (só desktop) | use em `radial-gradient(... at var(--cursor-x) var(--cursor-y))` |

O `--text-3` do brief (#6B7194) foi ajustado para #7A80A6, porque o original dava 4,26:1 e não passava AA. O `--violet` puro dá 4,66:1 sobre `--bg`: use-o como texto só em tamanho grande. Para texto pequeno, use `--violet-text`.

**Escala tipográfica:** `text-mega` (hero, até 120px, tracking −0.045em), `text-display`, `text-h1`, `text-h2`, `text-h3`, `text-body-lg`, `text-body`, `text-small` e `text-label` (12px, tracking .08em). `text-mega`, `text-display` e os `h*` já vêm com line-height e tracking.

**Raios:** `rounded-card` (1rem) e `rounded-panel` (1.5rem).

**Animações:** `animate-gradient-pan` (junto com `.gradient-text` ou `.gradient-border`), `animate-blink`, `animate-pulse-glow`, `animate-marquee` (o conteúdo precisa estar duplicado; anima até −50%) e `animate-float`.

**Utilitários próprios** (todos aceitam variantes, por exemplo `hover:glow-cyan`):
`.container-page`, `.gradient-text`, `.gradient-bg`, `.gradient-border`, `.text-outline` (números gigantes em contorno), `.glow*`, `.text-glow`, `.grid-bg` (grade plana que esmaece nas bordas), `.grid-floor` (piso em perspectiva; aplique num filho absoluto de um pai com `overflow-hidden`), `.glass`, `.label-mono`, `.link-underline` (sublinhado com gradiente), `.tabular`, `.caret` (cursor de terminal lima piscando), `.skip-link`.

**Base:** o fundo fica no `<html>` e o `<body>` é transparente, para o CursorGlow (`-z-10`) aparecer. Os títulos `h1–h4` já saem em `font-display` 600, com `text-wrap: balance`. Os demais elementos de base:

- seleção em lima;
- foco visível com anel ciano e glow (`:focus-visible`);
- scrollbar com gradiente;
- grão em `body::after`;
- `scroll-padding-top` igual à altura do header.

**Botões (v3, `@layer components` em `globals.css`):** use sempre o sistema, nada de pílula feita à mão. `.btn` + uma variante: `.btn-primary` (tecla clara; o halo com o gradiente-assinatura aparece no hover), `.btn-secondary` (vidro escuro, borda ciano no hover), `.btn-terminal` (mono, lima: ações que abrem o terminal), `.btn-ghost` (sem moldura) ou `.btn-link` (texto com sublinhado em gradiente). Tamanhos `.btn-sm` / `.btn-lg`; `.btn-icon` para botão só de ícone (com `aria-label`). O ícone à direita vai num `<span class="btn-glyph">`, que desliza no hover. Estados prontos: `:active` afunda 1px, `:disabled`/`aria-disabled`, `[data-loading]` vira spinner no encaixe. CSS Modules não têm camada e vencem o `.btn`: no módulo, só layout (margem, `display`), nunca a aparência.

## 3. Fontes (`src/lib/fonts.ts`)

| Família | Variável next/font | Utilitário | Uso |
|---|---|---|---|
| Space Grotesk 500/600/700 | `--ff-display` | `font-display` | títulos, nome do hero (LCP, com preload) |
| Inter (variável) | `--ff-sans` | `font-sans` (padrão do body) | texto corrido (com preload) |
| JetBrains Mono 400/500/700 | `--ff-mono` | `font-mono` | terminal, rótulos, números, tags (sem preload) |

As três são arquivos próprios (`next/font/local`, `src/assets/fonts`): os variáveis "latin" do Google recortados para os caracteres do site e o intervalo de peso usado (60 KB em vez de 102 KB, no caminho do LCP). Texto novo com caractere fora do ASCII e do português cai na fonte do sistema: refaça o recorte com `scripts/fonts/subset.sh` e atualize o `unicode-range` em `fonts.ts`.

As TTFs das OG images (`src/assets/og`, `src/lib/og.tsx`) **ainda são as antigas**, Newsreader e Plex Mono. A troca não tem dono definido. Fica pendente para o orquestrador.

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
  skip-link · ProgressBar · CursorGlow · SiteHeader
  {children}          ← cada página põe <PageShell> = <main id="conteudo">
  SiteFooter
  <Terminal variant="overlay" />  · <CommandPalette /> · <BootSequence />
```

O `global-not-found.tsx` usa o mesmo `SiteChrome`, com `boot={false}`. As páginas continuam envolvendo o conteúdo em `<PageShell lang page>`, que agora renderiza só o `<main>`. O header é sticky: o hero em tela cheia deve começar embaixo dele, ou usar `-mt-[var(--header-h)]` se precisar ir até o topo.

### Hero (dono: agente do hero)

- `src/components/hero/hero.tsx`, com `export function Hero({ lang, dict }: { lang: Locale; dict: SiteContent })`. É um Server Component, e o texto (LCP) sai no HTML.
- A home chama `<Hero lang={lang} dict={content[lang]} />`.
- O grafo 3D fica num client component em `src/components/hero/*`, carregado com `next/dynamic({ ssr:false })` ou import dinâmico de `three` dentro de um efeito.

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
  - `setGraphVisible(bool)`: o grafo chama a partir do IntersectionObserver.
  - `isGraphVisible()` e `onGraphVisibility(cb)`.
- Fluxo: o terminal roda `query`, chama `highlightNodes(result.lines.map(nodeId), { weights: scores normalizados, source: "terminal" })` e, se `isGraphVisible()`, avisa na saída. O grafo assina `onHighlight` e acende os nós.

## 6. Donos dos arquivos

| Arquivos | Dono |
|---|---|
| `package.json`, `src/app/globals.css`, `src/lib/fonts.ts`, `src/app/[lang]/layout.tsx`, `src/app/global-not-found.tsx`, `src/components/chrome/*`, `src/components/page-shell.tsx`, `src/lib/graph-bus.ts`, `src/content/chrome.ts`, `DESIGN-V2.md` | fundação |
| `src/components/hero/*`, `src/components/boot-sequence.tsx`, `src/content/hero.ts` (se precisar) | agente do hero |
| `src/components/terminal/*`, `src/components/command-palette.tsx`, `src/content/terminal.ts` | agente do terminal |
| demais seções da home, estudos, 404, legais (`home.tsx`, `case-study.tsx`, `not-found-view.tsx`...) | os agentes respectivos, definidos pelo orquestrador |

Dependências instaladas em versões exatas: `three@0.187.0` e `@types/three@0.187.0` (dev). O `motion` saiu (rodada v7): levava ~45 KB ao JS inicial de todas as páginas só para `useInView`, uma mola e uma troca de painel; use `useInView` de `@/components/fx/use-in-view`, WAAPI (`el.animate`) e o `<Reveal>`. Não adicione outras sem combinar.

Removidos: `theme-toggle.tsx`, o tema claro, o script anti-flash (`themeScript`) e os antigos `site-header.tsx` e `site-footer.tsx`. Os campos `nav.theme` em `types.ts` ficaram sem uso.
