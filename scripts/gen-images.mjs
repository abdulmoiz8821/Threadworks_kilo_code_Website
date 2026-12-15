#!/usr/bin/env node
// Generates the ThreadWorks placeholder artwork (SVG) used for tailor covers,
// portfolio shots and the homepage hero. Pure offline assets, no downloads.
import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const img = join(root, "public", "img");
for (const d of ["covers", "portfolio"]) mkdirSync(join(img, d), { recursive: true });

const PALETTES = [
  { a: "#101A2B", b: "#22344F", accent: "#A9852E", name: "midnight" },
  { a: "#2B2620", b: "#4A3F33", accent: "#C9A85C", name: "walnut" },
  { a: "#1F2E2A", b: "#35493F", accent: "#B49A5A", name: "forest" },
  { a: "#26202E", b: "#3D3450", accent: "#C0A060", name: "plum" },
  { a: "#0F2430", b: "#274050", accent: "#A9852E", name: "teal" },
  { a: "#33201E", b: "#4E332F", accent: "#C9A85C", name: "henna" },
];

function kameezPath(cx, cy, scale) {
  // Stylised kameez silhouette
  return `M${cx - 46 * scale} ${cy - 58 * scale}
    C${cx - 50 * scale} ${cy - 66 * scale} ${cx - 44 * scale} ${cy - 72 * scale} ${cx - 34 * scale} ${cy - 74 * scale}
    L${cx - 22 * scale} ${cy - 78 * scale}
    C${cx - 14 * scale} ${cy - 88 * scale} ${cx + 14 * scale} ${cy - 88 * scale} ${cx + 22 * scale} ${cy - 78 * scale}
    L${cx + 34 * scale} ${cy - 74 * scale}
    C${cx + 44 * scale} ${cy - 72 * scale} ${cx + 50 * scale} ${cy - 66 * scale} ${cx + 46 * scale} ${cy - 58 * scale}
    L${cx + 62 * scale} ${cy - 12 * scale}
    C${cx + 63 * scale} ${cy - 6 * scale} ${cx + 58 * scale} ${cy - 1 * scale} ${cx + 52 * scale} ${cy - 2 * scale}
    L${cx + 42 * scale} ${cy - 5 * scale}
    L${cx + 38 * scale} ${cy - 40 * scale}
    L${cx + 40 * scale} ${cy + 78 * scale}
    C${cx + 40 * scale} ${cy + 84 * scale} ${cx + 36 * scale} ${cy + 88 * scale} ${cx + 30 * scale} ${cy + 88 * scale}
    L${cx - 30 * scale} ${cy + 88 * scale}
    C${cx - 36 * scale} ${cy + 88 * scale} ${cx - 40 * scale} ${cy + 84 * scale} ${cx - 40 * scale} ${cy + 78 * scale}
    L${cx - 38 * scale} ${cy - 40 * scale}
    L${cx - 42 * scale} ${cy - 5 * scale}
    L${cx - 52 * scale} ${cy - 2 * scale}
    C${cx - 58 * scale} ${cy - 1 * scale} ${cx - 63 * scale} ${cy - 6 * scale} ${cx - 62 * scale} ${cy - 12 * scale}
    Z`;
}

function stitch(cx, cy, scale, y) {
  const half = 40 * scale;
  return `<line x1="${cx - half}" y1="${y}" x2="${cx + half}" y2="${y}" stroke="${"rgba(255,255,255,0.35)"}" stroke-width="1.4" stroke-dasharray="7 5" />`;
}

function cover(title, subtitle, paletteIdx, size = [1200, 700]) {
  const [W, H] = size;
  const p = PALETTES[paletteIdx % PALETTES.length];
  const cx = W * 0.62;
  const cy = H * 0.46;
  const scale = (H / 700) * 2.4;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.a}"/>
      <stop offset="1" stop-color="${p.b}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.62" cy="0.45" r="0.6">
      <stop offset="0" stop-color="rgba(255,255,255,0.14)"/>
      <stop offset="1" stop-color="rgba(255,255,255,0)"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  ${stitch(cx, cy, scale, H * 0.13)}
  ${stitch(cx, cy, scale, H * 0.87)}
  <path d="${kameezPath(cx, cy, scale)}" fill="rgba(255,255,255,0.07)" stroke="${p.accent}" stroke-width="2.2" stroke-dasharray="10 6" stroke-linejoin="round"/>
  <line x1="${cx}" y1="${cy - 88 * scale - 6}" x2="${cx}" y2="${cy + 96 * scale}" stroke="${p.accent}" stroke-width="1.6" stroke-dasharray="2 8" stroke-linecap="round" opacity="0.9"/>
  <circle cx="${cx + 36 * scale}" cy="${cy - 6 * scale}" r="${3.4 * scale / 2.4}" fill="${p.accent}"/>
  <circle cx="${cx + 36 * scale}" cy="${cy + 22 * scale}" r="${3.4 * scale / 2.4}" fill="${p.accent}"/>
  <text x="${W * 0.07}" y="${H * 0.24}" font-family="Georgia, serif" font-size="${Math.round(W * 0.052)}" fill="#F5EFE2" font-style="italic">${escapeXml(title)}</text>
  <text x="${W * 0.07}" y="${H * 0.24 + 34}" font-family="Arial, sans-serif" font-size="${Math.round(W * 0.018)}" letter-spacing="4" fill="rgba(245,239,226,0.72)" transform="">${escapeXml(subtitle.toUpperCase())}</text>
  <rect x="${W * 0.07}" y="${H * 0.24 + 52}" width="64" height="3" fill="${p.accent}"/>
  <text x="${W * 0.07}" y="${H * 0.9}" font-family="Arial, sans-serif" font-size="${Math.round(W * 0.014)}" letter-spacing="5" fill="rgba(245,239,226,0.55)">THREADWORKS · TAILORING, MEASURED PROPERLY</text>
</svg>`;
}

function portfolioShot(label, paletteIdx, n) {
  const W = 900, H = 640;
  const p = PALETTES[paletteIdx % PALETTES.length];
  const cx = W / 2, cy = H * 0.42;
  const scale = 1.7 + (n % 3) * 0.25;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.a}"/>
      <stop offset="1" stop-color="${p.b}"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <circle cx="${W * 0.5}" cy="${H * 0.42}" r="${H * 0.34}" fill="rgba(255,255,255,0.05)"/>
  <path d="${kameezPath(cx, cy, scale)}" fill="rgba(255,255,255,0.08)" stroke="${p.accent}" stroke-width="2" stroke-dasharray="${n % 2 ? "12 7" : "7 7"}" stroke-linejoin="round"/>
  ${stitch(cx, cy, scale, H * 0.12)}
  ${stitch(cx, cy, scale, H * 0.88)}
  <text x="${W / 2}" y="${H * 0.9}" text-anchor="middle" font-family="Arial, sans-serif" font-size="19" letter-spacing="6" fill="rgba(245,239,226,0.8)">${escapeXml(label.toUpperCase())}</text>
</svg>`;
}

function hero() {
  const W = 1440, H = 760;
  const p = PALETTES[0];
  const cx = W * 0.68, cy = H * 0.44;
  const scale = 2.9;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.a}"/>
      <stop offset="1" stop-color="#1E3049"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.68" cy="0.44" r="0.55">
      <stop offset="0" stop-color="rgba(169,133,46,0.22)"/>
      <stop offset="1" stop-color="rgba(169,133,46,0)"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  ${stitch(cx, cy, scale, H * 0.1)}
  ${stitch(cx, cy, scale, H * 0.9)}
  <path d="${kameezPath(cx, cy, scale)}" fill="rgba(255,255,255,0.06)" stroke="${p.accent}" stroke-width="2.6" stroke-dasharray="14 8" stroke-linejoin="round"/>
  <line x1="${cx}" y1="${cy - 90 * scale - 8}" x2="${cx}" y2="${cy + 96 * scale}" stroke="${p.accent}" stroke-width="2" stroke-dasharray="3 10" stroke-linecap="round" opacity="0.9"/>
  <circle cx="${cx + 44 * scale}" cy="${cy - 10 * scale}" r="4.4" fill="${p.accent}"/>
  <circle cx="${cx + 44 * scale}" cy="${cy + 30 * scale}" r="4.4" fill="${p.accent}"/>
  <circle cx="${cx + 44 * scale}" cy="${cy + 70 * scale}" r="4.4" fill="${p.accent}"/>
</svg>`;
}

function escapeXml(s) {
  return s.replace(/[<>&"']/g, (c) =>
    ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" }[c])
  );
}

// ---- write assets ----
writeFileSync(join(img, "hero.svg"), hero());

const tailors = [
  { slug: "zaman-tailoring-house", name: "Zaman Tailoring House", sub: "Peshawar · Bespoke menswear", p: 0 },
  { slug: "khyber-stitch-craft", name: "Khyber Stitch Craft", sub: "Peshawar · Kurta & trouser specialists", p: 1 },
  { slug: "mahar-fabrics-tailoring", name: "Mahar Fabrics & Tailoring", sub: "Peshawar · Bridal & party wear", p: 5 },
  { slug: "qissa-khwani-bespoke", name: "Qissa Khwani Bespoke", sub: "Peshawar · Sherwani & formal", p: 3 },
  { slug: "lahore-craft-atelier", name: "Lahore Craft Atelier", sub: "Lahore · Suits & shirts", p: 2 },
  { slug: "islamabad-bespoke-co", name: "Islamabad Bespoke Co.", sub: "Islamabad · Formal & coats", p: 4 },
  { slug: "karachi-classic-tailors", name: "Karachi Classic Tailors", sub: "Karachi · Everyday tailoring", p: 1 },
  { slug: "saddar-gentlemans-wear", name: "Saddar Gentleman's Wear", sub: "Peshawar · Awaiting review", p: 4 },
  { slug: "model-town-menswear", name: "Model Town Menswear", sub: "Lahore · Suspended", p: 5 },
];
const PORTFOLIO_LABELS = [
  "Winter shalwar kameez",
  "Wedding sherwani",
  "Formal two-piece suit",
  "Everyday kurta",
  "Party wear",
  "Bridal ensemble",
];

for (const t of tailors) {
  writeFileSync(join(img, "covers", `${t.slug}.svg`), cover(t.name, t.sub, t.p));
  for (let i = 0; i < 4; i++) {
    writeFileSync(
      join(img, "portfolio", `${t.slug}-${i + 1}.svg`),
      portfolioShot(PORTFOLIO_LABELS[i], (t.p + i) % PALETTES.length, i)
    );
  }
}

console.log(`Generated hero + ${tailors.length * 5} SVG assets in public/img`);
