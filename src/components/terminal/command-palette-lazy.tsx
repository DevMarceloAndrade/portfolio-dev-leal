"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { PaletteData } from "./terminal-data";
import { useTerminal } from "./terminal-provider";

// A paleta não aparece na primeira pintura: o código dela sai do JS inicial
// (caminho do LCP no celular) e chega quando a página fica ociosa, ou na hora
// em que alguém aperta Ctrl/⌘+K antes disso (o atalho mora no provider).
const PaletteClient = dynamic(() => import("./command-palette-client").then((m) => m.CommandPaletteClient), {
  ssr: false,
});

export function CommandPaletteLazy({ data }: { data: PaletteData }) {
  const { isPaletteOpen } = useTerminal();
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = ric(() => setIdle(true), { timeout: 4000 });
    return () => cancel(id);
  }, []);

  return idle || isPaletteOpen ? <PaletteClient data={data} /> : null;
}
