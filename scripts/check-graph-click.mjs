// Percorre todos os nós do índice e confirma que o clique no grafo devolve o próprio nó
// em primeiro (◆ "você clicou"). Uso: node --experimental-strip-types scripts/check-graph-click.mjs
import { readFileSync } from "node:fs";
const mod = await import("../src/lib/map/query.ts");
const { clickQuery, pinResult } = await import("../src/lib/map/click-query.ts");
const index = JSON.parse(readFileSync(new URL("../src/content/map/index.json", import.meta.url), "utf8"));
let bad = 0, synth = 0;
for (const r of index) {
  const pin = `${r.kind}:${r.path}:${r.key}`;
  const q = clickQuery(r);
  const { result, pinned } = pinResult(index, mod, q, pin);
  const top = result.lines[0];
  if (pinned !== 0 || !top || `${top.kind}:${top.path}:${top.key}` !== pin) {
    bad++;
    console.error(`FALHA ${r.kind} ${JSON.stringify(r.key).slice(0, 60)} ← "${q}"`);
  } else if (top.score === 0) synth++;
  if (result.usedTokens > result.budget) { bad++; console.error(`ORÇAMENTO ${pin}`); }
}
console.log(`${index.length} nós · ${bad} falhas · ${synth} montados do registro`);
process.exit(bad ? 1 : 0);
