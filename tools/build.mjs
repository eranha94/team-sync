// Runs automatically before every hosting deploy (see firebase.json).
// Copies public/ to dist/ and speeds up loading there, so the files in git stay as they are:
// fonts are served from the site, small CSS and boot.js go inline, and every
// script and image gets ?v=<hash> so browsers can keep them for a year.
import { createHash } from "node:crypto";
import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "public"), out = join(root, "dist");
rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true });

const read = (p) => readFileSync(join(src, p), "utf8");
const hash = (p) => createHash("sha1").update(readFileSync(join(src, p))).digest("hex").slice(0, 10);
const v = (p) => `${p}?v=${hash(p.slice(1))}`;

const HE = "U+0307-0308,U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F";
const LA = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const face = (family, file, weight, range) =>
  `@font-face{font-family:${family};font-style:normal;font-display:swap;font-weight:${weight};src:url(${v("/fonts/" + file)}) format("woff2");unicode-range:${range}}`;
const fonts = [
  ...[400, 600, 700].flatMap((w) => [face("Assistant", `assistant-hebrew-${w}-normal.woff2`, w, HE), face("Assistant", `assistant-latin-${w}-normal.woff2`, w, LA)]),
  face("Karantina", "karantina-hebrew-700-normal.woff2", 700, HE),
  face("Karantina", "karantina-latin-700-normal.woff2", 700, LA),
].join("");
const preload = ["assistant-hebrew-400-normal.woff2", "assistant-hebrew-700-normal.woff2", "karantina-hebrew-700-normal.woff2"]
  .map((f) => `<link rel="preload" href="${v("/fonts/" + f)}" as="font" type="font/woff2" crossorigin>`).join("");

let pages = 0;
for (const name of readdirSync(src).filter((f) => f.endsWith(".html"))) {
  let html = read(name);
  html = html.replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, `${preload}<style>${fonts}</style>`);
  html = html.replace(/<link rel="stylesheet" href="\/app\/([\w-]+\.css)">/g, (_, f) => `<style>${read("app/" + f).trim()}</style>`);
  html = html.replace(/<script src="\/app\/boot\.js"><\/script>/, () => `<script>${read("app/boot.js").trim()}</script>`);
  html = html.replace(/<script src="\/app\/config\.js">/, '<script defer src="/app/config.js">');
  html = html.replace(/(src|href)="(\/app\/[\w-]+\.js)"/g, (m, a, p) => existsSync(join(src, p)) ? `${a}="${v(p)}"` : m);
  html = html.replace(/\/logo\.webp(?!\?)/g, v("/logo.webp"));
  if (html.includes("fonts.googleapis.com")) throw new Error(`${name}: font link not replaced`);
  writeFileSync(join(out, name), html);
  pages++;
}
console.log(`dist ready: ${pages} pages`);
