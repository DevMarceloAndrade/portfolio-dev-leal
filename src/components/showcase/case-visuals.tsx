import { content } from "@/content";
import { homeUi } from "@/content/home-ui";
import mapIndex from "@/content/map/index.json";
import type { Locale } from "@/lib/i18n";
import { query, type MapRecord } from "@/lib/map/query";
import { MapDemo, type MapDemoRun } from "./map-demo";
import { MemoryLayers } from "./memory-layers";

/** Camadas do motor da memória (figura do estudo 01). */
export function MemoryVisual({ lang }: { lang: Locale }) {
  const study = content[lang].cases["community-memory"];
  const layers = study.layers;
  const ui = homeUi[lang].scene;
  if (!layers) return null;
  return (
    <MemoryLayers
      nodes={layers.nodes}
      edges={layers.edges}
      strings={{
        title: layers.title,
        dependsOn: ui.layerDependsOn,
        usedBy: ui.layerUsedBy,
        files: ui.files,
        hint: ui.layerHint,
        caption: layers.caption,
        pause: ui.autoPause,
        play: ui.autoPlay,
      }}
    />
  );
}

/** Ordem do passeio pelo ecossistema: do agente ao time. */
const ECOSYSTEM_TOUR = ["agents", "hooks", "mcp", "engine", "vault", "gitlab", "maps", "repos", "panel", "people"];

/**
 * Posições do card da home (grade 4 x 3, sem células soltas): entrada à
 * esquerda, motor no centro, Git à direita; as arestas ficam quase retas.
 * A edição especificada (sem código) fica só no estudo, onde há texto que a explica.
 */
const HOME_LAYOUT: Record<string, { col: number; row: number }> = {
  agents: { col: 0, row: 0.5 },
  repos: { col: 0, row: 2 },
  hooks: { col: 1, row: 0 },
  mcp: { col: 1, row: 1 },
  maps: { col: 1, row: 2 },
  engine: { col: 2, row: 0.5 },
  panel: { col: 2, row: 2 },
  vault: { col: 3, row: 0 },
  gitlab: { col: 3, row: 1 },
  people: { col: 3, row: 2 },
};

/** Ecossistema do time (cena 02 da home): o mesmo desenho da arquitetura do estudo, vivo. */
export function EcosystemVisual({ lang }: { lang: Locale }) {
  const arch = content[lang].cases["community-memory"].architecture;
  const ui = homeUi[lang].scene;
  const nodes = arch.nodes.filter((n) => HOME_LAYOUT[n.id]).map((n) => ({ ...n, ...HOME_LAYOUT[n.id] }));
  const edges = arch.edges.filter((e) => HOME_LAYOUT[e.from] && HOME_LAYOUT[e.to]);
  return (
    <MemoryLayers
      nodes={nodes}
      edges={edges}
      tour={ECOSYSTEM_TOUR}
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
