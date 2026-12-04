/**
 * Fio de 1px com o gradiente deslizando no topo do painel (só transform). Use como
 * primeiro filho de um painel `relative` com borda neutra e raio próprio.
 */
export function PanBorder() {
  return (
    <span className="pan-border" aria-hidden="true">
      <span />
    </span>
  );
}
