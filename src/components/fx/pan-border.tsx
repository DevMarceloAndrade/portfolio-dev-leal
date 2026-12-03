/**
 * Anel de 1px com o gradiente-assinatura deslizando (só transform). Use como
 * primeiro filho de um painel `relative` com `gradient-border` e raio próprio.
 */
export function PanBorder() {
  return (
    <span className="pan-border" aria-hidden="true">
      <span />
    </span>
  );
}
