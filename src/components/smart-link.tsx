import Link from "next/link";
import type { ReactNode } from "react";
import type { LinkItem } from "@/content/types";
import { isSingleSegmentPtPath, locales } from "@/lib/i18n";
import { IntentLink } from "./intent-link";

type SmartLinkProps = {
  link: LinkItem;
  className?: string;
  children?: ReactNode;
  "aria-label"?: string;
};

/** "/", "/en", "/#x", "/en#x": a home de algum idioma. */
const isHomePath = (href: string) => {
  const path = href.split(/[?#]/)[0];
  return path === "/" || locales.some((l) => path === `/${l}`);
};

/**
 * Link do dicionário: rotas internas via next/link, âncoras e arquivos como <a>,
 * externos em nova aba com rel="noopener noreferrer".
 */
export function SmartLink({ link, className, children, ...rest }: SmartLinkProps) {
  const body = children ?? link.label;

  if (link.external) {
    return (
      <a href={link.href} className={className} target="_blank" rel="noopener noreferrer" {...rest}>
        {body}
      </a>
    );
  }

  const isRoute = link.href.startsWith("/") && !/\.[a-z0-9]+$/i.test(link.href.split("#")[0] ?? "");
  // Home (com ou sem âncora): pré-carrega só com intenção (ver IntentLink).
  if (isRoute && isHomePath(link.href)) {
    return (
      <IntentLink href={link.href} className={className} {...rest}>
        {body}
      </IntentLink>
    );
  }
  if (isRoute) {
    return (
      <Link
        href={link.href}
        className={className}
        prefetch={isSingleSegmentPtPath(link.href) ? false : undefined}
        {...rest}
      >
        {body}
      </Link>
    );
  }

  return (
    <a href={link.href} className={className} {...rest}>
      {body}
    </a>
  );
}

/** Texto do dicionário com `código` entre crases renderizado como <code>. */
export function Rich({ text }: { text: string }) {
  const parts = text.split("`");
  if (parts.length < 3) return <>{text}</>;
  return (
    <>
      {parts.map((part, i) => (i % 2 === 1 ? (
          <code
            key={i}
            className="rounded-[0.3em] border border-border bg-surface px-[0.35em] py-[0.05em] text-[0.86em] break-words text-cyan"
          >
            {part}
          </code>
        ) : <span key={i}>{part}</span>))}
    </>
  );
}
