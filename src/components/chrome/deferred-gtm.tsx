"use client";

import { useEffect } from "react";

/**
 * Google Tag Manager carregado fora do caminho crítico: no primeiro clique ou
 * tecla, ou alguns segundos depois do `load` (num momento ocioso), o que vier
 * antes. Rolagem e toque não disparam: avaliar o container no meio do primeiro
 * gesto de rolagem era o engasgo dele. O container (~120 KB) deixa de competir com o LCP. O GA4 continua
 * disparado pela tag configurada dentro do container.
 */
export function DeferredGtm({ id }: { id: string }) {
  useEffect(() => {
    let done = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const events = ["pointerdown", "keydown"] as const;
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
      // Consent Mode v2, antes do container: estatística sim (o que /privacidade descreve),
      // publicidade não. Precisa ser o gtag() de verdade (um objeto `arguments`), não um
      // objeto comum, para o GTM ler como comando de consentimento.
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const gtag = function (..._args: unknown[]) {
        // eslint-disable-next-line prefer-rest-params
        w.dataLayer!.push(arguments);
      };
      gtag("consent", "default", {
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
        analytics_storage: "granted",
        functionality_storage: "granted",
        security_storage: "granted",
      });
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`;
      document.head.appendChild(s);
    }
    function onLoad() {
      timer = setTimeout(() => {
        const w = window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
        if (w.requestIdleCallback) w.requestIdleCallback(load, { timeout: 3000 });
        else load();
      }, 6000);
    }
    events.forEach((e) => window.addEventListener(e, load, { capture: true, passive: true, once: true }));
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    return cleanup;
  }, [id]);
  return null;
}
