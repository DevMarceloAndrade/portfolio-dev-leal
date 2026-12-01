import { figureImages } from "@/content/figures";
import { fatorRLab, focoShowcase, showcaseUi } from "@/content/showcase";
import type { Locale } from "@/lib/i18n";
import { ShowcaseClient, type ShowImg, type ShowTab } from "./showcase-client";

function img(key: string | undefined, lang: Locale): ShowImg | undefined {
  if (!key) return undefined;
  const f = figureImages[key];
  if (!f) return undefined;
  return {
    src: f.src,
    width: f.width,
    height: f.height,
    alt: f.alt[lang],
    caption: f.caption[lang],
    animated: f.animated,
    poster: f.poster,
    parts: f.parts,
  };
}

/**
 * Vitrine do Foco: monta os dados no servidor (só o idioma da página vai para
 * o cliente) e entrega ao componente interativo.
 */
export function FocoShowcase({ lang, compact = false, id }: { lang: Locale; compact?: boolean; id?: string }) {
  const tabs: ShowTab[] = focoShowcase.map((t) => ({
    id: t.id,
    label: t.label[lang],
    short: t.short[lang],
    blurb: t.blurb[lang],
    layout: t.layout,
    screens: t.screens
      .map((s) => {
        const desktop = img(s.desktop, lang);
        if (!desktop) return null;
        return {
          id: s.id,
          label: s.label[lang],
          path: s.path,
          fit: s.fit ?? "scroll",
          desktop,
          dark: img(s.dark, lang),
          mobile: img(s.mobile, lang),
          mobileDark: img(s.mobileDark, lang),
          video: s.video,
          videoAt: s.videoAt,
          thumb: s.thumb,
          mobileVideo: s.mobileVideo,
          live: s.live ? { url: s.live.url, title: s.live.title[lang] } : undefined,
          mobileCover: s.mobileCover,
          frame: s.frame,
          scale: s.scale,
          points: s.points?.map((p) => p[lang]),
          // Atalhos em px de CSS (captura de 1440) → frações desta captura.
          links: (() => {
            const cssH = desktop.width >= 2000 ? desktop.height / 2 : desktop.height;
            const cssW = desktop.width >= 2000 ? desktop.width / 2 : desktop.width;
            const all = [...(s.sidebar && t.hotlinks ? t.hotlinks : []), ...(s.links ?? [])];
            if (!all.length) return undefined;
            return all.map((l) => ({
              x: l.x / cssW,
              y: l.y / cssH,
              w: l.w / cssW,
              h: l.h / cssH,
              to: l.to,
              label: l.label[lang],
            }));
          })(),
          chapters: s.chapters?.map((c) => ({ y: c.y, my: c.my, label: c.label[lang] })),
          hotspots: s.hotspots?.map((h) => ({ x: h.x, y: h.y, tx: h.tx, ty: h.ty, title: h.title[lang], text: h.text[lang] })),
        };
      })
      .filter((s): s is NonNullable<typeof s> => s !== null),
  }));
  return <ShowcaseClient tabs={tabs} ui={showcaseUi[lang]} compact={compact} id={id ?? "vitrine-foco"} lab={fatorRLab[lang]} />;
}
