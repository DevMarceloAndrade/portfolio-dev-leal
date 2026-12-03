"use client";

import { useEffect } from "react";

/**
 * Etapa ativa da Trajetória, um estado só para a linha e para o índice: a
 * última etapa cujo topo já passou da linha de leitura (45% da janela) ganha
 * data-active no <li> (o marco acende) e aria-current="step" no link do
 * índice. Com o fim da seção à vista, a última etapa vence (ela nunca chega à
 * linha de leitura em telas altas). Sem JS, o índice segue como âncoras.
 *
 * Sem leitura de layout na rolagem: um IntersectionObserver por etapa, com a
 * faixa da janela acima da linha de leitura, diz quem já passou dela. Os
 * estados derivados (o ano da etapa ativa, o índice com um marco em leitura)
 * vão como atributos no próprio grupo/índice, em vez de seletores :has() que
 * invalidavam o estilo da lista inteira a cada troca.
 */
export function TrajectorySpy({ sectionId }: { sectionId: string }) {
  useEffect(() => {
    const section = document.getElementById(sectionId);
    if (!section) return;
    const items = [...section.querySelectorAll<HTMLElement>("li[id^='etapa-']")];
    if (items.length === 0) return;
    const links = new Map<string, HTMLAnchorElement[]>();
    section.querySelectorAll<HTMLAnchorElement>("a[href^='#etapa-']").forEach((a) => {
      const id = a.getAttribute("href")!.slice(1);
      links.set(id, [...(links.get(id) ?? []), a]);
    });
    const groups = section.querySelector<HTMLElement>("[data-traj-groups]");
    let current = "";

    const mark = (id: string, on: boolean) => {
      const el = items.find((it) => it.id === id);
      if (!el) return;
      el.toggleAttribute("data-active", on);
      el.closest<HTMLElement>("[data-traj-group]")?.toggleAttribute("data-has-active", on);
      section.querySelectorAll(`[data-step="${id}"]`).forEach((b) => b.toggleAttribute("data-active", on));
      links.get(id)?.forEach((a) => {
        if (on) a.setAttribute("aria-current", "step");
        else a.removeAttribute("aria-current");
        if (a.hasAttribute("data-mark")) a.closest<HTMLElement>("[data-year-index]")?.toggleAttribute("data-sub-active", on);
      });
    };
    const set = (next: string) => {
      if (next === current) return;
      if (current) mark(current, false);
      mark(next, true);
      groups?.setAttribute("data-has-active", "");
      current = next;
    };

    const passed = new Set<Element>();
    const last = items[items.length - 1];
    let lastDone = false;
    const pick = () => {
      let next = "";
      for (const el of items) if (passed.has(el)) next = el.id;
      if (lastDone) next = last.id;
      set(next || items[0].id);
    };

    // Faixa = do topo da janela até a linha de leitura (45%). Passou da linha = está na
    // faixa ou acima dela (o topo já subiu além da linha).
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          // Seção ainda pulada pelo content-visibility: a etapa não tem caixa (topo 0) e
          // contaria como "já passou" — era o "Mapa" aceso enquanto se lia o Estudo.
          if (e.boundingClientRect.height === 0) {
            passed.delete(e.target);
            continue;
          }
          const line = e.rootBounds ? e.rootBounds.bottom : window.innerHeight * 0.45;
          if (e.isIntersecting || e.boundingClientRect.top <= line) passed.add(e.target);
          else passed.delete(e.target);
        }
        pick();
      },
      { rootMargin: "0px 0px -55% 0px" },
    );
    // Última etapa inteira à vista com o topo acima de 80%: o fim da seção chegou.
    const ioLast = new IntersectionObserver(
      ([e]) => {
        const vh = e.rootBounds?.height ?? window.innerHeight;
        lastDone = e.intersectionRatio > 0.98 && e.boundingClientRect.top < vh * 0.8;
        pick();
      },
      { threshold: [0, 0.5, 0.99, 1] },
    );
    items.forEach((el) => io.observe(el));
    ioLast.observe(last);
    // Quando a seção deixa de ser pulada, as etapas ganham caixa sem cruzar a faixa (o
    // observer não avisaria): observa de novo para receber o estado inicial já medido.
    const onCv = (ev: Event) => {
      if ((ev as Event & { skipped?: boolean }).skipped) return;
      items.forEach((el) => {
        io.unobserve(el);
        io.observe(el);
      });
      ioLast.unobserve(last);
      ioLast.observe(last);
    };
    section.addEventListener("contentvisibilityautostatechange", onCv);
    return () => {
      io.disconnect();
      ioLast.disconnect();
      section.removeEventListener("contentvisibilityautostatechange", onCv);
    };
  }, [sectionId]);
  return null;
}
