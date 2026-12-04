"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { PaletteData } from "./terminal-data";
import { useTerminal } from "./terminal-provider";

// A paleta não aparece na primeira pintura: o código dela sai do JS inicial
// (caminho do LCP no celular). Na ociosidade só o módulo é baixado (fica no cache);
// a árvore dela (a lista com todos os comandos) só entra no DOM quando alguém abre
// (Ctrl/⌘+K, que mora no provider, ou o botão de busca) e depois fica montada, para
// fechar com a animação e reabrir na hora.
const loadPalette = () => import("./command-palette-client");
const PaletteClient = dynamic(() => loadPalette().then((m) => m.CommandPaletteClient), {
  ssr: false,
});

export function CommandPaletteLazy({ data }: { data: PaletteData }) {
  const { isPaletteOpen } = useTerminal();
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = ric(() => void loadPalette(), { timeout: 4000 });
    return () => cancel(id);
  }, []);

  // Uma vez aberta, fica montada (estado derivado na renderização, sem efeito).
  if (isPaletteOpen && !opened) setOpened(true);

  return opened || isPaletteOpen ? <PaletteClient data={data} /> : null;
}
