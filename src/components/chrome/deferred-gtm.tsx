"use client";

import { useEffect } from "react";

/**
 * Google Tag Manager carregado fora do caminho crítico: na primeira interação
 * (toque, tecla, rolagem) ou alguns segundos depois do `load`, o que vier
 * antes. O container (~120 KB) deixa de competir com o LCP. O GA4 continua
 * disparado pela tag configurada dentro do container.
 */
export function DeferredGtm({ id }: { id: string }) {
  useEffect(() => {
    let done = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    const cleanup = () => {
      events.forEach((e) => window.removeEventListener(e, load, true));
      window.removeEventListener("load", onLoad);
      clearTimeout(timer);
    };
    function load() {
      if (done) return;
      done = true;
      cleanup();
      const w = window as unknown as { dataLayer?: unknown[] };
      w.dataLayer = w.dataLayer ?? [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
      document.head.appendChild(s);
    }
    function onLoad() {
      timer = setTimeout(load, 6000);
    }
    events.forEach((e) => window.addEventListener(e, load, { capture: true, passive: true, once: true }));
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    return cleanup;
  }, [id]);
  return null;
}
