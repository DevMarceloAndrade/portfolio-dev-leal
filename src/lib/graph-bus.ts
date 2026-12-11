/**
 * Barramento de eventos do visual do hero (cliente). Sem React, sem dependências:
 * o terminal, a paleta e as seções publicam; o hero assina.
 *
 * Nomes legados: o hero era um grafo vivo de nós e hoje é a Pilha Arquitetural
 * Isométrica. `highlightNodes`/`nodeId` seguem valendo (consultas do mapa acendem o RAG;
 * comandos de camada mandam `layer:<id>` com source "terminal-layer"), e
 * `setHeroVisualVisible`/`isHeroVisualVisible` dizem se o visual do hero (a pilha) está na
 * tela.
 *
 * Identidade de nó: os registros de `src/content/map/index.json` não têm campo
 * `id`, e `kind:key` se repete (ex.: dois `domain:empresa`). A tripla
 * `kind`, `path`, `key` é única nos 448 registros, então o id de nó é
 * `${kind}:${path}:${key}` — use sempre `nodeId()` para montá-lo, tanto a partir
 * de um `MapRecord` quanto de uma `QueryLine` de `src/lib/map/query.ts`
 * (ambos têm kind, path e key).
 *
 * Os módulos são seguros no servidor: nada toca `window` no carregamento.
 */

export type GraphNodeId = string;

export type NodeRef = { kind: string; path: string; key: string };

export type HighlightEvent = {
  /** Nós a acender, na ordem de relevância (o primeiro é o mais forte). */
  ids: GraphNodeId[];
  /** Pesos opcionais 0..1 alinhados a `ids` (ex.: score normalizado). */
  weights?: number[];
  /** Rótulos opcionais alinhados a `ids` (ex.: "#1 fila · 42"), escritos ao lado dos nós acesos. */
  labels?: string[];
  /** Quem pediu ("terminal", "palette", "section:foco"...). Só informativo. */
  source?: string;
  /** Depois deste tempo o grafo apaga sozinho. Omitido: fica até clearHighlight(). */
  durationMs?: number;
};

export function nodeId(ref: NodeRef): GraphNodeId {
  return `${ref.kind}:${ref.path}:${ref.key}`;
}

type Listener<T> = (value: T) => void;

function channel<T>() {
  const listeners = new Set<Listener<T>>();
  return {
    emit(value: T) {
      for (const l of listeners) l(value);
    },
    on(cb: Listener<T>): () => void {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
  };
}

const highlight = channel<HighlightEvent | null>();
const visibility = channel<boolean>();

let lastHighlight: HighlightEvent | null = null;
let heroVisualVisible = false;

/** Acende nós do grafo. `ids` vazio equivale a clearHighlight(). */
export function highlightNodes(ids: GraphNodeId[], opts: Omit<HighlightEvent, "ids"> = {}): void {
  if (ids.length === 0) {
    clearHighlight();
    return;
  }
  lastHighlight = { ids, ...opts };
  highlight.emit(lastHighlight);
}

/** Apaga o destaque atual. O assinante recebe `null`. */
export function clearHighlight(): void {
  lastHighlight = null;
  highlight.emit(null);
}

/** Assina destaques. Devolve a função de cancelamento (use no cleanup do efeito). */
export function onHighlight(cb: (event: HighlightEvent | null) => void): () => void {
  return highlight.on(cb);
}

/** Último destaque publicado (para o grafo que monta depois do pedido). */
export function getLastHighlight(): HighlightEvent | null {
  return lastHighlight;
}

/** O visual do hero (a pilha) informa se está visível na viewport (IntersectionObserver). */
export function setHeroVisualVisible(visible: boolean): void {
  if (visible === heroVisualVisible) return;
  heroVisualVisible = visible;
  visibility.emit(visible);
}

/** O terminal pergunta se o visual do hero está à vista (gaveta lateral, "veja a camada acesa"). */
export function isHeroVisualVisible(): boolean {
  return heroVisualVisible;
}

export function onHeroVisualVisibility(cb: (visible: boolean) => void): () => void {
  return visibility.on(cb);
}
