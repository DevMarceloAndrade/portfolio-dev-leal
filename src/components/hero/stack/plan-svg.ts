import { planSvg, type PlanAlpha } from "./blueprint";
import type { StageMode } from "./layers";

/** Resposta do arquivo da grade (src/app/hero/plan-*.svg): estático, com cache longo. */
export function planSvgResponse(mode: StageMode, alpha?: PlanAlpha): Response {
  return new Response(planSvg(mode, alpha), {
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
