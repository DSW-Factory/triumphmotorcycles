import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, "../../docs/capturas/hero-fotografico");
const port = process.env.PORT ?? "3000";
const base = `http://127.0.0.1:${port}/`;

const viewports = [
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "mobile-375", width: 375, height: 812 },
];

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
for (const vp of viewports) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  await page.goto(base, { waitUntil: "networkidle" });
  for (let slide = 0; slide < 3; slide += 1) {
  if (slide > 0) {
    await page.getByRole("button", { name: `Ir a la fotografía ${slide + 1}` }).click();
    await page.waitForTimeout(900);
  }
    await page.screenshot({
      path: path.join(outDir, `${vp.name}-slide-${slide + 1}.png`),
      fullPage: false,
    });
  }
  await page.close();
}
await browser.close();
console.log("Capturas en", outDir);