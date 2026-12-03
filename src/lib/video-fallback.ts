import type { SyntheticEvent } from "react";

/**
 * Se o WebM não decodificar (decodificador por hardware que recusa o stream, por
 * exemplo), troca para o MP4 da mesma gravação e retoma, em vez de ficar no pôster.
 */
export function videoFallbackToMp4(e: SyntheticEvent<HTMLVideoElement>) {
  const v = e.currentTarget;
  const cur = v.currentSrc;
  if (!cur || !/\.webm($|\?)/.test(cur) || v.dataset.fallback) return;
  v.dataset.fallback = "1";
  const wasPlaying = !v.paused || v.autoplay;
  const at = v.currentTime;
  v.src = cur.replace(/\.webm($|\?)/, ".mp4$1");
  v.load();
  v.currentTime = at;
  if (wasPlaying || v.dataset.wantPlay) void v.play().catch(() => {});
}
