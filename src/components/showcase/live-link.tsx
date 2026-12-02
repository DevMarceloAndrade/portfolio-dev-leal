import type { LiveUi } from "@/content/showcase";
import { Arrow } from "@/components/icons";

/*
 * Peças leves do modo ao vivo, fora do chunk do LiveFrame (que só baixa
 * depois do clique em "Ver ao vivo").
 */

export type LiveStatus = "loading" | "slow" | "ready" | "failed";

/** Link sempre visível para o site publicado (abre em outra aba, e diz isso ao leitor de tela). */
export function LiveLink({
  url,
  ui,
  className,
}: {
  url: string;
  ui: LiveUi;
  className?: string;
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={className ?? "btn btn-secondary btn-sm"}
    >
      {ui.newTab}
      <Arrow dir="out" />
      <span className="sr-only">
        {" "}
        ({url.replace(/^https?:\/\//, "")}, {ui.newTabSr})
      </span>
    </a>
  );
}
