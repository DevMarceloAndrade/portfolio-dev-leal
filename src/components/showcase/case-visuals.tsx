import { content } from "@/content";
import { homeUi } from "@/content/home-ui";
import mapIndex from "@/content/map/index.json";
import type { Locale } from "@/lib/i18n";
import { query, type MapRecord } from "@/lib/map/query";
import { MapDemo, type MapDemoRun } from "./map-demo";
import { MemoryLayers } from "./memory-layers";

/** Camadas do motor do Community Memory (dados do diagrama do estudo). */
export function MemoryVisual({ lang }: { lang: Locale }) {
  const arch = content[lang].cases["community-memory"].architecture;
  const ui = homeUi[lang].scene;
  return (
    <MemoryLayers
      nodes={arch.nodes}
      edges={arch.edges}
      strings={{
        title: ui.layersTitle,
        dependsOn: ui.dependsOn,
        usedBy: ui.usedBy,
        files: ui.files,
        hint: ui.layersHint,
        caption: arch.intro,
        pause: ui.autoPause,
        play: ui.autoPlay,
      }}
    />
  );
}

/**
 * Terminal demonstrativo do Mapa de Projeto. As consultas de exemplo são as
 * sugestões da seção Consulta; o ranking é o do query.ts, rodado aqui no
 * servidor sobre o recorte saneado do índice.
 */
export function MapaVisual({ lang }: { lang: Locale }) {
  const q = content[lang].home.query;
  const ui = homeUi[lang].scene;
  const nf = new Intl.NumberFormat(content[lang].htmlLang);
  const queries = q.suggestions.map((s) => s.query).slice(0, 4);
  const runs: MapDemoRun[] = queries.map((text) => {
    const r = query(mapIndex as MapRecord[], text);
    return {
      query: text,
      lines: r.lines.slice(0, 6).map((l) => ({ kind: l.kind, key: l.key, path: l.path, score: l.score })),
      budgetText: q.results.budgetTemplate.replace("{used}", nf.format(r.usedTokens)).replace("{budget}", nf.format(r.budget)),
      usedRatio: Math.min(1, r.usedTokens / Math.max(1, r.budget)),
    };
  });
  return (
    <MapDemo
      runs={runs}
      lang={content[lang].htmlLang}
      strings={{
        queriesLabel: ui.queriesLabel,
        budgetLabel: q.results.budgetLabel,
        runInTerminal: ui.runInTerminal,
        terminalVerb: ui.terminalVerb,
        caption: ui.queryCaption,
        replay: ui.replay,
        pause: ui.autoPause,
        play: ui.autoPlay,
        announce: ui.resultsAnnounce,
      }}
    />
  );
}
