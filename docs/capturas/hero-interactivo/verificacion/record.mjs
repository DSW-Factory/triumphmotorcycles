import { chromium } from "playwright";
import fs from "node:fs";

const SCRATCH = "/tmp/e2e/video-raw";
const ART = "/opt/cursor/artifacts";
fs.rmSync(SCRATCH, { recursive: true, force: true });
fs.mkdirSync(ART, { recursive: true });

const cursorScript = () => {
  window.addEventListener("DOMContentLoaded", () => {
    const dot = document.createElement("div");
    dot.style.cssText =
      "position:fixed;left:0;top:0;width:18px;height:18px;margin:-9px 0 0 -9px;border:2px solid #fff;border-radius:50%;background:rgba(205,25,45,.55);box-shadow:0 0 0 1px #000;pointer-events:none;z-index:2147483647;transition:transform 60ms linear;";
    document.body.appendChild(dot);
    const move = (x, y) => (dot.style.transform = `translate(${x}px, ${y}px)`);
    window.addEventListener("mousemove", (e) => move(e.clientX, e.clientY), { passive: true });
    window.addEventListener("pointerdown", (e) => move(e.clientX, e.clientY), { passive: true });
  });
};

const browser = await chromium.launch({ executablePath: "/usr/local/bin/google-chrome" });
const hero = (p) => p.locator('section[aria-labelledby="hero-title"]');

async function glide(page, locator, steps = 18) {
  const box = await locator.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps });
}

// Escritorio
{
  const size = { width: 1280, height: 800 };
  const ctx = await browser.newContext({ viewport: size, recordVideo: { dir: `${SCRATCH}/desktop`, size } });
  await ctx.addInitScript(cursorScript);
  const page = await ctx.newPage();
  await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);

  const visual = hero(page).locator('[class$="_visual"]');
  const box = await visual.boundingBox();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, { steps: 20 });
  for (const [fx, fy] of [[0.95, 0.15], [0.05, 0.9], [0.9, 0.85], [0.1, 0.1], [0.5, 0.5]]) {
    await page.mouse.move(box.x + box.width * fx, box.y + box.height * fy, { steps: 35 });
    await page.waitForTimeout(250);
  }

  const options = hero(page).locator('[role="group"] button');
  for (const index of [1, 2, 3, 4, 5, 6]) {
    await glide(page, options.nth(index), 14);
    await page.waitForTimeout(150);
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(750);
  }

  const next = hero(page).getByRole("button", { name: "Modelo siguiente" });
  await glide(page, next);
  await page.waitForTimeout(200);
  await next.click();
  await page.waitForTimeout(800);

  // Ráfaga: gana la última elección
  for (const index of [2, 5, 1, 4, 3]) {
    await glide(page, options.nth(index), 4);
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(1200);

  // Teclado
  await options.nth(3).focus();
  await page.keyboard.press("Tab");
  await page.waitForTimeout(500);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(900);

  const cta = hero(page).getByRole("link", { name: /consultar este modelo/i });
  await glide(page, cta, 22);
  await page.waitForTimeout(600);
  await cta.click();
  await page.waitForTimeout(2200);

  const video = page.video();
  await ctx.close();
  fs.copyFileSync(await video.path(), `${ART}/hero-showroom-escritorio.webm`);
}

// Móvil táctil
{
  const size = { width: 390, height: 844 };
  const ctx = await browser.newContext({ viewport: size, isMobile: true, hasTouch: true, recordVideo: { dir: `${SCRATCH}/mobile`, size } });
  const page = await ctx.newPage();
  await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  await page.evaluate(() => window.scrollTo({ top: 300, behavior: "smooth" }));
  await page.waitForTimeout(900);
  const next = hero(page).getByRole("button", { name: "Modelo siguiente" });
  for (let i = 0; i < 4; i += 1) {
    await next.tap();
    await page.waitForTimeout(800);
  }
  await hero(page).locator('[role="group"] button').nth(6).tap();
  await page.waitForTimeout(900);
  await hero(page).getByRole("button", { name: "Modelo anterior" }).tap();
  await page.waitForTimeout(900);
  await hero(page).getByRole("link", { name: /consultar este modelo/i }).tap();
  await page.waitForTimeout(1800);
  await page.evaluate(() => window.scrollBy({ top: 260, behavior: "smooth" }));
  await page.waitForTimeout(1600);
  const video = page.video();
  await ctx.close();
  fs.copyFileSync(await video.path(), `${ART}/hero-showroom-movil.webm`);
}

// Movimiento reducido
{
  const size = { width: 1280, height: 800 };
  const ctx = await browser.newContext({ viewport: size, reducedMotion: "reduce", recordVideo: { dir: `${SCRATCH}/reduced`, size } });
  await ctx.addInitScript(cursorScript);
  const page = await ctx.newPage();
  await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  const visual = hero(page).locator('[class$="_visual"]');
  const box = await visual.boundingBox();
  await page.mouse.move(box.x + box.width * 0.9, box.y + box.height * 0.2, { steps: 30 });
  await page.mouse.move(box.x + box.width * 0.1, box.y + box.height * 0.9, { steps: 30 });
  const options = hero(page).locator('[role="group"] button');
  for (const index of [1, 2, 3]) {
    await glide(page, options.nth(index), 14);
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(800);
  }
  const video = page.video();
  await ctx.close();
  fs.copyFileSync(await video.path(), `${ART}/hero-showroom-movimiento-reducido.webm`);
}

await browser.close();
console.log(fs.readdirSync(ART).join("\n"));
