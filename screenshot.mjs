import puppeteer from "puppeteer";
import fs from "node:fs";
import path from "node:path";

const url = process.argv[2] || "http://localhost:3000";
const label = process.argv[3] || "";
const viewportWidth = process.argv[5] ? parseInt(process.argv[5], 10) : 1440;
const viewportHeight = process.argv[6] ? parseInt(process.argv[6], 10) : 900;

const dir = "./temporary screenshots";
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

const existing = fs.readdirSync(dir).filter((f) => /^screenshot-\d+/.test(f));
const nextN = existing.length
  ? Math.max(...existing.map((f) => parseInt(f.match(/^screenshot-(\d+)/)[1], 10))) + 1
  : 1;
const filename = label ? `screenshot-${nextN}-${label}.png` : `screenshot-${nextN}.png`;
const outPath = path.join(dir, filename);

const browser = await puppeteer.launch({ headless: "new" });
const page = await browser.newPage();
await page.setViewport({ width: viewportWidth, height: viewportHeight });
await page.goto(url, { waitUntil: "networkidle0", timeout: 60000 });
await new Promise((r) => setTimeout(r, 1800));

const scrollArg = process.argv[4] || null;

if (scrollArg !== null && scrollArg.startsWith("#")) {
  await page.evaluate((selector) => {
    const el = document.querySelector(selector);
    const rect = el.getBoundingClientRect();
    const elCenter = rect.top + window.scrollY + el.offsetHeight / 2;
    window.scrollTo(0, elCenter - window.innerHeight / 2);
    if (window.ScrollTrigger) window.ScrollTrigger.update();
  }, scrollArg);
  await new Promise((r) => setTimeout(r, 2200));
} else if (scrollArg !== null) {
  const frac = parseFloat(scrollArg);
  await page.evaluate((frac) => {
    const el = document.getElementById("scroll-container");
    const rect = el.getBoundingClientRect();
    const containerTop = rect.top + window.scrollY;
    const containerHeight = el.offsetHeight;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const target = Math.min(containerTop + (containerHeight - window.innerHeight) * frac, maxScroll);
    window.scrollTo(0, target);
    if (window.ScrollTrigger) window.ScrollTrigger.update();
  }, frac);
  await new Promise((r) => setTimeout(r, 2200));
}

await page.screenshot({ path: outPath });
await browser.close();
console.log(`Saved ${outPath}`);
