import styles from "./auto-toggle.module.css";

/**
 * Controle de mídia único das rotações automáticas (ecossistema, demo do Mapa, pipeline do
 * Método): um glifo ⏸/▶ de 28 px na barra de título do bloco, como num terminal de verdade,
 * sempre no canto direito do cabeçalho. O rótulo completo vai no aria-label e no title
 * (tooltip), o que mantém o WCAG 2.2.2. Em toque, a área clicável cresce sem mudar o desenho.
 */
export function AutoToggle({
  paused,
  pauseLabel,
  playLabel,
  onClick,
  className = "",
}: {
  paused: boolean;
  pauseLabel: string;
  playLabel: string;
  onClick: () => void;
  className?: string;
}) {
  const label = paused ? playLabel : pauseLabel;
  return (
    <button
      type="button"
      className={`btn btn-secondary btn-icon ${styles.toggle} ${className}`}
      aria-label={label}
      title={label}
      data-paused={paused ? "" : undefined}
      onClick={onClick}
    >
      <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" className={styles.icon}>
        {paused ? <path d="M5 3.2v9.6L12.6 8z" fill="currentColor" /> : <path d="M4.5 3h2.2v10H4.5zM9.3 3h2.2v10H9.3z" fill="currentColor" />}
      </svg>
    </button>
  );
}
