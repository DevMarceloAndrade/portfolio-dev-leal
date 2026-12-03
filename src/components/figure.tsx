import Image, { getImageProps } from "next/image";
import { figureImages, type FigureImage } from "@/content/figures";
import type { Figure as FigureData, Locale } from "@/content/types";
import { FigureZoom } from "./figure-zoom";

type FigureProps = {
  figure: FigureData;
  /** Número sequencial na página. */
  number: number;
  /** "Figura" / "Figure". */
  label: string;
  lang: Locale;
  zoomLabels: { zoom: string; close: string };
};

const sizes: Record<FigureImage["display"], string> = {
  wide: "(min-width: 80rem) 56rem, (min-width: 64rem) 70vw, 100vw",
  natural: "(min-width: 64rem) 56rem, 100vw",
  compact: "(min-width: 40rem) 22rem, 100vw",
  phone: "(min-width: 40rem) 15rem, 70vw",
  small: "12rem",
};

/** Largura máxima de cada tipo de captura (as pequenas ficam lado a lado). */
const widths: Record<FigureImage["display"], string> = {
  wide: "w-full",
  natural: "w-full",
  compact: "w-full sm:w-[22rem]",
  phone: "w-[min(15rem,70vw)]",
  small: "w-48",
};

export function figureDisplay(figure: FigureData): FigureImage["display"] {
  if (figure.kind === "code") return "wide";
  return figureImages[figure.key]?.display ?? "wide";
}

// Moldura escura com respiro e brilho colorido: capturas claras não ficam cruas no fundo escuro.
const frame =
  "relative overflow-hidden rounded-card border border-border-strong bg-bg-2 shadow-[0_0_0_1px_rgb(5_6_11),0_30px_70px_-30px_rgb(124_92_255/0.6),0_0_50px_-20px_rgb(44_229_255/0.3)] [&_img]:rounded-[0.6rem] transition-[border-color,box-shadow,transform] duration-300 ease-out-expo";

/**
 * Figura numerada. Capturas abrem num lightbox ao clicar; código sai numa
 * janela de terminal; TSV vira tabela mono. Imagens vêm de figures.ts; uma
 * chave sem imagem não é renderizada.
 */
export function Figure({ figure, number, label, lang, zoomLabels }: FigureProps) {
  const captionId = `figura-${figure.key}`;

  if (figure.kind === "code") {
    const chrome = (
      <div className="flex items-center gap-3 border-b border-border bg-surface/80 px-4 py-2.5">
        <span className="font-mono text-label text-lime" aria-hidden="true">
          {"</>"}
        </span>
        <span className="font-mono text-label text-text-3">{figure.title ?? figure.language}</span>
      </div>
    );
    if (figure.language === "tsv") {
      const [head = [], ...rows] = figure.code.split("\n").map((l) => l.split("\t"));
      return (
        <figure aria-labelledby={captionId} className="w-full">
          <div className={frame}>
            {chrome}
            <div className="overflow-x-auto" tabIndex={0} role="group" aria-labelledby={captionId}>
              <table className="w-full border-collapse font-mono text-[0.8125rem]">
                <thead>
                  <tr>
                    {head.map((h, i) => (
                      <th key={i} scope="col" className="border-b border-border px-4 py-2.5 text-left font-medium whitespace-nowrap text-cyan">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, r) => (
                    <tr key={r} className="transition-colors hover:bg-violet/[0.08]">
                      {head.map((_, i) => (
                        <td key={i} className="border-b border-border/60 px-4 py-2 align-top whitespace-nowrap text-text-2">
                          {row[i] ?? ""}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Caption id={captionId} label={label} number={number} text={figure.caption} />
        </figure>
      );
    }
    return (
      <figure aria-labelledby={captionId} className="w-full">
        <div className={frame}>
          {chrome}
          <pre tabIndex={0} aria-labelledby={captionId} className="overflow-x-auto px-4 py-4 text-[0.8125rem] leading-relaxed text-text-2">
            <code className="grid">
              {figure.code.split("\n").map((line, i) => (
                <span key={i} className="grid grid-cols-[2.25rem_minmax(0,1fr)]">
                  {/* Número da linha como conteúdo gerado (::before): decoração apagada de propósito,
                      fora da árvore de texto (o leitor de tela e o teste de contraste não a leem). */}
                  <span
                    aria-hidden="true"
                    data-n={i + 1}
                    className="pr-3 text-right text-text-3/60 select-none tabular before:content-[attr(data-n)]"
                  />
                  <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                    <CodeLine line={line} language={figure.language} />
                  </span>
                </span>
              ))}
            </code>
          </pre>
        </div>
        <Caption id={captionId} label={label} number={number} text={figure.caption} />
      </figure>
    );
  }

  const img = figureImages[figure.key];
  if (!img) return null;

  const alt = img.alt[lang];
  const caption = img.caption[lang];

  // Captura estreita sozinha: a legenda vai ao lado, sem meia largura vazia.
  const beside = img.display === "natural" && img.width < 640;

  return (
    <figure
      aria-labelledby={captionId}
      className={`${widths[img.display]} max-w-full ${beside ? "md:grid md:grid-cols-[auto_minmax(0,1fr)] md:items-end md:gap-x-10" : ""}`}
    >
      <div
        className={`${frame} p-1.5 hover:border-cyan/60 hover:shadow-[0_0_0_1px_rgb(44_229_255/0.25),0_30px_70px_-30px_rgb(44_229_255/0.45)]`}
        style={img.display === "natural" ? { maxWidth: img.width + 14 } : undefined}
      >
        <FigureZoom src={img.src} alt={alt} width={img.width} height={img.height} caption={caption} labels={zoomLabels}>
          {img.animated && img.poster ? (
            <AnimatedImage img={img} alt={alt} />
          ) : (
            <Image src={img.src} width={img.width} height={img.height} alt={alt} sizes={sizes[img.display]} className="block h-auto w-full" />
          )}
        </FigureZoom>
      </div>
      <Caption id={captionId} label={label} number={number} text={caption} />
    </figure>
  );
}

/** WebP animado com quadro parado para prefers-reduced-motion. */
function AnimatedImage({ img, alt }: { img: FigureImage; alt: string }) {
  const common = { alt, width: img.width, height: img.height, unoptimized: true };
  const {
    props: { srcSet: still },
  } = getImageProps({ ...common, src: img.poster ?? img.src });
  const { props } = getImageProps({ ...common, src: img.src });

  return (
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcSet={still ?? img.poster} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt vem em props */}
      <img {...props} className="block h-auto w-full" />
    </picture>
  );
}

/**
 * Realce mínimo e sem dependência: frontmatter e títulos de Markdown, prompt
 * e tipo do registro na saída do query_map. O resto fica no tom do texto.
 */
function CodeLine({ line, language }: { line: string; language: string }) {
  if (!line) return <>{"\u00a0"}</>;
  if (language === "markdown") {
    if (line === "---") return <span className="text-text-3">{line}</span>;
    if (/^#{1,6} /.test(line)) return <span className="font-medium text-violet-text">{line}</span>;
    const m = line.match(/^([a-z_]+):(.*)$/);
    if (m)
      return (
        <>
          <span className="text-cyan">{m[1]}</span>
          <span className="text-text-3">:</span>
          <span className="text-text">{m[2]}</span>
        </>
      );
    return <>{line}</>;
  }
  if (line.startsWith("$ ")) {
    return (
      <>
        <span className="text-lime">$ </span>
        <span className="text-text">{line.slice(2)}</span>
      </>
    );
  }
  const k = line.match(/^(symbols|fact|route|dependency|domain|doc|script|section|env) (.*)$/);
  if (k) {
    const [head, ...rest] = k[2].split(" | ");
    return (
      <>
        <span className="text-cyan">{k[1]}</span> <span className="text-text">{head}</span>
        {rest.length ? <span className="text-text-3"> | {rest.join(" | ")}</span> : null}
      </>
    );
  }
  return <>{line}</>;
}

function Caption({ id, label, number, text }: { id: string; label: string; number: number; text: string }) {
  return (
    <figcaption id={id} className="mt-3 max-w-measure text-small text-text-2">
      <span className="font-mono text-label tracking-[0.08em] text-cyan uppercase tabular">
        {label} {String(number).padStart(2, "0")}
      </span>
      <span aria-hidden="true" className="text-text-3">
        {" // "}
      </span>
      {text}
    </figcaption>
  );
}
