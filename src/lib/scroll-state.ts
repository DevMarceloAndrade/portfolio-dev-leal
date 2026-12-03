/**
 * Estado "rolando agora" compartilhado (um listener passivo só para a página toda).
 * Vídeos usam para pausar enquanto a página rola e voltar ~180 ms depois que ela para:
 * na rolagem, a GPU fica livre para rasterizar o conteúdo que entra.
 */
type Listener = (scrolling: boolean) => void;

const listeners = new Set<Listener>();
let scrolling = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let bound = false;

let raf = 0;

function onScroll() {
  if (!scrolling) {
    scrolling = true;
    /* Os ouvintes (ScrollCalm lê document.getAnimations(), a vitrine pausa vídeos) rodam
       no quadro seguinte, não dentro do evento: o primeiro quadro do gesto fica livre. */
    if (!raf)
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (scrolling) listeners.forEach((l) => l(true));
      });
  }
  clearTimeout(timer);
  timer = setTimeout(() => {
    scrolling = false;
    listeners.forEach((l) => l(false));
  }, 180);
}

export function isScrolling(): boolean {
  return scrolling;
}

export function onScrollState(listener: Listener): () => void {
  if (!bound && typeof window !== "undefined") {
    window.addEventListener("scroll", onScroll, { passive: true });
    bound = true;
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
