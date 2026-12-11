// Confere o hit-test da Pilha Arquitetural Isométrica (src/components/hero/stack/layers.ts):
// o miolo de cada placa (o que se vê pelo vidro) cai na própria camada, inclusive onde a
// ponta da placa de cima passa por cima; a aba e a guia de cada camada também; fora da pilha
// dá -1. Nos dois modos do palco (wide e narrow), em repouso e com uma camada em hover.
// Uso: node --experimental-strip-types scripts/check-stack-pick.mjs
const { fitFrame, project, pickLayer, topY, HALF, REST_CAM, edgeTabRect, LAYER_IDS } = await import("../src/components/hero/stack/layers.ts");

let bad = 0;
let n = 0;
const expect = (label, got, want) => {
  n++;
  if (got !== want) {
    bad++;
    console.error(`FALHA ${label}: ${got} (esperado ${want})`);
  }
};
for (const mode of ["wide", "narrow"]) {
  const fit = fitFrame(mode);
  for (let i = 0; i < LAYER_IDS.length; i++) {
    // miolo: centro e os quatro pontos a 55 % do meio-lado (dentro do losango interno)
    for (const [x, z] of [[0, 0], [0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]]) {
      const [fx, fy] = project(fit, x * HALF, topY(i), z * HALF);
      expect(`${mode} miolo ${i} (${x},${z})`, pickLayer(mode, fit, fx, fy, REST_CAM), i);
      // com outra camada em hover a placa vista continua sendo a mesma
      for (const h of [0, 1, 2, 3]) if (h !== i) expect(`${mode} miolo ${i} hover ${h}`, pickLayer(mode, fit, fx, fy, REST_CAM, h), i);
    }
    // aba da borda (meio dela)
    const r = edgeTabRect();
    const [ax, ay] = project(fit, r.u0 + 1.6, topY(i) + (r.y0 + r.y1) / 2, HALF);
    expect(`${mode} aba ${i}`, pickLayer(mode, fit, ax, ay, REST_CAM), i);
  }
  expect(`${mode} fora (canto)`, pickLayer(mode, fit, 0.02, 0.02, REST_CAM), -1);
}
console.log(`${n} pontos · ${bad} falhas`);
process.exit(bad ? 1 : 0);
