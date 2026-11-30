"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { ChromeStrings } from "@/content/chrome";
import { useTerminal } from "../terminal/terminal-provider";

export type HeaderNavItem = { id: string; label: string; anchor: string; href: string };
export type AlternateLink = { href: string; prefetch: boolean };

export type SiteHeaderProps = {
  name: string;
  homeHref: string;
  homeAriaLabel: string;
  primaryAriaLabel: string;
  nav: HeaderNavItem[];
  contact: { label: string; href: string };
  language: { label: string; ariaLabel: string; htmlLang: string };
  /** Caminho público (deste idioma) → caminho equivalente no outro idioma. Montado no servidor. */
  alternates: Record<string, AlternateLink>;
  strings: ChromeStrings;
};

/**
 * O PT é servido sem prefixo, mas a página é pré-renderizada em /pt/...; o
 * usePathname lê /pt/termos no servidor e /termos no navegador. Normalizar
 * evita divergência de hidratação.
 */
function normalize(pathname: string): string {
  const p = pathname.replace(/^\/pt(?=\/|$)/, "").replace(/\/+$/, "");
  return p === "" ? "/" : p;
}

export function SiteHeader(props: SiteHeaderProps) {
  const { name, homeHref, homeAriaLabel, primaryAriaLabel, nav, contact, language, alternates, strings } = props;
  const pathname = normalize(usePathname() ?? "/");
  const { openTerminal, openPalette } = useTerminal();
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  const isHome = pathname === normalize(homeHref);
  const alternate = alternates[pathname] ?? alternates[normalize(homeHref)] ?? { href: "/", prefetch: true };

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 24);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Indicador de seção ativa (só na home, onde as âncoras existem).
  useEffect(() => {
    if (!isHome) return;
    const targets = nav
      .map((item) => document.getElementById(item.anchor))
      .filter((el): el is HTMLElement => el !== null);
    if (targets.length === 0) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-40% 0px -55% 0px", threshold: [0, 0.25, 0.5] },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, [isHome, nav]);

  return (
    <header
      data-scrolled={scrolled || undefined}
      className="sticky top-0 z-[40] border-b border-transparent transition-[background-color,border-color,backdrop-filter] duration-300 data-scrolled:border-border data-scrolled:bg-bg/70 data-scrolled:backdrop-blur-xl"
    >
      <div
        className={`container-page flex items-center gap-4 transition-[height] duration-300 ease-out-expo ${scrolled ? "h-[var(--header-h-compact)]" : "h-[var(--header-h)]"}`}
      >
        <Link
          href={homeHref}
          aria-label={homeAriaLabel}
          className="group flex items-center gap-2 font-mono text-small text-text"
        >
          <span aria-hidden="true" className="text-lime transition-transform duration-300 group-hover:translate-x-0.5">
            &gt;
          </span>
          <span className="font-display text-body font-semibold tracking-tight">{name}</span>
        </Link>

        <nav aria-label={primaryAriaLabel} className="ml-auto hidden lg:block">
          <ul className="flex items-center gap-1 font-mono text-label tracking-[0.06em] uppercase">
            {nav.map((item) => {
              const isActive = isHome && active === item.anchor;
              return (
                <li key={item.id}>
                  <a
                    href={item.href}
                    aria-current={isActive ? "true" : undefined}
                    className={`relative rounded-full px-3 py-1.5 transition-colors duration-200 hover:text-text ${isActive ? "text-text" : "text-text-2"}`}
                  >
                    {isActive ? (
                      <span aria-hidden="true" className="absolute inset-0 -z-10 rounded-full border border-border-strong bg-surface shadow-glow-violet" />
                    ) : null}
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2 lg:ml-2">
          <button
            type="button"
            onClick={openPalette}
            aria-label={strings.openPalette}
            className="flex items-center gap-2 rounded-full border border-border px-3 py-1.5 font-mono text-label text-text-2 transition hover:border-border-strong hover:text-text hover:shadow-glow-violet"
          >
            <kbd className="hidden sm:inline-flex">Ctrl K</kbd>
            <span className="sm:hidden">{strings.openPaletteShort}</span>
          </button>
          <button
            type="button"
            onClick={() => openTerminal()}
            aria-label={strings.openTerminal}
            className="flex items-center gap-1 rounded-full border border-border px-3 py-1.5 font-mono text-label text-lime transition hover:border-lime/60 hover:shadow-glow-lime"
          >
            <span aria-hidden="true">&gt;_</span>
            <span className="hidden sm:inline">{strings.openTerminalShort}</span>
          </button>
          <Link
            href={alternate.href}
            prefetch={alternate.prefetch ? undefined : false}
            hrefLang={language.htmlLang}
            lang={language.htmlLang}
            className="rounded-full px-2 py-1.5 font-mono text-label text-text-2 transition-colors hover:text-cyan"
          >
            {language.label}
            <span className="sr-only"> ({language.ariaLabel})</span>
          </Link>
          <a
            href={contact.href}
            className="gradient-bg hidden rounded-full px-4 py-1.5 font-mono text-label font-medium text-bg transition hover:shadow-glow-cyan md:inline-block"
          >
            {contact.label}
          </a>
        </div>
      </div>
    </header>
  );
}
