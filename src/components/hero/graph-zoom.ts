/*
 * Entrada de zoom comum aos dois motores: roda do mouse ancorada no ponteiro
 * e pinça de dois dedos (zoom + arrasto pelo ponto médio).
 *
 * Regra para dar zoom com a roda sem sequestrar a rolagem da página (padrão
 * "mapa embutido"):
 * - Ctrl/⌘ + roda (e a pinça do trackpad) dão zoom sempre.
 * - No hero, a roda pura dá zoom depois que o grafo fica "ativo": um clique
 *   nele, ou o ponteiro parado sobre ele por um instante, com a página no
 *   topo e fora da coluna de texto. Enquanto alguém rola, o grafo não ativa.
 * - Ativo, a roda para baixo no enquadramento padrão (100%) devolve a rolagem
 *   para a página: o zoom nunca prende ninguém no hero. Tirar o ponteiro,
 *   rolar a página ou apertar Esc/teclas de rolagem desativa.
 * - No modo explorar (tela cheia), a roda dá zoom direto.
 */

export type ZoomHost = {
  canvas: HTMLCanvasElement;
  isExplore: () => boolean;
  /** Nível de zoom pedido (1 = enquadramento padrão). */
  level: () => number;
  /** factor > 1 aproxima. (x, y) em px do canvas: o ponto que fica parado. */
  zoomAt: (factor: number, x: number, y: number) => void;
  /** Arrasta a vista em px de tela. */
  panBy: (dx: number, dy: number) => void;
  /** Roda sem efeito sobre o grafo (no topo, sem ativar): a interface mostra a dica. */
  onHint?: () => void;
  /** O grafo passou a aceitar (ou deixou de aceitar) a roda pura. */
  onEngage?: (on: boolean) => void;
  /** Volta ao enquadramento padrão (a página rolou com o grafo ampliado). */
  reset?: () => void;
  /** Ponto (coordenadas do cliente) sobre o texto do hero: a roda ali nunca ativa o zoom. */
  blocked?: (clientX: number, clientY: number) => boolean;
  /** Elemento que recebe a roda (a seção do hero), para Ctrl+roda valer também sobre o texto. */
  surface?: HTMLElement | null;
};

export type ZoomInput = {
  /** Cada handler devolve true quando consumiu o evento (pinça em curso). */
  down: (e: PointerEvent) => boolean;
  move: (e: PointerEvent) => boolean;
  up: (e: PointerEvent) => boolean;
  pinching: () => boolean;
  dispose: () => void;
};

const DWELL_MS = 450;
const SCROLL_KEYS = new Set(["Escape", "PageDown", "PageUp", "ArrowDown", "ArrowUp", " ", "End", "Home", "Tab"]);

export function createZoomInput(host: ZoomHost): ZoomInput {
  const { canvas } = host;
  const surface = host.surface ?? canvas;
  const pts = new Map<number, { x: number; y: number }>();
  let pinch: { d: number; mx: number; my: number } | null = null;
  let engaged = false;
  let inside = false;
  let dwell: ReturnType<typeof setTimeout> | undefined;
  let armed = false;
  const last = { x: 0, y: 0 };

  const local = (e: { clientX: number; clientY: number }) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const geometry = () => {
    const [a, b] = [...pts.values()];
    return { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  };

  /* O hero está encostado no topo da janela (a página não foi rolada). A posição do hero
     no documento fica em cache (medida fora da rolagem, no resize): o handler de scroll
     só compara com window.scrollY e nunca força layout no meio do gesto. */
  let surfaceTop = 0;
  let measured = false;
  const measureTop = () => {
    surfaceTop = surface.getBoundingClientRect().top + window.scrollY;
    measured = true;
  };
  const atTop = () => {
    if (!measured) measureTop();
    return window.scrollY - surfaceTop < 8;
  };
  const onResize = () => {
    measured = false;
  };

  function setEngaged(on: boolean) {
    if (engaged === on) return;
    engaged = on;
    host.onEngage?.(on);
  }

  function arm() {
    clearTimeout(dwell);
    armed = true;
    dwell = setTimeout(() => {
      armed = false;
      if (inside && !host.isExplore() && atTop() && !host.blocked?.(last.x, last.y)) setEngaged(true);
    }, DWELL_MS);
  }

  function zoom(e: WheelEvent, floor?: number) {
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1;
    const dy = e.deltaY * unit;
    // Pinça no trackpad chega como ctrl+roda com deltas pequenos: mais sensível.
    const k = e.ctrlKey && Math.abs(dy) < 50 ? 0.011 : 0.0022;
    let factor = Math.exp(-Math.max(-300, Math.min(300, dy)) * k);
    if (floor !== undefined) {
      const lvl = host.level();
      if (lvl * factor < floor) factor = floor / lvl;
    }
    if (Math.abs(factor - 1) < 1e-4) return;
    const p = local(e);
    host.zoomAt(factor, p.x, p.y);
  }

  function onWheel(e: WheelEvent) {
    // Ctrl/⌘ + roda do mouse (passos de ~100) é o zoom da página do navegador, que
    // quem tem baixa visão usa: passa adiante. A pinça do trackpad também chega
    // com ctrlKey, mas em deltas pequenos e contínuos: essa é do grafo.
    const mod = e.ctrlKey || e.metaKey;
    const pinchWheel = mod && e.deltaMode === 0 && Math.abs(e.deltaY) < 50;
    if (mod && !pinchWheel) return;
    if (host.isExplore() || pinchWheel) {
      e.preventDefault();
      zoom(e);
      return;
    }
    if (e.target !== canvas) return;
    if (!engaged) {
      // Rolando: adia a ativação até a roda parar.
      if (inside) arm();
      if (e.deltaY < 0 && window.scrollY <= 0) host.onHint?.();
      return;
    }
    // Ativo: para baixo no enquadramento padrão, a página volta a rolar.
    if (e.deltaY > 0 && host.level() <= 1.001) {
      setEngaged(false);
      return;
    }
    e.preventDefault();
    zoom(e, 1);
  }

  function onMove(e: PointerEvent) {
    if (e.pointerType !== "mouse") return;
    inside = true;
    last.x = e.clientX;
    last.y = e.clientY;
    if (engaged) {
      if (host.blocked?.(e.clientX, e.clientY)) setEngaged(false);
      return;
    }
    arm();
  }

  function onDown(e: PointerEvent) {
    if (e.pointerType !== "mouse" || host.isExplore()) return;
    if (atTop() && !host.blocked?.(e.clientX, e.clientY)) setEngaged(true);
  }

  function onLeave() {
    inside = false;
    clearTimeout(dwell);
    armed = false;
    setEngaged(false);
  }

  function onScroll() {
    // Nada a desfazer (o caso de quase toda rolagem, com o hero longe): sai sem ler nada.
    if (!engaged && !armed && (host.isExplore() || host.level() <= 1.001)) return;
    if (!atTop()) {
      clearTimeout(dwell);
      armed = false;
      setEngaged(false);
      // Ninguém volta ao topo e encontra o grafo ampliado sem saber por quê.
      if (!host.isExplore()) host.reset?.();
    }
  }

  function onKey(e: KeyboardEvent) {
    if (engaged && SCROLL_KEYS.has(e.key)) setEngaged(false);
  }

  surface.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerleave", onLeave);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  window.addEventListener("keydown", onKey);

  return {
    down(e) {
      if (e.pointerType === "mouse") return false;
      pts.set(e.pointerId, local(e));
      if (pts.size === 2) {
        pinch = geometry();
        return true;
      }
      return pinch !== null;
    },
    move(e) {
      if (!pts.has(e.pointerId)) return false;
      pts.set(e.pointerId, local(e));
      if (!pinch || pts.size < 2) return pinch !== null;
      const g = geometry();
      host.zoomAt(g.d / pinch.d, g.mx, g.my);
      host.panBy(g.mx - pinch.mx, g.my - pinch.my);
      pinch = g;
      return true;
    },
    up(e) {
      const was = pinch !== null;
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      return was;
    },
    pinching: () => pinch !== null,
    dispose() {
      clearTimeout(dwell);
      setEngaged(false);
      surface.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
    },
  };
}
