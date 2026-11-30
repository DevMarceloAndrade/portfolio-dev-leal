import Image, { getImageProps } from "next/image";
import { figureImages, type FigureImage } from "@/content/figures";
import type { Figure as FigureData, Locale } from "@/content/types";

type FigureProps = {
  figure: FigureData;
  /** Número sequencial na página. */
  number: number;
  /** "Figura" / "Figure". */
  label: string;
  lang: Locale;
  /**
   * Figura sozinha na grade da seção: imagem na coluna larga e legenda na
   * margem, alinhada à base da imagem (desktop). Abaixo de 64rem, a legenda
   * fica embaixo.
   */
  captionInMargin?: boolean;
};

const sizes: Record<FigureImage["display"], string> = {
  wide: "(min-width: 80rem) 60rem, (min-width: 64rem) 75vw, 100vw",
  natural: "(min-width: 64rem) 60rem, 100vw",
  compact: "(min-width: 40rem) 22rem, 100vw",
  phone: "(min-width: 40rem) 15rem, 70vw",
  small: "12rem",
};

/**
 * "Figura N — legenda": borda fina, sem sombra, raio ≤ 4px.
 * Imagens vêm de figures.ts; uma chave sem imagem não é renderizada.
 */
export function Figure({ figure, number, label, lang, captionInMargin = false }: FigureProps) {
  const captionId = `figura-${figure.key}`;
  // Com a legenda na margem, a figura vira uma linha da grade da página.
  const shell = (display: string) => (captionInMargin ? "figure row-sub" : `figure figure-${display}`);
  const media = (display: string) => (captionInMargin ? `col-wide figure-media figure-${display}` : "");
  const captionClass = captionInMargin ? "col-margin figure-caption-margin" : undefined;

  if (figure.kind === "code") {
    // TSV vira tabela mono com colunas alinhadas; o resto, bloco de código na
    // medida do texto, com quebra de linha e recuo pendente (nada cortado).
    if (figure.language === "tsv") {
      const [head = [], ...rows] = figure.code.split("\n").map((l) => l.split("\t"));
      return (
        <figure aria-labelledby={captionId} className={shell("wide")}>
          <div className={`figure-frame code-frame overflow-x-auto bg-surface ${media("wide")}`} tabIndex={0} role="group" aria-labelledby={captionId}>
            <table className="tsv-table">
              <thead>
                <tr>
                  {head.map((h, i) => (
                    <th key={i} scope="col">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, r) => (
                  <tr key={r}>
                    {head.map((_, i) => (
                      <td key={i}>{row[i] ?? ""}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Caption id={captionId} label={label} number={number} text={figure.caption} className={captionClass} />
        </figure>
      );
    }
    return (
      <figure aria-labelledby={captionId} className={shell("wide")}>
        <pre tabIndex={0} aria-labelledby={captionId} className={`figure-frame code-frame code-block bg-surface ${media("wide")}`}>
          <code>
            {figure.code.split("\n").map((line, i) => (
              <span key={i} className="code-line">
                {line || "\u00a0"}
              </span>
            ))}
          </code>
        </pre>
        <Caption id={captionId} label={label} number={number} text={figure.caption} className={captionClass} />
      </figure>
    );
  }

  const img = figureImages[figure.key];
  if (!img) return null;

  const alt = img.alt[lang];

  return (
    <figure aria-labelledby={captionId} className={shell(img.display)}>
      <div className={media(img.display) || undefined}>
        <div className="figure-frame bg-surface" style={img.display === "natural" ? { maxWidth: img.width + 2 } : undefined}>
          {img.animated && img.poster ? (
            <AnimatedImage img={img} alt={alt} />
          ) : (
            <Image
              src={img.src}
              width={img.width}
              height={img.height}
              alt={alt}
              sizes={sizes[img.display]}
              className="block h-auto w-full"
            />
          )}
        </div>
      </div>
      <Caption id={captionId} label={label} number={number} text={img.caption[lang]} className={captionClass} />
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

function Caption({
  id,
  label,
  number,
  text,
  className = "mt-3 max-w-measure",
}: {
  id: string;
  label: string;
  number: number;
  text: string;
  className?: string;
}) {
  return (
    <figcaption id={id} className={`text-small text-annotation ${className}`}>
      <span className="font-mono text-meta-lg uppercase tracking-label text-ink">
        {label} {number}
      </span>
      <span aria-hidden="true"> — </span>
      {text}
    </figcaption>
  );
}
