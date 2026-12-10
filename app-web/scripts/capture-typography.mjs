/**
 * Capturas de la landing local y muestras tipográficas (computed styles).
 * Uso (servidor en prod): npm run start -- -p 3000 &  && node scripts/capture-typography.mjs
 */
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, "../../docs/capturas/tipografia/landing");
const port = process.env.PORT ?? "3000";
const base = `http://127.0.0.1:${port}/`;

const viewports = [
  { name: "1440", width: 1440, height: 900 },
  { name: "768", width: 768, height: 1024 },
  { name: "375", width: 375, height: 812 },
  { name: "320", width: 320, height: 568 },
];

async function sampleTypography(page) {
  return page.evaluate(() => {
    const pick = (selector) => {
      const el = document.querySelector(selector);
      if (!el) return null;
      const s = getComputedStyle(el);
      return {
        selector,
        text: el.textContent?.trim().slice(0, 80) ?? "",
        fontFamily: s.fontFamily,
        fontWeight: s.fontWeight,
        fontSize: s.fontSize,
        lineHeight: s.lineHeight,
        letterSpacing: s.letterSpacing,
        textTransform: s.textTransform,
      };
    };
    return {
      heroTitle: pick("h1"),
      navLink: pick("header nav a"),
      body: pick("body"),
    };
  });
}

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
const samples = {};

for (const vp of viewports) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  await page.goto(base, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await page.screenshot({
    path: path.join(outDir, `landing-${vp.name}.png`),
    fullPage: true,
  });
  if (vp.name === "1440") {
    samples.landing1440 = await sampleTypography(page);
  }
  await page.close();
}

await browser.close();

await writeFile(
  path.join(outDir, "computed-styles.json"),
  JSON.stringify({ base, capturedAt: new Date().toISOString(), ...samples }, null, 2),
);
console.log("Capturas guardadas en", outDir);