// Percorre todos os registros do índice e confirma que a consulta montada a partir de um
// registro (clickQuery, usada pelo terminal) devolve o próprio registro em primeiro e
// dentro do orçamento. Uso: node --experimental-strip-types scripts/check-click-query.mjs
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
