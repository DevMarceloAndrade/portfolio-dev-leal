import type { MapRecord } from "@/lib/map/query";

// O índice (≈170 KB) vem num chunk próprio, compartilhado com a consulta e o
// terminal. Falhou (rede, chunk antigo após deploy)? Descarta para tentar de novo.
let recordsPromise: Promise<MapRecord[]> | null = null;

export function loadRecords(): Promise<MapRecord[]> {
  recordsPromise ??= import("@/content/map/index.json")
    .then((m) => m.default as MapRecord[])
    .catch((err: unknown) => {
      recordsPromise = null;
      throw err;
    });
  return recordsPromise;
}

export function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}
