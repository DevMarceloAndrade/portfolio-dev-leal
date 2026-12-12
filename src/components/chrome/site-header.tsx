"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import type { ChromeStrings } from "@/content/chrome";
import { useTerminal } from "../terminal/terminal-provider";
import styles from "./site-header.module.css";
import { Arrow, Glyph } from "@/components/icons";
import { IntentLink } from "@/components/intent-link";
import { BrandMark } from "@/components/brand-mark";

export type HeaderNavItem = { id: string; label: string; anchor: string; href: string };
export type AlternateLink = { href: string; prefetch: boolean };

export type SiteHeaderProps = {
  name: string;
  homeHref: string;
  homeAriaLabel: string;
  primaryAriaLabel: string;
  nav: HeaderNavItem[];
  contact: { label: string; href: string };
  language: { label: string; current: string; ariaLabel: string; htmlLang: string };
  social: { label: string; href: string }[];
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

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function IconSearch() {
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <circle cx="7" cy="7" r="4.6" />
      <path d="m10.6 10.6 3.2 3.2" strokeLinecap="round" />
    </svg>
  );
}

function IconTerminal() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="m3 4.5 3.5 3.5L3 11.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8.5 12h4.5" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Link do outro idioma: pré-carrega só com intenção (ponteiro ou foco), não por estar à
 * vista (r5: 3 × ?_rsc de /en logo no carregamento da home). Rotas sem par em /en (ver
 * i18n) nunca pré-carregam.
 */
function LangLink({ prefetchOk, href, ...rest }: Omit<ComponentProps<typeof Link>, "prefetch" | "href"> & { href: string; prefetchOk: boolean }) {
  return prefetchOk ? <IntentLink href={href} {...rest} /> : <Link href={href} prefetch={false} {...rest} />;
}

export function SiteHeader(props: SiteHeaderProps) {
  const { name, homeHref, homeAriaLabel, primaryAriaLabel, nav, contact, language, social, alternates, strings } = props;
  const pathname = normalize(usePathname() ?? "/");
  const { openTerminal, openPalette } = useTerminal();
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMac, setIsMac] = useState(false);

  const navRef = useRef<HTMLUListElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  const isHome = pathname === normalize(homeHref);
  const alternate = alternates[pathname] ?? alternates[normalize(homeHref)] ?? { href: "/", prefetch: true };
  // O contato já é o CTA à direita: fora da lista do desktop.
  const contactAnchor = nav.find((n) => n.id === "contato")?.anchor;
  const desktopNav = nav.filter((n) => n.id !== "contato");
  // Nos estudos de caso, "Trabalho" fica marcado como a seção atual.
  const workAnchor = nav.find((n) => n.id === "trabalho")?.anchor ?? null;
  const isCase = /^\/(?:en\/)?(?:trabalho|work)\/./.test(pathname);
  const current = isHome ? active : isCase ? workAnchor : null;

  useEffect(() => {
    const ua = navigator.userAgent;
    queueMicrotask(() => setIsMac(/Mac|iPhone|iPad/.test(ua)));
    // Sentinela de 24 px no topo do documento: o IntersectionObserver diz se a
    // página rolou, sem listener de scroll nem leitura de layout por evento.
    const probe = document.createElement("div");
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText = "position:absolute;top:0;left:0;width:1px;height:24px;pointer-events:none;visibility:hidden";
    document.body.prepend(probe);
    const io = new IntersectionObserver(([e]) => setScrolled(!e?.isIntersecting));
    io.observe(probe);
    return () => {
      io.disconnect();
      probe.remove();
    };
  }, []);

  // Seção ativa (só na home, onde as âncoras existem).
  useEffect(() => {
    if (!isHome) {
      queueMicrotask(() => setActive(null));
      return;
    }
    const targets = nav
      .map((item) => document.getElementById(item.anchor))
      .filter((el): el is HTMLElement => el !== null);
    if (targets.length === 0) return;
    // Ativa a última seção cujo título já passou da metade da janela: o que
    // está no meio da tela é o que se lê. Acima da primeira, nada.
    // O título é estimado pelo topo da seção mais o padding de cima: ler o h2
    // de uma seção com content-visibility ainda pulada obrigava o navegador a
    // montar a seção inteira (~56 ms de reflow no celular logo após a carga).
    // O padding só muda com a largura: fica em cache até o próximo resize.
    let raf = 0;
    let pads: number[] | null = null;
    const update = () => {
      raf = 0;
      if (!pads) pads = targets.map((t) => parseFloat(getComputedStyle(t).paddingTop) || 0);
      // 40% da janela, não a metade: com 50% a "Quem sou" (logo abaixo do hero) acendia com o
      // hero ainda ocupando a metade de cima da tela.
      const line = window.innerHeight * 0.4;
      let id: string | null = null;
      targets.forEach((t, i) => {
        if (t.getBoundingClientRect().top + (pads?.[i] ?? 0) <= line) id = t.id;
      });
      // No pé da página a última seção pode não alcançar a linha: vale a última que aparece.
      const doc = document.documentElement;
      if (window.scrollY + window.innerHeight >= doc.scrollHeight - 2) {
        const last = targets.findLast((t) => t.getBoundingClientRect().top < window.innerHeight);
        if (last) id = last.id;
      }
      setActive(id);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onResize = () => {
      pads = null;
      onScroll();
    };
    // Primeira leitura no próximo quadro, nunca na hidratação: ler layout
    // ali forçava um reflow da página inteira no caminho do primeiro paint.
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [isHome, nav]);

  // Indicador deslizante: segue o hover e volta para a seção ativa.
  const placeIndicator = useCallback(() => {
    const list = navRef.current;
    const ind = indicatorRef.current;
    if (!list || !ind) return;
    const key = hovered ?? current;
    const el = key ? list.querySelector<HTMLElement>(`[data-anchor="${key}"]`) : null;
    if (!el) {
      ind.style.opacity = "0";
      return;
    }
    ind.style.opacity = "1";
    ind.style.width = `${el.offsetWidth}px`;
    ind.style.transform = `translateX(${el.offsetLeft}px)`;
    ind.dataset.mode = hovered && hovered !== current ? "hover" : "active";
  }, [hovered, current]);

  useIsoLayoutEffect(() => {
    placeIndicator();
  }, [placeIndicator]);

  useEffect(() => {
    const list = navRef.current;
    if (!list) return;
    const ro = new ResizeObserver(() => placeIndicator());
    ro.observe(list);
    return () => ro.disconnect();
  }, [placeIndicator]);

  // Menu do celular: trava a rolagem, Esc fecha, foco preso no painel.
  useEffect(() => {
    if (!menuOpen) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    const panel = menuRef.current;
    panel?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true });
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        setMenuOpen(false);
        menuBtnRef.current?.focus();
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const items = [menuBtnRef.current, ...panel.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")].filter(
        (el): el is HTMLElement => !!el,
      );
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    function onResize() {
      if (window.matchMedia("(min-width: 1024px)").matches) setMenuOpen(false);
    }
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", onResize);
    return () => {
      root.style.overflow = prev;
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  // Trocar de página fecha o menu.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMenuOpen(false);
  }

  const contactActive = isHome && active === contactAnchor;
  const brand = (
    <>
      <BrandMark className={styles.mark} promptClassName={styles.markPrompt} caretClassName={styles.markCaret} />
      <span className={styles.name}>{name}</span>
    </>
  );

  return (
    <header className={styles.header} data-scrolled={scrolled || undefined} data-menu={menuOpen || undefined}>
      <div className={styles.bar}>
        {/* Fora da home, a marca só pré-carrega a home com intenção (ver IntentLink). Na
            própria home, nenhum prefetch: ela só volta ao topo (r5: 2 × ~46 KB de ?_rsc no 4G). */}
        {isHome ? (
          <Link href={homeHref} prefetch={false} aria-label={homeAriaLabel} className={styles.brand}>
            {brand}
          </Link>
        ) : (
          <IntentLink href={homeHref} aria-label={homeAriaLabel} className={styles.brand}>
            {brand}
          </IntentLink>
        )}

        <nav aria-label={primaryAriaLabel} className={styles.nav} onMouseLeave={() => setHovered(null)}>
          <span ref={indicatorRef} aria-hidden="true" className={styles.indicator} />
          <ul ref={navRef} className={styles.navList}>
            {desktopNav.map((item, i) => {
              const isActive = current === item.anchor;
              return (
                <li key={item.id}>
                  <a
                    href={item.href}
                    data-anchor={item.anchor}
                    aria-current={isActive ? "location" : undefined}
                    className={styles.navLink}
                    onMouseEnter={() => setHovered(item.anchor)}
                    onFocus={() => setHovered(item.anchor)}
                    onBlur={() => setHovered(null)}
                  >
                    <span className={styles.navIndex} aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className={styles.actions}>
          <button
            type="button"
            onClick={openPalette}
            aria-label={strings.openPalette}
            aria-keyshortcuts="Control+K Meta+K"
            className={styles.search}
          >
            <IconSearch />
            <span className={styles.searchText} aria-hidden="true">
              {strings.search}
            </span>
            <span className={styles.searchShort} aria-hidden="true">
              {strings.searchShort}
            </span>
            <span className={styles.kbd} aria-hidden="true">
              {/* Cápsula estreita (1024): um kbd só, na notação de terminal (^K / ⌘K). */}
              <kbd className={styles.kbdPair}>{isMac ? "⌘" : "Ctrl"}</kbd>
              <kbd className={styles.kbdPair}>K</kbd>
              <kbd className={styles.kbdOne}>{isMac ? "⌘K" : "^K"}</kbd>
            </span>
          </button>

          <div className={styles.lang} role="group" aria-label={strings.language}>
            <span className={styles.langCurrent} aria-current="true">
              {language.current}
            </span>
            <LangLink
              href={alternate.href}
              prefetchOk={alternate.prefetch}
              hrefLang={language.htmlLang}
              lang={language.htmlLang}
              className={styles.langOther}
            >
              {language.label}
              <span className="sr-only"> ({language.ariaLabel})</span>
            </LangLink>
          </div>

          <a
            href={contact.href}
            className={`btn btn-primary btn-sm ${styles.cta}`}
            data-active={contactActive || undefined}
            aria-current={contactActive ? "true" : undefined}
          >
            {contact.label}
            <Glyph dir="right" />
          </a>

          <button
            ref={menuBtnRef}
            type="button"
            className={`btn btn-secondary btn-sm btn-icon ${styles.menuBtn}`}
            aria-expanded={menuOpen}
            aria-controls="menu-celular"
            aria-label={menuOpen ? strings.menuClose : strings.menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className={styles.burger} aria-hidden="true">
              <span />
              <span />
            </span>
          </button>
        </div>
      </div>

      {/* Menu do celular em tela cheia. */}
      <div
        id="menu-celular"
        ref={menuRef}
        className={styles.menu}
        hidden={!menuOpen}
        role="dialog"
        aria-modal="true"
        aria-label={strings.menu}
      >
        <div className={styles.menuInner}>
          <p className={styles.menuLabel}>{strings.menuNav}</p>
          <ul className={styles.menuList}>
            {nav.filter((n) => n.id !== "contato").map((item, i) => (
              <li key={item.id} style={{ ["--i" as string]: i }}>
                <a
                  href={item.href}
                  className={styles.menuLink}
                  aria-current={current === item.anchor ? "location" : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  <span className={styles.menuIndex} aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className={styles.menuText}>{item.label}</span>
                  <span className={styles.menuArrow} aria-hidden="true">
                    <Arrow />
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <p className={styles.menuLabel}>{strings.menuActions}</p>
          <div className={styles.menuActions}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setMenuOpen(false);
                openPalette();
              }}
            >
              <IconSearch />
              {strings.openPaletteShort}
            </button>
            <button
              type="button"
              className="btn btn-terminal"
              onClick={() => {
                setMenuOpen(false);
                openTerminal();
              }}
            >
              <IconTerminal />
              {strings.openTerminalShort}
            </button>
            {/* Mesmo padrão do desktop: o idioma atual preenchido, o outro como link. */}
            <div className={styles.menuLang} role="group" aria-label={strings.language}>
              <span className={styles.menuLangCurrent} aria-current="true">
                {language.current}
              </span>
              <LangLink
                href={alternate.href}
                prefetchOk={alternate.prefetch}
                hrefLang={language.htmlLang}
                lang={language.htmlLang}
                className={styles.menuLangOther}
              >
                {language.label}
                <span className="sr-only"> ({language.ariaLabel})</span>
              </LangLink>
            </div>
          </div>

          <a href={contact.href} className={`btn btn-primary btn-lg ${styles.menuCta}`} onClick={() => setMenuOpen(false)}>
            {contact.label}
            <Glyph dir="right" />
          </a>

          <div className={styles.menuFoot}>
            <ul className={styles.menuSocial}>
              {social.map((s) => (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className="btn-link">
                    {s.label}
                    <Glyph dir="out" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </header>
  );
}
