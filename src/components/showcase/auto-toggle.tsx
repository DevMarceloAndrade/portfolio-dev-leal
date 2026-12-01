import styles from "./auto-toggle.module.css";

/**
 * Controle de mídia único para as rotações automáticas (camadas do Memory,
 * demo do Mapa): mesma tipografia, altura e ícone em todos os blocos. Em
 * telas estreitas vira só o ícone, com o rótulo no aria-label (WCAG 2.2.2).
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
    <button type="button" className={`btn btn-secondary btn-sm ${styles.toggle} ${className}`} aria-label={label} title={label} onClick={onClick}>
      <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" className={styles.icon}>
        {paused ? <path d="M4.5 3v10l8.5-5z" fill="currentColor" /> : <path d="M4 3h2.6v10H4zM9.4 3H12v10H9.4z" fill="currentColor" />}
      </svg>
      <span className={styles.label}>{label}</span>
    </button>
  );
}
