import type { LiveUi } from "@/content/showcase";
import { Arrow } from "@/components/icons";
import styles from "./live-link.module.css";

/*
 * Peças leves do modo ao vivo, fora do chunk do LiveFrame (que só baixa
 * depois do clique em "Ver ao vivo").
 */

export type LiveStatus = "loading" | "slow" | "ready" | "failed";

/** Link sempre visível para o site publicado. */
export function LiveLink({
  url,
  ui,
  className,
  short = false,
}: {
  url: string;
  ui: LiveUi;
  className?: string;
  /** Só o rótulo curto (faixa estreita da moldura). */
  short?: boolean;
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={className ?? "btn btn-secondary btn-sm"}
    >
      {short ? (
        ui.newTabShort
      ) : (
        <>
          <span className={styles.lblLong}>{ui.newTab}</span>
          <span className={styles.lblShort}>{ui.newTabShort}</span>
        </>
      )}
      <Arrow dir="out" />
      <span className="sr-only"> ({url.replace(/^https?:\/\//, "")})</span>
    </a>
  );
}
