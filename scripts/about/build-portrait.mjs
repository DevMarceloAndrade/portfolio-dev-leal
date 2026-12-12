/**
 * Retrato da seção "Quem sou" (src/components/home/about*.tsx): gera, a partir da foto e da
 * planta técnica desenhada sobre ela (traço ciano sobre azul-marinho, no mesmo tamanho e
 * enquadramento), as versões servidas em public/about/: AVIF e WebP em três larguras, 4:5,
 * sem metadados (o sharp não copia EXIF/ICC/XMP sem .withMetadata()) e com nomes neutros.
 * Roda à mão, quando uma das imagens muda; os originais não entram no repositório.
 *
 *   node scripts/about/build-portrait.mjs <foto.jpeg> <planta.jpeg>
 *
 * As duas têm de casar pixel a pixel (a varredura e a lente trocam uma pela outra no mesmo
 * lugar). Se a planta vier deslocada, ajuste com PLAN_DX / PLAN_DY (px do original) e
 * PLAN_SCALE (em volta do centro). A conferência por correlação de bordas deu 0 / 0 / 1.
 *
 * A planta veio com marcas de registro "+" nos quatro cantos e duas cotas no canto de cima à
 * direita, desenhadas dentro da imagem. A folha da página já tem as suas (marcas, cota da
 * largura, régua de níveis): as da imagem são apagadas aqui (CLEAN, em px do original 1817 ×
 * 2272), pintadas com o fundo médio em volta, sem mexer no resto do traço nem no alinhamento.
 */
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const [photoSrc, planSrc] = process.argv.slice(2);
if (!photoSrc || !planSrc) {
  console.error("uso: node scripts/about/build-portrait.mjs <foto.jpeg> <planta.jpeg>");
  process.exit(1);
}
const out = path.resolve(import.meta.dirname, "../../public/about");
await mkdir(out, { recursive: true });

const RATIO = 5 / 4;
const WIDTHS = [480, 800, 1120];
const DX = Number(process.env.PLAN_DX ?? 0);
const DY = Number(process.env.PLAN_DY ?? 0);
const SCALE = Number(process.env.PLAN_SCALE ?? 1);

/** Cruzes de registro: centro e meio-braço (medidos no original), mais as duas cotas. */
const CROSSES = [
  [73, 74],
  [1743, 74],
  [73, 2198],
  [1743, 2198],
];
const ARM = 40;
const CLEAN = [
  ...CROSSES.flatMap(([cx, cy]) => [
    { x: cx - 6, y: cy - ARM, w: 13, h: 2 * ARM + 1 },
    { x: cx - ARM, y: cy - 6, w: 2 * ARM + 1, h: 13 },
  ]),
  { x: 1400, y: 55, w: 300, h: 38 }, // cota horizontal
  { x: 1718, y: 112, w: 50, h: 326 }, // cota vertical
];

/** Apaga as marcas da planta: cada retângulo recebe a cor média do fundo à sua volta. */
async function clean(src) {
  const { data, info } = await sharp(src).rotate().removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H, channels: C } = info;
  const at = (x, y) => (y * W + x) * C;
  for (const r of CLEAN) {
    // fundo: pixels escuros num anel de 16 px em volta do retângulo
    const sum = [0, 0, 0];
    let n = 0;
    for (let y = Math.max(0, r.y - 16); y < Math.min(H, r.y + r.h + 16); y++) {
      for (let x = Math.max(0, r.x - 16); x < Math.min(W, r.x + r.w + 16); x++) {
        if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) continue;
        const i = at(x, y);
        if (data[i + 2] > 48) continue;
        sum[0] += data[i];
        sum[1] += data[i + 1];
        sum[2] += data[i + 2];
        n++;
      }
    }
    const bg = sum.map((v) => Math.round(v / Math.max(1, n)));
    for (let y = r.y; y < Math.min(H, r.y + r.h); y++) {
      for (let x = r.x; x < Math.min(W, r.x + r.w); x++) {
        const i = at(x, y);
        data[i] = bg[0];
        data[i + 1] = bg[1];
        data[i + 2] = bg[2];
      }
    }
  }
  return sharp(data, { raw: { width: W, height: H, channels: C } }).png().toBuffer();
}

/** Recorte 4:5 a partir do topo (o original é 1817 × 2272 ≈ 0,8). */
async function frame(src, { dx = 0, dy = 0, scale = 1 } = {}) {
  const meta = await sharp(src).metadata();
  const w = meta.width;
  const h = Math.min(meta.height, Math.round(w * RATIO));
  let img = sharp(src).rotate();
  if (scale !== 1 || dx || dy) {
    // Escala em volta do centro e translada; a borda que sobra repete o fundo da planta.
    const sw = Math.round(meta.width * scale);
    const sh = Math.round(meta.height * scale);
    const buf = await sharp(src).rotate().resize(sw, sh).png().toBuffer();
    const left = Math.round((sw - meta.width) / 2 - dx);
    const top = Math.round((sh - meta.height) / 2 - dy);
    img = sharp(buf)
      .extend({
        top: Math.max(0, -top),
        bottom: Math.max(0, top + meta.height - sh),
        left: Math.max(0, -left),
        right: Math.max(0, left + meta.width - sw),
        extendWith: "copy",
      })
      .extract({ left: Math.max(0, left), top: Math.max(0, top), width: meta.width, height: meta.height });
    img = sharp(await img.png().toBuffer());
  }
  return { img, w, h };
}

const planClean = await clean(planSrc);

const jobs = [
  { name: "retrato", src: photoSrc, avifQ: 54, webpQ: 80 },
  // Traço fino em fundo liso: qualidade um pouco maior, senão o AVIF borra as linhas de 1 px.
  { name: "retrato-planta", src: planClean, avifQ: 58, webpQ: 82, shift: { dx: DX, dy: DY, scale: SCALE } },
];

for (const job of jobs) {
  const { img, w, h } = await frame(job.src, job.shift);
  const base = img.extract({ left: 0, top: 0, width: w, height: h });
  const buf = await base.png().toBuffer();
  for (const width of WIDTHS) {
    const height = Math.round(width * RATIO);
    const r = sharp(buf).resize(width, height, { kernel: "lanczos3" });
    await r.clone().avif({ quality: job.avifQ, effort: 9, chromaSubsampling: "4:2:0" }).toFile(`${out}/${job.name}-${width}.avif`);
    await r.clone().webp({ quality: job.webpQ, effort: 6, smartSubsample: true }).toFile(`${out}/${job.name}-${width}.webp`);
  }
}
console.log("ok", out);
