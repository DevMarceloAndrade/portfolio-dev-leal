"use client";

import { isScrolling, onScrollState } from "@/lib/scroll-state";
import { videoFallbackToMp4 } from "@/lib/video-fallback";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { ShowcaseUi } from "@/content/showcase";
import { useLowData, usePrefersReducedMotion } from "@/components/fx";
import { Arrow } from "@/components/icons";
import type { FatorRStrings } from "./fator-r-lab";
import { LiveLink, type LiveStatus } from "./live-link";
import styles from "./showcase.module.css";

/*
 * Fora do chunk inicial da vitrine (caminho do LCP na home): o modo ao vivo só
 * monta depois do clique; o bloco do Tino e o simulador, quando a vitrine se
 * aproxima da tela (o espaço deles fica reservado até lá).
 */
const LiveFrame = dynamic(
  () => import("./live-frame").then((m) => m.LiveFrame),
  { ssr: false },
);
const TinoNote = dynamic(
  () => import("./tino-note").then((m) => m.TinoNote),
  { ssr: false, loading: () => <div className={styles.extraTino} /> },
);
const FatorRLab = dynamic(
  () => import("./fator-r-lab").then((m) => m.FatorRLab),
  { ssr: false, loading: () => <div className={styles.extraLab} /> },
);


/**
 * Rola SÓ a janela até o elemento. scrollIntoView rola todos os ancestrais roláveis,
 * inclusive cartões com overflow:hidden (que viram contêiner de rolagem sem barra):
 * o cartão da vitrine ficava com scrollTop > 0 e uma faixa vazia no topo, presa até
 * recarregar. Desconta o header fixo (o mesmo scroll-padding-top do <html>).
 */
function scrollWindowTo(el: HTMLElement, block: "start" | "nearest", reduced: boolean) {
  const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const r = el.getBoundingClientRect();
  let delta: number;
  if (block === "start" || r.top < pad || r.height > window.innerHeight - pad) delta = r.top - pad;
  else if (r.bottom > window.innerHeight) delta = r.bottom - window.innerHeight + 12;
  else return;
  window.scrollTo({ top: window.scrollY + delta, behavior: reduced ? "auto" : "smooth" });
}

export type ShowImg = {
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  animated?: boolean;
  poster?: string;
  /** Fatias de mesma altura, empilhadas (capturas acima do limite do WebP). */
  parts?: string[];
};

export type ShowLink = {
  x: number;
  y: number;
  w: number;
  h: number;
  to: string;
  label: string;
};

export type ShowScreen = {
  id: string;
  label: string;
  path: string;
  fit: "scroll" | "contain";
  desktop: ShowImg;
  dark?: ShowImg;
  mobile?: ShowImg;
  /** Captura de celular no tema escuro (mesmas dimensões da clara). */
  mobileDark?: ShowImg;
  mobileCover?: string;
  links?: ShowLink[];
  video?: { src: string; poster: string };
  /** Segundo em que a gravação "acontece" (atalhos que levam à tela pulam para lá). */
  videoAt?: number;
  /** Miniatura própria (recorte do momento da tela). */
  thumb?: string;
  mobileVideo?: { src: string; poster: string };
  /** Versão ao vivo (iframe do site publicado), só por ação do visitante. */
  live?: { url: string; title: string };
  chapters?: { y: number; my: number; label: string }[];
  hotspots?: {
    x: number;
    y: number;
    tx?: number;
    ty?: number;
    title: string;
    text: string;
  }[];
  frame?: "phone" | "window" | "dialog";
  scale?: number;
  points?: string[];
};

export type ShowTab = {
  id: string;
  label: string;
  short: string;
  blurb: string;
  layout: "browser+phone" | "browser" | "phone" | "studio";
  screens: ShowScreen[];
};

const easeK = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Capturas em 2× (largura ≥ 2000 px) têm metade da largura em px de CSS. */
const cssWidth = (i: ShowImg) => (i.width >= 2000 ? i.width / 2 : i.width);
/** Miniatura estática gerada ao lado da captura (320 px, sem passar pelo otimizador). */
const thumbOf = (src: string) => src.replace(/\/([^/]+)$/, "/thumbs/$1");
/**
 * Miniatura em dois tamanhos: thumbs/sm/ (224 px de largura; 192 nas de
 * celular) para a faixa estreita, a original (320 ou 480) para a larga.
 */
const thumbSrc = (src: string, phone: boolean) => {
  const sm = src.replace(/\/thumbs\/([^/]+)$/, "/thumbs/sm/$1");
  const full = /v[23]-thumb-/.test(src) ? 480 : 320;
  return {
    src,
    srcSet: `${sm} ${phone ? 192 : 224}w, ${src} ${full}w`,
    // Faixa: 6,75 rem até 479 px, 8,75 rem até 767, ~18 rem na faixa larga do desktop.
    sizes: phone
      ? "(max-width: 29.99rem) 6.75rem, 8.75rem"
      : "(max-width: 29.99rem) 6.75rem, (max-width: 47.99rem) 8.75rem, 18rem",
  };
};
/** Altura da fatia k de n (todas iguais, menos a última, que leva o resto). */
const tileH = (i: ShowImg, k: number, n: number) => {
  const h = Math.ceil(i.height / n);
  return k < n - 1 ? h : i.height - h * (n - 1);
};
/** Mídia em 16:10 preenche a moldura sem respiro. */
const fills = (i: ShowImg) => Math.abs(i.width / i.height - 1.6) < 0.02;

/** Tempo com o ponteiro parado sobre a moldura até a roda passar a rolar a captura. */
const DWELL_MS = 650;
/** Sem roda por este tempo, a moldura armada por pausa solta a página. */
const IDLE_MS = 1500;
/** Pausa da roda que separa um gesto do seguinte (fim da captura). */
const EDGE_GAP_MS = 650;
/**
 * Lightbox: capturas de página (2x) mais altas que isto (altura/largura) abrem pela largura e
 * rolam; as mais baixas cabem inteiras. Com 1,2 o portal (2880x3000) encolhia
 * para caber na altura e ficava menor que no quadro.
 */
const LB_TALL = 0.72;

/**
 * Sem percurso automático: a landing só anda quando a pessoa pede ("Percorrer"),
 * em qualquer largura (rodada 8: movimento que ninguém pediu ao chegar).
 */
const AUTOPLAY = false as boolean;

/** WebM (VP9) primeiro; MP4 (H.264) para Safari/iOS sem VP9. */
function videoSources(src: string) {
  const mp4 = src.replace(/\.webm$/, ".mp4");
  return (
    <>
      <source src={src} type='video/webm; codecs="vp9"' />
      {mp4 !== src ? <source src={mp4} type="video/mp4" /> : null}
    </>
  );
}

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/**
 * Faixa rolável na horizontal: marca data-fade-l / data-fade-r quando há
 * conteúdo escondido daquele lado (a máscara de esmaecer só aparece aí).
 */
function useEdgeFade(ref: RefObject<HTMLElement | null>, deps: unknown[]) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      const l = el.scrollLeft > 2;
      const r = max > 2 && el.scrollLeft < max - 2;
      if (l) el.setAttribute("data-fade-l", "");
      else el.removeAttribute("data-fade-l");
      if (r) el.setAttribute("data-fade-r", "");
      else el.removeAttribute("data-fade-r");
    };
    // Sem medida síncrona no commit: o ResizeObserver chama update logo após o layout.
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

function IconClose() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <path d="m4 4 8 8M12 4l-8 8" strokeLinecap="round" />
    </svg>
  );
}

/** Rótulo com versão curta para telas estreitas (o leitor de tela ouve o longo). */
function Lbl({ long, short }: { long: string; short: string }) {
  return (
    <>
      <span className={styles.lblLong}>{long}</span>
      <span className={styles.lblShort} aria-hidden="true">
        {short}
      </span>
    </>
  );
}

function IconExpand() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <path
        d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Vitrine interativa: abas por aplicação, telas em miniatura, moldura de
 * navegador onde a captura inteira rola, celular ao lado sincronizado,
 * anotações numeradas, tema claro/escuro e lightbox.
 *
 * Rolagem sem sequestro (mesma regra do grafo do hero): a roda só rola a
 * captura depois de um clique na moldura ou de o ponteiro ficar parado sobre
 * ela; antes disso, a página rola normalmente. No topo e no fim da captura a
 * página segue. No celular, o aparelho não rola com o dedo (o gesto é da
 * página): capítulos, anotações e "Percorrer" movem a captura, e "Rolar
 * dentro" liga a rolagem nativa até o visitante sair.
 */
export function ShowcaseClient({
  tabs,
  ui,
  compact,
  id,
  lab,
}: {
  tabs: ShowTab[];
  ui: ShowcaseUi;
  compact: boolean;
  id: string;
  lab?: FatorRStrings;
}) {
  const reduced = usePrefersReducedMotion();
  /** Economia de dados ou rede lenta: os vídeos ficam no pôster até o "Tocar". */
  const lowData = useLowData();
  /** O visitante pediu os vídeos (ou não há por que segurar). */
  const [dataOk, setDataOk] = useState(false);
  const narrow = useMedia("(max-width: 767px)");
  /** Até 1023 px: um aparelho por vez (lado a lado, os dois ficariam ilegíveis). */
  const single = useMedia("(max-width: 1023px)");
  /** Abaixo de 640 px a captura de desktop não cabe de forma útil: só o celular. */
  const xs = useMedia("(max-width: 639px)");
  // hover + pointer fino: telas de toque (inclusive emuladas) nunca leem "Clique".
  const fine = useMedia("(hover: hover) and (pointer: fine)");
  const [tabIdx, setTabIdx] = useState(0);
  const [screenIdx, setScreenIdx] = useState<number[]>(() => tabs.map(() => 0));
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [open, setOpenState] = useState<number | null>(null);
  const [hot, setHot] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [chapter, setChapter] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  /** Posição (0–1) da rolagem numa captura alta do lightbox; -1 quando não rola. */
  const [lbPos, setLbPos] = useState(-1);
  /** "auto": celular estreito vê o aparelho; tela larga vê os dois. */
  const [device, setDevice] = useState<"auto" | "desktop" | "phone">("auto");
  const [loaded, setLoaded] = useState<Record<string, true>>({});
  /**
   * Escolha do visitante no "Tocar/Pausar" (null: ainda não escolheu). Sem
   * escolha, os vídeos tocam, exceto com movimento reduzido, que começa parado
   * e pode tocar e pausar à vontade.
   */
  const [videoPref, setVideoPref] = useState<boolean | null>(null);
  /** Fontes dos vídeos: perto da vista e, com pouca rede, só depois do "Tocar". */
  const holdVideo = lowData && !dataOk;
  const videoPlaying = (videoPref ?? !reduced) && !holdVideo;
  const [armed, setArmedState] = useState(false);
  const [phoneScroll, setPhoneScroll] = useState(false);
  /** A captura do celular passa da altura do aparelho (há o que rolar)? */
  const [phoneTall, setPhoneTall] = useState(true);
  /** Roda chegou ao fim da captura com a moldura armada: o gesto seguinte rola a página. */
  const [edge, setEdgeState] = useState(false);
  const [deep, setDeepState] = useState(false);
  /** A dica de rolagem aparece só até a primeira vez que a moldura arma. */
  const [hinted, setHinted] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const [thumbFail, setThumbFail] = useState<Record<string, true>>({});
  /** Tela cujo iframe ao vivo está aberto (só uma por vez; trocar de tela o desmonta). */
  const [liveKey, setLiveKey] = useState<string | null>(null);
  /** Estado do iframe aberto (o selo da barra só diz "ao vivo" com o site carregado). */
  const [liveStatus, setLiveStatus] = useState<LiveStatus>("loading");
  /** A última tentativa não respondeu: a faixa avisa e oferece outra. */
  const [liveFailed, setLiveFailed] = useState(false);
  /** O ao vivo foi aberto pelo bloco do Tino: a pílula do escudo aponta para ele. */
  const [liveTino, setLiveTino] = useState(false);
  /** A vitrine chegou perto da vista: só então pôsteres e vídeos entram na página. */
  const [near, setNear] = useState(false);

  const tab = tabs[tabIdx];
  const sIdx = screenIdx[tabIdx] ?? 0;
  const screen = tab.screens[sIdx];
  const scroll = screen.fit === "scroll";
  const dark = theme === "dark" && screen.dark ? screen.dark : null;
  const main = dark ?? screen.desktop;
  const hotspots = screen.hotspots ?? [];
  const paired = tab.layout === "browser+phone";
  /**
   * Um aparelho por vez vendo o celular: a captura rola por scrollTop (sem
   * gesto). Até 767 px o padrão é o celular; de 768 a 1023, o desktop.
   */
  const phonePage =
    paired &&
    single &&
    (xs || device === "phone" || (device === "auto" && narrow));
  /** Anotações na faixa sob a moldura (telas estreitas); nas largas, balão junto do ponto. */
  const notesInDock = narrow || phonePage;
  const nativeOn = phonePage && phoneScroll;
  /** As fatias longas do celular só baixam quando o visitante mexe na vitrine. */
  const coverOnly = !!screen.mobileCover && !deep;
  const links = (screen.links ?? []).filter(
    (l) => !l.to.startsWith("theme:") || screen.dark,
  );
  /**
   * Ao vivo só com a moldura de desktop visível (1024 px ou mais) e ponteiro
   * fino: no toque (celular, tablet largo), o site embutido prenderia o gesto
   * de rolagem e não há ponteiro para sair dele. No HTML do servidor fica
   * desligado (fine = false), então o botão nunca pisca em celulares.
   */
  const liveAble = !single && fine;
  const canLive = !!screen.live && liveAble;
  const liveOn = canLive && liveKey === `${tab.id}/${screen.id}`;
  /** Só com o site carregado ele substitui a gravação (antes, ela segue tocando). */
  const liveShown = liveOn && liveStatus === "ready";
  const tabLive = tab.screens.find((sc) => sc.live)?.live;

  const rootRef = useRef<HTMLElement>(null);
  const vpRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  /** Altura do trilho e do polegar em cache: o apply() roda a cada quadro e não lê layout. */
  const railGeo = useRef({ tH: 0, h: -1 });
  const pvpRef = useRef<HTMLDivElement>(null);
  const ppageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pvideoRef = useRef<HTMLVideoElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const zoomBtnRef = useRef<HTMLElement | null>(null);
  const screenRef = useRef(screen);
  const frameRef = useRef<() => void>(() => {});
  const tabsRef = useRef<HTMLDivElement>(null);
  const chaptersRef = useRef<HTMLElement>(null);
  const phoneWrapRef = useRef<HTMLDivElement>(null);
  const nativeRef = useRef(false);
  const didMount = useRef(false);
  const liveOpenRef = useRef<HTMLButtonElement>(null);
  /** Ao fechar o ao vivo, o foco volta ao botão que o abriu. */
  const liveRefocus = useRef(false);
  /** Segundo para onde a próxima gravação carregada pula (atalho "Ver o Tino no chat"). */
  const seekRef = useRef<number | null>(null);
  const st = useRef({
    off: 0,
    target: 0,
    vel: 0,
    max: 0,
    vpH: 1,
    pageH: 1,
    pvpH: 1,
    ppageH: 1,
    last: 0,
    raf: 0,
    playing: false,
    open: null as number | null,
    chapter: 0,
    drag: null as null | {
      id: number;
      y: number;
      off: number;
      t: number;
      v: number;
      rail: boolean;
    },
    moved: false,
    pacc: 0,
    autoplayed: false,
    armed: false,
    inside: false,
    deep: false,
    back: 0 as ReturnType<typeof setTimeout> | 0,
    edgeT: 0,
    lastWheel: 0,
  });

  /** Abre (ou fecha) uma anotação; o texto aparece na faixa sob a moldura. */
  const setOpen = useCallback((i: number | null, up = false) => {
    st.current.open = i;
    setOpenState(i);
    setOpenUp(up);
  }, []);

  const setArmed = useCallback((on: boolean) => {
    if (st.current.armed === on) return;
    st.current.armed = on;
    setArmedState(on);
    if (on) setHinted(true);
    else {
      st.current.edgeT = 0;
      setEdgeState(false);
    }
  }, []);

  const goDeep = useCallback(() => {
    if (st.current.deep) return;
    st.current.deep = true;
    setDeepState(true);
  }, []);

  /* --------------------------------------------------- geometria e quadro */

  const measure = useCallback(() => {
    const s = st.current;
    const sc = screenRef.current;
    const vp = vpRef.current;
    if (vp) {
      s.vpH = Math.max(1, vp.clientHeight);
      s.pageH = (vp.clientWidth * sc.desktop.height) / sc.desktop.width;
      s.max = sc.fit === "scroll" ? Math.max(0, s.pageH - s.vpH) : 0;
    }
    const pvp = pvpRef.current;
    const m = sc.mobile;
    if (pvp && m) {
      s.pvpH = Math.max(1, pvp.clientHeight);
      s.ppageH = (pvp.clientWidth * m.height) / m.width;
      // Telas do portal no celular têm uma dobra só: sem "Percorrer"/"Rolar" mortos.
      const tall = s.ppageH - s.pvpH > 8;
      setPhoneTall(tall);
      if (!tall) setPhoneScroll(false);
    }
    s.target = clamp(s.target, 0, s.max);
    s.off = clamp(s.off, 0, s.max);
  }, []);

  /** Rolagem do celular: interpola entre capítulos (desktop → celular). */
  const phoneOffset = useCallback((off: number) => {
    const s = st.current;
    const sc = screenRef.current;
    const pmax = Math.max(0, s.ppageH - s.pvpH);
    if (pmax <= 0 || s.max <= 0) return 0;
    const chs = sc.chapters;
    if (!chs || chs.length < 2) return (off / s.max) * pmax;
    const f = off / s.pageH;
    const anchors: [number, number][] = [
      ...chs.map((c) => [c.y, c.my] as [number, number]),
      [s.max / s.pageH, pmax / s.ppageH],
    ];
    let mf = anchors[anchors.length - 1][1];
    for (let i = 0; i < anchors.length - 1; i++) {
      const [a, ma] = anchors[i];
      const [b, mb] = anchors[i + 1];
      if (f <= b) {
        const t = b > a ? clamp((f - a) / (b - a), 0, 1) : 0;
        mf = ma + (mb - ma) * t;
        break;
      }
    }
    return clamp(mf * s.ppageH, 0, pmax);
  }, []);

  const apply = useCallback(() => {
    const s = st.current;
    const sc = screenRef.current;
    if (s.off > 4) goDeep();
    if (pageRef.current)
      pageRef.current.style.transform = `translate3d(0, ${-s.off.toFixed(1)}px, 0)`;
    if (ppageRef.current)
      ppageRef.current.style.transform = nativeRef.current
        ? "none"
        : `translate3d(0, ${-phoneOffset(s.off).toFixed(1)}px, 0)`;
    const rail = railRef.current;
    const thumb = thumbRef.current;
    if (rail && thumb && s.max > 0) {
      const g = railGeo.current;
      if (!g.tH) g.tH = rail.clientHeight;
      const tH = g.tH;
      const h = Math.max(24, (s.vpH / s.pageH) * tH);
      if (h !== g.h) {
        g.h = h;
        thumb.style.height = `${h}px`;
      }
      thumb.style.transform = `translateY(${((s.off / s.max) * (tH - h)).toFixed(1)}px)`;
    }
    if (sc.chapters && !nativeRef.current) {
      // Capítulo ativo pelo centro da moldura (o que se vê), não pelo topo.
      const top = s.off + s.vpH * 0.5;
      let c = 0;
      sc.chapters.forEach((ch, i) => {
        if (ch.y * s.pageH <= top) c = i;
      });
      if (c !== s.chapter) {
        s.chapter = c;
        setChapter(c);
      }
    }
    // Percorrendo: a anotação mais próxima do meio da moldura abre sozinha.
    if (s.playing && sc.hotspots && !nativeRef.current) {
      let best: number | null = null;
      let bd = Infinity;
      sc.hotspots.forEach((h, i) => {
        const y = h.y * s.pageH - s.off;
        const d = Math.abs(y - s.vpH * 0.45);
        if (y > s.vpH * 0.15 && y < s.vpH * 0.8 && d < bd) {
          bd = d;
          best = i;
        }
      });
      if (best !== s.open) {
        const y = best === null ? 0 : sc.hotspots[best].y * s.pageH - s.off;
        setOpen(best, y > s.vpH * 0.5);
      }
    }
  }, [phoneOffset, setOpen, goDeep]);

  const frame = useCallback(() => {
    const s = st.current;
    const now = performance.now();
    const dt = Math.min(0.05, (now - s.last) / 1000);
    s.last = now;
    if (s.playing && nativeRef.current) {
      // Celular: o "percorrer" desce a rolagem do próprio aparelho.
      const pvp = pvpRef.current;
      if (pvp) {
        s.pacc += clamp(pvp.scrollHeight / 30, 60, 180) * dt;
        const step = Math.floor(s.pacc);
        s.pacc -= step;
        pvp.scrollTop += step;
        if (pvp.scrollTop >= pvp.scrollHeight - pvp.clientHeight - 1) {
          s.playing = false;
          setPlaying(false);
        }
      }
    } else if (s.playing) {
      s.target += clamp(s.pageH / 26, 90, 240) * dt;
      if (s.target >= s.max) {
        s.target = s.max;
        s.playing = false;
        setPlaying(false);
        // Chegou ao rodapé: depois de uma pausa, volta suave à abertura (a
        // vitrine não fica parada no trecho menos interessante da página).
        clearTimeout(s.back);
        s.back = setTimeout(() => {
          if (s.drag || s.armed || s.playing || s.off < s.max - 2) return;
          s.target = 0;
          s.last = performance.now();
          if (!s.raf) s.raf = requestAnimationFrame(() => frameRef.current());
        }, 1600);
      }
    }
    if (!s.drag && Math.abs(s.vel) > 2) {
      s.target += s.vel * dt;
      s.vel *= Math.pow(0.03, dt);
    } else if (!s.drag) s.vel = 0;
    s.target = clamp(s.target, 0, s.max);
    s.off +=
      (s.target - s.off) *
      (reduced ? 1 : easeK(dt, s.drag ? 28 : s.playing ? 6 : 9));
    if (Math.abs(s.target - s.off) < 0.3) s.off = s.target;
    apply();
    if (s.playing || s.drag || Math.abs(s.vel) > 2 || s.off !== s.target)
      s.raf = requestAnimationFrame(() => frameRef.current());
    else s.raf = 0;
  }, [apply, reduced]);

  useEffect(() => {
    frameRef.current = frame;
  }, [frame]);

  const kick = useCallback(() => {
    const s = st.current;
    if (s.raf) return;
    s.last = performance.now();
    s.raf = requestAnimationFrame(() => frameRef.current());
  }, []);

  const scrollTo = useCallback(
    (y: number) => {
      const s = st.current;
      s.playing = false;
      setPlaying(false);
      s.vel = 0;
      s.target = clamp(y, 0, s.max);
      kick();
    },
    [kick],
  );

  // Troca de tela: volta ao topo, fecha anotações, mede de novo.
  useEffect(() => {
    screenRef.current = screen;
    const s = st.current;
    s.off = s.target = s.vel = 0;
    s.playing = false;
    s.chapter = 0;
    queueMicrotask(() => {
      setPlaying(false);
      setOpen(null);
      setChapter(0);
      setArmed(false);
    });
    nativeRef.current = phonePage;
    if (pvpRef.current) pvpRef.current.scrollTop = 0;
    measure();
    apply();
  }, [screen, device, phonePage, measure, apply, setOpen, setArmed]);

  useEffect(() => {
    const ro = new ResizeObserver(() => {
      railGeo.current = { tH: 0, h: -1 };
      measure();
      apply();
    });
    if (railRef.current) ro.observe(railRef.current);
    if (vpRef.current) ro.observe(vpRef.current);
    if (pvpRef.current) ro.observe(pvpRef.current);
    return () => ro.disconnect();
  }, [measure, apply, tabIdx, device, narrow, single]);

  useEffect(
    () => () => {
      cancelAnimationFrame(st.current.raf);
      clearTimeout(st.current.back);
    },
    [],
  );

  useEdgeFade(tabsRef, [tabs.length]);
  useEdgeFade(chaptersRef, [screen.id]);

  // Aba escolhida fica centrada na faixa de abas (celular).
  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    const list = tabsRef.current;
    const el = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!list || !el || list.scrollWidth <= list.clientWidth) return;
    list.scrollTo({
      left: el.offsetLeft - (list.clientWidth - el.offsetWidth) / 2,
      behavior: reduced ? "auto" : "smooth",
    });
  }, [tabIdx, reduced]);

  // Roda do mouse: só rola a captura com a moldura "armada" (clique, ou
  // ponteiro parado sobre ela). Desarmada, a página rola normalmente.
  useEffect(() => {
    const els = [vpRef.current, pvpRef.current].filter(
      (e): e is HTMLDivElement => !!e,
    );
    const s = st.current;
    let dwell: ReturnType<typeof setTimeout> | undefined;
    let idle: ReturnType<typeof setTimeout> | undefined;
    /** Armada por pausa do ponteiro: solta sozinha depois de 1,5 s sem roda. Por clique, fica. */
    let byClick = false;
    const scrollable = () =>
      screenRef.current.fit === "scroll" && s.max > 0 && !nativeRef.current;
    const disarmLater = () => {
      clearTimeout(idle);
      if (byClick) return;
      idle = setTimeout(() => setArmed(false), IDLE_MS);
    };
    const arm = () => {
      clearTimeout(dwell);
      dwell = setTimeout(() => {
        if (s.inside && scrollable()) {
          byClick = false;
          setArmed(true);
          disarmLater();
        }
      }, DWELL_MS);
    };
    const step = (e: WheelEvent, scale: number) => {
      if (!scrollable() || e.ctrlKey) return;
      if (!s.armed) {
        // Rolando a página por cima da moldura: a roda sozinha nunca arma (só
        // ponteiro que se mexe e depois para, ou clique).
        clearTimeout(dwell);
        return;
      }
      disarmLater();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? s.vpH : 1;
      const dy = e.deltaY * unit * scale;
      const now = performance.now();
      const gap = now - s.lastWheel;
      s.lastWheel = now;
      if ((dy < 0 && s.target <= 0.5) || (dy > 0 && s.target >= s.max - 0.5)) {
        // Fim da captura: segura o resto deste gesto (a página não "foge");
        // só um gesto novo, depois de uma pausa, solta a moldura e rola a página.
        if (!s.edgeT || gap < EDGE_GAP_MS) {
          if (!s.edgeT) {
            s.edgeT = now;
            setEdgeState(true);
          }
          e.preventDefault();
          return;
        }
        s.edgeT = 0;
        setEdgeState(false);
        clearTimeout(idle);
        byClick = false;
        setArmed(false);
        return;
      }
      if (s.edgeT) {
        s.edgeT = 0;
        setEdgeState(false);
      }
      e.preventDefault();
      s.playing = false;
      setPlaying(false);
      s.vel = 0;
      s.target = clamp(s.target + dy, 0, s.max);
      kick();
    };
    const onWheel = (e: WheelEvent) => {
      if (e.currentTarget === pvpRef.current) {
        const pmax = Math.max(1, s.ppageH - s.pvpH);
        step(e, s.max > 0 ? s.max / pmax : 1);
      } else step(e, 1);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      s.inside = true;
      if (!s.armed) arm();
    };
    const onLeave = () => {
      s.inside = false;
      clearTimeout(dwell);
      clearTimeout(idle);
      byClick = false;
      setArmed(false);
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && scrollable()) {
        byClick = true;
        clearTimeout(idle);
        setArmed(true);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (s.armed) setArmed(false);
      if (s.open !== null && !dialogRef.current?.open) setOpen(null);
    };
    els.forEach((el) => {
      el.addEventListener("wheel", onWheel, { passive: false });
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
      el.addEventListener("pointerdown", onDown);
    });
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(dwell);
      clearTimeout(idle);
      els.forEach((el) => {
        el.removeEventListener("wheel", onWheel);
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
        el.removeEventListener("pointerdown", onDown);
      });
      window.removeEventListener("keydown", onKey);
    };
  }, [tabIdx, device, narrow, single, kick, setArmed, setOpen]);

  useEffect(() => {
    const root = rootRef.current;
    if (!AUTOPLAY || !root || reduced || narrow) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        const s = st.current;
        clearTimeout(timer);
        if (!e.isIntersecting || s.autoplayed) return;
        timer = setTimeout(() => {
          if (s.autoplayed || screenRef.current.fit !== "scroll" || s.max <= 0)
            return;
          if (s.off > 0 || s.drag || s.armed || s.open !== null) return;
          s.autoplayed = true;
          s.playing = true;
          setPlaying(true);
          kick();
        }, 2000);
      },
      { threshold: 0.6 },
    );
    io.observe(root);
    return () => {
      clearTimeout(timer);
      io.disconnect();
    };
  }, [reduced, narrow, kick]);

  // Pôsteres e vídeos só perto da vista: fora do carregamento inicial da página.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || near) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setNear(true);
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(root);
    return () => io.disconnect();
  }, [near]);

  // Vídeos (moldura e aparelho): tocam só em vista, sem movimento reduzido e
  // com o ao vivo fechado (o site real ocupa a moldura).
  useEffect(() => {
    const vids = [videoRef.current, pvideoRef.current].filter(
      (v): v is HTMLVideoElement => !!v,
    );
    if (!vids.length) return;
    if (!videoPlaying) {
      vids.forEach((v) => v.pause());
      return;
    }
    // Ao vivo: o site real ocupa a moldura e o celular (gravação, esmaecido) para no quadro atual.
    if (liveShown) {
      vids.forEach((v) => v.pause());
      return;
    }
    // Em vista e com a página parada: enquanto ela rola, o vídeo segura o quadro.
    const seen = new Set<HTMLVideoElement>();
    const sync = (v: HTMLVideoElement) => {
      // seen vem do IntersectionObserver: um elemento com display:none nunca intersecta.
      if (seen.has(v) && !isScrolling()) void v.play().catch(() => {});
      else v.pause();
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting) seen.add(v);
        else seen.delete(v);
        sync(v);
      });
    });
    vids.forEach((v) => io.observe(v));
    // A rolagem parou: o 1º vídeo volta já e o 2º 150 ms depois, para não somar duas
    // decodificações de webm no mesmo quadro (r4: pico de 75 ms na entrada da vitrine).
    // Pausar continua imediato.
    const timers: number[] = [];
    const syncAll = () => {
      timers.forEach(clearTimeout);
      timers.length = 0;
      vids.forEach((v, k) => {
        if (k === 0 || isScrolling()) sync(v);
        else timers.push(window.setTimeout(() => sync(v), 150 * k));
      });
    };
    const off = onScrollState(syncAll);
    return () => {
      timers.forEach(clearTimeout);
      io.disconnect();
      off();
    };
  }, [screen, videoPlaying, liveShown, near, phonePage]);

  // Ao vivo fechou (voltar ou falha): o foco volta ao botão da faixa, se veio de lá.
  useEffect(() => {
    if (liveOn || !liveRefocus.current) return;
    liveRefocus.current = false;
    requestAnimationFrame(() =>
      liveOpenRef.current?.focus({ preventScroll: true }),
    );
  }, [liveOn]);

  // Régua de posição do lightbox: zera a cada abertura e troca de tela; o
  // evento de rolagem da captura (inclusive o do trecho herdado) a atualiza.
  useEffect(() => {
    queueMicrotask(() => setLbPos(-1));
    if (!lightbox) return;
    // Aberta no topo, a captura alta não dispara rolagem: mede uma vez depois do layout,
    // para a régua e o degradê de "continua abaixo" já aparecerem (as fatias têm
    // largura/altura declaradas, então a altura já é a final).
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => {
        const el = dialogRef.current?.querySelector<HTMLElement>("[data-tall]");
        if (!el) return;
        const max = el.scrollHeight - el.clientHeight;
        if (max > 4) setLbPos((p) => (p >= 0 ? p : Math.min(1, el.scrollTop / max)));
      });
    });
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [lightbox, screen.id]);

  // Lightbox: o foco volta para quem abriu.
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (lightbox && !d.open) {
      zoomBtnRef.current = document.activeElement as HTMLElement | null;
      d.showModal();
      // Abre no mesmo trecho que a moldura mostrava (não volta ao topo da página).
      const s = st.current;
      const pvp = pvpRef.current;
      const onPhone = !!pvp?.hasAttribute("data-page");
      let frac = s.pageH > 0 ? s.off / s.pageH : 0;
      if (onPhone && pvp)
        frac = nativeRef.current
          ? pvp.scrollTop / Math.max(1, pvp.scrollHeight)
          : phoneOffset(s.off) / Math.max(1, s.ppageH);
      requestAnimationFrame(() => {
        const stage = d.querySelector<HTMLElement>("[data-tall]");
        if (stage && frac > 0) stage.scrollTop = frac * stage.scrollHeight;
      });
    } else if (!lightbox && d.open) {
      d.close();
      zoomBtnRef.current?.focus({ preventScroll: true });
    }
  }, [lightbox, phoneOffset]);

  // Link direto para uma aba (#vitrine-portal, vindo da paleta): abre e mostra.
  useEffect(() => {
    const onHash = () => {
      const m = window.location.hash.match(/^#vitrine-([a-z]+)$/);
      if (!m) return;
      const i = tabs.findIndex((t) => t.id === m[1]);
      if (i < 0) return;
      setTabIdx(i);
      if (rootRef.current) scrollWindowTo(rootRef.current, "start", reduced);
    };
    queueMicrotask(onHash);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [tabs, reduced]);

  // Saiu da vista de celular: desliga a rolagem por dentro.
  useEffect(() => {
    if (!phonePage) queueMicrotask(() => setPhoneScroll(false));
  }, [phonePage]);

  // "Rolar a captura" ligado: desliga sozinho quando a vitrine sai da tela ou
  // com um toque fora do aparelho (ninguém fica preso dentro dele).
  useEffect(() => {
    if (!nativeOn) return;
    const root = rootRef.current;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) setPhoneScroll(false);
    });
    if (root) io.observe(root);
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (phoneWrapRef.current?.contains(t)) return;
      if ((t as HTMLElement).closest?.("[data-phone-toggle]")) return;
      setPhoneScroll(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => {
      io.disconnect();
      document.removeEventListener("pointerdown", onDown, true);
    };
  }, [nativeOn]);

  /* --------------------------------------------------------------- entrada */

  function stopPlay() {
    const s = st.current;
    if (!s.playing) return;
    s.playing = false;
    setPlaying(false);
  }

  function togglePlay() {
    const s = st.current;
    goDeep();
    if (s.playing) {
      s.playing = false;
      setPlaying(false);
      return;
    }
    const pvp = pvpRef.current;
    if (nativeRef.current && pvp) {
      if (pvp.scrollTop >= pvp.scrollHeight - pvp.clientHeight - 2)
        pvp.scrollTop = 0;
      s.pacc = 0;
    } else if (s.off >= s.max - 2) s.off = s.target = 0;
    s.playing = true;
    setPlaying(true);
    kick();
  }

  function onVpDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (!scroll || e.pointerType === "touch" || e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button, a")) return;
    const s = st.current;
    s.playing = false;
    setPlaying(false);
    s.drag = {
      id: e.pointerId,
      y: e.clientY,
      off: s.target,
      t: performance.now(),
      v: 0,
      rail: false,
    };
    s.moved = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    kick();
  }

  function onVpMove(e: ReactPointerEvent<HTMLDivElement>) {
    const s = st.current;
    const d = s.drag;
    if (!d || d.id !== e.pointerId) return;
    const now = performance.now();
    if (d.rail) {
      const rail = railRef.current;
      if (!rail) return;
      const r = rail.getBoundingClientRect();
      s.target = clamp((e.clientY - r.top) / r.height, 0, 1) * s.max;
    } else {
      const next = d.off - (e.clientY - d.y);
      if (Math.abs(e.clientY - d.y) > 4) s.moved = true;
      const dtm = Math.max(1, now - d.t);
      d.v = ((s.target - next) / dtm) * 1000 * -1;
      d.t = now;
      s.target = next;
    }
    kick();
  }

  function onVpUp(e: ReactPointerEvent<HTMLDivElement>) {
    const s = st.current;
    const d = s.drag;
    if (!d || d.id !== e.pointerId) return;
    if (!d.rail) s.vel = clamp(d.v, -4000, 4000);
    s.drag = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    kick();
  }

  function onRailDown(e: ReactPointerEvent<HTMLDivElement>) {
    // Toque: o polegar que rola a página não pode ficar preso na régua.
    if (e.pointerType === "touch") return;
    e.stopPropagation();
    const s = st.current;
    s.playing = false;
    setPlaying(false);
    s.vel = 0;
    s.drag = {
      id: e.pointerId,
      y: e.clientY,
      off: s.target,
      t: performance.now(),
      v: 0,
      rail: true,
    };
    vpRef.current?.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect();
    s.target = clamp((e.clientY - r.top) / r.height, 0, 1) * s.max;
    kick();
  }

  function onVpKey(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (!scroll || e.target !== e.currentTarget) return;
    const s = st.current;
    const step: Record<string, number> = {
      ArrowDown: 80,
      ArrowUp: -80,
      PageDown: s.vpH * 0.85,
      PageUp: -s.vpH * 0.85,
      " ": s.vpH * 0.85,
    };
    if (e.key === "Home") scrollTo(0);
    else if (e.key === "End") scrollTo(s.max);
    else if (e.key in step) scrollTo(s.target + step[e.key]);
    else return;
    e.preventDefault();
  }

  /** Celular sem rolagem nativa: anda a captura até uma fração da página. */
  function phoneTo(frac: number) {
    const pvp = pvpRef.current;
    if (!pvp) return;
    goDeep();
    stopPlay();
    // As fatias longas podem chegar depois: espera um quadro para medir.
    requestAnimationFrame(() =>
      pvp.scrollTo({
        top: Math.max(0, frac * pvp.scrollHeight - pvp.clientHeight * 0.1),
        behavior: reduced ? "auto" : "smooth",
      }),
    );
  }

  /** Abre a anotação e rola até o ponto dela. */
  function showHotspot(i: number, toggle = true) {
    const h = hotspots[i];
    if (!h) return;
    if (toggle && open === i) {
      setOpen(null);
      return;
    }
    const s = st.current;
    if (scroll && !phonePage) {
      // O ponto fica a 45% da altura e o balão abre para cima: o trecho que a
      // anotação descreve (logo abaixo do ponto) continua à vista.
      const want = clamp(h.y * s.pageH - s.vpH * 0.45, 0, s.max);
      scrollTo(want);
      setOpen(i, h.y * s.pageH - want > 150);
    } else {
      stopPlay();
      setOpen(i, h.y > 0.6);
    }
  }

  /** Foco por teclado num ponto fora da vista: a captura rola até ele. */
  function revealHotspot(i: number) {
    const h = hotspots[i];
    const s = st.current;
    if (!h || !scroll || phonePage) return;
    const y = h.y * s.pageH - s.target;
    if (y < 40 || y > s.vpH - 40) scrollTo(h.y * s.pageH - s.vpH * 0.3);
  }

  function goChapter(c: { y: number; my: number }) {
    if (phonePage) {
      phoneTo(c.my);
      return;
    }
    goDeep();
    scrollTo(c.y * st.current.pageH);
  }

  /** Celular: o capítulo ativo segue a rolagem do aparelho. */
  function onPhoneScroll() {
    const pvp = pvpRef.current;
    const chs = screen.chapters;
    if (!phonePage || !pvp || !chs) return;
    const top = pvp.scrollTop + pvp.clientHeight * 0.5;
    let c = 0;
    chs.forEach((ch, i) => {
      if (ch.my * pvp.scrollHeight <= top) c = i;
    });
    if (c !== st.current.chapter) {
      st.current.chapter = c;
      setChapter(c);
    }
  }

  function selectTab(i: number) {
    // A aba Landing é muito mais alta (≈6500 px a 390, com Tino e Fator R) que as outras:
    // trocada, o painel encolhe e a ancoragem de rolagem do navegador pode levar a vista
    // para fora da vitrine. A fileira de abas fica onde estava na tela (ou, se já estava
    // acima dela, volta para o topo), então quem tocou continua olhando a aba nova.
    const bar = tabsRef.current;
    const before = i !== tabIdx && bar ? bar.getBoundingClientRect().top : null;
    setTabIdx(i);
    setOpen(null);
    // Trocar de aba encerra o ao vivo: na volta, a moldura mostra a gravação, sem recarregar o site sozinha.
    if (i !== tabIdx) setLiveKey(null);
    if (bar && before !== null)
      requestAnimationFrame(() => {
        if (before < 0) {
          scrollWindowTo(bar, "start", reduced);
          return;
        }
        const drift = bar.getBoundingClientRect().top - before;
        if (Math.abs(drift) > 1) window.scrollBy({ top: drift, behavior: "instant" });
      });
  }

  const toggleDevice = (d: "desktop" | "phone") => {
    setDevice(d);
    setOpen(null);
  };

  function selectScreen(i: number) {
    setScreenIdx((arr) => arr.map((v, k) => (k === tabIdx ? i : v)));
    // Outra tela (miniatura, atalho): o ao vivo se encerra em vez de reabrir sozinho na volta.
    if (liveKey && liveKey !== `${tab.id}/${tab.screens[i]?.id}`) setLiveKey(null);
  }

  /** Topo da moldura antes de abrir/fechar o ao vivo: a faixa de cima some/volta sem mexer a moldura na tela. */
  const pinTop = useRef<number | null>(null);
  const stageTop = () =>
    rootRef.current
      ?.querySelector<HTMLElement>(`.${styles.stage}`)
      ?.getBoundingClientRect().top ?? null;

  useLayoutEffect(() => {
    const before = pinTop.current;
    pinTop.current = null;
    if (before == null) return;
    const now = stageTop();
    if (now != null && Math.abs(now - before) > 1)
      window.scrollBy({ top: now - before, behavior: "instant" });
  }, [liveOn]);

  /** Abre a homologação na moldura (na tela que tem versão ao vivo). */
  function openLive(pin = true, tino = false) {
    const i = tab.screens.findIndex((sc) => sc.live);
    if (i < 0) return;
    setLiveTino(tino);
    if (pin) pinTop.current = stageTop();
    selectScreen(i);
    setLiveStatus("loading");
    setLiveFailed(false);
    setLiveKey(`${tab.id}/${tab.screens[i].id}`);
  }

  /**
   * Leva a moldura inteira para a tela, abaixo do cabeçalho fixo: com a
   * descrição da aba junto, se as duas couberem; senão, só a moldura, centrada
   * no espaço livre (nada de texto cortado entre o cabeçalho e ela). Mede no
   * quadro seguinte, depois que a faixa do ao vivo sai do fluxo.
   */
  function frameIntoView() {
    requestAnimationFrame(() => {
      const root = rootRef.current;
      const stage = root?.querySelector<HTMLElement>(`.${styles.stage}`);
      if (!root || !stage) return;
      const shown = (el: HTMLElement | null) =>
        el && el.offsetParent && el.offsetHeight > 0 ? el : null;
      const tabsRow = shown(root.querySelector<HTMLElement>(`.${styles.head}`));
      const blurb = shown(root.querySelector<HTMLElement>(`.${styles.blurb}`));
      const bar = shown(root.querySelector<HTMLElement>(`.${styles.liveBar}`));
      // Margem do palco = altura do cabeçalho fixo + folga: vale para os dois saltos do Tino.
      const head = parseFloat(getComputedStyle(stage).scrollMarginTop) || 76;
      const avail = window.innerHeight - head - 12;
      const sr = stage.getBoundingClientRect();
      // Topo do enquadro, do mais alto que couber com o palco inteiro: as abas,
      // a descrição ou a faixa "no ar". Nada fica cortado sob o cabeçalho
      // translúcido. Se nada couber (celular), o topo do próprio aparelho: a
      // faixa fica acima e já foi vista.
      const anchor = [tabsRow, blurb, bar].find(
        (el) => el && sr.bottom - el.getBoundingClientRect().top <= avail,
      );
      let delta: number;
      if (anchor) delta = anchor.getBoundingClientRect().top - head;
      else if (sr.height <= avail)
        delta = sr.top - head - Math.max(0, (avail - sr.height) / 2);
      else delta = sr.top - head;
      window.scrollBy({ top: delta, behavior: reduced ? "auto" : "smooth" });
    });
  }

  function closeLive(failed = false) {
    const inside = !!rootRef.current?.contains(document.activeElement);
    liveRefocus.current = inside || document.activeElement === document.body;
    pinTop.current = stageTop();
    setLiveFailed(failed);
    setLiveKey(null);
  }

  /** Miniatura clicada com a moldura fora da vista: traz a moldura de volta. */
  function pickScreen(i: number) {
    selectScreen(i);
    const stage = rootRef.current?.querySelector<HTMLElement>(
      `.${styles.stage}`,
    );
    if (!stage) return;
    const r = stage.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight)
      scrollWindowTo(stage, "nearest", reduced);
  }

  function followLink(to: string) {
    if (to === "theme:light" || to === "theme:dark") {
      setTheme(to === "theme:dark" ? "dark" : "light");
      return;
    }
    const i = tab.screens.findIndex((sc) => sc.id === to);
    if (i >= 0) selectScreen(i);
  }

  function onTabKey(e: ReactKeyboardEvent<HTMLButtonElement>, i: number) {
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    selectTab(next);
    document.getElementById(`${id}-tab-${tabs[next].id}`)?.focus();
  }

  const onStageScroll = (e: { currentTarget: HTMLElement }) => {
    const el = e.currentTarget;
    const max = el.scrollHeight - el.clientHeight;
    const next = max > 4 ? Math.min(1, el.scrollTop / max) : -1;
    setLbPos((p) => (Math.abs(p - next) < 0.005 ? p : next));
  };
  const stageToTop = () => {
    const stage = dialogRef.current?.querySelector<HTMLElement>("[data-tall]");
    stage?.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  const markLoaded = (src: string) =>
    setLoaded((l) => (l[src] ? l : { ...l, [src]: true }));

  /* ------------------------------------------------------------- render */

  const nScreens = tab.screens.length;
  // Aba Equipe, tela do celular: uma janela do app desktop (estática) serve de fundo do palco.
  const studioBehind =
    tab.layout === "studio" && screen.frame === "phone"
      ? tab.screens.find((sc) => sc.frame === "window" && !sc.desktop.animated)
      : undefined;
  const phoneDim = theme === "dark" && !!screen.dark && !screen.mobileDark;

  const pins = hotspots.map((h, i) => {
    const isOpen = open === i;
    const pop = isOpen && !notesInDock;
    return (
      <div
        key={i}
        className={styles.pin}
        style={{ left: `${h.x * 100}%`, top: `${h.y * 100}%` }}
        data-open={isOpen || undefined}
        data-hot={hot === i || undefined}
      >
        <button
          type="button"
          className={styles.pinBtn}
          aria-expanded={isOpen}
          aria-controls={notesInDock ? `${id}-note` : `${id}-pop`}
          aria-label={`${ui.notes} ${i + 1}: ${h.title}`}
          onClick={() => {
            stopPlay();
            showHotspot(i);
          }}
          onFocus={() => revealHotspot(i)}
        >
          {i + 1}
        </button>
        {pop ? (
          // Balão junto do ponto: abre para o lado e a altura com mais espaço.
          <div
            id={`${id}-pop`}
            className={styles.pop}
            data-side={h.x > 0.55 ? "l" : "r"}
            data-up={openUp || undefined}
            // Alvo na mesma linha do ponto (uma fileira de cartões, por exemplo):
            // o balão sai inteiro para cima ou para baixo e não cobre o que explica.
            data-stack={
              h.ty !== undefined && Math.abs(h.ty - h.y) < 0.06
                ? openUp
                  ? "above"
                  : "below"
                : undefined
            }
            role="note"
            aria-live="polite"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <span className={styles.popHead}>
              <span className={styles.popCount}>
                {i + 1}/{hotspots.length}
              </span>
              <span className={styles.popTools}>
                {hotspots.length > 1 ? (
                  <>
                    <button
                      type="button"
                      aria-label={ui.prevNote}
                      onClick={() =>
                        showHotspot(
                          (i - 1 + hotspots.length) % hotspots.length,
                          false,
                        )
                      }
                    >
                      <Arrow dir="left" />
                    </button>
                    <button
                      type="button"
                      aria-label={ui.nextNote}
                      onClick={() =>
                        showHotspot((i + 1) % hotspots.length, false)
                      }
                    >
                      <Arrow />
                    </button>
                  </>
                ) : null}
                <button
                  type="button"
                  aria-label={ui.closeNote}
                  onClick={() => setOpen(null)}
                >
                  <IconClose />
                </button>
              </span>
            </span>
            <span className={styles.noteTitle}>{h.title}</span>
            <span className={styles.noteText}>{h.text}</span>
          </div>
        ) : null}
      </div>
    );
  });

  // Realce do ponto explicado (só com a anotação aberta).
  const openSpot = open !== null ? hotspots[open] : undefined;
  const target =
    openSpot && openSpot.tx !== undefined && openSpot.ty !== undefined ? (
      <span
        aria-hidden="true"
        className={styles.target}
        style={{ left: `${openSpot.tx * 100}%`, top: `${openSpot.ty * 100}%` }}
      />
    ) : null;

  const hotlinks = links.map((l, k) => {
    const isTheme = l.to.startsWith("theme:");
    const active = isTheme ? theme === l.to.slice(6) : l.to === screen.id;
    return (
      <button
        key={`${l.to}-${k}`}
        type="button"
        className={styles.hotlink}
        style={{
          left: `${l.x * 100}%`,
          top: `${l.y * 100}%`,
          width: `${l.w * 100}%`,
          height: `${l.h * 100}%`,
        }}
        aria-label={isTheme ? l.label : `${ui.goTo}: ${l.label}`}
        aria-pressed={isTheme ? active : undefined}
        aria-current={!isTheme && active ? "page" : undefined}
        title={l.label}
        onClick={() => followLink(l.to)}
      />
    );
  });

  /** Desktop sem capítulos: o único controle mora na barra do navegador (sem faixa vazia embaixo). */
  const dockless =
    !single && !screen.chapters && !(notesInDock && hotspots.length);

  const playBtn = (cls: string) => (
    <button
      type="button"
      className={cls}
      onClick={togglePlay}
    >
      <span
        aria-hidden="true"
        className={styles.playIcon}
        data-playing={playing || undefined}
      />
      {playing ? ui.pause : ui.play}
    </button>
  );

  /** Moldura e aparelho juntos: pausa os dois, ou toca os que estão visíveis. */
  function toggleVideos() {
    const on = !videoPlaying;
    setVideoPref(on);
    if (on) setDataOk(true);
    for (const v of [videoRef.current, pvideoRef.current]) {
      if (!v) continue;
      if (!on) v.pause();
      else if (v.offsetParent !== null) void v.play().catch(() => {});
    }
  }

  const videoBtn = (cls: string) => (
    <button
      type="button"
      className={cls}
      onClick={toggleVideos}
    >
      <span
        aria-hidden="true"
        className={styles.playIcon}
        data-playing={videoPlaying || undefined}
      />
      {videoPlaying ? ui.pause : ui.playVideo}
    </button>
  );

  const vpStyle = {
    "--ar": main.width / main.height,
    "--nat": `${cssWidth(main)}px`,
  } as CSSProperties;

  const mobile =
    theme === "dark" && screen.mobileDark ? screen.mobileDark : screen.mobile;
  const mobileSrcs = mobile
    ? coverOnly && screen.mobileCover
      ? [screen.mobileCover]
      : (mobile.parts ?? [mobile.src])
    : [];
  const partH = mobile
    ? Math.round(mobile.height / (mobile.parts?.length ?? 1))
    : 0;
  // Lightbox no celular: a captura de celular (legível na largura da tela).
  const lbMobile = phonePage && !!mobile;
  /** Nunca acima da resolução da captura (ampliar além disso só borra). */
  const lbMax = Math.round(
    Math.min(main.width, cssWidth(main) * Math.max(1, screen.scale ?? 1)),
  );
  /** Tela de celular (em pé) no desktop: cabe inteira pela altura, sem esticar. */
  const lbPortrait =
    !lbMobile && !narrow && main.width < 1200 && main.height > main.width * 1.6;

  return (
    <section
      ref={rootRef}
      id={id}
      className={styles.root}
      data-compact={compact || undefined}
      aria-label={ui.label}
    >
      {/* Abas por aplicação */}
      <div className={styles.head}>
        <div
          ref={tabsRef}
          role="tablist"
          aria-label={ui.tabsLabel}
          className={styles.tabs}
        >
          {tabs.map((t, i) => (
            <button
              key={t.id}
              id={`${id}-tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={i === tabIdx}
              aria-controls={`${id}-panel`}
              tabIndex={i === tabIdx ? 0 : -1}
              className={styles.tab}
              onClick={() => selectTab(i)}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              <span className={styles.tabIndex} aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className={styles.tabLong}>{t.label}</span>
              <span className={styles.tabShort}>{t.short}</span>
              {t.screens.length > 1 ? (
                <span className={styles.tabCount} aria-hidden="true">
                  {t.screens.length}
                </span>
              ) : null}
            </button>
          ))}
        </div>
        {paired ? (
          <div className={styles.device} role="group" aria-label={ui.phone}>
            <button
              type="button"
              aria-pressed={!phonePage}
              onClick={() => toggleDevice("desktop")}
            >
              {ui.desktop}
            </button>
            <button
              type="button"
              aria-pressed={phonePage}
              onClick={() => toggleDevice("phone")}
            >
              {ui.mobile}
            </button>
          </div>
        ) : null}
      </div>
      <p className={styles.blurb}>{tab.blurb}</p>
      {tabLive && !liveOn ? (
        // Um lugar só para o site real: ver aqui (desktop com ponteiro fino) ou em nova aba (sempre).
        // Com o site aberto, a faixa sai: estado e ações (inclusive a nova aba) passam à moldura.
        <div className={styles.liveBar} data-failed={liveFailed || undefined}>
          <span className={styles.liveTag}>
            <span className={styles.liveDot} aria-hidden="true" />
            {liveFailed ? ui.live.tagFailed : ui.live.tag}
          </span>
          {/* Com a moldura de desktop à vista, o endereço já está na barra dela. */}
          {liveAble ? null : (
            <span className={styles.liveHost}>
              {tabLive.url.replace(/^https?:\/\//, "")}
            </span>
          )}
          <span
            className={styles.liveText}
            role={liveFailed ? "status" : undefined}
          >
            {liveFailed
              ? ui.live.failed
              : liveAble
                ? ui.live.bar
                : ui.live.mobileNote}
          </span>
          <span className={styles.liveActions}>
            {liveAble ? (
              <button
                ref={liveOpenRef}
                type="button"
                className={`btn ${liveFailed ? "btn-secondary" : "btn-primary"} btn-sm`}
                onClick={() => openLive()}
              >
                {liveFailed ? ui.live.retry : ui.live.open}
              </button>
            ) : null}
            <LiveLink
              url={tabLive.url}
              ui={ui.live}
              className="btn btn-secondary btn-sm"
            />
          </span>
        </div>
      ) : null}

      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-tab-${tab.id}`}
        className={styles.stage}
        data-layout={tab.layout}
        data-device={device}
        data-live={liveOn || undefined}
      >
        {tab.layout === "studio" ? (
          <div className={styles.studio} data-frame={screen.frame ?? "window"}>
            <button
              type="button"
              className={styles.studioDevice}
              data-frame={screen.frame ?? "window"}
              aria-label={`${ui.zoom}: ${screen.label}`}
              onClick={() => setLightbox(true)}
            >
              {screen.frame === "phone" && studioBehind ? (
                // Palco do celular: o app desktop da mesma equipe, recuado atrás do aparelho
                // (decorativo; a tela em foco é o celular, na frente).
                <span className={styles.studioBehind} aria-hidden="true">
                  <span className={styles.winBar}>
                    <span className={styles.dots}>
                      <span />
                      <span />
                      <span />
                    </span>
                    <span className={styles.winTitle}>{studioBehind.path}</span>
                  </span>
                  <Image
                    src={studioBehind.desktop.src}
                    alt=""
                    width={studioBehind.desktop.width}
                    height={studioBehind.desktop.height}
                    sizes="30rem"
                    quality={60}
                    className={styles.studioImg}
                    draggable={false}
                  />
                </span>
              ) : null}
              {screen.frame === "dialog" ? (
                // Fundo do painel (desenho, não captura): o diálogo aparece como modal sobre ele.
                <span className={styles.studioBackdrop} aria-hidden="true">
                  <span className={styles.sbSide} />
                  <span className={styles.sbMain}>
                    <span className={styles.sbBar} />
                    <span className={styles.sbRow} />
                    <span className={styles.sbRow} />
                    <span className={styles.sbRow} />
                    <span className={styles.sbRow} />
                  </span>
                </span>
              ) : null}
              <span
                className={styles.studioShot}
                data-frame={screen.frame ?? "window"}
                style={
                  {
                    "--w": `${Math.round(cssWidth(main) * (screen.scale ?? 1))}px`,
                    "--arn": (main.width / main.height).toFixed(4),
                  } as CSSProperties
                }
              >
                {screen.frame === "window" ? (
                  <span className={styles.winBar} aria-hidden="true">
                    <span className={styles.dots}>
                      <span />
                      <span />
                      <span />
                    </span>
                    <span className={styles.winTitle}>{screen.path}</span>
                  </span>
                ) : null}
                {screen.frame === "phone" ? (
                  <span className={styles.notch} aria-hidden="true" />
                ) : null}
                {main.animated ? (
                  /* eslint-disable-next-line @next/next/no-img-element -- WebP animado, servido como está */
                  <img
                    key={main.src}
                    src={reduced && main.poster ? main.poster : main.src}
                    alt={main.alt}
                    width={main.width}
                    height={main.height}
                    decoding="async"
                    className={styles.studioImg}
                  />
                ) : (
                  <Image
                    key={main.src}
                    src={main.src}
                    alt={main.alt}
                    width={main.width}
                    height={main.height}
                    sizes="(min-width: 1024px) 34rem, 92vw"
                    quality={85}
                    className={styles.studioImg}
                    draggable={false}
                  />
                )}
              </span>
            </button>
            <div className={styles.ficha}>
              <p className={styles.fichaKicker}>
                <span>{screen.path}</span>
                <span className={`${styles.badge} ${styles.fichaBadge}`}>
                  {ui.fictitious}
                </span>
              </p>
              <h3 className={styles.fichaTitle} aria-live="polite">
                <span className={styles.fichaCount} aria-hidden="true">
                  {String(sIdx + 1).padStart(2, "0")}/
                  {String(nScreens).padStart(2, "0")}
                </span>
                {screen.label}
              </h3>
              {screen.points?.length ? (
                <ol className={styles.fichaPoints}>
                  {screen.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ol>
              ) : null}
              <div className={styles.fichaNav}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm btn-icon"
                  aria-label={ui.prev}
                  onClick={() => selectScreen((sIdx - 1 + nScreens) % nScreens)}
                >
                  <Arrow dir="left" />
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm btn-icon"
                  aria-label={ui.next}
                  onClick={() => selectScreen((sIdx + 1) % nScreens)}
                >
                  <Arrow />
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setLightbox(true)}
                >
                  <IconExpand />
                  {ui.zoom}
                </button>
              </div>
              <ol className={styles.fichaIndex}>
                {tab.screens.map((sc, i) => (
                  <li key={sc.label}>
                    <button
                      type="button"
                      className={styles.fichaIndexBtn}
                      aria-current={i === sIdx ? "true" : undefined}
                      onClick={() => selectScreen(i)}
                    >
                      <span aria-hidden="true">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span>{sc.label}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ) : null}

        {tab.layout !== "phone" && tab.layout !== "studio" ? (
          <div className={styles.browser}>
            <div className={styles.chrome}>
              <span className={styles.dots} aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              {/* Ao vivo, setas ao lado do endereço pareceriam o histórico do site: saem. */}
              {nScreens > 1 && !liveOn ? (
                <span className={styles.navBtns}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm btn-icon"
                    aria-label={ui.prev}
                    onClick={() =>
                      selectScreen((sIdx - 1 + nScreens) % nScreens)
                    }
                  >
                    <Arrow dir="left" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm btn-icon"
                    aria-label={ui.next}
                    onClick={() => selectScreen((sIdx + 1) % nScreens)}
                  >
                    <Arrow />
                  </button>
                </span>
              ) : null}
              <span className={styles.path}>
                <span className={styles.pathDot} aria-hidden="true" />
                <span className="truncate">
                  {/* Ao vivo, o endereço real dentro do site é de outra origem: só o domínio. */}
                  {liveOn && screen.live
                    ? screen.live.url.replace(/^https?:\/\//, "").replace(/\/$/, "")
                    : screen.path}
                </span>
              </span>
              <span className={styles.chromeRight}>
                {screen.dark ? (
                  <span
                    className={styles.theme}
                    role="group"
                    aria-label={ui.theme.label}
                  >
                    <button
                      type="button"
                      aria-pressed={theme === "light"}
                      onClick={() => setTheme("light")}
                    >
                      {ui.theme.light}
                    </button>
                    <button
                      type="button"
                      aria-pressed={theme === "dark"}
                      onClick={() => setTheme("dark")}
                    >
                      {ui.theme.dark}
                    </button>
                  </span>
                ) : null}
                {tabLive ? (
                  // Aba com homologação no ar: o selo diz o que está na moldura (site, gravação ou captura).
                  <span
                    className={styles.badge}
                    data-live={liveShown || undefined}
                    data-wait={(liveOn && !liveShown) || undefined}
                    title={liveShown ? ui.live.badgeNote : undefined}
                  >
                    {liveShown
                      ? ui.live.badgeLive
                      : liveOn
                        ? ui.live.badgeConnecting
                        : screen.video
                          ? ui.live.badgeRec
                          : ui.live.badgeShot}
                  </span>
                ) : (
                  <span className={styles.badge}>{ui.fictitious}</span>
                )}
                {!single && scroll
                  ? playBtn(`btn btn-secondary btn-sm ${styles.chromePlay}`)
                  : null}
                {!single && screen.video && !liveOn
                  ? videoBtn(`btn btn-secondary btn-sm ${styles.chromePlay}`)
                  : null}
                {liveOn ? null : (
                  <button
                    type="button"
                    className={`btn btn-ghost btn-sm ${styles.zoomBtn}`}
                    aria-label={ui.zoom}
                    title={ui.zoom}
                    onClick={() => setLightbox(true)}
                  >
                    <IconExpand />
                    {/* Mesmo "ícone + Ampliar" da aba Equipe; em barras estreitas, só o ícone. */}
                    <span className={styles.zoomLbl} aria-hidden="true">
                      {ui.zoom}
                    </span>
                  </button>
                )}
              </span>
            </div>

            <div
              ref={vpRef}
              className={styles.vp}
              data-fit={screen.fit}
              data-fill={(!scroll && fills(main)) || undefined}
              data-portrait={
                (!scroll && main.height > main.width * 1.4) || undefined
              }
              data-armed={armed || undefined}
              style={vpStyle}
              tabIndex={scroll ? 0 : -1}
              role="region"
              aria-label={`${screen.label}. ${main.alt}${scroll ? ` ${ui.viewport}.` : ""}`}
              onPointerDown={onVpDown}
              onPointerMove={onVpMove}
              onPointerUp={onVpUp}
              onPointerCancel={onVpUp}
              onKeyDown={onVpKey}
              onClick={(e) => {
                // Tela estreita: a captura de desktop fica miúda; um toque amplia.
                if (
                  !narrow ||
                  st.current.moved ||
                  (e.target as HTMLElement).closest("button, a")
                )
                  return;
                setLightbox(true);
              }}
            >
              {scroll ? (
                <div
                  key="page"
                  ref={pageRef}
                  className={styles.page}
                  style={{
                    aspectRatio: `${screen.desktop.width} / ${screen.desktop.height}`,
                  }}
                >
                  <Image
                    key={screen.desktop.src}
                    src={screen.desktop.src}
                    alt=""
                    width={screen.desktop.width}
                    height={screen.desktop.height}
                    sizes="(min-width: 1280px) 62rem, (min-width: 768px) 78vw, 100vw"
                    quality={85}
                    className={styles.shot}
                    draggable={false}
                    onLoad={() => markLoaded(screen.desktop.src)}
                  />
                  {screen.dark &&
                  (theme === "dark" || loaded[screen.dark.src]) ? (
                    <Image
                      key={screen.dark.src}
                      src={screen.dark.src}
                      alt=""
                      width={screen.dark.width}
                      height={screen.dark.height}
                      sizes="(min-width: 1280px) 62rem, (min-width: 768px) 78vw, 100vw"
                      quality={85}
                      className={`${styles.shot} ${styles.shotDark}`}
                      data-on={theme === "dark" || undefined}
                      draggable={false}
                      onLoad={() => markLoaded(screen.dark!.src)}
                    />
                  ) : null}
                  {hotlinks}
                  {target}
                  {pins}
                </div>
              ) : (
                <div key="contain" className={styles.contain}>
                  <div className={styles.box}>
                    {screen.video ? (
                      <video
                        ref={videoRef}
                        key={screen.video.src}
                        className={styles.shot}
                        poster={near ? screen.video.poster : undefined}
                        width={main.width}
                        height={main.height}
                        muted
                        loop
                        playsInline
                        preload="none"
                        onError={videoFallbackToMp4}
                        aria-label={main.alt}
                        onLoadedData={(e) => {
                          markLoaded(screen.video!.src);
                          // Atalho pediu um ponto; senão, a tela abre no momento que dá nome a ela (o chat aberto).
                          const at = seekRef.current ?? screen.videoAt;
                          seekRef.current = null;
                          if (at != null) e.currentTarget.currentTime = at;
                        }}
                      >
                        {near && !holdVideo ? videoSources(screen.video.src) : null}
                      </video>
                    ) : main.animated ? (
                      /* eslint-disable-next-line @next/next/no-img-element -- WebP animado, servido como está */
                      <img
                        key={main.src}
                        src={reduced && main.poster ? main.poster : main.src}
                        alt=""
                        width={main.width}
                        height={main.height}
                        decoding="async"
                        className={styles.shot}
                        onLoad={() => markLoaded(main.src)}
                      />
                    ) : (
                      <Image
                        key={main.src}
                        src={main.src}
                        alt=""
                        width={main.width}
                        height={main.height}
                        sizes="(min-width: 1280px) 62rem, (min-width: 768px) 78vw, 100vw"
                        quality={85}
                        className={styles.shot}
                        draggable={false}
                        onLoad={() => markLoaded(main.src)}
                      />
                    )}
                    {screen.video ? null : (
                      <>
                        {target}
                        {pins}
                      </>
                    )}
                  </div>
                </div>
              )}

              {fine && links.length ? (
                <span className={styles.clickable} aria-hidden="true">
                  <span className={styles.clickableDot} />
                  {ui.clickable.replace("{n}", String(links.length))}
                </span>
              ) : null}

              {liveOn && screen.live ? (
                <LiveFrame
                  url={screen.live.url}
                  title={screen.live.title}
                  ui={ui.live}
                  onBack={() => closeLive()}
                  onStatus={setLiveStatus}
                  onFail={() => closeLive(true)}
                  tino={liveTino}
                />
              ) : null}

              {!loaded[screen.video ? screen.video.src : main.src] &&
              !screen.video ? (
                <div className={styles.skeleton} aria-hidden="true">
                  <span>{ui.loading}</span>
                </div>
              ) : null}

              {scroll ? (
                <>
                  {/* Régua: só o indicador de posição (os capítulos ficam na faixa de baixo). */}
                  <div
                    className={styles.rail}
                    ref={railRef}
                    onPointerDown={onRailDown}
                    aria-hidden="true"
                  >
                    <span ref={thumbRef} className={styles.railThumb} />
                  </div>
                  {fine && (armed || !hinted) ? (
                    <span
                      className={styles.armHint}
                      data-idle={!armed || undefined}
                      data-edge={(armed && edge) || undefined}
                      aria-hidden="true"
                    >
                      <span className={styles.armDot} />
                      {armed ? (edge ? ui.armEdge : ui.armOn) : ui.armIdle}
                    </span>
                  ) : null}
                </>
              ) : null}
            </div>
          </div>
        ) : null}

        {tab.layout !== "browser" && tab.layout !== "studio" ? (
          <div
            ref={phoneWrapRef}
            className={styles.phoneWrap}
            data-dim={phoneDim || undefined}
            data-rec={(liveShown && !phoneDim) || undefined}
          >
            {liveShown && !phoneDim ? (
              // Ao vivo na moldura: o celular recua e diz que é a gravação.
              <span className={styles.phoneRec}>{ui.live.phoneRec}</span>
            ) : null}
            <div className={styles.phone}>
              <span className={styles.notch} aria-hidden="true" />
              <div
                ref={pvpRef}
                className={styles.pvp}
                data-page={phonePage || undefined}
                data-native={nativeOn || undefined}
                tabIndex={nativeOn ? 0 : -1}
                role={phonePage ? "region" : undefined}
                aria-label={
                  phonePage && mobile
                    ? `${screen.label}. ${mobile.alt}`
                    : undefined
                }
                onScroll={onPhoneScroll}
                onPointerDown={stopPlay}
              >
                {screen.mobileVideo ? (
                  <video
                    ref={pvideoRef}
                    key={screen.mobileVideo.src}
                    className={styles.pvideo}
                    poster={near ? screen.mobileVideo.poster : undefined}
                    muted
                    loop
                    playsInline
                    preload="none"
                    onError={videoFallbackToMp4}
                    aria-label={mobile?.alt}
                  >
                    {near && !holdVideo ? videoSources(screen.mobileVideo.src) : null}
                  </video>
                ) : mobile ? (
                  <div ref={ppageRef} className={styles.ppage}>
                    {mobileSrcs.map((src, k) => (
                      <Image
                        key={src}
                        src={src}
                        alt={k === 0 ? mobile.alt : ""}
                        width={mobile.width}
                        height={coverOnly ? 1688 : partH}
                        sizes="(min-width: 768px) 14rem, 16rem"
                        className={styles.shot}
                        draggable={false}
                      />
                    ))}
                    {tab.layout === "phone" ? pins : null}
                  </div>
                ) : (
                  <p className={styles.noMobile}>{ui.noMobile}</p>
                )}
              </div>
            </div>
            {phoneDim ? (
              <p className={styles.phoneNote}>{ui.phoneLightOnly}</p>
            ) : null}
            {nativeOn ? (
              <p className={styles.phoneScrollHint} aria-hidden="true">
                {ui.phoneScrollHint}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {/*
        Uma faixa só sob a moldura: percorrer e capítulos (uma régua). Nas telas
        estreitas, também as anotações e as ferramentas do aparelho.
      */}
      {tab.layout !== "studio" &&
      !dockless &&
      (scroll || screen.video || (notesInDock && hotspots.length) || single) ? (
        <div className={styles.dock}>
          {screen.chapters ? (
            <div className={styles.dockRow}>
              {screen.chapters ? (
                <nav
                  ref={chaptersRef}
                  className={styles.chapters}
                  aria-label={ui.chapters}
                >
                  {screen.chapters.map((c, i) => (
                    <button
                      key={c.label}
                      type="button"
                      className={styles.chip}
                      aria-current={i === chapter ? "true" : undefined}
                      onClick={() => goChapter(c)}
                    >
                      <span className={styles.chipIndex} aria-hidden="true">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {c.label}
                    </button>
                  ))}
                </nav>
              ) : null}
            </div>
          ) : null}
          {notesInDock && hotspots.length ? (
            <div className={styles.dockNote}>
              <span
                className={styles.dockNums}
                role="group"
                aria-label={ui.notes}
              >
                <span className={styles.dockLabel} aria-hidden="true">
                  {ui.notes}
                </span>
                {hotspots.map((h, i) => (
                  <button
                    key={i}
                    type="button"
                    className={styles.dockNum}
                    aria-pressed={open === i}
                    aria-controls={`${id}-note`}
                    aria-label={`${ui.notes} ${i + 1}: ${h.title}`}
                    onClick={() => showHotspot(i)}
                    onPointerEnter={() => setHot(i)}
                    onPointerLeave={() => setHot(null)}
                    onFocus={() => setHot(i)}
                    onBlur={() => setHot(null)}
                  >
                    {i + 1}
                  </button>
                ))}
              </span>
              <div
                id={`${id}-note`}
                className={styles.dockText}
                aria-live="polite"
              >
                {openSpot ? (
                  <>
                    <span className={styles.noteTitle}>{openSpot.title}</span>
                    <span className={styles.noteText}>{openSpot.text}</span>
                  </>
                ) : (
                  <span className={styles.dockIdle}>
                    {fine ? ui.noteNone : ui.noteNoneTouch}
                  </span>
                )}
              </div>
            </div>
          ) : null}
          {single ? (
            // Aparelho por vez: percorrer, rolar e ampliar numa barra de colunas iguais.
            <div className={styles.dockTools}>
              {screen.video ? videoBtn("btn btn-secondary btn-sm") : null}
              {scroll && (!phonePage || phoneTall) ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={togglePlay}
                >
                  <span
                    aria-hidden="true"
                    className={styles.playIcon}
                    data-playing={playing || undefined}
                  />
                  {playing ? (
                    ui.pause
                  ) : (
                    <Lbl long={ui.play} short={ui.short.play} />
                  )}
                </button>
              ) : null}
              {phonePage && scroll && mobile && phoneTall ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  aria-pressed={phoneScroll}
                  data-phone-toggle=""
                  onClick={() => {
                    goDeep();
                    stopPlay();
                    setPhoneScroll((v) => !v);
                  }}
                >
                  {phoneScroll ? (
                    <Lbl
                      long={ui.phoneScrollExit}
                      short={ui.short.phoneScrollExit}
                    />
                  ) : (
                    <Lbl long={ui.phoneScroll} short={ui.short.phoneScroll} />
                  )}
                </button>
              ) : null}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  goDeep();
                  setLightbox(true);
                }}
              >
                <IconExpand />
                {ui.zoom}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Telas da aplicação */}
      {nScreens > 1 ? (
        <div
          className={styles.strip}
          role="group"
          aria-label={ui.screensLabel}
          data-phone={phonePage || undefined}
          data-fit={(!phonePage && nScreens <= 6) || undefined}
          style={{ "--n": nScreens } as CSSProperties}
        >
          {tab.screens.map((sc, i) => (
            <button
              key={sc.id}
              type="button"
              className={styles.thumb}
              aria-pressed={i === sIdx}
              onClick={() => pickScreen(i)}
            >
              <span
                className={styles.thumbImg}
                data-failed={thumbFail[sc.id] || undefined}
              >
                {thumbFail[sc.id] ? (
                  <span className={styles.thumbFallback} aria-hidden="true">
                    {sc.path}
                  </span>
                ) : near ? (
                  // Só perto da vista (como pôsteres e vídeos) e já com o aparelho
                  // certo: o HTML inicial não baixa miniatura nenhuma. A versão
                  // pequena (sm/) serve à faixa estreita do celular.
                  /* eslint-disable-next-line @next/next/no-img-element -- miniaturas estáticas, já otimizadas em dois tamanhos */
                  <img
                    {...thumbSrc(
                      phonePage && sc.mobile
                        ? thumbOf(sc.mobile.src)
                        : (sc.thumb ?? thumbOf(sc.desktop.src)),
                      !!(phonePage && sc.mobile),
                    )}
                    alt=""
                    width={320}
                    height={200}
                    loading="lazy"
                    decoding="async"
                    fetchPriority="low"
                    className={styles.thumbPic}
                    onError={() =>
                      setThumbFail((f) => ({ ...f, [sc.id]: true }))
                    }
                  />
                ) : null}
                {sc.video ? (
                  // Tela gravada: o selo diz que ali há movimento (animação, Tino).
                  <span className={styles.thumbVideo} aria-hidden="true">
                    <svg viewBox="0 0 10 10" width="7" height="7">
                      <path d="M2 1.2v7.6L8.6 5z" fill="currentColor" />
                    </svg>
                    {ui.live.videoTag}
                  </span>
                ) : null}
              </span>
              <span className={styles.thumbLabel}>{sc.label}</span>
            </button>
          ))}
        </div>
      ) : null}

      <p className={styles.caption}>
        <span className={styles.captionTag}>{screen.label}</span>
        {main.caption}
      </p>

      {/* Extras da aba (depois de palco, telas e legenda, que andam juntos). */}
      {tabLive || (tab.id === "landing" && lab) ? (
        <div className={styles.extras}>
          {tabLive && !near ? <div className={styles.extraTino} /> : null}
          {tabLive && near ? (
            <TinoNote
              ui={ui.tino}
              live={ui.live}
              url={tabLive.url}
              onSeeChat={() => {
                const i = tab.screens.findIndex((sc) => sc.id === "tino");
                if (i >= 0) {
                  // A gravação pula para o chat aberto (o começo dela é o Tino chegando).
                  const at = tab.screens[i].videoAt ?? null;
                  const v = videoRef.current;
                  if (i === sIdx && v && v.readyState >= 1 && at != null)
                    v.currentTime = at;
                  else seekRef.current = at;
                  selectScreen(i);
                }
                frameIntoView();
              }}
              onSeeLive={
                liveAble
                  ? () => {
                      openLive(false, true);
                      frameIntoView();
                    }
                  : undefined
              }
            />
          ) : null}

          {tab.id === "landing" && lab ? (
            near ? (
              <FatorRLab strings={lab} />
            ) : (
              <div className={styles.extraLab} />
            )
          ) : null}
        </div>
      ) : null}

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-label={lbMobile && mobile ? mobile.alt : main.alt}
        onClose={() => setLightbox(false)}
        onKeyDown={(e) => {
          if (nScreens < 2) return;
          if (e.key === "ArrowRight") selectScreen((sIdx + 1) % nScreens);
          else if (e.key === "ArrowLeft")
            selectScreen((sIdx - 1 + nScreens) % nScreens);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setLightbox(false);
        }}
      >
        {lightbox ? (
          <div className={styles.dInner}>
            <div className={styles.dBar}>
              <span className={styles.dTitle}>
                {/* Celular: o nome da tela ("Landing"), não o caminho cortado no meio. */}
                <span className={styles.dPath}>{screen.path}</span>
                <span className={styles.dLabel} aria-hidden="true">
                  {screen.label}
                </span>
                <span className={styles.dFict}> · {ui.fictitious}</span>
              </span>
              <span className={styles.dTools}>
                {lbPos > 0.02 ? (
                  <button
                    type="button"
                    className={`btn btn-ghost btn-sm ${styles.dTop}`}
                    onClick={stageToTop}
                  >
                    <Arrow dir="up" />
                    {ui.toTop}
                  </button>
                ) : null}
                {nScreens > 1 ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm btn-icon"
                      aria-label={ui.prev}
                      title={`${ui.prev} (←)`}
                      onClick={() =>
                        selectScreen((sIdx - 1 + nScreens) % nScreens)
                      }
                    >
                      <Arrow dir="left" />
                    </button>
                    <span className={styles.dCount} aria-live="polite">
                      <span className="sr-only">{screen.label}, </span>
                      {sIdx + 1} / {nScreens}
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm btn-icon"
                      aria-label={ui.next}
                      title={`${ui.next} (→)`}
                      onClick={() => selectScreen((sIdx + 1) % nScreens)}
                    >
                      <Arrow />
                    </button>
                  </>
                ) : null}
                <button
                  type="button"
                  className={`btn btn-secondary btn-sm ${styles.dClose}`}
                  onClick={() => setLightbox(false)}
                  aria-label={ui.close}
                  autoFocus
                >
                  <span className={styles.dCloseText}>{ui.close}</span>
                  <kbd aria-hidden="true">Esc</kbd>
                  <span className={styles.dCloseIcon}>
                    <IconClose />
                  </span>
                </button>
              </span>
            </div>
            {/* Onde a captura alta está: abre no mesmo trecho da moldura, não no topo. */}
            {lbPos >= 0 ? (
              <span
                className={styles.dPos}
                role="progressbar"
                aria-label={ui.position}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(lbPos * 100)}
              >
                <span
                  style={{ transform: `scaleX(${Math.max(0.02, lbPos)})` }}
                />
              </span>
            ) : null}
            {lbMobile && mobile ? (
              <div
                className={styles.dStage}
                data-tall=""
                data-phone=""
                data-more={lbPos >= 0 && lbPos < 0.985 ? "" : undefined}
                onScroll={onStageScroll}
              >
                <div className={styles.dPhone}>
                  {/*
                    Fatias de ~2700 px, cada uma só baixa e decodifica perto da vista
                    (lazy): a landing inteira empilhada de uma vez travava celulares.
                  */}
                  {(mobile.parts ?? [mobile.src]).map((src, k, all) => (
                    <Image
                      key={src}
                      src={src}
                      alt={k === 0 ? mobile.alt : ""}
                      width={mobile.width}
                      height={tileH(mobile, k, all.length)}
                      sizes="(max-width: 480px) 100vw, 26rem"
                      quality={70}
                      loading={k === 0 ? "eager" : "lazy"}
                      decoding="async"
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div
                className={styles.dStage}
                onScroll={onStageScroll}
                data-tall={
                  (!lbPortrait &&
                    main.height / main.width >
                      (main.width >= 2000 ? LB_TALL : 1.2)) ||
                  undefined
                }
                data-portrait={lbPortrait || undefined}
                data-pan={(narrow && main.width >= 2000) || undefined}
                data-more={lbPos >= 0 && lbPos < 0.985 ? "" : undefined}
                style={
                  lbPortrait
                    ? ({
                        "--nat-h": `${main.height / (main.width >= 2000 ? 2 : 1)}px`,
                      } as CSSProperties)
                    : undefined
                }
              >
                {main.animated ? (
                  /* eslint-disable-next-line @next/next/no-img-element -- WebP animado, servido como está */
                  <img
                    src={reduced && main.poster ? main.poster : main.src}
                    alt={main.alt}
                    width={main.width}
                    height={main.height}
                    decoding="async"
                    style={{ maxWidth: lbMax }}
                  />
                ) : main.parts && !narrow ? (
                  // Captura muito alta: fatias empilhadas, cada uma só baixa perto da vista.
                  <div
                    className={styles.dTiles}
                    style={{ maxWidth: lbMax }}
                    role="img"
                    aria-label={main.alt}
                  >
                    {main.parts.map((src, k, all) => (
                      <Image
                        key={src}
                        src={src}
                        alt=""
                        width={main.width}
                        height={tileH(main, k, all.length)}
                        sizes={`min(100vw, ${cssWidth(main)}px)`}
                        quality={85}
                        loading={k === 0 ? "eager" : "lazy"}
                        decoding="async"
                      />
                    ))}
                  </div>
                ) : (
                  // Versão redimensionada pelo next/image: no celular não baixa o original de 2880 px.
                  <Image
                    key={main.src}
                    src={main.src}
                    alt={main.alt}
                    width={main.width}
                    height={main.height}
                    sizes={
                      narrow && main.width >= 2000
                        ? "1000px"
                        : `min(100vw, ${cssWidth(main)}px)`
                    }
                    quality={85}
                    priority
                    style={{ maxWidth: lbMax }}
                  />
                )}
              </div>
            )}
            <p className={styles.dCaption}>
              {lbMobile && mobile ? mobile.caption : main.caption}
              <span className={styles.dCaptionFict}> ({ui.fictitious})</span>
            </p>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
