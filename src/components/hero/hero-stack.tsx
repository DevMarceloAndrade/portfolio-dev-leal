"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import type { ArchStackStrings, StackLayer, StackLayerId } from "@/content/hero";
import { clearHighlight, getLastHighlight, onHighlight, setHeroVisualVisible, type HighlightEvent } from "@/lib/graph-bus";
import { onScrollState } from "@/lib/scroll-state";
import { useTerminal } from "../terminal/terminal-provider";
import { fitFrame, LAYER_IDS, pickLayer, project, REST_CAM, restAnchors, TAG_X, topY, type Anchors, type StageMode } from "./stack/layers";
import type { StackScene } from "./stack/scene";
import styles from "./hero-stack.module.css";

/*
 * Pilha Arquitetural Isométrica do hero. O que sai no HTML do servidor: a caixa do palco
 * (proporção fixa, sem CLS), as etiquetas acessíveis já na posição de repouso, as guias e
 * o colchete em SVG e a barra de status. Depois da hidratação, um pôster (quadro real da
 * cena, pintado num <canvas>: não concorre ao LCP) cobre o palco; na ociosidade após o
 * `load` (no celular, quando o palco chega perto da tela) entra a cena WebGL por cima.
 * Sem WebGL, com Save-Data ou pouca memória: fica o pôster, e tudo continua funcionando.
 */

const REST: Record<StageMode, Anchors> = { wide: restAnchors("wide"), narrow: restAnchors("narrow") };

const FIT = { wide: fitFrame("wide"), narrow: fitFrame("narrow") };
/** Abaixo disto o terminal abre como folha por cima da pilha (ver terminal-client). */
const SHEET_MQ = "(max-width: 1023px)";
/** Centro de cada placa (fallback sem WebGL: o tronco CSS desce até a camada acesa). */
const CENTER_Y: Record<StageMode, number[]> = {
  wide: LAYER_IDS.map((_, i) => project(FIT.wide, 0, topY(i), 0)[1]),
  narrow: LAYER_IDS.map((_, i) => project(FIT.narrow, 0, topY(i), 0)[1]),
};
const CENTER_X: Record<StageMode, number> = { wide: project(FIT.wide, 0, 0, 0)[0], narrow: project(FIT.narrow, 0, 0, 0)[0] };

const f3 = (v: number) => (v * 1000).toFixed(1);

function leadPoints(cx: number, cy: number, ty: number): string {
  // guia curta: sai do canto e encosta na etiqueta. Se a placa levitou (ou a etiqueta saiu de
  // baixo da ficha), dobra num cotovelo de 90° rente ao canto: horizontal, vertical, horizontal
  const end = TAG_X - 0.006;
  const ex = Math.min(cx + 0.014, end - 0.012);
  return `${f3(cx + 0.008)},${f3(cy)} ${f3(ex)},${f3(cy)} ${f3(ex)},${f3(ty)} ${f3(end)},${f3(ty)}`;
}
function bracketPath(a: [number, number], b: [number, number]): string {
  const bx = Math.min(a[0], b[0]) - 0.032;
  return `M${f3(bx + 0.016)},${f3(a[1])} H${f3(bx)} V${f3(b[1])} H${f3(bx + 0.016)}`;
}

function fill(t: string, map: Record<string, string>): string {
  return t.replace(/\{(\w+)\}/g, (_, k: string) => map[k] ?? "");
}

type Idle = Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };

/**
 * Desktop: ociosidade depois do `load`. Celular/tablet: depois do `load` e com o palco de
 * fato na tela (≥ 15 % à vista, sem margem): o chunk do three (~150 KB gzip) não baixa
 * enquanto a pessoa ainda lê o texto do hero, e o pôster cobre até lá.
 */
function whenReady(el: HTMLElement, mobile: boolean, cb: () => void): () => void {
  const w = window as Idle;
  let done = false;
  let idleId = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let io: IntersectionObserver | undefined;
  const fire = () => {
    if (done) return;
    done = true;
    cb();
  };
  const idle = () => {
    if (w.requestIdleCallback) idleId = w.requestIdleCallback(fire, { timeout: 1500 });
    else timer = setTimeout(fire, 300);
  };
  const afterLoad = () => {
    if (!mobile) return idle();
    io = new IntersectionObserver(
      (en) => {
        if (en.some((e) => e.isIntersecting)) {
          io?.disconnect();
          idle();
        }
      },
      { rootMargin: "0px", threshold: 0.15 },
    );
    io.observe(el);
  };
  if (document.readyState === "complete") afterLoad();
  else window.addEventListener("load", afterLoad, { once: true });
  return () => {
    done = true;
    window.removeEventListener("load", afterLoad);
    io?.disconnect();
    if (idleId && w.cancelIdleCallback) w.cancelIdleCallback(idleId);
    clearTimeout(timer);
  };
}

type SceneState = { mode: StageMode; hover: number; lit: number; paused: boolean; reduced: boolean };
function applyState(api: StackScene, s: SceneState) {
  api.setReduced(s.reduced);
  api.setMode(s.mode);
  api.setHover(s.hover);
  api.setLit(s.lit);
  api.setPaused(s.paused);
}

/**
 * three r187 exige WebGL2. O contexto do teste já nasce com os atributos do renderer e é
 * entregue à cena (criar contexto custa caro: não se cria dois). Sem cena, é liberado.
 */
function probeWebGL(lowGpu: boolean): { canvas: HTMLCanvasElement; gl: WebGL2RenderingContext } | null {
  try {
    const canvas = document.createElement("canvas");
    // toque/tela estreita: "low-power" (notebook com 2 GPUs não acorda a dedicada só para o hero)
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: true,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
      powerPreference: lowGpu ? "low-power" : "high-performance",
      failIfMajorPerformanceCaveat: false,
    });
    return gl ? { canvas, gl } : null;
  } catch {
    return null;
  }
}

function lowPower(): boolean {
  const n = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  return !!n.connection?.saveData || (typeof n.deviceMemory === "number" && n.deviceMemory <= 2);
}

/** Rede lenta (2G/3G efetivo): o eco decorativo do celular não vale os ~50 KB. */
function slowNet(): boolean {
  const t = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection?.effectiveType;
  return !!t && /(^|-)(2g|3g)$/.test(t);
}

/** Mapeia eventos do graph-bus para a camada acesa: comandos de camada ou consulta (RAG). */
function litFromEvent(e: HighlightEvent | null): { id: StackLayerId | null; cmd: string | null; query: boolean } {
  if (!e || e.ids.length === 0) return { id: null, cmd: null, query: false };
  if (e.source === "terminal-layer") {
    const id = e.ids[0]!.replace(/^layer:/, "") as StackLayerId;
    if ((LAYER_IDS as readonly string[]).includes(id)) return { id, cmd: e.labels?.[0] ?? null, query: false };
    return { id: null, cmd: null, query: false };
  }
  return { id: "rag", cmd: null, query: true };
}

export function HeroStack({
  strings,
  lang,
  backdrop,
}: {
  strings: ArchStackStrings;
  lang: "pt" | "en";
  /** Desenho estático atrás da pilha (a planta técnica, do servidor), na escala do palco. */
  backdrop?: ReactNode;
}) {
  const { runCommand, isOpen: terminalOpen } = useTerminal();
  const rootRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const posterRef = useRef<HTMLCanvasElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const leadRefs = useRef<(SVGPolylineElement | null)[]>([]);
  const dotRefs = useRef<(SVGPathElement | null)[]>([]);
  const bracketRef = useRef<SVGPathElement>(null);
  const tagRefs = useRef<(HTMLButtonElement | null)[]>([]);
  /**
   * Desktop: deslocamento vertical (fração da altura do palco) de cada etiqueta que a ficha
   * cobriria. A etiqueta sai de baixo dela (acima ou abaixo) e a guia dobra até lá.
   */
  const tagShift = useRef<number[]>([0, 0, 0, 0]);
  const shiftAnim = useRef(0);
  /** Espelho da mídia de movimento reduzido (o estado só chega depois da 1ª microtarefa). */
  const reducedRef = useRef(false);
  /** Caixa do palco em px de viewport, atualizada no resize/rolagem (não lida a cada pointermove). */
  const viewRect = useRef<DOMRect | null>(null);
  const panelRect = useRef<DOMRect | null>(null);
  const apiRef = useRef<StackScene | null>(null);
  const pointerType = useRef<string>("mouse");
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const runTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lostTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const overPanel = useRef(false);
  /**
   * Desktop: o ponteiro está na coluna das etiquetas (sobre uma delas, a ficha ou os vãos,
   * dentro da faixa vertical delas). Segura o hover (a ficha não fecha enquanto é lida), faz
   * a etiqueta alcançada ficar onde está (place) e o clique no vão executar a camada.
   */
  const inColumn = useRef(false);
  /** A pilha está na tela (IO): entregue à cena quando ela monta depois. */
  const visibleRef = useRef(true);
  const uid = useId();
  const anchorsRef = useRef<Anchors>(REST.wide);
  const sceneState = useRef<SceneState>({ mode: "wide", hover: -1, lit: -1, paused: false, reduced: false });

  // null até ler a mídia (o HTML do servidor sai no modo largo; o CSS já arruma o estreito)
  const [modeState, setMode] = useState<StageMode | null>(null);
  const mode: StageMode = modeState ?? "wide";
  const [reduced, setReduced] = useState(false);
  const [coarse, setCoarse] = useState(false);
  /** Desktop (≥ 1024 px): a ficha abre no hover, ancorada na etiqueta da camada. */
  const [desk, setDesk] = useState(false);
  /**
   * Movimento reduzido: o pôster (um quadro real da cena) basta até a pessoa interagir com a
   * pilha (hover, foco, toque) ou pedir "animar"; só então a cena WebGL é baixada.
   */
  const [wantScene, setWantScene] = useState(false);
  const [hover, setHover] = useState<number>(-1);
  const [selected, setSelected] = useState<number>(-1);
  const [lit, setLit] = useState<{ i: number; cmd: string | null; query: boolean }>({ i: -1, cmd: null, query: false });
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [roving, setRoving] = useState(0);
  const [epoch, setEpoch] = useState(0);
  const epochRef = useRef(0);
  /** A dica de uso some depois da primeira inspeção (já cumpriu o papel). */
  const [learned, setLearned] = useState(false);

  const layers = strings.layers;
  const inspected = hover >= 0 ? hover : selected;
  // abaixo de 1024 px a ficha entra em fluxo sob o palco: só abre por toque, clique ou foco
  // (abrir no hover empurraria a página a cada movimento do mouse)
  // gaveta do terminal aberta no desktop: a saída do comando já está nela; a ficha sai
  const panelIdx = desk ? (terminalOpen ? -1 : inspected) : selected;
  const L: StackLayer | undefined = panelIdx >= 0 ? layers[panelIdx] : undefined;

  // preferências do aparelho (depois da montagem: o HTML do servidor é o mesmo para todos)
  useEffect(() => {
    const mqW = matchMedia("(min-width: 640px)");
    const mqR = matchMedia("(prefers-reduced-motion: reduce)");
    const mqC = matchMedia("(pointer: coarse)");
    const mqD = matchMedia("(min-width: 1024px)");
    reducedRef.current = mqR.matches;
    const sync = () => {
      reducedRef.current = mqR.matches;
      setMode(mqW.matches ? "wide" : "narrow");
      setReduced(mqR.matches);
      setCoarse(mqC.matches);
      setDesk(mqD.matches);
    };
    queueMicrotask(sync);
    const all = [mqW, mqR, mqC, mqD];
    all.forEach((m) => m.addEventListener("change", sync));
    return () => all.forEach((m) => m.removeEventListener("change", sync));
  }, []);

  useEffect(() => {
    if (reduced) queueMicrotask(() => setPaused(true));
  }, [reduced]);

  // guias e colchete: escritos direto no DOM (a cena chama a cada quadro em que mudam)
  const drawGuides = useCallback((a: Anchors) => {
    anchorsRef.current = a;
    const rest = REST.wide;
    a.corners.forEach(([cx, cy], i) => {
      leadRefs.current[i]?.setAttribute("points", leadPoints(cx, cy, rest.corners[i]![1] + tagShift.current[i]!));
      dotRefs.current[i]?.setAttribute("d", `M${f3(cx + 0.004)},${f3(cy)}h0.01`);
    });
    bracketRef.current?.setAttribute("d", bracketPath(a.bracket[0], a.bracket[1]));
  }, []);

  // pôster: quadro real da cena no idioma da página (gerado do próprio WebGL, AVIF), pintado
  // num canvas. Com a cena no ar, o canvas solta a memória (≈7 MB em DPR 2) e para de
  // redesenhar; se o contexto cair, a cena volta a não estar pronta e o pôster renasce.
  useEffect(() => {
    const cv = posterRef.current;
    const view = viewRef.current;
    if (!cv || !view || !modeState) return;
    if (ready) {
      const t = setTimeout(() => {
        cv.width = cv.height = 0;
        delete cv.dataset.on;
      }, 1600);
      return () => clearTimeout(t);
    }
    let img: HTMLImageElement | null = null;
    let alive = true;
    const draw = () => {
      if (!img || !alive) return;
      const r = view.getBoundingClientRect();
      const d = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(r.width * d));
      const h = Math.max(1, Math.round(r.height * d));
      const paint = (src: CanvasImageSource) => {
        if (!alive) return;
        cv.width = w;
        cv.height = h;
        const g = cv.getContext("2d");
        if (!g) return;
        g.imageSmoothingQuality = "high";
        g.drawImage(src, 0, 0, w, h);
        cv.dataset.on = "";
      };
      // o redimensionamento sai da thread principal (como no eco do celular); sem a API, drawImage
      if (typeof createImageBitmap === "function")
        createImageBitmap(img, { resizeWidth: w, resizeHeight: h, resizeQuality: "high" })
          .then((bm) => {
            paint(bm);
            bm.close();
          })
          .catch(() => img && paint(img));
      else paint(img);
    };
    const hi = (window.devicePixelRatio || 1) > 1.25 && modeState === "wide";
    const src = `/hero/stack-${lang}-${modeState}${hi ? "@2x" : ""}.avif`;
    const load = () => {
      const im = new Image();
      im.decoding = "async";
      (im as HTMLImageElement & { fetchPriority?: string }).fetchPriority = "low";
      im.src = src;
      im.decode()
        .then(() => {
          img = im;
          draw();
        })
        .catch(() => {});
    };
    // celular/tablet: a pilha fica abaixo da dobra; o pôster só desce quando ela se aproxima
    let io: IntersectionObserver | undefined;
    if (matchMedia(SHEET_MQ).matches) {
      io = new IntersectionObserver(
        (en) => {
          if (en.some((e) => e.isIntersecting)) {
            io?.disconnect();
            load();
          }
        },
        { rootMargin: "400px 0px" },
      );
      io.observe(view);
    } else load();
    const ro = new ResizeObserver(draw);
    ro.observe(view);
    return () => {
      alive = false;
      io?.disconnect();
      ro.disconnect();
    };
  }, [modeState, lang, ready]);

  // cena WebGL: importada sob demanda, montada uma vez por idioma/época
  useEffect(() => {
    const host = hostRef.current;
    const root = rootRef.current;
    if (!host || !root) return;
    if (lowPower()) {
      queueMicrotask(() => setFallback(true));
      return;
    }
    const reducedNow = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedNow && !wantScene) return;
    let cancelled = false;
    const mobile = matchMedia("(max-width: 1023px)").matches;
    const coarseNow = matchMedia("(pointer: coarse)").matches;
    const modeNow: StageMode = matchMedia("(min-width: 640px)").matches ? "wide" : "narrow";
    const fam = getComputedStyle(document.documentElement).getPropertyValue("--ff-mono").trim();
    const font = `${fam ? `${fam}, ` : ""}ui-monospace, monospace`;
    const lowGpu = coarseNow || mobile;
    // pedido explícito (movimento reduzido): monta já, sem esperar ociosidade nem rolagem
    const start = reducedNow ? (cb: () => void) => (queueMicrotask(cb), () => {}) : (cb: () => void) => whenReady(root, mobile, cb);
    let probe: ReturnType<typeof probeWebGL> = null;
    let idleId = 0;
    const nextIdle = () =>
      new Promise<void>((res, rej) => {
        const w = window as Idle;
        const go = () => (cancelled ? rej(new Error("cancelled")) : res());
        if (w.requestIdleCallback) idleId = w.requestIdleCallback(go, { timeout: 800 });
        else setTimeout(go, 50);
      });
    const stop = start(() => {
      // o teste de WebGL2 vem antes do import: sem ele (GPU na lista de bloqueio, WebGL
      // desligado) o chunk do three nem baixa. O contexto do teste é entregue à cena; a
      // avaliação do chunk (three + cena) fica numa tarefa de ociosidade à parte
      // (import("three") à parte desligaria o tree-shaking do three)
      probe = probeWebGL(lowGpu);
      if (!probe) {
        if (!cancelled) setFallback(true);
        return;
      }
      const ctx = probe;
      import("./stack/scene")
        .then(async ({ mountStack }) => {
          await nextIdle();
          return mountStack({
            host,
            probe: ctx,
            layers,
            mode: modeNow,
            reduced: reducedNow,
            coarse: coarseNow,
            lowGpu,
            font,
            // pôster já pintado: a cena entra na pose de repouso, sem a entrada animada (as
            // placas descendo por cima do pôster seriam uma imagem dupla)
            intro: posterRef.current?.dataset.on === undefined,
            onAnchors: drawGuides,
            onReady: () => setReady(true),
            onLost: () => {
              if (cancelled) return;
              setReady(false);
              apiRef.current?.destroy();
              apiRef.current = null;
              clearTimeout(lostTimer.current);
              // duas remontagens já falharam: fica o pôster (com o tronco CSS do fluxo aceso)
              if (epochRef.current >= 2) {
                setFallback(true);
                return;
              }
              lostTimer.current = setTimeout(() => {
                epochRef.current += 1;
                setEpoch(epochRef.current);
              }, 900);
            },
            isCancelled: () => cancelled,
          });
        })
        .then((api) => {
          if (!api) {
            if (!cancelled) setFallback(true);
            return;
          }
          if (cancelled) return api.destroy();
          apiRef.current = api;
          setFallback(false);
          applyState(api, sceneState.current);
          api.setVisible(visibleRef.current);
          // geração do pôster estático (public/hero/stack-*.avif, scripts/stack-poster.mjs) e
          // contador de quadros: só no `next dev` (o minificador tira o ramo do build)
          if (process.env.NODE_ENV !== "production" && (location.hash === "#stack-poster" || location.hash === "#stack-debug")) {
            const w = window as Window & { __stackSnapshot?: () => string; __stackFrames?: () => number };
            w.__stackSnapshot = () => api.snapshot();
            w.__stackFrames = () => api.frames();
          }
        })
        .catch(() => {
          probe?.gl.getExtension("WEBGL_lose_context")?.loseContext();
          if (!cancelled) setFallback(true);
        });
    });
    return () => {
      cancelled = true;
      stop();
      const w = window as Idle;
      if (idleId && w.cancelIdleCallback) w.cancelIdleCallback(idleId);
      clearTimeout(lostTimer.current);
      apiRef.current?.destroy();
      apiRef.current = null;
      setReady(false);
    };
  }, [layers, drawGuides, epoch, wantScene]);

  // estado React → cena (guardado num ref para a cena que monta depois)
  useEffect(() => {
    sceneState.current = { mode, hover: inspected, lit: lit.i, paused, reduced };
    if (apiRef.current) applyState(apiRef.current, sceneState.current);
  }, [mode, inspected, lit.i, paused, reduced]);

  // fora da tela: pausa a cena e avisa o terminal (gaveta lateral só com a pilha à vista)
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([en]) => {
        const v = !!en?.isIntersecting;
        visibleRef.current = v;
        // a planta atrás da pilha (CSS) também para o pulso fora da tela
        el.toggleAttribute("data-off", !v);
        apiRef.current?.setVisible(v);
        setHeroVisualVisible(v);
      },
      { threshold: 0.06 },
    );
    io.observe(el);
    const off = onScrollState((s) => apiRef.current?.setScrolling(s));
    return () => {
      io.disconnect();
      off();
      setHeroVisualVisible(false);
    };
  }, []);

  // terminal → pilha: `agentes`, `mcp`, `memoria`, `consulta …` acendem a camada
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const apply = (e: HighlightEvent | null) => {
      clearTimeout(timer);
      const r = litFromEvent(e);
      setLit({ i: r.id ? LAYER_IDS.indexOf(r.id) : -1, cmd: r.cmd, query: r.query });
      // um comando acendeu o fluxo: ele vira o único destaque da pilha (o hover ou a seleção
      // que sobraram de um clique anterior, com o terminal já aberto, saem junto)
      if (e && e.ids.length) {
        clearTimeout(hoverTimer.current);
        setHover(-1);
        setSelected(-1);
      }
      if (e?.durationMs)
        timer = setTimeout(() => {
          if (getLastHighlight() === e) clearHighlight();
        }, e.durationMs);
    };
    const lastEv = getLastHighlight();
    if (lastEv) queueMicrotask(() => apply(lastEv));
    const off = onHighlight(apply);
    return () => {
      clearTimeout(timer);
      off();
    };
  }, []);

  // gaveta do terminal aberta no desktop: o texto do hero recua e a pilha ocupa o palco livre
  useEffect(() => {
    const section = rootRef.current?.closest("section");
    if (!section) return;
    const wide = matchMedia("(min-width: 1024px)").matches;
    viewRect.current = null;
    if (terminalOpen && wide) {
      section.setAttribute("data-focus", "true");
      // a pilha desliza para longe do cursor: a ficha (o terminal já mostra a saída) e o
      // hover que ficou para trás saem junto
      clearTimeout(hoverTimer.current);
      queueMicrotask(() => {
        setHover(-1);
        setSelected(-1);
      });
    } else section.removeAttribute("data-focus");
  }, [terminalOpen]);

  // fechar o terminal (Esc) não apaga o fluxo, em nenhum aparelho: o resultado do comando
  // fica aceso na pilha até "limpar fluxo" (ou Esc na barra das etiquetas). O terminal
  // devolve o foco a quem o abriu; se o último comando acendeu outra camada, o foco (e o
  // roving da toolbar) vão para a etiqueta dela, e a ficha que abre é a da camada acesa.
  const wasOpen = useRef(terminalOpen);
  useEffect(() => {
    const closed = wasOpen.current && !terminalOpen;
    wasOpen.current = terminalOpen;
    if (!closed || lit.i < 0) return;
    const to = lit.i;
    // microtarefa: depois do efeito do terminal que devolve o foco (mesmo commit), antes da pintura
    queueMicrotask(() => {
      const tags = tagRefs.current;
      const at = tags.findIndex((t) => t === document.activeElement);
      if (at < 0 || at === to) return;
      setRoving(to);
      tags[to]?.focus({ preventScroll: true });
    });
  }, [terminalOpen, lit.i]);

  useEffect(
    () => () => {
      clearTimeout(runTimer.current);
      clearTimeout(hoverTimer.current);
      clearTimeout(lostTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (inspected >= 0 && !learned) queueMicrotask(() => setLearned(true));
  }, [inspected, learned]);

  // ficha (desktop): sobreposta à coluna das etiquetas, presa à da camada inspecionada, logo
  // abaixo dela (ou acima, se for o lado que mexe menos nas outras ou o único que cabe antes
  // da legenda), com um conector curto até ela. Nenhuma etiqueta fica escondida: a que a
  // ficha cobriria sai de baixo dela (para o lado de fora da ficha) e a guia dela dobra num
  // cotovelo até lá; só sem espaço nenhum ela esmaece por baixo (com guia e ponto juntos).
  // Nunca sai da coluna do container pela direita nem passa sob a cápsula do header.
  useLayoutEffect(() => {
    const el = panelRef.current;
    const tags = tagRefs.current;
    // coberta: a etiqueta e a guia somem sob a ficha. Solta: a etiqueta fica à vista, mas a
    // guia dela passaria por baixo da ficha (palco estreito, a ficha encosta nos cantos das
    // placas): guia e ponto saem, em vez de um conector entrando na ficha
    const cover = (hit: number[], loose: number[] = []) =>
      tags.forEach((t, k) => {
        const on = hit.includes(k);
        t?.toggleAttribute("data-covered", on);
        const g = leadRefs.current[k]?.parentElement;
        g?.toggleAttribute("data-covered", on);
        g?.toggleAttribute("data-loose", !on && loose.includes(k));
      });
    // desloca as etiquetas (px) num deslize curto, guia e etiqueta no mesmo quadro
    const shift = (px: number[], vh: number) => {
      cancelAnimationFrame(shiftAnim.current);
      // a etiqueta deslocada esmaece (com a guia): continua clicável, mas não se lê como a
      // etiqueta de outra placa enquanto a ficha está aberta
      px.forEach((v, k) => {
        const on = Math.abs(v) >= 0.5 && k !== panelIdx;
        tags[k]?.toggleAttribute("data-moved", on);
        leadRefs.current[k]?.parentElement?.toggleAttribute("data-moved", on);
      });
      const from = tagShift.current.map((f) => f * vh);
      if (px.every((v, k) => Math.abs(v - from[k]!) < 0.5)) return;
      const t0 = performance.now();
      const dur = reducedRef.current ? 0 : 200;
      const step = (now: number) => {
        const p = dur ? Math.min(1, (now - t0) / dur) : 1;
        const e = 1 - (1 - p) ** 3;
        px.forEach((to, k) => {
          const v = from[k]! + (to - from[k]!) * e;
          tagShift.current[k] = vh ? v / vh : 0;
          if (Math.abs(v) < 0.25) tags[k]?.style.removeProperty("--dy");
          else tags[k]?.style.setProperty("--dy", `${v.toFixed(1)}px`);
        });
        drawGuides(anchorsRef.current);
        if (p < 1) shiftAnim.current = requestAnimationFrame(step);
      };
      step(t0);
    };
    const reset = () => {
      cover([]);
      shift([0, 0, 0, 0], viewRef.current?.offsetHeight ?? 0);
    };
    if (!el || panelIdx < 0) {
      reset();
      return;
    }
    const place = () => {
      if (!matchMedia("(min-width: 1024px)").matches) {
        el.style.cssText = "";
        delete el.dataset.dir;
        reset();
        return;
      }
      const fr = el.parentElement?.getBoundingClientRect();
      const vh = viewRef.current?.offsetHeight ?? 0;
      const tagEl = tags[panelIdx];
      if (!fr || !vh || !tagEl) return;
      // a pilha pode estar no meio do deslize da gaveta do terminal (transform no .root):
      // a conta usa a posição de repouso dela, senão a ficha passa da coluna quando ela volta
      const tf = rootRef.current ? getComputedStyle(rootRef.current).transform : "none";
      const tx = tf && tf !== "none" ? new DOMMatrixReadOnly(tf).m41 : 0;
      const frame = { left: fr.left - tx, top: fr.top, width: fr.width, height: fr.height };
      const vw = document.documentElement.clientWidth;
      // limite direito: a coluna do container da página (a mesma da cápsula do header), nunca
      // a borda da janela; sem espaço, a ficha abre para a esquerda da etiqueta
      const box = rootRef.current?.closest("section")?.querySelector<HTMLElement>(".container-page");
      let colRight = vw - 12;
      if (box) {
        const br = box.getBoundingClientRect();
        colRight = Math.min(colRight, br.right - parseFloat(getComputedStyle(box).paddingRight || "0"));
      }
      const maxRight = colRight - frame.left;
      const tagL = tagEl.offsetLeft;
      let w = Math.round(Math.max(236, Math.min(272, maxRight - tagL)));
      let left = Math.round(Math.min(tagL, maxRight - w));
      // sem largura à direita da etiqueta, a ficha recua para a esquerda, mas não cobre o
      // canto direito das placas nem o cotovelo das guias (~10 px de folga): fica mais
      // estreita (até 208 px)
      const cornerR = Math.round((REST.wide.corners[panelIdx]![0] + 0.03) * frame.width);
      if (left < cornerR) {
        w = Math.round(Math.max(208, Math.min(272, maxRight - cornerR)));
        left = Math.round(Math.min(tagL, maxRight - w));
      }
      el.style.width = `${w}px`;
      el.style.left = `${left}px`;
      const h = el.offsetHeight;
      const th = tagEl.offsetHeight;
      const restC = REST.wide.corners.map((c) => c[1] * vh);
      const head = document.querySelector("header")?.getBoundingClientRect();
      // pode subir acima do palco (o céu sobre a placa 01), nunca sob a cápsula do header
      const minTop = (head && head.bottom > 0 ? head.bottom : 0) + 8 - frame.top;
      const maxBottom = frame.height - 2;
      const gap = 9;
      // o ponteiro veio pela coluna até uma etiqueta deslocada: ela fica onde ele a alcançou
      // (o que está sob o cursor não se move) e a ficha se arruma em volta dela
      const keep = inColumn.current ? tagShift.current[panelIdx]! * vh : 0;
      const yC = restC[panelIdx]! + keep;
      // etiquetas que a ficha cobriria num dado topo (com 3 px de folga)
      const hits = (top: number) => restC.flatMap((c, k) => (k !== panelIdx && c + th / 2 > top - 3 && c - th / 2 < top + h + 3 ? [k] : []));
      // para cada lado: as etiquetas cobertas saem para fora da ficha (as de baixo abaixo dela,
      // as de cima acima) e empurram as vizinhas do mesmo lado, se encostarem (pilha, com 6 px
      // entre elas). A que passaria do palco ou do header fica coberta (e esmaece)
      const plan = (dir: "down" | "up", top: number) => {
        const px = [0, 0, 0, 0];
        px[panelIdx] = keep;
        const stuck: number[] = [];
        let cost = dir === "up" ? 24 : 0;
        let y = top + h + gap + th / 2;
        for (let k = panelIdx + 1; k < restC.length; k++) {
          if (restC[k]! >= y) break;
          if (y + th / 2 > maxBottom) {
            if (hits(top).includes(k)) stuck.push(k);
            continue;
          }
          px[k] = y - restC[k]!;
          cost += Math.abs(px[k]!);
          y += th + 6;
        }
        y = top - gap - th / 2;
        for (let k = panelIdx - 1; k >= 0; k--) {
          if (restC[k]! <= y) break;
          if (y - th / 2 < minTop) {
            if (hits(top).includes(k)) stuck.push(k);
            continue;
          }
          px[k] = y - restC[k]!;
          cost += Math.abs(px[k]!);
          y -= th + 6;
        }
        return { dir, top, px, stuck, cost };
      };
      const fits = (top: number) => top >= minTop && top + h <= maxBottom;
      const opts = [plan("down", yC + th / 2 + gap), plan("up", yC - th / 2 - gap - h)].filter((o) => fits(o.top));
      // vence o lado que deixa menos etiquetas cobertas; depois, o que mexe em menos delas;
      // depois, o que menos as desloca (empate: abaixo, a leitura natural)
      const moved = (o: { px: number[] }) => o.px.filter((v) => v !== 0).length;
      const better = (a: ReturnType<typeof plan>, b: ReturnType<typeof plan>) =>
        b.stuck.length !== a.stuck.length ? b.stuck.length < a.stuck.length : moved(b) !== moved(a) ? moved(b) < moved(a) : b.cost < a.cost;
      const pick = opts.length
        ? opts.reduce((a, b) => (better(a, b) ? b : a))
        : { ...plan("up", Math.max(minTop, Math.min(yC - th / 2 - gap - h, maxBottom - h))), dir: "up" as const };
      el.style.top = `${Math.round(pick.top)}px`;
      el.style.setProperty("--cx", `${Math.round(tagL - left + 14)}px`);
      el.dataset.dir = pick.dir;
      panelRect.current = null;
      const pTop = pick.top;
      const loose = pick.px.flatMap((d, k) => {
        if (!d) return [];
        const cy = restC[k]!;
        const elbow = (REST.wide.corners[k]![0] + 0.014) * frame.width;
        return elbow + 4 >= left && Math.max(cy, cy + d) > pTop && Math.min(cy, cy + d) < pTop + h ? [k] : [];
      });
      cover(pick.stuck, loose);
      shift(pick.px, vh);
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [panelIdx, L, drawGuides]);

  useEffect(() => () => cancelAnimationFrame(shiftAnim.current), []);

  // caixa do palco em cache para o pointermove: vale até rolar, redimensionar ou a pilha
  // terminar de deslizar (gaveta do terminal); a entrada do ponteiro também a renova
  useEffect(() => {
    const view = viewRef.current;
    const root = rootRef.current;
    if (!view || !root) return;
    const drop = () => {
      viewRect.current = null;
      panelRect.current = null;
    };
    const ro = new ResizeObserver(drop);
    ro.observe(view);
    window.addEventListener("scroll", drop, { passive: true, capture: true });
    window.addEventListener("resize", drop);
    root.addEventListener("transitionend", drop);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", drop, { capture: true });
      window.removeEventListener("resize", drop);
      root.removeEventListener("transitionend", drop);
    };
  }, []);

  const run = useCallback(
    (i: number) => {
      const layer = layers[i];
      if (!layer) return;
      clearTimeout(runTimer.current);
      // o terminal devolve o foco a quem estava focado quando abriu: que seja a etiqueta da
      // camada (inclusive quando o clique foi na placa), para Esc voltar ao mesmo lugar
      const tag = tagRefs.current[i];
      if (tag && document.activeElement !== tag) tag.focus({ preventScroll: true });
      setLit({ i, cmd: layer.command, query: false });
      // a camada acesa é o destaque; a ficha (seleção) não sobra por cima dela. No desktop a
      // gaveta do terminal mostra a saída; no celular a folha cobre a ficha
      setSelected(-1);
      setRoving(i);
      const view = viewRef.current;
      if (matchMedia(SHEET_MQ).matches && view) {
        // celular: a folha do terminal ocupa a metade de baixo da tela. Se a pilha inteira cabe
        // entre a cápsula do header e a folha, mira o topo dela (o fluxo aparece inteiro, desde
        // "Agentes"); senão, a placa acesa encosta na folha por cima
        const r = reducedRef.current;
        const vr = view.getBoundingClientRect();
        const ih = window.innerHeight;
        const headB = Math.max(0, document.querySelector("header")?.getBoundingClientRect().bottom ?? 0);
        const plateY = vr.top + CENTER_Y[mode][i]! * vr.height;
        // passo entre placas (px): o losango da placa vai ~0,55 passo acima do centro dela e a
        // laje termina ~0,8 passo abaixo
        const pitch = (CENTER_Y[mode][1]! - CENTER_Y[mode][0]!) * vr.height;
        const stackY = vr.top + CENTER_Y[mode][0]! * vr.height - pitch * 0.55;
        const byStack = stackY - (headB + 8);
        // a folha do terminal ocupa a metade de baixo: a placa acesa (com a laje) tem de ficar
        // acima de ~45 %. Se a pilha inteira não cabe, a placa acesa encosta na folha por cima
        // e o resto do espaço até o header mostra o fluxo subindo (o máximo dele que couber)
        const sheetTop = ih * 0.45;
        const delta = plateY + pitch * 0.8 - byStack <= sheetTop ? byStack : plateY - Math.max(headB + 8 + pitch * 0.55, sheetTop - pitch * 0.8);
        window.scrollTo({ top: Math.max(0, window.scrollY + delta), behavior: r ? "auto" : "smooth" });
        runTimer.current = setTimeout(() => runCommand(layer.command), r ? 300 : 650);
      } else runCommand(layer.command);
    },
    [layers, runCommand, mode],
  );

  const clearFlow = useCallback(() => {
    clearTimeout(runTimer.current);
    clearHighlight();
    setLit({ i: -1, cmd: null, query: false });
  }, []);
  /**
   * "limpar fluxo" some com o fluxo: antes, o foco (se estava nele) vai para a etiqueta da
   * camada que estava acesa, e a navegação por Tab continua de onde estava.
   */
  const clearFromButton = (e: ReactMouseEvent<HTMLButtonElement>) => {
    const was = lit.i >= 0 ? lit.i : roving;
    const hadFocus = document.activeElement === e.currentTarget;
    clearFlow();
    if (!hadFocus) return;
    setRoving(was);
    tagRefs.current[was]?.focus({ preventScroll: true });
  };

  /** Hover com atraso na saída: atravessar o vão até o painel (ou entre camadas) não pisca. */
  const hoverTo = useCallback((i: number) => {
    clearTimeout(hoverTimer.current);
    if (i >= 0) {
      setHover(i);
      return;
    }
    hoverTimer.current = setTimeout(() => {
      if (!overPanel.current && !inColumn.current) setHover(-1);
    }, 180);
  }, []);

  /* ------------------------------------------------------------ ponteiro */
  const fractions = (e: { clientX: number; clientY: number }) => {
    const r = viewRect.current ?? (viewRect.current = viewRef.current!.getBoundingClientRect());
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height] as const;
  };
  const pickAt = (fx: number, fy: number) => apiRef.current?.pick(fx, fy, hover) ?? pickLayer(mode, FIT[mode], fx, fy, REST_CAM, hover);

  /**
   * Movimento reduzido: a primeira interação com a pilha pede a cena (até lá, o pôster).
   * Só nesse caso: fora dele a cena já monta sozinha, e virar `wantScene` (dependência do
   * efeito de montagem) desmontaria e remontaria a cena inteira no 1º movimento do mouse,
   * com o pôster de volta por baixo da placa que levita (a aba aparecia duas vezes).
   */
  const wake = () => {
    // o espelho da mídia, não o estado: o estado `reduced` só chega depois da 1ª microtarefa
    if (!wantScene && reducedRef.current) setWantScene(true);
  };

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointerType.current = e.pointerType;
    wake();
    const [fx, fy] = fractions(e);
    apiRef.current?.setPointer((fx - 0.5) * 2, (fy - 0.5) * 2, true);
    if (e.pointerType === "touch") return;
    // desktop: com a ficha aberta, a própria ficha (e o vão até a etiqueta) segura o hover
    // (WCAG 1.4.13: o ponteiro pode passar sobre o conteúdo que o hover abriu). Ela é só
    // leitura: o ponteiro passa por ela até o palco. A borda esquerda dela, rente aos cantos
    // das placas, não segura (sair de uma placa por ali solta o hover como antes)
    inColumn.current = false;
    if (desk && mode === "wide" && panelIdx >= 0) {
      const pr = panelRect.current ?? (panelRect.current = panelRef.current?.getBoundingClientRect() ?? null);
      const inPanel = !!pr && e.clientX >= pr.left + 8 && e.clientX <= pr.right + 12 && e.clientY >= pr.top - 14 && e.clientY <= pr.bottom + 14;
      if (inPanel) {
        inColumn.current = true;
        clearTimeout(hoverTimer.current);
        e.currentTarget.style.cursor = "";
        return;
      }
    }
    // na faixa da coluna de etiquetas (à direita das placas), a ficha aberta e as etiquetas
    // deslocadas ficam paradas: o alvo que o usuário viu não foge enquanto ele vai até ele
    if (desk && mode === "wide" && hover >= 0) {
      // faixa: da etiqueta mais alta à mais baixa (com os deslocamentos) e a ficha, com folga
      const rs = [...tagRefs.current, panelRef.current].flatMap((n) => (n ? [n.getBoundingClientRect()] : []));
      const colL = tagRefs.current[0]?.getBoundingClientRect().left;
      const yTop = Math.min(...rs.map((r) => r.top)) - 16;
      const yBot = Math.max(...rs.map((r) => r.bottom)) + 16;
      if (colL !== undefined && e.clientX >= colL - 16 && e.clientY >= yTop && e.clientY <= yBot) {
        inColumn.current = true;
        clearTimeout(hoverTimer.current);
        e.currentTarget.style.cursor = "";
        return;
      }
    }
    const i = pickAt(fx, fy);
    hoverTo(i);
    e.currentTarget.style.cursor = i >= 0 ? "pointer" : "";
  };
  const onEnter = () => {
    viewRect.current = null;
    panelRect.current = null;
  };
  const onLeave = (e: ReactPointerEvent<HTMLDivElement>) => {
    inColumn.current = false;
    apiRef.current?.setPointer(0, 0, false);
    if (e.pointerType !== "touch") hoverTo(-1);
  };
  const onDown = (e: ReactPointerEvent<HTMLElement>) => {
    pointerType.current = e.pointerType;
    wake();
  };
  /** Toque: o 1º toque inspeciona; o 2º na mesma camada executa. Mouse e teclado executam. */
  const activate = (i: number, keyboard: boolean) => {
    if (i < 0) {
      if (pointerType.current === "touch") setSelected(-1);
      return;
    }
    const touch = !keyboard && (pointerType.current === "touch" || (coarse && pointerType.current !== "mouse"));
    if (touch && selected !== i) {
      setSelected(i);
      setRoving(i);
      // o painel de inspeção pode nascer fora da tela (abaixo das etiquetas no celular)
      requestAnimationFrame(() => {
        const r = matchMedia("(prefers-reduced-motion: reduce)").matches;
        // rola só o necessário para a ficha aparecer inteira. Se a pilha toda não couber
        // junto, o topo da placa 01 passa sob a cápsula do header: a placa inspecionada e a
        // ficha importam mais que ele
        const pr = panelRef.current?.getBoundingClientRect();
        if (!pr) return;
        const need = pr.bottom + 12 - window.innerHeight;
        if (need > 0) window.scrollBy({ top: need, behavior: r ? "auto" : "smooth" });
      });
      return;
    }
    run(i);
  };
  const onViewClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    const [fx, fy] = fractions(e);
    const picked = pickAt(fx, fy);
    // mouse: executa a camada que o hover está mostrando (a mesma conta, sem divergir)
    // na coluna de etiquetas (vão entre elas, com a ficha aberta) o clique também executa a
    // camada inspecionada, em vez de se perder
    const mouse = pointerType.current === "mouse";
    activate(hover >= 0 && mouse && (picked >= 0 || inColumn.current) ? hover : picked, false);
  };

  /* -------------------------------------------- etiquetas: toolbar com setas */
  const onTagKey = (e: ReactKeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = layers.length;
    let to = -1;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") to = (i + 1) % n;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") to = (i - 1 + n) % n;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = n - 1;
    else if (e.key === "Escape" && lit.i >= 0 && !terminalOpen) {
      clearFlow();
      return;
    }
    if (to < 0) return;
    e.preventDefault();
    setRoving(to);
    tagRefs.current[to]?.focus();
  };

  const status =
    lit.i >= 0
      ? lit.query
        ? strings.statusQuery
        : fill(strings.statusLit, { name: layers[lit.i]!.name, cmd: lit.cmd ?? layers[lit.i]!.command })
      : strings.statusIdle;
  // inspecionando (hover/foco) sem fluxo aceso: "em repouso" contradiz a placa que levita. Só o
  // texto visível muda; o que a região viva anuncia continua o mesmo (sem anúncio a cada hover)
  const statusSeen = lit.i < 0 && inspected >= 0 ? fill(strings.statusInspect, { index: layers[inspected]!.index }) : null;
  const rest = REST.wide;
  const trunkStyle = fallback && lit.i >= 0 ? ({ "--tx": `${CENTER_X[mode] * 100}%`, "--ty": `${CENTER_Y[mode][lit.i]! * 100}%` } as CSSProperties) : undefined;

  // nome acessível = texto visível ("02 mcp", WCAG 2.5.3); o resto vai na descrição
  const tagDesc = useMemo(
    () => layers.map((l) => fill(strings.layerAria, { index: l.index, name: l.name, summary: l.summary, tools: l.tools.join(", "), cmd: l.command })),
    [layers, strings.layerAria],
  );

  const rootStyle = {
    "--tag-x": `${TAG_X * 100}%`,
    "--bar-l": `${Math.max(0, Math.min(rest.bracket[0][0], rest.bracket[1][0]) - 0.04) * 100}%`,
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      className={styles.root}
      style={rootStyle}
      role="group"
      aria-label={strings.ariaLabel}
      data-ready={ready || undefined}
      data-engaged={(ready && (inspected >= 0 || lit.i >= 0)) || undefined}
      data-fallback={fallback || undefined}
      data-lit={lit.i >= 0 ? layers[lit.i]!.id : undefined}
      data-term={terminalOpen || undefined}
      data-paused={paused || undefined}
      // ficha aberta: a planta recolhe os números da régua de níveis que ficariam sob ela
      data-panel={L ? "" : undefined}
    >
      <div className={styles.area}>
        <div className={styles.stage}>
          <div className={styles.frame}>
            {backdrop}
            <div
              ref={viewRef}
              className={styles.view}
              onPointerEnter={onEnter}
              onPointerMove={onMove}
              onPointerLeave={onLeave}
              onPointerDown={onDown}
              onClick={onViewClick}
            >
              <canvas ref={posterRef} className={styles.poster} aria-hidden="true" />
              <div ref={hostRef} className={styles.gl} aria-hidden="true" />
              {trunkStyle ? <span className={styles.trunk} style={trunkStyle} aria-hidden="true" /> : null}
              <svg className={styles.guides} viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path ref={bracketRef} className={styles.bracket} d={bracketPath(rest.bracket[0], rest.bracket[1])} />
                {layers.map((l, i) => (
                  <g key={l.id} data-on={lit.i === i || undefined} data-hov={inspected === i || undefined}>
                    <polyline
                      ref={(el) => {
                        leadRefs.current[i] = el;
                      }}
                      className={styles.lead}
                      points={leadPoints(rest.corners[i]![0], rest.corners[i]![1], rest.corners[i]![1])}
                    />
                    <path
                      ref={(el) => {
                        dotRefs.current[i] = el;
                      }}
                      className={styles.dot}
                      d={`M${f3(rest.corners[i]![0] + 0.004)},${f3(rest.corners[i]![1])}h0.01`}
                    />
                  </g>
                ))}
              </svg>
              <span
                className={styles.bracketLabel}
                style={{
                  left: `${(Math.min(rest.bracket[0][0], rest.bracket[1][0]) - 0.032) * 100}%`,
                  top: `${((rest.bracket[0][1] + rest.bracket[1][1]) / 2) * 100}%`,
                }}
                aria-hidden="true"
              >
                {strings.bracket}
              </span>
            </div>

            <div className={styles.tags} role="toolbar" aria-label={strings.tagsLabel} aria-orientation={mode === "wide" ? "vertical" : "horizontal"}>
              {layers.map((l, i) => (
                <button
                  key={l.id}
                  ref={(el) => {
                    tagRefs.current[i] = el;
                  }}
                  type="button"
                  className={styles.tag}
                  style={{ "--ty": `${rest.corners[i]![1] * 100}%` } as CSSProperties}
                  tabIndex={roving === i ? 0 : -1}
                  aria-current={lit.i === i ? "true" : undefined}
                  aria-describedby={`${uid}-d${i}`}
                  data-hov={inspected === i || undefined}
                  onPointerDown={onDown}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "touch") return;
                    // movimento reduzido: o hover na etiqueta pede a cena, como o hover no palco
                    // (a placa se destaca igual, venha o cursor por onde vier)
                    wake();
                    inColumn.current = true;
                    hoverTo(i);
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType === "touch") return;
                    // saiu para o palco: o pointermove dele decide; saiu da pilha: solta
                    inColumn.current = !!viewRef.current?.contains(e.relatedTarget as Node | null);
                    hoverTo(-1);
                  }}
                  onFocus={(e) => {
                    wake();
                    setRoving(i);
                    // foco por teclado inspeciona (e vence o hover que o mouse parado deixou);
                    // o foco que vem do toque não "gasta" o 1º toque
                    if (e.currentTarget.matches(":focus-visible")) {
                      clearTimeout(hoverTimer.current);
                      setHover(-1);
                      setSelected(i);
                    }
                  }}
                  onBlur={(e) => {
                    if (
                      !e.currentTarget.parentElement?.contains(e.relatedTarget as Node) &&
                      !panelRef.current?.contains(e.relatedTarget as Node) &&
                      pointerType.current !== "touch"
                    )
                      setSelected(-1);
                  }}
                  onKeyDown={(e) => {
                    pointerType.current = "keyboard";
                    onTagKey(e, i);
                  }}
                  onClick={(e) => activate(i, pointerType.current === "keyboard" || (e.detail === 0 && pointerType.current !== "touch"))}
                >
                  <span className={styles.tagIx}>{l.index}</span> <span>{l.shortTag}</span>
                  {/* "↵" em cinza: a etiqueta é acionável (executa o comando da camada; a ficha diz qual) */}
                  <span className={styles.tagCmd} aria-hidden="true">
                    ↵
                  </span>
                </button>
              ))}
              {layers.map((l, i) => (
                <span key={l.id} id={`${uid}-d${i}`} hidden>
                  {tagDesc[i]}
                </span>
              ))}
            </div>

            <div
              ref={panelRef}
              className={styles.panel}
              data-show={L ? "" : undefined}
              data-lit={L && lit.i === panelIdx ? "" : undefined}
              aria-hidden={L ? undefined : true}
              onPointerEnter={(e) => {
                if (e.pointerType === "touch") return;
                overPanel.current = true;
                clearTimeout(hoverTimer.current);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "touch") return;
                overPanel.current = false;
                hoverTo(-1);
              }}
            >
              {L ? (
                <>
                  <div className={styles.panelHead}>
                    <p className={styles.panelTitle}>
                      <span className={styles.panelIx}>{L.index}</span>
                      <span className={styles.panelName}>{L.name}</span>
                    </p>
                    {coarse ? (
                      // toque: um botão de verdade (alvo de 44 px), com nome para o leitor de tela
                      <button
                        type="button"
                        className={styles.run}
                        onClick={() => run(panelIdx)}
                        tabIndex={-1}
                        aria-label={fill(strings.runAria, { cmd: L.command })}
                      >
                        <span className={styles.runPrompt}>›</span> {L.command}
                        <kbd>{strings.runHintTouch}</kbd>
                      </button>
                    ) : (
                      // mouse/teclado: só leitura (a etiqueta e a placa já executam), em tom neutro
                      <p className={styles.runInfo} aria-hidden="true">
                        › {L.command} <kbd>{strings.runHint}</kbd>
                      </p>
                    )}
                  </div>
                  <p className={styles.panelSummary}>{L.summary}</p>
                  <p className={styles.panelMeta}>{strings.toolsHeading}</p>
                  <ul className={styles.chips}>
                    {L.tools.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                  <p className={styles.panelRuntime}>
                    {/* quebra entre os segmentos e, se faltar largura, dentro deles; o "·" nunca abre linha */}
                    {L.runtime.split(" · ").map((seg, k, all) => (
                      <span key={seg}>
                        {seg}
                        {k < all.length - 1 ? "\u00a0· " : ""}
                      </span>
                    ))}
                  </p>
                </>
              ) : null}
            </div>
          </div>

          <div className={styles.bar}>
            <p className={styles.status} role="status" aria-live="polite">
              <span className={styles.statusDot} aria-hidden="true" />
              {/* nós estáveis: o visível (que muda no hover) fica fora da árvore acessível; o
                  anunciado só muda quando o estado da pilha muda */}
              <span className={styles.statusText} aria-hidden="true">
                {statusSeen ?? status}
                {/* o nome da camada só onde a legenda tem largura (a ficha já o mostra) */}
                {statusSeen ? <span className={styles.statusName}> {layers[inspected]!.name}</span> : null}
              </span>
              <span className="sr-only">{status}</span>
              {/* dica visual (fora do aria-live): o que o clique faz na camada inspecionada */}
              {inspected >= 0 && lit.i !== inspected ? (
                <span className={styles.hint} aria-hidden="true">
                  {fill(coarse ? strings.inspectHintTouch : strings.inspectHint, { cmd: layers[inspected]!.command })}
                </span>
              ) : !learned && lit.i < 0 ? (
                <span className={styles.hint} aria-hidden="true">
                  {coarse ? strings.hintTouch : strings.hint}
                </span>
              ) : null}
            </p>
            {lit.i >= 0 ? (
              <button type="button" className={styles.clear} onClick={clearFromButton}>
                {strings.clear}
              </button>
            ) : null}
            <button
              type="button"
              className={styles.pause}
              aria-label={paused ? strings.playLabel : strings.pauseLabel}
              onClick={() => {
                wake();
                setPaused((p) => !p);
              }}
            >
              {paused ? (
                <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true">
                  <path d="M4.5 3v10L13 8z" fill="currentColor" />
                </svg>
              ) : (
                <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true">
                  <path d="M4.5 3.5v9M11.5 3.5v9" stroke="currentColor" strokeWidth="2.4" />
                </svg>
              )}
              <span aria-hidden="true">{paused ? strings.play : strings.pause}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Celular (< 640 px): a pilha interativa fica abaixo dos CTAs, fora da 1ª dobra. Este eco
 * estático dela (o mesmo pôster AVIF, já no cache quando a pilha carregar) entra atrás do
 * título, apagado e sem interação, para o visual-assinatura aparecer já na dobra. Pintado
 * num <canvas> depois do `load` (não concorre ao LCP); sem Save-Data.
 */
export function HeroStackTeaser({ lang }: { lang: "pt" | "en" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || lowPower() || slowNet()) return;
    const mq = matchMedia("(max-width: 639px)");
    let img: HTMLImageElement | null = null;
    let idleId = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let alive = true;
    const draw = () => {
      if (!img || !alive || !mq.matches) return;
      const r = cv.getBoundingClientRect();
      const d = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(r.width * d));
      const h = Math.max(1, Math.round(r.height * d));
      const paint = (src: CanvasImageSource) => {
        if (!alive) return;
        cv.width = w;
        cv.height = h;
        cv.getContext("2d")?.drawImage(src, 0, 0, w, h);
        cv.dataset.on = "";
      };
      // o redimensionamento sai da thread principal (createImageBitmap); sem ele, drawImage
      if (typeof createImageBitmap === "function")
        createImageBitmap(img, { resizeWidth: w, resizeHeight: h, resizeQuality: "high" })
          .then((bm) => {
            paint(bm);
            bm.close();
          })
          .catch(() => img && paint(img));
      else paint(img);
    };
    const load = () => {
      if (!mq.matches || img) return draw();
      const im = new Image();
      im.decoding = "async";
      (im as HTMLImageElement & { fetchPriority?: string }).fetchPriority = "low";
      im.src = `/hero/stack-${lang}-narrow.avif`;
      im.decode()
        .then(() => {
          img = im;
          draw();
        })
        .catch(() => {});
    };
    const go = () => {
      const w = window as Idle;
      if (w.requestIdleCallback) idleId = w.requestIdleCallback(load, { timeout: 1200 });
      else timer = setTimeout(load, 200);
    };
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
    mq.addEventListener("change", load);
    return () => {
      alive = false;
      window.removeEventListener("load", go);
      mq.removeEventListener("change", load);
      const w = window as Idle;
      if (idleId && w.cancelIdleCallback) w.cancelIdleCallback(idleId);
      clearTimeout(timer);
    };
  }, [lang]);
  return <canvas ref={ref} className={styles.teaser} aria-hidden="true" />;
}
