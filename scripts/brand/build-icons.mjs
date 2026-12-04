/**
 * Gera todos os ícones do site a partir de UM desenho: src/lib/brand-mark.json, o mesmo que
 * o header (BrandMark) e as imagens OG desenham. A marca é o prompt do site: ">" em escada
 * de pixels e o cursor em bloco, em lima, sobre uma placa sólida #0a0c14 de cantos cortados
 * (chanfro de 1/16 do lado) com um aro fino um tom acima da placa. Grade de 16.
 *
 * - 16 px: a própria grade (pixels16.rows), escrita direto em RGBA, sem rasterizar SVG;
 * - icon.svg: o vetor (chanfro de 45°, sem crispEdges), o mesmo desenho dos PNG e do header,
 *   com aro de 1 unidade em tamanho de aba e o aro fino de 1/32 a partir de 64 px (@media);
 * - 32/48 do .ico, icon-192/512: as mesmas formas em vetor; o único hinting por tamanho é o
 *   aro, que fica com 1/32 do lado (1 px a 32, 6 px a 192, 16 px a 512);
 * - apple-icon (180): a mesma composição sangrando até a borda, sem chanfro nem aro (o iOS
 *   aplica a própria máscara);
 * - maskable-512: a placa cheia, com o glifo dentro da zona segura (círculo de 80%).
 *
 * Saídas: public/icon.svg, public/favicon.ico (16/32/48, PNG RGBA de 32 bits em cada
 * camada), public/apple-touch-icon(-precomposed).png (o único apple-icon: declarado à mão em
 * src/lib/site-icons.ts, sem a rota de convenção), public/icons/{icon-192,icon-512,
 * maskable-512}.png e public/icons/shortcut-<estudo>-96.png (atalhos do manifest).
 *
 * Uso: node scripts/brand/build-icons.mjs  (só o sharp, que vem com o next; o .ico é
 * montado aqui mesmo). ICON_PREVIEW=<pasta> grava as camadas soltas para conferir.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const root = new URL("../../", import.meta.url).pathname;
const m = JSON.parse(readFileSync(join(root, "src/lib/brand-mark.json"), "utf8"));
const G = m.grid;

const glyphIn = (ink) =>
  `<path fill="${ink}" d="${m.chevron}"/><rect fill="${ink}" x="${m.cursor.x}" y="${m.cursor.y}" width="${m.cursor.width}" height="${m.cursor.height}"/>`;
const glyph = glyphIn(m.ink);

/** Atalhos do manifest (um por estudo): o glifo na cor do estudo, a mesma do índice da home e
 *  das OGs (src/lib/case-graph.ts; o violeta em tom de texto, legível sobre a placa). */
const shortcutInk = {
  "community-memory": "#2ce5ff",
  "foco-contabilidade": "#9580ff",
  "mapa-de-projeto": m.ink,
};

/** Octógono do aro com largura `w` (unidades da grade): placa menos a placa recuada. */
function ringPath(w) {
  const c = m.chamfer;
  const ci = c + w * Math.SQRT2 - 2 * w;
  const a = w;
  const b = G - w;
  const f = (v) => +v.toFixed(4);
  const inner = [
    [a + ci, a], [b - ci, a], [b, a + ci], [b, b - ci],
    [b - ci, b], [a + ci, b], [a, b - ci], [a, a + ci],
  ];
  return `${m.platePath}M${inner.map(([x, y]) => `${f(x)} ${f(y)}`).join("L")}Z`;
}

/** As formas da grade de 16 em `size` px. `bleed`: placa quadrada até a borda, sem aro. */
function vector(size, { bleed = false, crisp = false } = {}) {
  // Aro de 1/32 do lado, arredondado para px inteiros do tamanho final (mín. 1 px).
  const ringPx = Math.max(1, Math.round(size / 32));
  const w = (ringPx * G) / size;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${G} ${G}"${crisp ? ' shape-rendering="crispEdges"' : ""}>
  ${bleed ? `<rect width="${G}" height="${G}" fill="${m.plate}"/>` : `<path fill="${m.plate}" d="${m.platePath}"/>`}
  ${bleed ? "" : `<path fill="${m.ring}" fill-rule="evenodd" d="${ringPath(w)}"/>`}
  ${glyph}
</svg>`;
}

/* ----------------------------------------------------------- grade de 16 */

const rows = m.pixels16.rows;
const ink16 = { ".": m.plate, "#": m.pixels16.ring16, x: m.ink };

/** icon.svg servido em /icon.svg ("any"): o MESMO vetor do header e dos PNG (placa de chanfro
 *  45°, aro, ">" e cursor alinhados à grade), sem crispEdges, para não virar "cruz" de cantos
 *  entalhados nem ganhar degraus desiguais fora da escala inteira (20/24 px em DPR 1,25/1,5,
 *  180/512 em favoritos e atalhos). A 16 px o glifo cai inteiro em pixels (coordenadas
 *  inteiras) e só os cantos do chanfro saem com antialias; o pixel-hinting de 16 fica no .ico.
 *  Aro: 1 unidade da grade em tamanhos de aba (legível a 16 px); a partir de 64 px de
 *  viewport um @media interno troca pelo aro fino dos PNG (1/32 do lado). Onde o @media não
 *  for avaliado, fica o aro de 1 unidade, com a mesma silhueta. */
function iconSvgFrom() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${G} ${G}">
  <style>.t{display:none}@media (min-width:64px){.s{display:none}.t{display:inline}}</style>
  <path fill="${m.plate}" d="${m.platePath}"/>
  <path class="s" fill="${m.ring}" fill-rule="evenodd" d="${ringPath(1)}"/>
  <path class="t" fill="${m.ring}" fill-rule="evenodd" d="${ringPath(0.5)}"/>
  ${glyph}
</svg>
`;
}
const iconSvg = iconSvgFrom();

/** Camada de 16 do .ico: RGBA escrito pixel a pixel. */
function raw16() {
  const buf = Buffer.alloc(16 * 16 * 4);
  rows.forEach((row, y) => {
    for (let x = 0; x < 16; x++) {
      const ch = row[x];
      const o = (y * 16 + x) * 4;
      if (ch === " ") continue;
      const hex = ink16[ch].slice(1);
      buf[o] = parseInt(hex.slice(0, 2), 16);
      buf[o + 1] = parseInt(hex.slice(2, 4), 16);
      buf[o + 2] = parseInt(hex.slice(4, 6), 16);
      buf[o + 3] = 255;
    }
  });
  return sharp(buf, { raw: { width: 16, height: 16, channels: 4 } }).png({ palette: false, compressionLevel: 9 }).toBuffer();
}

/** Maskable: placa cheia e o glifo dentro do círculo de 80% (raio 204,8 px a 512). */
function maskable(size, ink = m.ink) {
  // Caixa do glifo na grade: x 3–14, y 5–12 (11 × 7; meia-diagonal ≈ 6,5). Escala 24 → 157 px < 204,8.
  const s = 24 * (size / 512);
  const cx = 8.5;
  const cy = 8.5;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${m.plate}"/>
  <g transform="translate(${size / 2 - cx * s} ${size / 2 - cy * s}) scale(${s})">${glyphIn(ink)}</g>
</svg>`;
}

/** PNG RGBA de 8 bits por canal (sem paleta): o sharp mantém o alfa mesmo com placa opaca. */
const png = (svg) => sharp(Buffer.from(svg)).ensureAlpha().png({ palette: false, compressionLevel: 9 }).toBuffer();

/** .ico com camadas PNG (Vista+): cabeçalho ICONDIR, uma ICONDIRENTRY por camada e os PNGs. */
function ico(entries) {
  const head = Buffer.alloc(6 + 16 * entries.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(entries.length, 4);
  let offset = head.length;
  entries.forEach(([size, data], i) => {
    const o = 6 + 16 * i;
    head.writeUInt8(size >= 256 ? 0 : size, o);
    head.writeUInt8(size >= 256 ? 0 : size, o + 1);
    head.writeUInt8(0, o + 2); // sem paleta
    head.writeUInt8(0, o + 3);
    head.writeUInt16LE(1, o + 4); // planos
    head.writeUInt16LE(32, o + 6); // bits por pixel
    head.writeUInt32LE(data.length, o + 8);
    head.writeUInt32LE(offset, o + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...entries.map(([, data]) => data)]);
}

async function main() {
  mkdirSync(join(root, "public/icons"), { recursive: true });

  writeFileSync(join(root, "public/icon.svg"), iconSvg);

  const layers = [
    [16, await raw16()],
    [32, await png(vector(32, { crisp: true }))],
    [48, await png(vector(48, { crisp: true }))],
  ];
  writeFileSync(join(root, "public/favicon.ico"), ico(layers));
  if (process.env.ICON_PREVIEW) {
    for (const [size, data] of layers) writeFileSync(join(process.env.ICON_PREVIEW, `ico-${size}.png`), data);
  }

  const apple = await sharp(Buffer.from(vector(180, { bleed: true }))).flatten({ background: m.plate }).png().toBuffer();
  writeFileSync(join(root, "public/apple-touch-icon.png"), apple);
  writeFileSync(join(root, "public/apple-touch-icon-precomposed.png"), apple);

  writeFileSync(join(root, "public/icons/icon-192.png"), await png(vector(192)));
  writeFileSync(join(root, "public/icons/icon-512.png"), await png(vector(512)));
  writeFileSync(join(root, "public/icons/maskable-512.png"), await png(maskable(512)));
  // 96 px (o tamanho recomendado para atalhos), placa cheia: o Android recorta em círculo.
  for (const [id, ink] of Object.entries(shortcutInk)) {
    writeFileSync(join(root, `public/icons/shortcut-${id}-96.png`), await png(maskable(96, ink)));
  }
}

await main();
