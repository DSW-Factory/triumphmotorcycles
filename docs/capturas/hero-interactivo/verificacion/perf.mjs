import { chromium } from "playwright";

const URL = process.argv[2] ?? "http://localhost:3000/";
const RUNS = 5;
const browser = await chromium.launch({ executablePath: "/usr/local/bin/google-chrome" });

const metrics = [];
for (let run = 0; run < RUNS; run += 1) {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await page.addInitScript(() => {
    window.__perf = { lcp: 0, cls: 0, tbt: 0 };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__perf.lcp = entry.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__perf.cls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__perf.tbt += Math.max(0, entry.duration - 50);
    }).observe({ type: "longtask", buffered: true });
  });
  let jsBytes = 0;
  page.on("response", async (res) => {
    if (res.url().endsWith(".js")) {
      const len = Number((await res.headerValue("content-length")) ?? 0);
      if (len) jsBytes += len;
      else jsBytes += (await res.body().catch(() => Buffer.alloc(0))).length;
    }
  });
  await page.goto(URL, { waitUntil: "load" });
  await page.waitForTimeout(2500);
  const perf = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    const fcp = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0;
    return { ...window.__perf, fcp, load: nav.loadEventEnd };
  });
  metrics.push({ ...perf, jsKB: jsBytes / 1024 });
  await ctx.close();
}
await browser.close();

const median = (key) => {
  const values = metrics.map((m) => m[key]).sort((a, b) => a - b);
  return values[Math.floor(values.length / 2)];
};
console.log(
  JSON.stringify(
    {
      runs: RUNS,
      fcpMs: Math.round(median("fcp")),
      lcpMs: Math.round(median("lcp")),
      cls: Number(median("cls").toFixed(4)),
      tbtMs: Math.round(median("tbt")),
      loadMs: Math.round(median("load")),
      jsTransferKB: Number(median("jsKB").toFixed(1)),
    },
    null,
    2,
  ),
);
