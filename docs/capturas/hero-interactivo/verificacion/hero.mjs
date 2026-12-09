import { chromium } from "playwright";

const BASE = process.argv[2] ?? "http://localhost:3000/";
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
};
const browser = await chromium.launch({ executablePath: "/usr/local/bin/google-chrome" });

function watch(page) {
  const issues = [];
  const leadRequests = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") issues.push(`${msg.type()}: ${msg.text()}`);
  });
  page.on("pageerror", (err) => issues.push(`pageerror: ${err.message}`));
  page.on("request", (req) => {
    if (req.url().includes("/api/leads")) leadRequests.push(req.url());
  });
  page.on("response", (res) => {
    if (res.status() >= 400) issues.push(`http ${res.status()}: ${res.url()}`);
  });
  return { issues, leadRequests };
}

const hero = (page) => page.locator('section[aria-labelledby="hero-title"]');
const options = (page) => hero(page).locator('[role="group"] button');
const captionName = (page) => hero(page).locator('[class*="nameSlot"] p');
const slides = (page) => hero(page).locator('[class*="product"] > div');

async function settle(page, ms = 650) {
  await page.waitForTimeout(ms);
}

// 1. Anchos: sin desbordes, sin errores, CTA y titular visibles sin JS de motion
for (const [width, height] of [[1440, 900], [1024, 768], [768, 1024], [375, 812], [320, 640]]) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  const { issues } = watch(page);
  await page.goto(BASE, { waitUntil: "networkidle" });
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  check(`@${width}px sin desplazamiento horizontal de página`, sw <= iw, `scrollWidth=${sw} innerWidth=${iw}`);
  check(`@${width}px sin errores de consola, hidratación ni 4xx/5xx`, issues.length === 0, issues.join(" | "));
  const heroBox = await hero(page).boundingBox();
  check(`@${width}px alto del hero razonable`, heroBox.height < height * 1.6, `hero=${Math.round(heroBox.height)}px viewport=${height}px`);
  await ctx.close();
}

// 1b. Ninguna palabra de los nombres se parte entre líneas
for (const [width, height] of [[1440, 900], [1024, 768], [768, 1024], [375, 812], [320, 640]]) {
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: "networkidle" });
  const broken = [];
  const count = await options(page).count();
  for (let index = 0; index < count; index += 1) {
    if (index > 0) {
      await options(page).nth(index).click();
      await page.waitForTimeout(250);
    }
    const found = await page.evaluate(() => {
      const heroEl = document.querySelector('section[aria-labelledby="hero-title"]');
      const targets = [...heroEl.querySelectorAll('[class*="plateName"], [class*="nameSlot"] p, [class*="optionName"]')];
      const out = [];
      for (const el of targets) {
        const node = el.firstChild;
        if (!node || node.nodeType !== Node.TEXT_NODE) continue;
        const text = node.textContent;
        let start = 0;
        for (const word of text.split(" ")) {
          const range = document.createRange();
          range.setStart(node, start);
          range.setEnd(node, start + word.length);
          const tops = new Set([...range.getClientRects()].map((r) => Math.round(r.top)));
          if (tops.size > 1) out.push(`${word} (${el.className.split("_").at(-1)})`);
          start += word.length + 1;
        }
      }
      return out;
    });
    broken.push(...found);
  }
  check(`@${width}px ningún nombre se corta a mitad de palabra`, broken.length === 0, [...new Set(broken)].join(", "));
  await ctx.close();
}

// 2. Sin JavaScript: titular, imagen/espacio, selector y CTA presentes
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: "load" });
  const title = await page.locator("#hero-title").isVisible();
  const cta = await hero(page).getByRole("link", { name: /consultar este modelo/i }).isVisible();
  const opts = await options(page).count();
  const plateOpacity = await slides(page).first().evaluate((el) => getComputedStyle(el).opacity);
  check("sin JS: titular, CTA, 7 opciones y escenario visibles", title && cta && opts === 7 && plateOpacity === "1", `opts=${opts} opacity=${plateOpacity}`);
  await ctx.close();
}

// 3. Interacción en escritorio
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const { issues, leadRequests } = watch(page);
  await page.goto(BASE, { waitUntil: "networkidle" });

  check("estado inicial: formulario sin modelo", (await page.locator("#lead-modelId").inputValue()) === "");
  check("estado inicial: primer modelo activo", (await options(page).first().getAttribute("aria-pressed")) === "true");

  const names = await options(page).locator('[class*="optionName"]').allTextContents();
  check("selector alimentado por el catálogo (7 modelos)", names.length === 7, names.join(", "));

  for (let index = 0; index < names.length; index += 1) {
    await options(page).nth(index).click();
    await settle(page);
    const pressed = await options(page).evaluateAll((els) => els.map((el) => el.getAttribute("aria-pressed")));
    const caption = (await captionName(page).allTextContents()).join("|");
    const slideCount = await slides(page).count();
    const plateLabel = await slides(page).first().locator('[role="img"]').getAttribute("aria-label");
    const position = await hero(page).locator('[class*="position"]').textContent();
    const expectedPos = `${String(index + 1).padStart(2, "0")} / 07`;
    check(
      `modelo ${index + 1}: activo, nombre, escenario e indicador coinciden`,
      pressed.filter((v) => v === "true").length === 1 &&
        pressed[index] === "true" &&
        caption === names[index] &&
        slideCount === 1 &&
        plateLabel.startsWith(names[index]) &&
        position === expectedPos,
      `caption=${caption} slides=${slideCount} label=${plateLabel} pos=${position}`,
    );
  }
  check("explorar no completa el formulario", (await page.locator("#lead-modelId").inputValue()) === "");

  // Cambios rápidos: prevalece la última elección
  for (const index of [1, 4, 2, 6, 3]) {
    await options(page).nth(index).click({ delay: 0 });
    await page.waitForTimeout(40);
  }
  await settle(page, 700);
  const rapidCaption = (await captionName(page).allTextContents()).join("|");
  const rapidSlides = await slides(page).count();
  const rapidLabel = await slides(page).first().locator('[role="img"]').getAttribute("aria-label");
  check(
    "cambios rápidos: gana la última elección sin acumular capas",
    rapidCaption === names[3] && rapidSlides === 1 && rapidLabel.startsWith(names[3]),
    `caption=${rapidCaption} slides=${rapidSlides}`,
  );

  // Durante una transición nombre e imagen corresponden
  await options(page).nth(5).click();
  await page.waitForTimeout(120);
  const mid = await page.evaluate(() => {
    const heroEl = document.querySelector('section[aria-labelledby="hero-title"]');
    const top = [...heroEl.querySelectorAll('[class*="product"] > div')].at(-1);
    const name = [...heroEl.querySelectorAll('[class*="nameSlot"] p')].at(-1);
    return { plate: top?.querySelector('[role="img"]')?.getAttribute("aria-label"), name: name?.textContent };
  });
  check("durante la transición la capa entrante y el nombre entrante coinciden", mid.plate?.startsWith(mid.name ?? "?"), JSON.stringify(mid));
  await settle(page);

  // Flechas anterior/siguiente con teclado
  await hero(page).getByRole("button", { name: "Modelo siguiente" }).focus();
  await page.keyboard.press("Enter");
  await settle(page);
  check("siguiente con teclado avanza (06 → 07)", (await captionName(page).textContent()) === names[6]);
  await page.keyboard.press("Enter");
  await settle(page);
  check("siguiente desde el último vuelve al primero", (await captionName(page).textContent()) === names[0]);
  await hero(page).getByRole("button", { name: "Modelo anterior" }).focus();
  await page.keyboard.press("Space");
  await settle(page);
  check("anterior con teclado (Space) retrocede al último", (await captionName(page).textContent()) === names[6]);

  // Tab por las opciones y foco visible
  await options(page).nth(2).focus();
  await page.keyboard.press("Tab");
  const focusedName = await page.evaluate(() => document.activeElement?.textContent ?? "");
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  check("Tab recorre las opciones con foco visible", focusedName.includes(names[3]) && outline !== "none", `focused=${focusedName} outline=${outline}`);
  await page.keyboard.press("Enter");
  await settle(page);
  check("Enter sobre una opción la activa", (await captionName(page).textContent()) === names[3]);

  // CTA: preselecciona, desplaza y enfoca sin enviar
  await page.screenshot({ path: "/tmp/shots/desktop-tracker.png" });
  await hero(page).getByRole("link", { name: /consultar este modelo/i }).click();
  await settle(page, 1200);
  const formModel = await page.locator("#lead-modelId").inputValue();
  const active = await page.evaluate(() => document.activeElement?.id);
  const headerBottom = await page.locator("header").first().evaluate((el) => el.getBoundingClientRect().bottom);
  const focusTop = await page.locator(`#${active}`).evaluate((el) => el.getBoundingClientRect().top);
  check("CTA selecciona el modelo explorado en el formulario", formModel === "tracker-400", formModel);
  check("CTA lleva el foco al primer campo vacío", active === "lead-firstName", active);
  check("el campo enfocado no queda tapado por el encabezado", focusTop >= headerBottom, `focusTop=${focusTop} headerBottom=${headerBottom}`);
  check("CTA no envía la consulta", leadRequests.length === 0, leadRequests.join(","));

  // Selección previa del formulario se preserva al explorar
  await page.locator("#lead-modelId").selectOption("speed-400");
  await page.evaluate(() => window.scrollTo(0, 0));
  await options(page).nth(4).click();
  await settle(page);
  check("explorar no pisa una selección previa del formulario", (await page.locator("#lead-modelId").inputValue()) === "speed-400");

  // Ver todos los modelos
  await hero(page).getByRole("link", { name: /ver todos los modelos/i }).click();
  await settle(page, 1000);
  const modelsTop = await page.locator("#modelos").evaluate((el) => el.getBoundingClientRect().top);
  check("Ver todos los modelos lleva a la sección", page.url().endsWith("#modelos") && modelsTop < 200, `top=${modelsTop}`);

  check("sin errores durante la interacción", issues.length === 0, issues.join(" | "));
  await ctx.close();
}

// 4. Parallax con mouse en escritorio
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: "networkidle" });
  const visual = hero(page).locator('[class$="_visual"]');
  check("parallax habilitado con puntero fino", (await visual.getAttribute("data-parallax")) === "true");
  const titleBefore = await page.locator("#hero-title").boundingBox();
  const box = await visual.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.move(box.x + box.width - 2, box.y + box.height - 2, { steps: 12 });
  await page.waitForTimeout(900);
  const shift = await page.evaluate(() => {
    const heroEl = document.querySelector('section[aria-labelledby="hero-title"]');
    const read = (sel) => new DOMMatrix(getComputedStyle(heroEl.querySelector(sel)).transform);
    const bg = read('[class*="backdrop"]');
    const fg = read('[class*="product"]');
    return { bgX: bg.m41, bgY: bg.m42, fgX: fg.m41, fgY: fg.m42 };
  });
  const titleAfter = await page.locator("#hero-title").boundingBox();
  check(
    "parallax: fondo ≤12px, producto ≤6px y fondo > producto",
    shift.bgX > 6 && shift.bgX <= 12 && shift.fgX > 2 && shift.fgX <= 6 && shift.bgX > shift.fgX,
    JSON.stringify(shift),
  );
  check("parallax: el titular no se mueve", titleBefore.x === titleAfter.x && titleBefore.y === titleAfter.y);
  await page.mouse.move(5, 5);
  await page.waitForTimeout(1200);
  const rest = await page.evaluate(() => {
    const el = document.querySelector('section[aria-labelledby="hero-title"] [class*="backdrop"]');
    return Math.abs(new DOMMatrix(getComputedStyle(el).transform).m41);
  });
  check("parallax vuelve a reposo al salir", rest < 0.5, `bgX=${rest}`);
  await ctx.close();
}

// 5. Táctil: sin parallax, selector con scroll propio y CTA funcional
{
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const { issues, leadRequests } = watch(page);
  await page.goto(BASE, { waitUntil: "networkidle" });
  const visual = hero(page).locator('[class$="_visual"]');
  check("táctil: parallax deshabilitado", (await visual.getAttribute("data-parallax")) === null);
  const rail = await hero(page).locator('[role="group"]').evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth, overflow: getComputedStyle(el).overflowX }));
  check("móvil: el selector se desplaza dentro de sí mismo", rail.sw > rail.cw && rail.overflow === "auto", JSON.stringify(rail));
  const sizes = await options(page).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
  check("móvil: opciones con altura táctil ≥ 44px", sizes.every((h) => h >= 44), sizes.join(","));
  await hero(page).getByRole("button", { name: "Modelo siguiente" }).tap();
  await hero(page).getByRole("button", { name: "Modelo siguiente" }).tap();
  await hero(page).getByRole("button", { name: "Modelo siguiente" }).tap();
  await settle(page, 800);
  const caption = await captionName(page).textContent();
  const railScroll = await hero(page).locator('[role="group"]').evaluate((el) => el.scrollLeft);
  check("móvil: siguiente avanza y desplaza el selector hasta la opción activa", caption === "Tracker 400" && railScroll > 0, `caption=${caption} scrollLeft=${railScroll}`);
  await page.screenshot({ path: "/tmp/shots/mobile-tracker.png" });
  await hero(page).getByRole("link", { name: /consultar este modelo/i }).tap();
  await settle(page, 1200);
  check("móvil: CTA preselecciona el modelo", (await page.locator("#lead-modelId").inputValue()) === "tracker-400");
  check("móvil: sin envío ni errores", leadRequests.length === 0 && issues.length === 0, issues.join(" | "));
  await ctx.close();
}

// 6. Movimiento reducido
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: "networkidle" });
  const visual = hero(page).locator('[class$="_visual"]');
  check("reducido: parallax deshabilitado", (await visual.getAttribute("data-parallax")) === null);
  const eyebrowAnim = await hero(page).locator('[class*="eyebrow"]').evaluate((el) => getComputedStyle(el).animationName);
  check("reducido: sin animaciones de entrada", eyebrowAnim === "none", eyebrowAnim);
  await options(page).nth(3).click();
  await page.waitForTimeout(50);
  const transforms = await page.evaluate(() =>
    [...document.querySelectorAll('section[aria-labelledby="hero-title"] [class*="product"] > div, section[aria-labelledby="hero-title"] [class*="nameSlot"] p')].map(
      (el) => getComputedStyle(el).transform,
    ),
  );
  check("reducido: el cambio no desplaza capas (solo fundido)", transforms.every((t) => t === "none" || new DOMMatrix(t).isIdentity), transforms.join(" | "));
  await settle(page, 400);
  check("reducido: misma funcionalidad", (await captionName(page).textContent()) === "Tracker 400");
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} comprobaciones superadas`);
process.exit(failed.length ? 1 : 0);
