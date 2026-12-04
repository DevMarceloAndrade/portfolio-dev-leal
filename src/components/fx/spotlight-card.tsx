import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import styles from "./spotlight-card.module.css";

export interface SpotlightCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  /** Cor de acento do cartão (CSS), exposta como --spot-color para quem quiser usá-la. */
  color?: string;
  /** Mantido por compatibilidade; sem efeito. */
  size?: number;
}

/**
 * Cartão sem efeito de cursor. Até a v8 havia um brilho radial e um aro que seguiam o
 * ponteiro; somados à borda e ao fundo elevado, davam a "névoa roxa" de template (r1,
 * lente autoral). Os cartões agora se diferenciam por superfície e borda de 1px.
 * Continua um componente de servidor sem JS. Não define fundo, borda nem raio.
 */
export function SpotlightCard({ children, color, size: _size, className, style, ...rest }: SpotlightCardProps) {
  void _size;
  const vars = { ...(color ? { "--spot-color": color } : {}), ...style } as CSSProperties;
  return (
    <div className={[styles.card, className].filter(Boolean).join(" ")} style={vars} {...rest}>
      {children}
    </div>
  );
}
