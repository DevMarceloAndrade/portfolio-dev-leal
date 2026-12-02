"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

/**
 * Link que só pré-carrega a rota com intenção (ponteiro em cima ou foco), não
 * por aparecer na tela. Serve aos links para a home vindos de outras páginas:
 * o prefetch por viewport baixava o CSS do hero, que a página atual não usa, e
 * o navegador avisava "preloaded but not used".
 */
export function IntentLink({ href, onPointerEnter, onFocus, ...rest }: Omit<ComponentProps<typeof Link>, "prefetch" | "href"> & { href: string }) {
  const router = useRouter();
  return (
    <Link
      {...rest}
      href={href}
      prefetch={false}
      onPointerEnter={(e) => {
        router.prefetch(href);
        onPointerEnter?.(e);
      }}
      onFocus={(e) => {
        router.prefetch(href);
        onFocus?.(e);
      }}
    />
  );
}
