// Gera os pôsteres estáticos da Pilha Arquitetural Isométrica (public/hero/stack-*.avif):
// o quadro real da cena WebGL, no idioma e no modo do palco, que o hero mostra antes da
// cena carregar (e no lugar dela, sem WebGL / com Save-Data).
//
// Uso (com o site rodando em modo de desenvolvimento: o gancho do pôster não vai para o
// build de produção):
//   npx next dev -p 3132
//   node scripts/stack-poster.mjs [http://localhost:3132]
// Requer o Playwright (navegador Chromium) instalado; aponte PLAYWRIGHT_MODULE para o
// index.mjs dele se não estiver nas dependências do projeto.
//
// Como funciona: a página aberta com #stack-poster (no `next dev`) expõe
// window.__stackSnapshot() (ver hero-stack.tsx), que desenha um quadro e devolve o PNG do
// canvas. Movimento reduzido ligado: a cena para na pose de repouso, sem parallax nem
// intro; ela só monta quando o mouse passa pelo palco. O PNG vira AVIF (sharp).
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:3132";
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const out = fileURLToPath(new URL("../public/hero/", import.meta.url));
// SwiftShader: o mesmo resultado em qualquer máquina, com ou sem GPU
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
// wide: palco de 1440 × 900 (1× e 1,5× → @2x); narrow: 390 × 844 a 1,5× (palco < 640 px)
const shots = [
  ["wide", 1440, 900, 1, ""],
  ["wide", 1440, 900, 1.5, "@2x"],
  ["narrow", 390, 844, 1.5, ""],
];
for (const lang of ["pt", "en"]) {
  for (const [mode, w, h, dpr, suffix] of shots) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto(`${base}/${lang === "en" ? "en" : ""}#stack-poster`, { waitUntil: "load" });
    // no celular a cena só monta com o palco perto da tela
    if (mode === "narrow") await page.evaluate(() => document.querySelector("[role=toolbar]")?.scrollIntoView({ block: "end" }));
    // com movimento reduzido a cena só monta quando a pessoa interage com a pilha: um
    // movimento do mouse no canto de baixo à direita do palco (fora das placas e longe do
    // título, que passa por cima do canto de cima: nenhuma camada em hover)
    const box = await page.locator("[role=toolbar]").first().evaluate((el) => {
      const r = el.closest("[role=group]").querySelector("canvas").parentElement.getBoundingClientRect();
      return { x: r.right - 6, y: r.bottom - 6 };
    });
    // repete o movimento até a cena montar: um movimento antes da hidratação se perde
    for (let k = 0; k < 180; k++) {
      await page.mouse.move(box.x - (k % 2), box.y - (k % 2));
      if (await page.locator("[role=group][data-ready]").count()) break;
      await page.waitForTimeout(500);
    }
    await page.waitForSelector("[role=group][data-ready]", { timeout: 90000 });
    await page.waitForFunction(() => typeof window.__stackSnapshot === "function");
    await page.waitForTimeout(800);
    const url = await page.evaluate(() => window.__stackSnapshot());
    const png = Buffer.from(url.split(",")[1], "base64");
    const name = `stack-${lang}-${mode}${suffix}.avif`;
    const buf = await sharp(png).avif({ quality: 40, effort: 7 }).toBuffer();
    writeFileSync(out + name, buf);
    const meta = await sharp(png).metadata();
    console.log(name, `${meta.width}x${meta.height}`, `${(buf.length / 1024).toFixed(1)} KB`);
    await ctx.close();
  }
}
await browser.close();
