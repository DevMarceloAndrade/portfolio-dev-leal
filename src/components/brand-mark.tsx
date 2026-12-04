import mark from "@/lib/brand-mark.json";

/**
 * A marca do site em SVG, com o mesmo desenho do favicon, do apple-icon e das imagens OG
 * (src/lib/brand-mark.json, grade de 16): placa de cantos cortados com aro fino, o prompt
 * ">" em escada de pixels e o bloco do cursor em lima. Decorativa (aria-hidden); quem usa
 * dá o nome acessível ao link. `caretClassName` deixa o header piscar o cursor e
 * `promptClassName` mover o ">" no hover.
 */
export function BrandMark({
  className,
  promptClassName,
  caretClassName,
}: {
  className?: string;
  promptClassName?: string;
  caretClassName?: string;
}) {
  const g = mark.grid;
  return (
    <svg viewBox={`0 0 ${g} ${g}`} className={className} aria-hidden="true" focusable="false">
      <path fill={mark.plate} d={mark.platePath} />
      <path fill={mark.ring} fillRule="evenodd" d={mark.ringPath} />
      <path className={promptClassName} fill={mark.ink} d={mark.chevron} />
      <rect
        className={caretClassName}
        fill={mark.ink}
        x={mark.cursor.x}
        y={mark.cursor.y}
        width={mark.cursor.width}
        height={mark.cursor.height}
      />
    </svg>
  );
}
