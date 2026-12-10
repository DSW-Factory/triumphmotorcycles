import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, "../../docs/capturas/tipografia/oficial");
const url = "https://www.triumphmotorcycles.com.ar/";

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(url, { waitUntil: "networkidle", timeout: 120_000 });
await page.waitForTimeout(1500);

await page.screenshot({ path: path.join(outDir, "oficial-1440-home.png"), fullPage: false });

const samples = await page.evaluate(() => {
  const pick = (selector) => {
    const el = document.querySelector(selector);
    if (!el) return null;
    const s = getComputedStyle(el);
    return {
      selector,
      text: el.textContent?.trim().slice(0, 100) ?? "",
      fontFamily: s.fontFamily,
      fontWeight: s.fontWeight,
      fontSize: s.fontSize,
      lineHeight: s.lineHeight,
      letterSpacing: s.letterSpacing,
      textTransform: s.textTransform,
    };
  };
  return {
    primaryNav: pick('a[href*="/motos"]') ?? pick("header a"),
    heroTitle: pick("h2"),
    body: pick("body"),
  };
});

await page.close();
await browser.close();

await writeFile(
  path.join(outDir, "computed-styles.json"),
  JSON.stringify({ url, capturedAt: new Date().toISOString(), samples }, null, 2),
);
console.log("Oficial:", outDir);