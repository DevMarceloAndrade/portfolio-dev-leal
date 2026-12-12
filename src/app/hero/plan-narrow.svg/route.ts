import { planSvgResponse } from "@/components/hero/stack/plan-svg";

/*
 * Grade isométrica da planta técnica do hero (modo narrow), gerada no build da mesma geometria
 * da pilha (src/components/hero/stack/blueprint.ts): entra por CSS (hero-blueprint.module.css),
 * em cache, fora do HTML. Fica em /hero/, fora do proxy de idioma (src/proxy.ts).
 */
export const dynamic = "force-static";

export function GET() {
  return planSvgResponse("narrow");
}
