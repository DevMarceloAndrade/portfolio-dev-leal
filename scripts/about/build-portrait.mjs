/**
 * Retrato da seção "Quem sou" (src/components/home/about*.tsx): gera, a partir da foto recortada
 * (só a pessoa, fundo transparente) e da planta técnica desenhada sobre a foto original (traço
 * ciano sobre azul-marinho, no mesmo tamanho e enquadramento), as versões servidas em
 * public/about/: AVIF e WebP com alfa em três larguras, 4:5, sem metadados (o sharp não copia
 * EXIF/ICC/XMP sem .withMetadata()) e com nomes neutros. O fundo de verdade é a folha da página.
 * Roda à mão, quando uma das imagens muda; os originais não entram no repositório.
 *
 *   node scripts/about/build-portrait.mjs <foto> <planta.jpeg> [mascara.png]
 *
 * <planta>: a planta retocada por scripts/about/plan-retouch.py (boca e cabelo redesenhados a
 * partir da foto; a planta original não casava com ela nessas duas regiões). Além das camadas,
 * sai retrato-alfa-240.webp, só o alfa do recorte, que é a máscara do brilho da varredura.
 *
 * <foto>: de preferência o PNG RGBA do recorte, que já traz o alfa e a cor da borda
 * descontaminada (sem a franja do fundo antigo); o alfa dele vale para as duas camadas. Se a
 * foto vier sem alfa, passe a máscara (8 bits, cinza, mesmo tamanho): ela vira o alfa da foto.
 * Com foto RGBA e máscara, a máscara manda no alfa das duas.
 *
 * O recorte sai de scripts/about/cutout.py (máscara do BiRefNet-general em ONNX, refino da borda
 * e acabamento: fios do cabelo, furos com fundo, franja ciano; os parâmetros estão lá). O miolo,
 * onde alfa = 1, é a foto intacta.
 *
 * Enquadramento (CROP): a foto original corta o ombro direito na borda do quadro, então o recorte
 * 4:5 encosta a direita na borda da foto (x 1817, nada de fora entra) e o ombro direito sai pela
 * moldura. Com x 400 o ombro esquerdo também encostava na borda esquerda e os dois liam como
 * tangentes; agora o recorte começa em x 310 (a pessoa 6% menor) e vai de y 120 a 2004: o braço
 * esquerdo sai pela base, a ~34 px da borda, sem tocar o lado. O topo em y 120 deixa ~12% de
 * respiro acima do cabelo. O nariz cai em x ≈ 888, 38,4% da largura: é onde fica o eixo ℄
 * (about.module.css: .axis). As alturas da régua (home-ui.ts: levels) são medidas neste recorte.
 * Um esmaecimento no ombro foi descartado: deixava a manga semitransparente.
 *
 * A planta recebe a mesma máscara dilatada PLAN_GROW px (o traço de contorno dela cai em cima da
 * borda, até ~4 px para fora), com a borda amaciada: mostra só a pessoa, contorno inteiro, e o
 * fundo desenhado (quadros, monitor, teclado) some junto com o da foto. Na bochecha e na orelha
 * esquerdas (PLAN_QUIET) o alfa da foto tem uma rampa larga (alfa 20–100 por ~10 px, a pele
 * contra o monitor) e um traço de fora da planta cai dentro dela: aparecia a 20–40%, cortado,
 * como um brilho solto ao lado do contorno. O alfa da planta não pode ficar menor que o da foto
 * (a foto continua por baixo e apareceria na fresta), então ali a cor da planta é que se apaga:
 * onde a máscara fica abaixo de HI, o traço vai para o azul-marinho do fundo da planta (todo
 * abaixo de LO, em rampa até HI), com RAMP px de transição em volta da caixa. O contorno, na
 * borda opaca, fica inteiro.
 *
 * As duas têm de casar pixel a pixel (a varredura e a lente trocam uma pela outra no mesmo
 * lugar). Se a planta vier deslocada, ajuste com PLAN_DX / PLAN_DY (px do original) e
 * PLAN_SCALE (em volta do centro). A conferência por correlação de bordas deu 0 / 0 / 1.
 *
 * A planta veio com marcas de registro "+" nos quatro cantos e duas cotas no canto de cima à
 * direita, desenhadas dentro da imagem. Quase tudo cai fora da pessoa e sai com o recorte, mas
 * a cruz de baixo à direita fica sobre a camiseta: as marcas são apagadas antes (CLEAN, em px
 * do original 1817 × 2272), pintadas com o fundo médio em volta, sem mexer no resto do traço.
 */
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const [photoSrc, planSrc, maskSrc] = process.argv.slice(2);
if (!photoSrc || !planSrc) {
  console.error("uso: node scripts/about/build-portrait.mjs <foto> <planta.jpeg> [mascara.png]");
  process.exit(1);
}
const out = path.resolve(import.meta.dirname, "../../public/about");
await mkdir(out, { recursive: true });

const RATIO = 5 / 4;
const WIDTHS = [480, 800, 1120];
const DX = Number(process.env.PLAN_DX ?? 0);
const DY = Number(process.env.PLAN_DY ?? 0);
const SCALE = Number(process.env.PLAN_SCALE ?? 1);
const PLAN_GROW = Number(process.env.PLAN_GROW ?? 4);
/** Bochecha e orelha esquerdas (px do original): o traço onde a máscara < HI vira fundo. */
const PLAN_QUIET = { x: 560, y: 700, w: 230, h: 470, lo: 100, hi: 180, ramp: 30 };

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

/** Desloca/escala a planta (só RGB) em volta do centro; sem ajuste, devolve como veio. */
async function shift(src, { dx = 0, dy = 0, scale = 1 } = {}) {
  if (scale === 1 && !dx && !dy) return src;
  const meta = await sharp(src).metadata();
  const sw = Math.round(meta.width * scale);
  const sh = Math.round(meta.height * scale);
  const buf = await sharp(src).rotate().resize(sw, sh).png().toBuffer();
  const left = Math.round((sw - meta.width) / 2 - dx);
  const top = Math.round((sh - meta.height) / 2 - dy);
  // a borda que sobra repete o fundo da planta (e cai fora da pessoa, o alfa a apaga)
  return sharp(buf)
    .extend({
      top: Math.max(0, -top),
      bottom: Math.max(0, top + meta.height - sh),
      left: Math.max(0, -left),
      right: Math.max(0, left + meta.width - sw),
      extendWith: "copy",
    })
    .extract({ left: Math.max(0, left), top: Math.max(0, top), width: meta.width, height: meta.height })
    .png()
    .toBuffer();
}

/** Canal único (alfa ou máscara) como buffer cru 8 bits. */
async function gray(src, channel) {
  const img = sharp(src).rotate();
  const pipe = channel === "alpha" ? img.ensureAlpha().extractChannel(3) : img.toColourspace("b-w").extractChannel(0);
  return pipe.raw().toBuffer({ resolveWithObject: true });
}

/** Dilatação por disco de raio r (máximo na vizinhança): só olha os pixels perto da borda. */
function dilate(a, W, H, r) {
  const offs = [];
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) offs.push([dx, dy]);
  const o = Buffer.from(a);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (a[i] === 255) continue;
      let m = a[i];
      for (const [dx, dy] of offs) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const v = a[yy * W + xx];
        if (v > m && (m = v) === 255) break;
      }
      o[i] = m;
    }
  }
  return o;
}

/** Apaga, em PLAN_QUIET, o traço da planta que cai na rampa macia do alfa da foto: a cor vai
 *  para a do fundo da planta (média dos pixels escuros da caixa) conforme a máscara cai de HI
 *  para LO. O alfa não muda. */
async function quiet(src) {
  const q = PLAN_QUIET;
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const C = info.channels;
  const sum = [0, 0, 0];
  let n = 0;
  for (let y = q.y; y < q.y + q.h; y++) {
    for (let x = q.x; x < q.x + q.w; x++) {
      const i = y * W + x;
      if (mask[i] || data[i * C + 2] > 48) continue;
      for (let c = 0; c < 3; c++) sum[c] += data[i * C + c];
      n++;
    }
  }
  const bg = sum.map((v) => v / Math.max(1, n));
  for (let y = Math.max(0, q.y - q.ramp); y < Math.min(H, q.y + q.h + q.ramp); y++) {
    const dy = Math.max(q.y - y, 0, y - (q.y + q.h));
    for (let x = Math.max(0, q.x - q.ramp); x < Math.min(W, q.x + q.w + q.ramp); x++) {
      const dx = Math.max(q.x - x, 0, x - (q.x + q.w));
      const k = 1 - Math.min(1, Math.hypot(dx, dy) / q.ramp); // 1 dentro da caixa, 0 a RAMP px
      const i = y * W + x;
      const off = 1 - Math.min(1, Math.max(0, (mask[i] - q.lo) / (q.hi - q.lo))); // 1 abaixo de LO
      const t = k * off;
      if (t <= 0) continue;
      for (let c = 0; c < 3; c++) data[i * C + c] = Math.round(data[i * C + c] * (1 - t) + bg[c] * t);
    }
  }
  return sharp(data, { raw: { width: W, height: H, channels: C } }).png().toBuffer();
}

/** Junta RGB + alfa; onde alfa = 0 a cor vira preto (não aparece e comprime melhor). */
async function withAlpha(src, alpha, W, H) {
  const { data } = await sharp(src).rotate().removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const a = alpha[i];
    rgba[i * 4 + 3] = a;
    if (!a) continue;
    rgba[i * 4] = data[i * 3];
    rgba[i * 4 + 1] = data[i * 3 + 1];
    rgba[i * 4 + 2] = data[i * 3 + 2];
  }
  return sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
}

const photoMeta = await sharp(photoSrc).metadata();
const { width: W, height: H } = photoMeta;
if (!photoMeta.hasAlpha && !maskSrc) {
  console.error("a foto não tem alfa: passe a máscara do recorte como terceiro argumento");
  process.exit(1);
}
const { data: mask, info: mi } = await gray(maskSrc ?? photoSrc, maskSrc ? "mask" : "alpha");
if (mi.width !== W || mi.height !== H) {
  console.error(`máscara ${mi.width}×${mi.height} não casa com a foto ${W}×${H}`);
  process.exit(1);
}

// planta: máscara dilatada, borda amaciada (σ 0,8) e o miolo garantido em 255
const wide = dilate(mask, W, H, PLAN_GROW);
const grown = await sharp(wide, { raw: { width: W, height: H, channels: 1 } })
  .blur(0.8)
  .extractChannel(0) // sem isto o sharp devolve 3 canais e o índice i deixa de ser o pixel i
  .raw()
  .toBuffer();
if (grown.length !== W * H) throw new Error(`alfa da planta com ${grown.length / (W * H)} canais`);
for (let i = 0; i < W * H; i++) if (mask[i] === 255) grown[i] = 255;

const photo = await withAlpha(photoSrc, mask, W, H);
const plan = await withAlpha(await quiet(await shift(await clean(planSrc), { dx: DX, dy: DY, scale: SCALE })), grown, W, H);

const jobs = [
  { name: "retrato", src: photo, avifQ: 54, webpQ: 80 },
  // Traço fino: qualidade um pouco maior, senão o AVIF borra as linhas de 1 px.
  { name: "retrato-planta", src: plan, avifQ: 58, webpQ: 82 },
];

/** Recorte 4:5 (px do original 1817 × 2272): a direita na borda da foto, o braço esquerdo saindo
 *  pela base. Ver "Enquadramento" no topo. */
const CROP = { left: 310, top: 120 };
const cw = W - CROP.left;
const ch = Math.round(cw * RATIO);
if (CROP.top + ch > H) throw new Error(`recorte passa do pé da foto: ${CROP.top + ch} > ${H}`);
for (const job of jobs) {
  const buf = await sharp(job.src).extract({ left: CROP.left, top: CROP.top, width: cw, height: ch }).png().toBuffer();
  for (const width of WIDTHS) {
    const height = Math.round(width * RATIO);
    // o sharp pré-multiplica o alfa no resize: a borda não puxa a cor preta de onde alfa = 0
    const r = sharp(buf).resize(width, height, { kernel: "lanczos3" });
    await r.clone().avif({ quality: job.avifQ, effort: 9, chromaSubsampling: "4:2:0" }).toFile(`${out}/${job.name}-${width}.avif`);
    await r
      .clone()
      .webp({ quality: job.webpQ, alphaQuality: 90, effort: 6, smartSubsample: true })
      .toFile(`${out}/${job.name}-${width}.webp`);
  }
}

/** Máscara do brilho da varredura (about.module.css: .glow): só o alfa do recorte, 240 × 300,
 *  RGB preto. O brilho só aparece durante a varredura, então a borda em baixa resolução não
 *  pesa; sozinha ela custa ~2 KB, contra ~11 KB do retrato de 480 que a máscara usava (e, como
 *  a máscara CSS é pedida em modo CORS, ela não reaproveitava o pedido do <img>). */
const { data: am } = await sharp(mask, { raw: { width: W, height: H, channels: 1 } })
  .extract({ left: CROP.left, top: CROP.top, width: cw, height: ch })
  .resize(240, 300, { kernel: "lanczos3" })
  .raw()
  .toBuffer({ resolveWithObject: true });
const alphaOnly = Buffer.alloc(240 * 300 * 4);
for (let i = 0; i < 240 * 300; i++) alphaOnly[i * 4 + 3] = am[i];
await sharp(alphaOnly, { raw: { width: 240, height: 300, channels: 4 } })
  .webp({ quality: 50, alphaQuality: 80, effort: 6 })
  .toFile(`${out}/retrato-alfa-240.webp`);
console.log("ok", out);
