import { planSvgResponse } from "@/components/hero/stack/plan-svg";

/*
 * A grade do modo narrow com traços mais fortes (≈ 2,5× a de trás da pilha): o recorte do
 * alto do hero no celular (HeroPlanTop, hero-blueprint.module.css), onde não há o vidro
 * aceso das placas para dar contraste e a grade precisa aparecer atrás do nome sozinha.
 * Fica em /hero/, fora do proxy de idioma (src/proxy.ts).
 */
export const dynamic = "force-static";

export function GET() {
  return planSvgResponse("narrow", [0.26, 0.55, 0.62]);
}
