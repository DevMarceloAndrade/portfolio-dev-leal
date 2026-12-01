"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** true quando o usuário pediu movimento reduzido. No servidor, assume false. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

const FINE = "(hover: hover) and (pointer: fine)";

function subscribeFine(cb: () => void) {
  const mq = window.matchMedia(FINE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** true em dispositivos com mouse (desktop). */
export function useFinePointer(): boolean {
  return useSyncExternalStore(
    subscribeFine,
    () => window.matchMedia(FINE).matches,
    () => false,
  );
}

type NetInfo = {
  saveData?: boolean;
  effectiveType?: string;
  addEventListener?: (t: string, cb: () => void) => void;
  removeEventListener?: (t: string, cb: () => void) => void;
};

function conn(): NetInfo | undefined {
  return (navigator as Navigator & { connection?: NetInfo }).connection;
}

function lowDataNow(): boolean {
  const c = conn();
  if (!c) return false;
  return !!c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType ?? "");
}

function subscribeData(cb: () => void) {
  const c = conn();
  c?.addEventListener?.("change", cb);
  return () => c?.removeEventListener?.("change", cb);
}

/**
 * true com economia de dados ligada ou rede lenta (2g/3g): o mesmo critério
 * do boot. Vídeos ficam no pôster até o visitante pedir. No servidor, false.
 */
export function useLowData(): boolean {
  return useSyncExternalStore(subscribeData, lowDataNow, () => false);
}
