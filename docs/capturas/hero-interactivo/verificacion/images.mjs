import { chromium } from "playwright";

const BASE = "http://localhost:3100/";
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
};
const browser = await chromium.launch({ executablePath: "/usr/local/bin/google-chrome" });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();

const imageRequests = [];
const unexpected = [];
page.on("request", (req) => {
  if (req.url().includes("/_next/image")) imageRequests.push(decodeURIComponent(req.url()));
});
page.on("pageerror", (err) => unexpected.push(err.message));
page.on("console", (msg) => {
  if (msg.type() === "error" && !msg.text().includes("404") && !msg.text().includes("Failed to load resource")) {
    unexpected.push(msg.text());
  }
});

// Conexión lenta simulada para la imagen B.
await page.route("**/_next/image**", async (route) => {
  if (decodeURIComponent(route.request().url()).includes("test-b")) {
    await new Promise((resolve) => setTimeout(resolve, 1800));
  }
  await route.continue();
});

const hero = page.locator('section[aria-labelledby="hero-title"]');
const options = hero.locator('[role="group"] button');
const caption = hero.locator('[class*="nameSlot"] p');
const visual = hero.locator('[class$="_visual"]');
const stageImgs = hero.locator('[class*="product"] img');

await page.goto(BASE, { waitUntil: "networkidle" });
const preloadLinks = await page.locator('link[rel="preload"][as="image"]').evaluateAll((els) => els.map((el) => el.getAttribute("imagesrcset") ?? el.getAttribute("href")));
check("imagen inicial priorizada con preload", preloadLinks.some((href) => href?.includes("test-a")), preloadLinks.join(" | ").slice(0, 160));
// Las tarjetas de la grilla piden w=640 con su propio lazy loading; el escenario usa otros anchos.
const heroRequests = imageRequests.filter((url) => url.includes("/test/") && !url.includes("w=640"));
check("carga inicial: el hero solo pide la imagen del modelo inicial", heroRequests.length === 1 && heroRequests[0].includes("test-a"), heroRequests.join(" | "));
check("imagen inicial visible", (await stageImgs.count()) === 1 && (await stageImgs.first().getAttribute("alt")) === "Imagen de prueba A");
check("sobre una fotografía opaca no hay parallax", (await visual.getAttribute("data-parallax")) === null);

// Intención: pasar el mouse sobre la opción B anticipa la carga.
const before = imageRequests.length;
await options.nth(1).hover();
await page.waitForTimeout(150);
check("hover sobre una opción anticipa su imagen", imageRequests.slice(before).some((url) => url.includes("test-b")));

// Carga lenta: la imagen visible no se reemplaza por un cuadro vacío.
await options.nth(1).click();
await page.waitForTimeout(300);
const during = {
  imgs: await stageImgs.evaluateAll((els) => els.map((el) => el.getAttribute("alt"))),
  caption: await caption.allTextContents(),
  busy: await visual.getAttribute("aria-busy"),
  loading: await hero.locator('[class*="loading"]').textContent().catch(() => null),
  pressed: await options.nth(1).getAttribute("aria-pressed"),
};
check(
  "carga lenta: se mantiene la imagen anterior con su nombre y se indica la carga",
  during.imgs.length === 1 && during.imgs[0] === "Imagen de prueba A" && during.caption.join() === "Speed 400" && during.busy === "true" && during.loading?.includes("Scrambler 400 X") && during.pressed === "true",
  JSON.stringify(during),
);
await page.waitForTimeout(2300);
const after = { imgs: await stageImgs.evaluateAll((els) => els.map((el) => el.getAttribute("alt"))), caption: await caption.allTextContents(), busy: await visual.getAttribute("aria-busy") };
check("al terminar la carga cambian imagen y nombre juntos", after.imgs.join() === "Imagen de prueba B" && after.caption.join() === "Scrambler 400 X" && after.busy === null, JSON.stringify(after));

// Fallo de carga: estado editorial con el nombre correcto.
await options.nth(2).click();
await page.waitForTimeout(1500);
const plate = await hero.locator('[class*="product"] [role="img"]').getAttribute("aria-label").catch(() => null);
check("imagen inexistente: muestra estado de error con el nombre, sin otra moto", plate === "Scrambler 400 XC: No pudimos cargar la imagen" && (await stageImgs.count()) === 0, String(plate));
check("imagen inexistente: el nombre coincide", (await caption.textContent()) === "Scrambler 400 XC");

// Elección rápida mientras otra imagen carga: gana la última.
await page.reload({ waitUntil: "networkidle" });
await page.route("**/_next/image**", async (route) => {
  if (decodeURIComponent(route.request().url()).includes("test-b")) {
    await new Promise((resolve) => setTimeout(resolve, 1800));
  }
  await route.continue();
});
await page.evaluate(() => caches?.keys?.());
await options.nth(1).click();
await page.waitForTimeout(100);
await options.nth(4).click();
await page.waitForTimeout(2600);
const final = { caption: await caption.allTextContents(), imgs: await stageImgs.count(), plate: await hero.locator('[class*="product"] [role="img"]').getAttribute("aria-label").catch(() => null) };
check("una carga lenta anterior no pisa la última elección", final.caption.join() === "Thruxton 400" && final.imgs === 0 && final.plate?.startsWith("Thruxton 400"), JSON.stringify(final));

check("en un estado editorial (capas propias) el parallax vuelve a estar disponible", (await visual.getAttribute("data-parallax")) === "true");
check("sin errores inesperados", unexpected.length === 0, unexpected.join(" | "));
await page.screenshot({ path: "/tmp/shots/fixture-thruxton.png" });
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} comprobaciones superadas`);
process.exit(failed.length ? 1 : 0);
