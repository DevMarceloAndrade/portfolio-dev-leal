import { heroStrings } from "@/content/hero";
import type { Locale } from "@/lib/i18n";
import { BOOT_DONE_EVENT, BOOT_STORAGE_KEY, BOOT_TOTAL_MS } from "./hero/boot-constants";
import { BootOverlay } from "./hero/boot-overlay";

export type BootSequenceProps = { lang: Locale };

/*
 * Boot da primeira visita da sessão. O overlay sai no HTML escondido; este
 * script inline, executado antes da primeira pintura útil, decide se ele toca
 * (sessão nova e sem prefers-reduced-motion) e injeta o <style id="boot-on">
 * que o mostra. Tudo o que importa roda aqui, antes da hidratação: as linhas
 * animam só com CSS, e pular (tecla, clique, toque, rolagem) e o tempo-limite
 * são ouvidos pelo próprio script. No fim, o painel encolhe e voa até o botão
 * "Abrir terminal" (FLIP). O estado fica em <html data-boot>, fora do React.
 * O <main> nunca é escondido: o hero pinta por baixo do painel translúcido (LCP).
 */
const script = `(function(){try{var k=${JSON.stringify(BOOT_STORAGE_KEY)};if(sessionStorage.getItem(k)||matchMedia("(prefers-reduced-motion: reduce)").matches||matchMedia("(pointer: coarse)").matches||(navigator.connection&&navigator.connection.saveData))return;sessionStorage.setItem(k,"1");var h=document.documentElement,s=document.createElement("style");s.id="boot-on";s.textContent="[data-boot-overlay]{display:flex!important}";document.head.appendChild(s);var d=0,ev=["keydown","pointerdown","touchstart","wheel"];function off(){ev.forEach(function(n){removeEventListener(n,skip,true)})}function leave(){if(d)return;d=1;off();clearTimeout(t);var p=document.querySelector("[data-boot-panel]"),b=document.querySelector("[data-boot-target]");if(p&&b){var a=p.getBoundingClientRect(),c=b.getBoundingClientRect();if(a.width&&c.width&&c.bottom>0&&c.top<innerHeight){h.style.setProperty("--boot-fx",(c.left+c.width/2-a.left-a.width/2)+"px");h.style.setProperty("--boot-fy",(c.top+c.height/2-a.top-a.height/2)+"px");h.style.setProperty("--boot-fs",String(Math.max(.06,c.width/a.width)))}}h.setAttribute("data-boot","leaving");setTimeout(function(){h.setAttribute("data-boot","done");s.remove();dispatchEvent(new Event(${JSON.stringify(BOOT_DONE_EVENT)}))},520)}function skip(e){if(e.type==="keydown"){if(e.metaKey||e.ctrlKey||e.altKey)return;if(e.key!=="Tab"){e.preventDefault();e.stopPropagation()}}leave()}ev.forEach(function(n){addEventListener(n,skip,{capture:true,passive:n!=="keydown"})});var t=setTimeout(leave,${BOOT_TOTAL_MS - 520})}catch(e){}})();`;

export function BootSequence({ lang }: BootSequenceProps) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: script }} />
      <BootOverlay strings={heroStrings[lang].boot} />
    </>
  );
}
