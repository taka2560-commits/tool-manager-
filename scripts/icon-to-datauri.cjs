#!/usr/bin/env node
// Convert an app icon (SVG / PNG / JPEG / WebP / ICO) into a 128x128 PNG data URL
// for the Tool Manager artifact's `icon` field.
//
//   node scripts/icon-to-datauri.cjs <icon-file> [out.png]
//
// Prints the data URL (data:image/png;base64,...) to stdout. When out.png is given,
// the PNG is also written there so it can be looked at.
// Uses the preinstalled Playwright Chromium to rasterize, so SVG works too.
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const SIZE = 128;
const MIME = { ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon" };

(async () => {
  const [src, out] = process.argv.slice(2);
  if (!src) { console.error("usage: icon-to-datauri.cjs <icon-file> [out.png]"); process.exit(2); }
  const mime = MIME[path.extname(src).toLowerCase()];
  if (!mime) { console.error("unsupported icon type: " + src); process.exit(2); }
  const dataUrl = `data:${mime};base64,${fs.readFileSync(src).toString("base64")}`;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: 1 });
    await page.setContent(`<html><body style="margin:0;background:transparent"><img id="i" style="width:${SIZE}px;height:${SIZE}px;object-fit:contain;display:block"></body></html>`);
    const ok = await page.evaluate((u) => new Promise((res) => { const i = document.getElementById("i"); i.onload = () => res(true); i.onerror = () => res(false); i.src = u; }), dataUrl);
    if (!ok) { console.error("could not decode icon: " + src); process.exit(1); }
    const png = await page.locator("#i").screenshot({ omitBackground: true });
    if (out) fs.writeFileSync(out, png);
    process.stdout.write("data:image/png;base64," + png.toString("base64") + "\n");
  } finally {
    await browser.close();
  }
})();
