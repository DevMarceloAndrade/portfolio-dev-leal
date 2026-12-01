"use client";

import { useEffect } from "react";

/**
 * Etapa ativa da Trajetória, um estado só para a linha e para o índice: a
 * última etapa cujo topo já passou da linha de leitura (45% da janela) ganha
 * data-active no <li> (o marco acende) e aria-current="step" no link do
 * índice. Com o fim da seção à vista, a última etapa vence (ela nunca chega à
 * linha de leitura em telas altas). Sem JS, o índice segue como âncoras.
 */
export function TrajectorySpy({ sectionId }: { sectionId: string }) {
  useEffect(() => {
    const section = document.getElementById(sectionId);
    if (!section) return;
    const items = [...section.querySelectorAll<HTMLElement>("li[id^='etapa-']")];
    const links = new Map<string, HTMLAnchorElement[]>();
    section.querySelectorAll<HTMLAnchorElement>("a[href^='#etapa-']").forEach((a) => {
      const id = a.getAttribute("href")!.slice(1);
      links.set(id, [...(links.get(id) ?? []), a]);
    });
    if (items.length === 0) return;
    let current = "";
    let raf = 0;
    let inView = false;

    const set = (next: string) => {
      if (next === current) return;
      const prev = items.find((el) => el.id === current);
      prev?.removeAttribute("data-active");
      // Barras da régua de duração (coluna do ano) acompanham a etapa ativa.
      section.querySelectorAll(`[data-step="${current}"]`).forEach((b) => b.removeAttribute("data-active"));
      section.querySelectorAll(`[data-step="${next}"]`).forEach((b) => b.setAttribute("data-active", ""));
      links.get(current)?.forEach((a) => a.removeAttribute("aria-current"));
      const el = items.find((it) => it.id === next);
      el?.setAttribute("data-active", "");
      links.get(next)?.forEach((a) => a.setAttribute("aria-current", "step"));
      current = next;
    };

    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.45;
      let next = "";
      for (const el of items) if (el.getBoundingClientRect().top <= line) next = el.id;
      const last = items[items.length - 1];
      const lastRect = last.getBoundingClientRect();
      // Fim da seção à vista e a última etapa já entrou: ela é a ativa.
      if (lastRect.top < window.innerHeight * 0.8 && lastRect.bottom <= window.innerHeight) next = last.id;
      if (!next) next = items[0].id;
      set(next);
    };
    const onScroll = () => {
      if (inView && !raf) raf = requestAnimationFrame(update);
    };
    const io = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      if (inView) onScroll();
    });
    io.observe(section);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sectionId]);
  return null;
}
