import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { jsPDF } = require("jspdf");
const sharp = require("sharp");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const OUTPUT_PDF = path.join(ROOT, "docs", "ESPORT_SUMBAR_Proposal_Presentasi_2026.pdf");
const BRAND_DIR = path.join(ROOT, "apps", "web", "public", "brand");
const BACKDROP_DIR = path.join(ROOT, "apps", "web", "public", "images", "backdrops");
const MAP_GEOM_PATH = path.join(ROOT, "apps", "web", "src", "data", "sumbar-map-geometry.ts");

// =============================================================================
// CANVAS & PALETTE CONSTANTS (True 16:9 Widescreen)
// =============================================================================
const W = 297;
const H = 167.06;
const M = 16;
const CW = W - M * 2; // 265mm usable width

const C = {
  obsidian: [11, 12, 16],       // #0B0C10
  obsidianCard: [19, 22, 30],   // #13161E
  obsidianElev: [26, 31, 43],   // #1A1F2B
  obsidianLine: [42, 49, 66],   // #2A3142
  bone: [246, 244, 238],        // #F6F4EE
  white: [255, 255, 255],       // #FFFFFF
  boneLine: [218, 212, 198],    // #DAD4C6
  boneSoft: [236, 232, 222],    // #ECE8DE
  crimson: [225, 29, 72],       // #E11D48
  gold: [212, 175, 55],         // #D4AF37
  goldBright: [246, 215, 118],  // #F6D776
  slateDark: [30, 36, 48],      // #1E2430
  inkDark: [15, 18, 24],        // #0F1218
  inkMutedDark: [90, 98, 114],  // #5A6272
  inkLight: [248, 250, 252],    // #F8FAFC
  mist: [164, 174, 192],        // #A4AEC0
  emerald: [16, 185, 129],      // #10B981
  cyan: [56, 189, 248],         // #38BDF8
  purple: [192, 132, 252],      // #C084FC
};

// =============================================================================
// UTILITIES: ASSET PIPELINE & MAP GEOMETRY LOADER
// =============================================================================
function loadSumbarGeometry() {
  const raw = fs.readFileSync(MAP_GEOM_PATH, "utf8");
  const stripped = raw
    .replace(/export interface[\s\S]*?\n\}/g, "")
    .replace(/export const (\w+)(?::[^=]+)?\s*=/g, "const $1 =");
  const fn = new Function(
    `${stripped}\nreturn { NEIGHBOR_SUMATRA_BACKDROP, MENTAWAI_FRAME, SUMBAR_REGION_GEOMETRIES };`
  );
  return fn();
}

async function loadLogoPng(filename) {
  const fullPath = path.join(BRAND_DIR, filename);
  const buf = await sharp(fullPath).png().toBuffer();
  const meta = await sharp(fullPath).metadata();
  return {
    dataUri: `data:image/png;base64,${buf.toString("base64")}`,
    width: meta.width,
    height: meta.height,
    aspect: meta.width / meta.height,
  };
}

async function buildCompositedBackdrop(webpFilename, { opacity = 0.2, mode = "full" } = {}) {
  const fullPath = path.join(BACKDROP_DIR, webpFilename);
  const width = 1600;
  const height = 900;

  // Prepare dimmed texture layer
  const imgBuf = await sharp(fullPath)
    .resize(width, height, { fit: "cover" })
    .modulate({ brightness: 0.92, saturation: 0.95 })
    .ensureAlpha()
    .raw()
    .toBuffer();

  // Apply uniform opacity scaling to alpha channel cleanly
  for (let i = 3; i < imgBuf.length; i += 4) {
    imgBuf[i] = Math.round(imgBuf[i] * opacity);
  }

  const alphaLayer = await sharp(imgBuf, {
    raw: { width, height, channels: 4 },
  })
    .png()
    .toBuffer();

  // Multi-stop dark obsidian vignette scrim so typography always has WCAG AAA contrast
  let scrimSvg;
  if (mode === "cover") {
    scrimSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <linearGradient id="g1" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#0B0C10" stop-opacity="0.88"/>
          <stop offset="50%" stop-color="#0B0C10" stop-opacity="0.48"/>
          <stop offset="100%" stop-color="#0B0C10" stop-opacity="0.62"/>
        </linearGradient>
        <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0B0C10" stop-opacity="0.65"/>
          <stop offset="45%" stop-color="#0B0C10" stop-opacity="0.15"/>
          <stop offset="100%" stop-color="#0B0C10" stop-opacity="0.92"/>
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#g1)"/>
      <rect width="${width}" height="${height}" fill="url(#g2)"/>
    </svg>`;
  } else if (mode === "closing") {
    scrimSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <radialGradient id="rg" cx="50%" cy="32%" r="65%">
          <stop offset="0%" stop-color="#0B0C10" stop-opacity="0.22"/>
          <stop offset="68%" stop-color="#0B0C10" stop-opacity="0.72"/>
          <stop offset="100%" stop-color="#0B0C10" stop-opacity="0.95"/>
        </radialGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#rg)"/>
    </svg>`;
  } else {
    scrimSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <linearGradient id="gv" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0B0C10" stop-opacity="0.72"/>
          <stop offset="30%" stop-color="#0B0C10" stop-opacity="0.30"/>
          <stop offset="80%" stop-color="#0B0C10" stop-opacity="0.50"/>
          <stop offset="100%" stop-color="#0B0C10" stop-opacity="0.88"/>
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#gv)"/>
    </svg>`;
  }

  const outJpeg = await sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 11, g: 12, b: 16 },
    },
  })
    .composite([
      { input: alphaLayer, blend: "over" },
      { input: Buffer.from(scrimSvg), blend: "over" },
    ])
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();

  return `data:image/jpeg;base64,${outJpeg.toString("base64")}`;
}

async function svgToPng(svgString, targetWidthPx) {
  const buf = await sharp(Buffer.from(svgString), { density: 260 })
    .resize(targetWidthPx ? { width: targetWidthPx } : undefined)
    .png({ compressionLevel: 9 })
    .toBuffer();
  return `data:image/png;base64,${buf.toString("base64")}`;
}

// =============================================================================
// SHARED PDF CHROME HELPERS
// =============================================================================
function setFill(doc, rgb) {
  doc.setFillColor(rgb[0], rgb[1], rgb[2]);
}
function setDraw(doc, rgb) {
  doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
}
function setText(doc, rgb) {
  doc.setTextColor(rgb[0], rgb[1], rgb[2]);
}

function drawMarawaTopStrip(doc) {
  const h = 1.4;
  setFill(doc, [22, 24, 32]);
  doc.rect(0, 0, W * 0.34, h, "F");
  setFill(doc, C.gold);
  doc.rect(W * 0.34, 0, W * 0.32, h, "F");
  setFill(doc, C.crimson);
  doc.rect(W * 0.66, 0, W * 0.34, h, "F");
}

function drawSlideBase(doc, { theme, backdropDataUri = null }) {
  if (theme === "dark") {
    if (backdropDataUri) {
      doc.addImage(backdropDataUri, "JPEG", 0, 0, W, H, undefined, "FAST");
    } else {
      setFill(doc, C.obsidian);
      doc.rect(0, 0, W, H, "F");
    }
  } else {
    setFill(doc, C.bone);
    doc.rect(0, 0, W, H, "F");
    // Subtle architectural top-right geometric rule on bone canvas
    setDraw(doc, [232, 226, 214]);
    doc.setLineWidth(0.25);
    doc.line(W - 72, 0, W, 38);
    doc.line(W - 44, 0, W, 23);
  }
  drawMarawaTopStrip(doc);
}

function drawSlideHeader(doc, { theme, eyebrow, title, subtitle }) {
  const isDark = theme === "dark";

  // Eyebrow badge dot + label
  setFill(doc, C.crimson);
  doc.circle(M + 1.5, 12.2, 1.35, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  setText(doc, isDark ? C.goldBright : C.crimson);
  doc.text(eyebrow.toUpperCase(), M + 5, 13.2);

  // Main Headline
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20.5);
  setText(doc, isDark ? C.inkLight : C.inkDark);
  doc.text(title, M, 23.2);

  // Crisp 1-line subtitle
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.8);
  setText(doc, isDark ? C.mist : C.inkMutedDark);
  doc.text(subtitle, M, 29.8);

  // Subtle horizontal rule
  setDraw(doc, isDark ? C.obsidianLine : C.boneLine);
  doc.setLineWidth(0.28);
  doc.line(M, 34.2, W - M, 34.2);
}

function drawSlideFooter(doc, { theme, pageNum, totalPages = 11, logoMark }) {
  const isDark = theme === "dark";
  const lineY = 156.2;
  const textY = 161.6;

  setDraw(doc, isDark ? C.obsidianLine : C.boneLine);
  doc.setLineWidth(0.25);
  doc.line(M, lineY, W - M, lineY);

  // Brand mark + title
  const markH = 3.8;
  const markW = markH * logoMark.aspect;
  doc.addImage(logoMark.dataUri, "PNG", M, 158.3, markW, markH, undefined, "FAST");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  setText(doc, isDark ? C.inkLight : C.inkDark);
  doc.text("ESPORT SUMBAR", M + markW + 2.6, textY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  setText(doc, isDark ? C.mist : C.inkMutedDark);
  doc.text("Proposal Presentasi Eksekutif 2026", M + markW + 27.5, textY);

  // Marawa 3-color micro bar right of center
  const bx = W - M - 26;
  const by = 159.8;
  setFill(doc, isDark ? [55, 62, 80] : C.inkDark);
  doc.rect(bx, by, 3.6, 1.3, "F");
  setFill(doc, C.gold);
  doc.rect(bx + 4.1, by, 3.6, 1.3, "F");
  setFill(doc, C.crimson);
  doc.rect(bx + 8.2, by, 3.6, 1.3, "F");

  // Page counter
  const numStr = `${String(pageNum).padStart(2, "0")} / ${String(totalPages).padStart(2, "0")}`;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  setText(doc, isDark ? C.goldBright : C.inkDark);
  doc.text(numStr, W - M, textY, { align: "right" });
}

// =============================================================================
// HIGH-DPI BESPOKE SVG VISUAL GENERATORS (Rendered via sharp)
// =============================================================================

// Authentic Special Hologram Chassis specs (exact paths from EsportCard.tsx)
const SPECIAL_SPECS = [
  {
    rank: "#1",
    code: "BLACK CARD",
    sub: "Kasta Tertinggi",
    ovr: "99",
    role: "SOVEREIGN",
    outerPath:
      "M 15 9 L 106 9 L 119 3 L 181 3 L 194 9 L 285 9 L 296 20 L 296 196 L 292 204 L 292 216 L 296 224 L 296 400 L 285 416 L 15 416 L 4 400 L 4 224 L 8 216 L 8 204 L 4 196 L 4 20 Z",
    innerPath:
      "M 16 14 L 107 14 L 120 8 L 180 8 L 193 14 L 284 14 L 290 20 L 290 195 L 286.5 203 L 286.5 217 L 290 225 L 290 399 L 283 411 L 17 411 L 10 399 L 10 225 L 13.5 217 L 13.5 203 L 10 195 L 10 20 Z",
    rim: ["#FFF1B8", "#3F3F46", "#E11D48", "#F4D37E"],
    body: ["#111118", "#040407"],
    beam: ["#E11D48", "#F4D37E", "#38BDF8", "#A855F7"],
    accent: "#F4D37E",
    text: "#FEF08A",
  },
  {
    rank: "#2",
    code: "LEGENDS",
    sub: "Ikon Prestasi",
    ovr: "96",
    role: "MYTHIC",
    outerPath:
      "M 12 3 L 36 10 L 118 10 L 150 3 L 182 10 L 264 10 L 288 3 L 296 17 L 296 404 L 284 416 L 16 416 L 4 404 L 4 17 Z",
    innerPath:
      "M 15 9 L 36 14 L 119 14 L 150 8 L 181 14 L 264 14 L 285 9 L 290 19 L 290 403 L 283 410 L 17 410 L 10 403 L 10 19 Z",
    rim: ["#F5D06B", "#C084FC", "#7E22CE", "#FDE68A"],
    body: ["#1B0F30", "#080512"],
    beam: ["#C084FC", "#FDE68A", "#F472B6", "#A855F7"],
    accent: "#E9D5FF",
    text: "#F5D0FE",
  },
  {
    rank: "#3",
    code: "PRO",
    sub: "Atlet Profesional",
    ovr: "93",
    role: "AERO BLADE",
    outerPath:
      "M 20 4 L 284 4 L 296 16 L 296 398 L 280 416 L 16 416 L 4 404 L 4 22 Z",
    innerPath:
      "M 20 10 L 282 10 L 290 18 L 290 399 L 280 410 L 18 410 L 10 402 L 10 21 Z",
    rim: ["#38BDF8", "#FF2A6D", "#0EA5E9", "#FF4D79"],
    body: ["#0C1A30", "#050914"],
    beam: ["#38BDF8", "#FF2A6D", "#FACC15", "#0EA5E9"],
    accent: "#38BDF8",
    text: "#BAE6FD",
  },
  {
    rank: "#4",
    code: "OFFICIAL",
    sub: "Mitra &amp; Pengurus",
    ovr: "90",
    role: "CREDENTIAL",
    outerPath:
      "M 16 8 L 90 8 L 100 3 L 200 3 L 210 8 L 284 8 L 296 20 L 296 404 L 284 416 L 16 416 L 4 404 L 4 20 Z",
    innerPath:
      "M 17 13 L 92 13 L 102 8 L 198 8 L 208 13 L 283 13 L 290 20 L 290 403 L 283 410 L 17 410 L 10 403 L 10 20 Z",
    rim: ["#6EE7B7", "#E5B94E", "#0F766E", "#A7F3D0"],
    body: ["#0B1E1F", "#050D0E"],
    beam: ["#34D399", "#E5B94E", "#2DD4BF", "#6EE7B7"],
    accent: "#6EE7B7",
    text: "#A7F3D0",
  },
  {
    rank: "#5",
    code: "GOLD ESB",
    sub: "Apresiasi Khusus",
    ovr: "88",
    role: "24K BULLION",
    outerPath:
      "M 17 4 L 283 4 L 283 11 L 296 11 L 296 409 L 283 409 L 283 416 L 17 416 L 17 409 L 4 409 L 4 11 L 17 11 Z",
    innerPath:
      "M 20 9 L 280 9 L 280 15 L 290 15 L 290 405 L 280 405 L 280 411 L 20 411 L 20 405 L 10 405 L 10 15 L 20 15 Z",
    rim: ["#FFF7C2", "#F5C542", "#9A6708", "#FDE68A"],
    body: ["#271B08", "#0F0A02"],
    beam: ["#FFF7C2", "#F5C542", "#FB923C", "#FDE68A"],
    accent: "#FDE68A",
    text: "#FEF3C7",
  },
];

function renderMiniSpecialCardSvgFragment(spec, idPrefix, { showFullDetails = false } = {}) {
  const p = idPrefix;
  return `
    <defs>
      <linearGradient id="${p}_rim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${spec.rim[0]}"/>
        <stop offset="35%" stop-color="${spec.rim[1]}"/>
        <stop offset="68%" stop-color="${spec.rim[2]}"/>
        <stop offset="100%" stop-color="${spec.rim[3]}"/>
      </linearGradient>
      <linearGradient id="${p}_body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${spec.body[0]}"/>
        <stop offset="100%" stop-color="${spec.body[1]}"/>
      </linearGradient>
      <linearGradient id="${p}_holo" x1="0" y1="0" x2="1" y2="0.85">
        <stop offset="12%" stop-color="${spec.beam[0]}" stop-opacity="0"/>
        <stop offset="36%" stop-color="${spec.beam[0]}" stop-opacity="0.28"/>
        <stop offset="52%" stop-color="${spec.beam[1]}" stop-opacity="0.34"/>
        <stop offset="68%" stop-color="${spec.beam[2]}" stop-opacity="0.24"/>
        <stop offset="88%" stop-color="${spec.beam[3]}" stop-opacity="0"/>
      </linearGradient>
      <clipPath id="${p}_clip">
        <path d="${spec.innerPath}"/>
      </clipPath>
    </defs>

    <!-- Outer Metallic Rim -->
    <path d="${spec.outerPath}" fill="url(#${p}_rim)"/>
    <!-- Inner Obsidian Body -->
    <path d="${spec.innerPath}" fill="url(#${p}_body)"/>

    <g clip-path="url(#${p}_clip)">
      <!-- Holographic Sheen Beam -->
      <rect x="0" y="0" width="300" height="420" fill="url(#${p}_holo)"/>
      <!-- Subtle Songket Diagonal Lines -->
      <path d="M -20 90 L 320 20 M -20 140 L 320 70 M -20 330 L 320 260" stroke="${spec.accent}" stroke-opacity="0.14" stroke-width="1.5"/>
      <!-- Marawa Left Spine -->
      <rect x="14" y="24" width="5" height="90" fill="#181B24"/>
      <rect x="14" y="114" width="5" height="90" fill="#D4AF37"/>
      <rect x="14" y="204" width="5" height="90" fill="#E11D48"/>

      <!-- Stylized Athlete Crest Silhouette -->
      <circle cx="176" cy="148" r="44" fill="${spec.accent}" fill-opacity="0.14" stroke="${spec.accent}" stroke-opacity="0.36" stroke-width="1.5"/>
      <path d="M 116 258 C 116 212 142 192 176 192 C 210 192 236 212 236 258 Z" fill="${spec.accent}" fill-opacity="0.16"/>
      <path d="M 148 134 L 168 164 L 176 150 L 184 164 L 204 134 L 194 174 L 176 158 L 158 174 Z" fill="${spec.rim[0]}" fill-opacity="0.88"/>

      <!-- Left OVR Rail -->
      <text x="58" y="88" text-anchor="middle" font-family="Arial, sans-serif" font-size="50" font-weight="bold" fill="#FFFFFF">${spec.ovr}</text>
      <text x="58" y="110" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="${spec.accent}" letter-spacing="1.5">OVR</text>
      <rect x="30" y="122" width="56" height="22" rx="4" fill="${spec.accent}" fill-opacity="0.16" stroke="${spec.accent}" stroke-opacity="0.6" stroke-width="1.2"/>
      <text x="58" y="137" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">MLBB</text>

      <!-- Top Prestige Ribbon -->
      <rect x="86" y="22" width="128" height="22" rx="11" fill="#0B0C10" fill-opacity="0.82" stroke="${spec.accent}" stroke-opacity="0.72" stroke-width="1.2"/>
      <text x="150" y="37" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="${spec.text}" letter-spacing="1.4">${spec.code}</text>

      <!-- Lower Plate -->
      <rect x="18" y="262" width="264" height="138" rx="10" fill="#08090D" fill-opacity="0.88" stroke="${spec.accent}" stroke-opacity="0.32" stroke-width="1"/>
      <text x="150" y="294" text-anchor="middle" font-family="Arial, sans-serif" font-size="${showFullDetails ? 21 : 19}" font-weight="bold" fill="#FFFFFF">${spec.code}</text>
      <text x="150" y="314" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="${spec.accent}" letter-spacing="1.5">${spec.role} | SUMBAR</text>
      <line x1="36" y1="328" x2="264" y2="328" stroke="${spec.accent}" stroke-opacity="0.34" stroke-width="1.2"/>

      <!-- 4-Pillar Mini Readout -->
      <text x="55" y="352" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="#9CA3AF">MEC</text>
      <text x="55" y="372" text-anchor="middle" font-family="Arial, sans-serif" font-size="17" font-weight="bold" fill="#FFFFFF">94</text>
      <text x="118" y="352" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="#9CA3AF">PRF</text>
      <text x="118" y="372" text-anchor="middle" font-family="Arial, sans-serif" font-size="17" font-weight="bold" fill="#FFFFFF">92</text>
      <text x="182" y="352" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="#9CA3AF">MAC</text>
      <text x="182" y="372" text-anchor="middle" font-family="Arial, sans-serif" font-size="17" font-weight="bold" fill="#FFFFFF">91</text>
      <text x="245" y="352" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="#9CA3AF">MNT</text>
      <text x="245" y="372" text-anchor="middle" font-family="Arial, sans-serif" font-size="17" font-weight="bold" fill="#FFFFFF">90</text>
      <text x="150" y="392" text-anchor="middle" font-family="Arial, sans-serif" font-size="9.5" fill="${spec.accent}" fill-opacity="0.82" letter-spacing="1.2">ESB-SB-PL-0001</text>
    </g>

    <!-- Inner Hairline -->
    <path d="${spec.innerPath}" fill="none" stroke="${spec.accent}" stroke-opacity="0.55" stroke-width="1.4"/>
  `;
}

// Slide 1 Hero Showcase: Angled Dual Prestige Card Stack
async function buildCoverHeroSvg() {
  const black = SPECIAL_SPECS[0];
  const legends = SPECIAL_SPECS[1];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 720" width="640" height="720">
    <defs>
      <radialGradient id="aura" cx="52%" cy="48%" r="48%">
        <stop offset="0%" stop-color="#E11D48" stop-opacity="0.32"/>
        <stop offset="48%" stop-color="#D4AF37" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#0B0C10" stop-opacity="0"/>
      </radialGradient>
      <filter id="ds" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#000000" flood-opacity="0.72"/>
      </filter>
    </defs>
    <circle cx="330" cy="350" r="300" fill="url(#aura)"/>
    <!-- Subtle architectural orbit rings -->
    <circle cx="330" cy="355" r="245" fill="none" stroke="#D4AF37" stroke-opacity="0.18" stroke-width="1.2" stroke-dasharray="6 8"/>
    <circle cx="330" cy="355" r="285" fill="none" stroke="#E11D48" stroke-opacity="0.16" stroke-width="1"/>

    <!-- Rear Card: LEGENDS -->
    <g transform="translate(296, 120) rotate(10) scale(0.92)" filter="url(#ds)">
      ${renderMiniSpecialCardSvgFragment(legends, "cov_leg")}
    </g>

    <!-- Foreground Hero Card: BLACK CARD -->
    <g transform="translate(102, 118) rotate(-4) scale(1.06)" filter="url(#ds)">
      ${renderMiniSpecialCardSvgFragment(black, "cov_blk", { showFullDetails: true })}
    </g>

    <!-- Floating Verified Pill -->
    <g transform="translate(320, 588)">
      <rect x="0" y="0" width="236" height="50" rx="25" fill="#13161E" stroke="#D4AF37" stroke-opacity="0.7" stroke-width="1.5"/>
      <circle cx="28" cy="25" r="12" fill="#D4AF37" fill-opacity="0.22"/>
      <path d="M 22 25 L 26.5 29.5 L 34 20.5" fill="none" stroke="#F6D776" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="50" y="23" font-family="Arial, sans-serif" font-size="12.5" font-weight="bold" fill="#FFFFFF">KARTU MARAWA RESMI</text>
      <text x="50" y="38" font-family="Arial, sans-serif" font-size="10.5" fill="#D4AF37">Verifikasi Emas &amp; QR Publik</text>
    </g>
  </svg>`;
  return svgToPng(svg, 900);
}

// Slide 3: 8-Entity Connected Ecosystem Hub-and-Spoke Diagram
async function buildEcosystemHubSvg() {
  const leftNodes = [
    { name: "ATLET", tag: "OVR &amp; Profil Resmi", color: "#E11D48", icon: "M12 7a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm-7 14c0-3.5 3.1-5.5 7-5.5s7 2 7 5.5" },
    { name: "PELATIH", tag: "Strategi &amp; Lisensi", color: "#D4AF37", icon: "M4 6h16v10H4zM9 20h6M12 16v4" },
    { name: "TIM &amp; KLUB", tag: "Multi-Divisi Game", color: "#E11D48", icon: "M12 3l8 4v6c0 4.5-3.4 7.7-8 9-4.6-1.3-8-4.5-8-9V7l8-4z" },
    { name: "EVENT ORGANIZER", tag: "Turnamen &amp; Tier", color: "#D4AF37", icon: "M6 4h12v4a6 6 0 0 1-12 0V4zm2 14h8m-4-4v4" },
  ];
  const rightNodes = [
    { name: "KOMUNITAS", tag: "Basis Gamer Daerah", color: "#38BDF8", icon: "M9 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6 1a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5zM3 19c0-2.6 2.7-4.2 6-4.2s6 1.6 6 4.2m1.5-3.6c2.2.4 4.5 1.5 4.5 3.6" },
    { name: "VENUE / WARNET", tag: "Arena &amp; Booking PC", color: "#10B981", icon: "M3 5h18v11H3zM8 20h8M12 16v4" },
    { name: "UKM KAMPUS", tag: "Unit Mahasiswa", color: "#C084FC", icon: "M12 4L2 9l10 5 10-5-10-5zm-6 7v5c0 1.8 2.7 3 6 3s6-1.2 6-3v-5" },
    { name: "EKSKUL SEKOLAH", tag: "Pembinaan Pelajar", color: "#F59E0B", icon: "M4 19V7l8-3 8 3v12M9 19v-5h6v5" },
  ];

  const yPositions = [52, 162, 272, 382];
  const hubX = 660;
  const hubY = 238;

  let linesSvg = "";
  let nodesSvg = "";

  leftNodes.forEach((n, i) => {
    const y = yPositions[i];
    const cy = y + 36;
    linesSvg += `
      <path d="M 380 ${cy} C 470 ${cy}, 495 ${hubY}, ${hubX - 115} ${hubY}" fill="none" stroke="${n.color}" stroke-opacity="0.52" stroke-width="2.6"/>
      <circle cx="380" cy="${cy}" r="5" fill="${n.color}"/>
    `;
    nodesSvg += `
      <g transform="translate(24, ${y})">
        <rect width="356" height="72" rx="14" fill="#13161E" stroke="${n.color}" stroke-opacity="0.58" stroke-width="1.8"/>
        <rect x="0" y="0" width="7" height="72" rx="3" fill="${n.color}"/>
        <circle cx="44" cy="36" r="21" fill="${n.color}" fill-opacity="0.16"/>
        <g transform="translate(32, 24)" fill="none" stroke="${n.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="${n.icon}"/>
        </g>
        <text x="80" y="33" font-family="Arial, sans-serif" font-size="18.5" font-weight="bold" fill="#FFFFFF">${n.name}</text>
        <text x="80" y="54" font-family="Arial, sans-serif" font-size="13.5" fill="#A4AEC0">${n.tag}</text>
      </g>
    `;
  });

  rightNodes.forEach((n, i) => {
    const y = yPositions[i];
    const cy = y + 36;
    linesSvg += `
      <path d="M 940 ${cy} C 850 ${cy}, 825 ${hubY}, ${hubX + 115} ${hubY}" fill="none" stroke="${n.color}" stroke-opacity="0.52" stroke-width="2.6"/>
      <circle cx="940" cy="${cy}" r="5" fill="${n.color}"/>
    `;
    nodesSvg += `
      <g transform="translate(940, ${y})">
        <rect width="356" height="72" rx="14" fill="#13161E" stroke="${n.color}" stroke-opacity="0.58" stroke-width="1.8"/>
        <rect x="349" y="0" width="7" height="72" rx="3" fill="${n.color}"/>
        <circle cx="44" cy="36" r="21" fill="${n.color}" fill-opacity="0.16"/>
        <g transform="translate(32, 24)" fill="none" stroke="${n.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="${n.icon}"/>
        </g>
        <text x="80" y="33" font-family="Arial, sans-serif" font-size="18.5" font-weight="bold" fill="#FFFFFF">${n.name}</text>
        <text x="80" y="54" font-family="Arial, sans-serif" font-size="13.5" fill="#A4AEC0">${n.tag}</text>
      </g>
    `;
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1320 555" width="1320" height="555">
    <defs>
      <radialGradient id="hubGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#D4AF37" stop-opacity="0.34"/>
        <stop offset="55%" stop-color="#E11D48" stop-opacity="0.14"/>
        <stop offset="100%" stop-color="#0B0C10" stop-opacity="0"/>
      </radialGradient>
    </defs>

    ${linesSvg}

    <!-- Central Core Medallion -->
    <circle cx="${hubX}" cy="${hubY}" r="158" fill="url(#hubGlow)"/>
    <circle cx="${hubX}" cy="${hubY}" r="126" fill="none" stroke="#D4AF37" stroke-opacity="0.35" stroke-width="1.6" stroke-dasharray="6 7"/>
    <circle cx="${hubX}" cy="${hubY}" r="108" fill="#0F1218" stroke="#D4AF37" stroke-width="3.2"/>
    <circle cx="${hubX}" cy="${hubY}" r="96" fill="none" stroke="#E11D48" stroke-opacity="0.6" stroke-width="1.5"/>

    <!-- Bagonjong Mark inside Core -->
    <path d="M 622 204 L 646 232 L 660 216 L 674 232 L 698 204 L 684 242 L 660 225 L 636 242 Z" fill="#E11D48"/>
    <text x="${hubX}" y="272" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#FFFFFF">ESPORT SUMBAR</text>
    <text x="${hubX}" y="294" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#F6D776" letter-spacing="2">8-ENTITY CORE</text>

    ${nodesSvg}

    <!-- Strict Same-Game Governance Pill -->
    <g transform="translate(260, 488)">
      <rect width="800" height="52" rx="26" fill="#181218" stroke="#E11D48" stroke-opacity="0.82" stroke-width="1.8"/>
      <rect x="14" y="12" width="136" height="28" rx="14" fill="#E11D48"/>
      <text x="82" y="31" text-anchor="middle" font-family="Arial, sans-serif" font-size="12.5" font-weight="bold" fill="#FFFFFF">ATURAN KETAT</text>
      <text x="168" y="31.5" font-family="Arial, sans-serif" font-size="15.5" font-weight="bold" fill="#F8FAFC">Koneksi Roster Atlet &amp; Pelatih ke Tim Wajib 1 Game yang Sama</text>
    </g>
  </svg>`;
  return svgToPng(svg, 1500);
}

// Slide 4 Left: Marawa Monolith Front + Back QR Anatomy
async function buildMarawaFrontBackSvg() {
  // Generate crisp synthetic QR matrix pattern
  let qrCells = "";
  const pattern = [
    "1111101011111",
    "1000100110001",
    "1010101010101",
    "1000101110001",
    "1111101011111",
    "0000001100000",
    "1011011011010",
    "0100100100101",
    "1111101010110",
    "1000100101001",
    "1010101110101",
    "1000101001010",
    "1111100110111",
  ];
  pattern.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] === "1") {
        qrCells += `<rect x="${44 + c * 9.5}" y="${124 + r * 9.5}" width="8" height="8" rx="1.2" fill="#0B0C10"/>`;
      }
    }
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 465" width="540" height="465">
    <defs>
      <linearGradient id="goldRim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFF1AC"/>
        <stop offset="40%" stop-color="#E2B542"/>
        <stop offset="75%" stop-color="#8F6512"/>
        <stop offset="100%" stop-color="#F6D776"/>
      </linearGradient>
      <linearGradient id="goldBody" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1E180B"/>
        <stop offset="100%" stop-color="#0C0A05"/>
      </linearGradient>
      <filter id="cardSh" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="12" stdDeviation="10" flood-color="#000000" flood-opacity="0.65"/>
      </filter>
    </defs>

    <!-- Back Face Card (Right, slightly behind) -->
    <g transform="translate(274, 34) scale(0.84)" filter="url(#cardSh)">
      <rect x="4" y="4" width="292" height="412" rx="22" fill="url(#goldRim)"/>
      <rect x="10" y="10" width="280" height="400" rx="18" fill="#10131B"/>
      <text x="150" y="54" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#F6D776" letter-spacing="2">SISI BELAKANG · QR</text>
      <line x1="34" y1="70" x2="266" y2="70" stroke="#F6D776" stroke-opacity="0.3" stroke-width="1.2"/>

      <!-- Crisp QR Tile -->
      <rect x="30" y="110" width="152" height="152" rx="14" fill="#FFFFFF"/>
      ${qrCells}

      <!-- Side Credential Info -->
      <rect x="190" y="112" width="88" height="28" rx="6" fill="#D4AF37" fill-opacity="0.2" stroke="#D4AF37" stroke-width="1.2"/>
      <text x="234" y="130" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#F6D776">VERIFIED</text>
      <text x="190" y="166" font-family="Arial, sans-serif" font-size="10.5" fill="#9CA3AF">WILAYAH</text>
      <text x="190" y="183" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#FFFFFF">KOTA PADANG</text>
      <text x="190" y="214" font-family="Arial, sans-serif" font-size="10.5" fill="#9CA3AF">ENTITAS</text>
      <text x="190" y="231" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#FFFFFF">ATLET RESMI</text>

      <!-- Verification Stamp -->
      <rect x="28" y="294" width="244" height="82" rx="12" fill="#171C28" stroke="#F6D776" stroke-opacity="0.35" stroke-width="1.2"/>
      <text x="150" y="324" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#F6D776">PINDAI QR UNTUK VALIDASI</text>
      <text x="150" y="346" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#A4AEC0">esport-sumbar-v2.vercel.app</text>
      <text x="150" y="365" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="#6EE7B7">ID: ESB-SB-PL-0419</text>
    </g>

    <!-- Front Face Card: Marawa Monolith Gold Elite -->
    <g transform="translate(14, 16) scale(0.96)" filter="url(#cardSh)">
      <rect x="4" y="4" width="292" height="412" rx="22" fill="url(#goldRim)"/>
      <rect x="10" y="10" width="280" height="400" rx="18" fill="url(#goldBody)"/>
      <!-- Marawa Spine -->
      <rect x="16" y="26" width="5.5" height="90" fill="#1D202A"/>
      <rect x="16" y="116" width="5.5" height="90" fill="#D4AF37"/>
      <rect x="16" y="206" width="5.5" height="90" fill="#E11D48"/>

      <!-- Header Tag -->
      <rect x="86" y="22" width="128" height="22" rx="11" fill="#D4AF37" fill-opacity="0.18" stroke="#F6D776" stroke-width="1.2"/>
      <text x="150" y="37" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#FFF1AC" letter-spacing="1.4">MARAWA ELITE</text>

      <!-- OVR + Game Rail -->
      <text x="58" y="92" text-anchor="middle" font-family="Arial, sans-serif" font-size="52" font-weight="bold" fill="#FFF9E0">92</text>
      <text x="58" y="112" text-anchor="middle" font-family="Arial, sans-serif" font-size="12.5" font-weight="bold" fill="#F6D776">OVR</text>
      <rect x="30" y="124" width="56" height="22" rx="5" fill="#E11D48" fill-opacity="0.25" stroke="#E11D48" stroke-width="1.2"/>
      <text x="58" y="139" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">MLBB</text>
      <text x="58" y="164" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" font-weight="bold" fill="#D8BC74">EXP LANE</text>

      <!-- Portrait Frame -->
      <circle cx="182" cy="144" r="48" fill="#F6D776" fill-opacity="0.14" stroke="#F6D776" stroke-opacity="0.45" stroke-width="1.6"/>
      <path d="M 122 252 C 122 208 148 188 182 188 C 216 188 242 208 242 252 Z" fill="#F6D776" fill-opacity="0.18"/>
      <path d="M 154 132 L 174 162 L 182 148 L 190 162 L 210 132 L 200 172 L 182 156 L 164 172 Z" fill="#F6D776"/>

      <!-- Lower Identity Block -->
      <rect x="20" y="256" width="260" height="142" rx="12" fill="#0B0905" fill-opacity="0.92" stroke="#F6D776" stroke-opacity="0.38" stroke-width="1.2"/>
      <text x="150" y="288" text-anchor="middle" font-family="Arial, sans-serif" font-size="21" font-weight="bold" fill="#FFFFFF">RANGGA MINANG</text>
      <text x="150" y="308" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#F6D776">KOTA PADANG · ATLET</text>
      <line x1="36" y1="322" x2="264" y2="322" stroke="#F6D776" stroke-opacity="0.34" stroke-width="1.2"/>
      <text x="56" y="346" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="#C5A85E">MEC</text>
      <text x="56" y="366" text-anchor="middle" font-family="Arial, sans-serif" font-size="17" font-weight="bold" fill="#FFFFFF">94</text>
      <text x="118" y="346" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="#C5A85E">PRF</text>
      <text x="118" y="366" text-anchor="middle" font-family="Arial, sans-serif" font-size="17" font-weight="bold" fill="#FFFFFF">91</text>
      <text x="182" y="346" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="#C5A85E">MAC</text>
      <text x="182" y="366" text-anchor="middle" font-family="Arial, sans-serif" font-size="17" font-weight="bold" fill="#FFFFFF">89</text>
      <text x="244" y="346" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="#C5A85E">MNT</text>
      <text x="244" y="366" text-anchor="middle" font-family="Arial, sans-serif" font-size="17" font-weight="bold" fill="#FFFFFF">90</text>
      <text x="150" y="388" text-anchor="middle" font-family="Arial, sans-serif" font-size="9.5" fill="#D4AF37" letter-spacing="1.2">ESB-SB-PL-0419</text>
    </g>
  </svg>`;
  return svgToPng(svg, 950);
}

// Slide 4 Right: 5 Admin-Granted Hologram Prestige Cards Row
async function buildFiveSpecialCardsSvg() {
  const cardW = 198;
  const gap = 16;
  const totalW = 5 * cardW + 4 * gap + 24;
  const totalH = 380;

  let cardsMarkup = "";
  SPECIAL_SPECS.forEach((spec, idx) => {
    const x = 12 + idx * (cardW + gap);
    const scale = cardW / 300;
    cardsMarkup += `
      <g transform="translate(${x}, 40)">
        <!-- Kasta Rank Pill Above -->
        <rect x="44" y="-34" width="110" height="24" rx="12" fill="#13161E" stroke="${spec.accent}" stroke-opacity="0.72" stroke-width="1.3"/>
        <text x="99" y="-17.5" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="${spec.text}">KASTA ${spec.rank}</text>
        <!-- Real Chassis Card -->
        <g transform="scale(${scale})">
          ${renderMiniSpecialCardSvgFragment(spec, `sp_${idx}`)}
        </g>
        <!-- Caption Below -->
        <text x="99" y="302" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" font-weight="bold" fill="#FFFFFF">${spec.code}</text>
        <text x="99" y="322" text-anchor="middle" font-family="Arial, sans-serif" font-size="12.5" fill="${spec.accent}">${spec.sub}</text>
      </g>
    `;
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" width="${totalW}" height="${totalH}">
    ${cardsMarkup}
  </svg>`;
  return svgToPng(svg, 1500);
}

// Slide 5: Multi-Division Club Org-Tree Diagram (on Warm Paper Bone)
async function buildMultiDivisionTreeSvg() {
  const divisions = [
    { game: "MLBB", color: "#E11D48", ovr: "89", roster: "6 Atlet MLBB", id: "ESB-SB-TM-101" },
    { game: "VALORANT", color: "#2563EB", ovr: "84", roster: "5 Atlet VAL", id: "ESB-SB-TM-102" },
    { game: "PUBG MOBILE", color: "#D97706", ovr: "81", roster: "5 Atlet PUBGM", id: "ESB-SB-TM-103" },
    { game: "TOTAL FOOTBALL", color: "#059669", ovr: "78", roster: "4 Atlet TF", id: "ESB-SB-TM-104" },
  ];

  const colW = 290;
  const gap = 28;
  const startX = 28;
  const topBoxX = 370;

  let branches = "";
  let cards = "";

  divisions.forEach((d, i) => {
    const x = startX + i * (colW + gap);
    const cx = x + colW / 2;
    branches += `
      <path d="M 650 112 L 650 144 L ${cx} 144 L ${cx} 178" fill="none" stroke="#1E2430" stroke-opacity="0.45" stroke-width="2.6"/>
      <circle cx="${cx}" cy="178" r="5.5" fill="${d.color}"/>
    `;
    cards += `
      <g transform="translate(${x}, 186)">
        <rect width="${colW}" height="248" rx="16" fill="#FFFFFF" stroke="#DAD4C6" stroke-width="1.8"/>
        <rect x="0" y="0" width="${colW}" height="10" rx="5" fill="${d.color}"/>
        <!-- Game Pill -->
        <rect x="18" y="26" width="178" height="28" rx="14" fill="${d.color}" fill-opacity="0.12" stroke="${d.color}" stroke-opacity="0.55" stroke-width="1.2"/>
        <text x="107" y="44.2" text-anchor="middle" font-family="Arial, sans-serif" font-size="${d.game.length > 12 ? 11 : 12.5}" font-weight="bold" fill="${d.color}">DIVISI ${d.game}</text>
        <!-- Independent OVR Badge -->
        <rect x="208" y="22" width="64" height="44" rx="10" fill="#0F1218"/>
        <text x="240" y="42" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="#F6D776">${d.ovr}</text>
        <text x="240" y="58" text-anchor="middle" font-family="Arial, sans-serif" font-size="9.5" font-weight="bold" fill="#A4AEC0">OVR</text>

        <!-- Division Name -->
        <text x="20" y="90" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#0F1218">Minang Apex ${d.game === "TOTAL FOOTBALL" ? "TF" : d.game}</text>
        <text x="20" y="110" font-family="Arial, sans-serif" font-size="12" fill="#5A6272">Kartu Marawa Terpisah · ${d.id}</text>
        <line x1="20" y1="126" x2="${colW - 20}" y2="126" stroke="#EAE5DA" stroke-width="1.5"/>

        <!-- Roster Row -->
        <rect x="20" y="142" width="${colW - 40}" height="38" rx="9" fill="#F6F4EE"/>
        <circle cx="40" cy="161" r="7" fill="${d.color}"/>
        <text x="58" y="166" font-family="Arial, sans-serif" font-size="13.5" font-weight="bold" fill="#1E2430">${d.roster}</text>

        <!-- Rating Row -->
        <rect x="20" y="190" width="${colW - 40}" height="38" rx="9" fill="#0F1218"/>
        <text x="36" y="214" font-family="Arial, sans-serif" font-size="12.5" font-weight="bold" fill="#F6D776">Rating &amp; Match Independen</text>
      </g>
    `;
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1300 520" width="1300" height="520">
    <!-- Top Club Owner Node -->
    <g transform="translate(${topBoxX}, 8)">
      <rect width="560" height="104" rx="18" fill="#0F1218" stroke="#D4AF37" stroke-width="2.4"/>
      <rect x="20" y="20" width="166" height="24" rx="12" fill="#D4AF37" fill-opacity="0.2" stroke="#D4AF37" stroke-width="1"/>
      <text x="103" y="36" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#F6D776">1 PEMILIK KLUB</text>
      <rect x="378" y="20" width="162" height="24" rx="12" fill="#E11D48"/>
      <text x="459" y="36" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#FFFFFF">+ DIVISI TANPA BATAS</text>
      <text x="20" y="72" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="#FFFFFF">MINANG APEX ESPORTS</text>
      <text x="20" y="92" font-family="Arial, sans-serif" font-size="13" fill="#A4AEC0">Satu identitas klub · Co-Manager bersama · Akses 1-klik pindah divisi</text>
    </g>

    ${branches}
    ${cards}

    <!-- Bottom Governance Strip -->
    <g transform="translate(28, 456)">
      <rect width="1244" height="54" rx="14" fill="#13161E"/>
      <circle cx="34" cy="27" r="7" fill="#E11D48"/>
      <text x="52" y="32" font-family="Arial, sans-serif" font-size="14.5" font-weight="bold" fill="#FFFFFF">Kartu Marawa &amp; ID Unik per Divisi</text>
      <circle cx="436" cy="27" r="7" fill="#D4AF37"/>
      <text x="454" y="32" font-family="Arial, sans-serif" font-size="14.5" font-weight="bold" fill="#FFFFFF">Rating OVR Tidak Pernah Tercampur</text>
      <circle cx="852" cy="27" r="7" fill="#10B981"/>
      <text x="870" y="32" font-family="Arial, sans-serif" font-size="14.5" font-weight="bold" fill="#FFFFFF">Koneksi Roster Wajib 1 Game Sama</text>
    </g>
  </svg>`;
  return svgToPng(svg, 1500);
}

// Slide 6: REAL 19-Region West Sumatra Choropleth SVG Map (direct from sumbar-map-geometry.ts)
async function buildRealSumbarMapSvg() {
  const { NEIGHBOR_SUMATRA_BACKDROP, MENTAWAI_FRAME, SUMBAR_REGION_GEOMETRIES } = loadSumbarGeometry();

  // Choropleth visual tiers (for rich visual cartography representing regional hub density)
  const tierFill = {
    PDG: "#E11D48", // Capital hotspot
    BKT: "#D4AF37",
    PYK: "#BE123C",
    AGM: "#7F1D3A",
    PDP: "#6B1D34",
    TND: "#5B2135",
    LPK: "#4A1F33",
    KSL: "#4B2236",
    PSS: "#3A1F32",
    PSB: "#362033",
    DHM: "#3A2237",
    PAS: "#2D1E31",
    SJJ: "#2E2133",
    SLS: "#281D2E",
    MTW: "#881337",
    PPJ: "#E11D48",
    PRM: "#D4AF37",
    SLK: "#D4AF37",
    SWL: "#C89B2B",
  };

  const neighborsSvg = NEIGHBOR_SUMATRA_BACKDROP.map((n) => {
    const lx = n.id === "sumut" ? 286 : n.labelX;
    const ly = n.id === "sumut" ? 36 : n.labelY;
    return `
    <path d="${n.path}" fill="#141822" stroke="#242B3C" stroke-width="1.2"/>
    <text x="${lx}" y="${ly}" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#3B455E" letter-spacing="2.5">${n.label}</text>
  `;
  }).join("");

  const regionsSvg = SUMBAR_REGION_GEOMETRIES.map((r) => {
    const fill = tierFill[r.code] || "#2A2135";
    const stroke = r.isCapital ? "#FFF1AC" : r.type === "kota" ? "#F6D776" : "#8F9BB3";
    const strokeW = r.isCapital ? 2.6 : r.type === "kota" ? 1.8 : 1.1;
    const isCity = r.type === "kota";
    const labelX = r.isCapital ? r.labelX + 8 : r.labelX;
    const labelY = r.isCapital ? r.labelY + 13 : r.labelY;
    return `
      <path d="${r.path}" fill="${fill}" fill-opacity="${isCity ? 0.96 : 0.85}" stroke="${stroke}" stroke-width="${strokeW}" stroke-linejoin="round"/>
      ${
        r.isCapital
          ? `<circle cx="${r.markerX}" cy="${r.markerY}" r="11" fill="#F6D776" fill-opacity="0.28"/>
             <circle cx="${r.markerX}" cy="${r.markerY}" r="4.5" fill="#FFFFFF" stroke="#E11D48" stroke-width="2"/>`
          : isCity && r.markerX
          ? `<circle cx="${r.markerX}" cy="${r.markerY}" r="3.4" fill="#FFF1AC"/>`
          : ""
      }
      <text x="${labelX}" y="${labelY}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${isCity ? 12.5 : 11}" font-weight="bold" fill="${isCity ? "#FFFFFF" : "#E2E8F0"}">${r.shortLabel}</text>
    `;
  }).join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 640" width="760" height="640">
    <defs>
      <linearGradient id="oceanBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0A0E16"/>
        <stop offset="100%" stop-color="#0E131D"/>
      </linearGradient>
    </defs>

    <!-- Ocean Canvas -->
    <rect x="0" y="0" width="760" height="640" rx="22" fill="url(#oceanBg)" stroke="#2A3142" stroke-width="2"/>

    <!-- Subtle Coordinate Grid -->
    <g stroke="#1C2333" stroke-width="1">
      <line x1="0" y1="160" x2="760" y2="160"/>
      <line x1="0" y1="320" x2="760" y2="320"/>
      <line x1="0" y1="480" x2="760" y2="480"/>
      <line x1="190" y1="0" x2="190" y2="640"/>
      <line x1="380" y1="0" x2="380" y2="640"/>
      <line x1="570" y1="0" x2="570" y2="640"/>
    </g>

    <!-- Neighboring Sumatra Provinces -->
    ${neighborsSvg}

    <!-- Samudera Hindia Watermark -->
    <text x="148" y="218" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#2A354D" letter-spacing="3">SAMUDERA HINDIA</text>

    <!-- Mentawai Archipelago Frame -->
    <rect x="${MENTAWAI_FRAME.x}" y="${MENTAWAI_FRAME.y}" width="${MENTAWAI_FRAME.width}" height="${MENTAWAI_FRAME.height}" rx="16" fill="#0E1524" fill-opacity="0.88" stroke="#D4AF37" stroke-opacity="0.45" stroke-width="1.6" stroke-dasharray="6 4"/>
    <text x="${MENTAWAI_FRAME.titleX}" y="${MENTAWAI_FRAME.titleY}" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#F6D776" letter-spacing="1.4">KEP. MENTAWAI (MTW)</text>
    <path d="${MENTAWAI_FRAME.corridorPath}" fill="none" stroke="#F6D776" stroke-opacity="0.65" stroke-width="1.8" stroke-dasharray="5 5"/>

    <!-- All 19 West Sumatra Regions -->
    ${regionsSvg}

    <!-- Compact Top-Left Cartographic Legend -->
    <g transform="translate(18, 18)">
      <rect width="218" height="82" rx="12" fill="#0B0C10" fill-opacity="0.90" stroke="#2A3142" stroke-width="1.4"/>
      <text x="14" y="23" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#F6D776" letter-spacing="1">PETA SUMBAR · 19 WILAYAH</text>
      <circle cx="22" cy="43" r="5" fill="#E11D48" stroke="#FFF1AC" stroke-width="1.5"/>
      <text x="34" y="47" font-family="Arial, sans-serif" font-size="11.5" fill="#F8FAFC">7 Kota (Hub Kompetisi)</text>
      <rect x="17" y="58" width="10" height="10" rx="2" fill="#6B1D34" stroke="#8F9BB3" stroke-width="1"/>
      <text x="34" y="67" font-family="Arial, sans-serif" font-size="11.5" fill="#A4AEC0">12 Kabupaten &amp; Mentawai</text>
    </g>
  </svg>`;
  return svgToPng(svg, 1280);
}

// Slide 7 Left: ESBR V2 4-Pillar Donut Chart & Weight Bars
async function buildEsbrDonutSvg() {
  // Circumference for r=110 => 2 * pi * 110 = 691.15
  const R = 110;
  const C_LEN = 2 * Math.PI * R;
  const segs = [
    { label: "Mechanic (MEC)", pct: 40, color: "#E11D48" },
    { label: "Performance (PRF)", pct: 30, color: "#D4AF37" },
    { label: "Macro (MAC)", pct: 20, color: "#1E293B" },
    { label: "Mentality (MNT)", pct: 10, color: "#10B981" },
  ];

  let offset = 0;
  const arcs = segs
    .map((s) => {
      const len = (s.pct / 100) * C_LEN - 6;
      const dashOffset = -offset;
      offset += (s.pct / 100) * C_LEN;
      return `<circle cx="170" cy="170" r="${R}" fill="none" stroke="${s.color}" stroke-width="38" stroke-dasharray="${len.toFixed(1)} ${(C_LEN - len).toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}" transform="rotate(-90 170 170)"/>`;
    })
    .join("");

  let bars = "";
  segs.forEach((s, i) => {
    const y = 344 + i * 44;
    const barMax = 240;
    const barW = (s.pct / 40) * barMax;
    bars += `
      <g transform="translate(24, ${y})">
        <circle cx="8" cy="12" r="6" fill="${s.color}"/>
        <text x="24" y="17" font-family="Arial, sans-serif" font-size="15.5" font-weight="bold" fill="#0F1218">${s.label}</text>
        <text x="516" y="17" text-anchor="end" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="${s.color}">${s.pct}%</text>
        <rect x="24" y="25" width="492" height="8" rx="4" fill="#E5DFD2"/>
        <rect x="24" y="25" width="${Math.round((s.pct / 100) * 492)}" height="8" rx="4" fill="${s.color}"/>
      </g>
    `;
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 530" width="560" height="530">
    <rect x="0" y="0" width="560" height="530" rx="22" fill="#FFFFFF" stroke="#DAD4C6" stroke-width="2"/>
    <g transform="translate(110, 6)">
      ${arcs}
      <circle cx="170" cy="170" r="82" fill="#0F1218"/>
      <text x="170" y="158" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#F6D776" letter-spacing="1.8">ESBR V2</text>
      <text x="170" y="196" text-anchor="middle" font-family="Arial, sans-serif" font-size="40" font-weight="bold" fill="#FFFFFF">OVR</text>
      <text x="170" y="218" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" fill="#A4AEC0">Skala 0 - 99</text>
    </g>
    ${bars}
  </svg>`;
  return svgToPng(svg, 980);
}

// Slide 8: 3 Mini UI Wireframes (Tournament EO, Venue PC Booking, Social Newsroom)
async function buildFeatureWireframeSvg(kind) {
  if (kind === "eo") {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 240" width="420" height="240">
      <rect width="420" height="240" rx="16" fill="#0E1118" stroke="#E11D48" stroke-opacity="0.48" stroke-width="1.8"/>
      <rect x="18" y="18" width="136" height="24" rx="12" fill="#E11D48" fill-opacity="0.22" stroke="#E11D48" stroke-width="1.2"/>
      <text x="86" y="34" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#FDA4AF">EO TERVERIFIKASI</text>
      <rect x="296" y="18" width="106" height="24" rx="12" fill="#D4AF37" fill-opacity="0.2" stroke="#D4AF37" stroke-width="1.2"/>
      <text x="349" y="34" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#F6D776">TIER PROVINSI</text>

      <!-- Bracket Matchups -->
      <rect x="22" y="64" width="114" height="32" rx="7" fill="#181D29" stroke="#2D364A" stroke-width="1.2"/>
      <text x="34" y="84" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#FFFFFF">Minang Apex</text>
      <text x="126" y="84" text-anchor="end" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#F6D776">2</text>

      <rect x="22" y="106" width="114" height="32" rx="7" fill="#181D29" stroke="#2D364A" stroke-width="1.2"/>
      <text x="34" y="126" font-family="Arial, sans-serif" font-size="11.5" fill="#9CA3AF">Padang Vex</text>
      <text x="126" y="126" text-anchor="end" font-family="Arial, sans-serif" font-size="12" fill="#9CA3AF">0</text>

      <rect x="22" y="156" width="114" height="32" rx="7" fill="#181D29" stroke="#2D364A" stroke-width="1.2"/>
      <text x="34" y="176" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#FFFFFF">BKT Legends</text>
      <text x="126" y="176" text-anchor="end" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#F6D776">2</text>

      <rect x="22" y="196" width="114" height="32" rx="7" fill="#181D29" stroke="#2D364A" stroke-width="1.2"/>
      <text x="34" y="216" font-family="Arial, sans-serif" font-size="11.5" fill="#9CA3AF">Solok Pride</text>
      <text x="126" y="216" text-anchor="end" font-family="Arial, sans-serif" font-size="12" fill="#9CA3AF">1</text>

      <!-- Connectors -->
      <path d="M 136 80 L 160 80 L 160 122 L 136 122 M 160 101 L 194 101" fill="none" stroke="#E11D48" stroke-width="2"/>
      <path d="M 136 172 L 160 172 L 160 212 L 136 212 M 160 192 L 194 192" fill="none" stroke="#E11D48" stroke-width="2"/>
      <path d="M 194 101 L 194 192 M 194 146 L 236 146" fill="none" stroke="#D4AF37" stroke-width="2.4"/>

      <!-- Final Winner Card -->
      <rect x="236" y="106" width="164" height="82" rx="12" fill="#191318" stroke="#D4AF37" stroke-width="1.8"/>
      <text x="318" y="132" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#F6D776">GRAND FINAL</text>
      <text x="318" y="154" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" font-weight="bold" fill="#FFFFFF">SUMBAR CUP</text>
      <text x="318" y="174" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#6EE7B7">Sinkron ESBR V2</text>
    </svg>`;
    return svgToPng(svg, 760);
  }
  if (kind === "venue") {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 240" width="420" height="240">
      <rect width="420" height="240" rx="16" fill="#0E1118" stroke="#D4AF37" stroke-opacity="0.48" stroke-width="1.8"/>
      <text x="20" y="34" font-family="Arial, sans-serif" font-size="12.5" font-weight="bold" fill="#F6D776">ZONA ARENA &amp; WARNET</text>
      <rect x="284" y="16" width="116" height="24" rx="12" fill="#10B981" fill-opacity="0.2" stroke="#10B981" stroke-width="1.2"/>
      <text x="342" y="32" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#6EE7B7">ANTI-BENTROK</text>

      <!-- PC Seat Grid -->
      ${[0, 1, 2, 3, 4].map((c) => {
        const x = 22 + c * 76;
        const booked = c === 1 || c === 3;
        return `<g transform="translate(${x}, 54)">
          <rect width="66" height="52" rx="9" fill="${booked ? "#2A1520" : "#142220"}" stroke="${booked ? "#E11D48" : "#10B981"}" stroke-width="1.5"/>
          <text x="33" y="24" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#FFFFFF">VIP 0${c + 1}</text>
          <text x="33" y="41" text-anchor="middle" font-family="Arial, sans-serif" font-size="9.5" fill="${booked ? "#FDA4AF" : "#6EE7B7"}">${booked ? "TERISI" : "TERSEDIA"}</text>
        </g>`;
      }).join("")}

      <!-- Timeline Slot Bar -->
      <rect x="22" y="126" width="376" height="94" rx="12" fill="#151923" stroke="#2A3142" stroke-width="1.2"/>
      <text x="38" y="150" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF">Jadwal Ruang Bootcamp (5 PC · 144Hz)</text>
      <rect x="38" y="166" width="104" height="32" rx="7" fill="#E11D48" fill-opacity="0.3" stroke="#E11D48" stroke-width="1.2"/>
      <text x="90" y="186" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#FDA4AF">14:00 - 17:00</text>
      <rect x="154" y="166" width="114" height="32" rx="7" fill="#10B981" fill-opacity="0.25" stroke="#10B981" stroke-width="1.2"/>
      <text x="211" y="186" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#6EE7B7">17:00 - 20:00</text>
      <rect x="280" y="166" width="102" height="32" rx="7" fill="#D4AF37" fill-opacity="0.22" stroke="#D4AF37" stroke-width="1.2"/>
      <text x="331" y="186" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#F6D776">20:00 - 23:00</text>
    </svg>`;
    return svgToPng(svg, 760);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 240" width="420" height="240">
    <rect width="420" height="240" rx="16" fill="#0E1118" stroke="#38BDF8" stroke-opacity="0.48" stroke-width="1.8"/>
    <text x="20" y="34" font-family="Arial, sans-serif" font-size="12.5" font-weight="bold" fill="#7DD3FC">SOCIAL NEWSROOM</text>
    <rect x="286" y="16" width="114" height="24" rx="12" fill="#38BDF8" fill-opacity="0.18" stroke="#38BDF8" stroke-width="1.2"/>
    <text x="343" y="32" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#BAE6FD">EMBED INSTAN</text>

    <!-- YouTube Player Mockup -->
    <rect x="20" y="54" width="232" height="166" rx="12" fill="#171C28" stroke="#2D364A" stroke-width="1.4"/>
    <rect x="32" y="66" width="208" height="106" rx="8" fill="#0B0C10"/>
    <circle cx="136" cy="119" r="24" fill="#E11D48"/>
    <polygon points="129,108 149,119 129,130" fill="#FFFFFF"/>
    <text x="34" y="192" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#FFFFFF">Highlight Final Sumbar</text>
    <text x="34" y="209" font-family="Arial, sans-serif" font-size="10" fill="#9CA3AF">YouTube Video &amp; Shorts</text>

    <!-- Instagram Reel Mockup -->
    <rect x="266" y="54" width="134" height="166" rx="12" fill="#1E1424" stroke="#E11D48" stroke-opacity="0.55" stroke-width="1.4"/>
    <rect x="278" y="66" width="110" height="106" rx="8" fill="#120C18"/>
    <rect x="315" y="102" width="36" height="36" rx="10" fill="none" stroke="#F472B6" stroke-width="2.5"/>
    <circle cx="333" cy="120" r="8" fill="none" stroke="#F472B6" stroke-width="2.5"/>
    <text x="333" y="192" text-anchor="middle" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#FFFFFF">IG Post &amp; Reel</text>
    <text x="333" y="209" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" fill="#F472B6">Zero-Bloat Feed</text>
  </svg>`;
  return svgToPng(svg, 760);
}

// Slide 9 Left: Website Sponsor & Ad Placement Wireframe Map
async function buildAdPlacementWireframeSvg() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 530" width="540" height="530">
    <!-- Browser Window Frame -->
    <rect x="4" y="4" width="532" height="522" rx="18" fill="#FFFFFF" stroke="#CFC7B6" stroke-width="2"/>
    <rect x="4" y="4" width="532" height="38" rx="18" fill="#13161E"/>
    <rect x="4" y="24" width="532" height="18" fill="#13161E"/>
    <circle cx="28" cy="23" r="5.5" fill="#E11D48"/>
    <circle cx="46" cy="23" r="5.5" fill="#D4AF37"/>
    <circle cx="64" cy="23" r="5.5" fill="#10B981"/>
    <rect x="130" y="13" width="280" height="20" rx="10" fill="#1E2430"/>
    <text x="270" y="27" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" fill="#A4AEC0">esport-sumbar-v2.vercel.app</text>

    <!-- 1. SPONSOR UTAMA: Borderless Full-Color Strip -->
    <rect x="18" y="54" width="504" height="68" rx="10" fill="#0B0C10" stroke="#D4AF37" stroke-width="2.2"/>
    <text x="34" y="76" font-family="Arial, sans-serif" font-size="11.5" font-weight="bold" fill="#F6D776" letter-spacing="1.2">1. SPONSOR UTAMA (STRIP LOGO TANPA BORDER)</text>
    <text x="115" y="106" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" font-weight="bold" fill="#FFFFFF">BRAND A</text>
    <text x="270" y="106" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" font-weight="bold" fill="#F6D776">BRAND B</text>
    <text x="425" y="106" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" font-weight="bold" fill="#38BDF8">BRAND C</text>

    <!-- 2. PREMIUM SLOT: Hero / Top Banner -->
    <rect x="18" y="136" width="504" height="96" rx="10" fill="#FFF1F2" stroke="#E11D48" stroke-width="2.2"/>
    <rect x="34" y="150" width="132" height="24" rx="12" fill="#E11D48"/>
    <text x="100" y="166" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">2. PAKET PREMIUM</text>
    <text x="34" y="198" font-family="Arial, sans-serif" font-size="17" font-weight="bold" fill="#0F1218">Banner Utama Hero &amp; Puncak Beranda</text>
    <text x="34" y="218" font-family="Arial, sans-serif" font-size="12" fill="#64748B">Tayangan pertama di atas lipatan layar (Desktop &amp; Mobile)</text>

    <!-- Mock Content Grid + Sidebar -->
    <rect x="18" y="248" width="332" height="72" rx="10" fill="#F6F4EE" stroke="#E2DCD0" stroke-width="1.5"/>
    <text x="34" y="280" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#5A6272">Konten Direktori / Klasemen / Peta</text>
    <rect x="34" y="294" width="210" height="10" rx="5" fill="#DDD7C8"/>

    <!-- 3. STANDARD SLOT: Mid-Feed -->
    <rect x="18" y="334" width="332" height="84" rx="10" fill="#EFF6FF" stroke="#1E293B" stroke-width="2"/>
    <rect x="34" y="348" width="136" height="22" rx="11" fill="#1E293B"/>
    <text x="102" y="363" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" font-weight="bold" fill="#FFFFFF">3. PAKET STANDARD</text>
    <text x="34" y="392" font-family="Arial, sans-serif" font-size="14.5" font-weight="bold" fill="#0F1218">Banner Tengah Alur Konten</text>
    <text x="34" y="408" font-family="Arial, sans-serif" font-size="11.5" fill="#475569">Tampil alami di antara daftar turnamen &amp; berita</text>

    <!-- 4. BASIC SLOT: Sidebar -->
    <rect x="364" y="248" width="158" height="170" rx="10" fill="#F8FAFC" stroke="#64748B" stroke-width="2" stroke-dasharray="5 3"/>
    <rect x="380" y="264" width="114" height="22" rx="11" fill="#64748B"/>
    <text x="437" y="279" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" font-weight="bold" fill="#FFFFFF">4. PAKET BASIC</text>
    <text x="380" y="314" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#0F1218">Slot Sidebar</text>
    <text x="380" y="334" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#0F1218">&amp; Katalog</text>
    <text x="380" y="364" font-family="Arial, sans-serif" font-size="11" fill="#64748B">Halaman profil,</text>
    <text x="380" y="380" font-family="Arial, sans-serif" font-size="11" fill="#64748B">artikel &amp; komunitas</text>

    <!-- Footer Note Inside Browser -->
    <rect x="18" y="434" width="504" height="74" rx="10" fill="#0F1218"/>
    <text x="36" y="464" font-family="Arial, sans-serif" font-size="13.5" font-weight="bold" fill="#F6D776">ZERO POP-UP · ZERO IKLAN MENGGANGGU</text>
    <text x="36" y="488" font-family="Arial, sans-serif" font-size="12" fill="#A4AEC0">Semua penempatan terukur otomatis via dasbor Ad Insights harian.</text>
  </svg>`;
  return svgToPng(svg, 960);
}

// Slide 10 Left: 4-Layer Security Defense Shield Diagram
async function buildSecurityShieldSvg() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 520" width="460" height="520">
    <defs>
      <radialGradient id="shGlow" cx="50%" cy="46%" r="50%">
        <stop offset="0%" stop-color="#D4AF37" stop-opacity="0.30"/>
        <stop offset="60%" stop-color="#E11D48" stop-opacity="0.12"/>
        <stop offset="100%" stop-color="#0B0C10" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="shStroke" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F6D776"/>
        <stop offset="50%" stop-color="#E11D48"/>
        <stop offset="100%" stop-color="#38BDF8"/>
      </linearGradient>
    </defs>

    <circle cx="230" cy="235" r="205" fill="url(#shGlow)"/>
    <circle cx="230" cy="235" r="186" fill="none" stroke="#2A3142" stroke-width="1.6" stroke-dasharray="6 7"/>
    <circle cx="230" cy="235" r="146" fill="none" stroke="#D4AF37" stroke-opacity="0.32" stroke-width="1.4"/>

    <!-- Sculpted Shield -->
    <path d="M 230 86 L 346 132 L 346 244 C 346 318 296 368 230 396 C 164 368 114 318 114 244 L 114 132 Z" fill="#121620" stroke="url(#shStroke)" stroke-width="4.5"/>
    <path d="M 230 108 L 326 146 L 326 240 C 326 302 284 344 230 368 C 176 344 134 302 134 240 L 134 146 Z" fill="#0B0C10" stroke="#D4AF37" stroke-opacity="0.45" stroke-width="1.5"/>

    <!-- Lock & Checkmark Core -->
    <circle cx="230" cy="222" r="46" fill="#D4AF37" fill-opacity="0.14" stroke="#F6D776" stroke-width="2"/>
    <path d="M 208 222 L 224 238 L 254 204" fill="none" stroke="#6EE7B7" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="230" y="302" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#FFFFFF" letter-spacing="1.6">DEFENSE IN DEPTH</text>
    <text x="230" y="324" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#F6D776">SIAP AUDIT &amp; UU PDP</text>

    <!-- 4 Perimeter Tag Pills -->
    <g transform="translate(22, 424)">
      <rect width="196" height="36" rx="18" fill="#13161E" stroke="#D4AF37" stroke-opacity="0.65" stroke-width="1.5"/>
      <text x="98" y="23" text-anchor="middle" font-family="Arial, sans-serif" font-size="12.5" font-weight="bold" fill="#F6D776">RLS DATABASE KETAT</text>
    </g>
    <g transform="translate(242, 424)">
      <rect width="196" height="36" rx="18" fill="#13161E" stroke="#10B981" stroke-opacity="0.65" stroke-width="1.5"/>
      <text x="98" y="23" text-anchor="middle" font-family="Arial, sans-serif" font-size="12.5" font-weight="bold" fill="#6EE7B7">PRIVASI UU PDP</text>
    </g>
    <g transform="translate(22, 470)">
      <rect width="196" height="36" rx="18" fill="#13161E" stroke="#E11D48" stroke-opacity="0.65" stroke-width="1.5"/>
      <text x="98" y="23" text-anchor="middle" font-family="Arial, sans-serif" font-size="12.5" font-weight="bold" fill="#FDA4AF">VALIDASI MAGIC-BYTE</text>
    </g>
    <g transform="translate(242, 470)">
      <rect width="196" height="36" rx="18" fill="#13161E" stroke="#38BDF8" stroke-opacity="0.65" stroke-width="1.5"/>
      <text x="98" y="23" text-anchor="middle" font-family="Arial, sans-serif" font-size="12.5" font-weight="bold" fill="#BAE6FD">EXPORT EXCEL &amp; PDF</text>
    </g>
  </svg>`;
  return svgToPng(svg, 820);
}

// Slide 11 Contact Icons (crisp vector PNGs)
async function buildContactIconSvg(type, color) {
  let pathMarkup = "";
  if (type === "instagram") {
    pathMarkup = `
      <rect x="19" y="19" width="26" height="26" rx="7" fill="none" stroke="${color}" stroke-width="3"/>
      <circle cx="32" cy="32" r="6.2" fill="none" stroke="${color}" stroke-width="3"/>
      <circle cx="39.5" cy="24.5" r="1.8" fill="${color}"/>
    `;
  } else if (type === "whatsapp") {
    pathMarkup = `
      <path d="M 32 17 A 14.5 14.5 0 1 1 20.5 40.6 L 17 47 L 23.8 43.8 A 14.5 14.5 0 0 1 32 17 Z" fill="none" stroke="${color}" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M 26.5 26.5 C 26.5 32.5 31.5 37.5 37.5 37.5" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>
    `;
  } else if (type === "email") {
    pathMarkup = `
      <rect x="17" y="21" width="30" height="22" rx="4" fill="none" stroke="${color}" stroke-width="2.8"/>
      <path d="M 19 23 L 32 34 L 45 23" fill="none" stroke="${color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    `;
  } else {
    pathMarkup = `
      <circle cx="32" cy="32" r="14" fill="none" stroke="${color}" stroke-width="2.8"/>
      <ellipse cx="32" cy="32" rx="6.5" ry="14" fill="none" stroke="${color}" stroke-width="2.4"/>
      <line x1="18" y1="32" x2="46" y2="32" stroke="${color}" stroke-width="2.4"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
    <circle cx="32" cy="32" r="30" fill="${color}" fill-opacity="0.16" stroke="${color}" stroke-opacity="0.6" stroke-width="2"/>
    ${pathMarkup}
  </svg>`;
  return svgToPng(svg, 140);
}

// =============================================================================
// MAIN DECK BUILDER
// =============================================================================
async function generateDeck() {
  console.log("Loading authentic brand assets & compositing obsidian backdrops...");

  const [
    logoLockupWhite,
    logoMarkPink,
    bgArenaCover,
    bgArenaSubtle,
    bgTopoSubtle,
    bgMediaSubtle,
    bgArenaClosing,
    heroCoverPng,
    ecosystemHubPng,
    marawaFrontBackPng,
    fiveSpecialPng,
    multiDivisionPng,
    sumbarMapPng,
    esbrDonutPng,
    wireframeEoPng,
    wireframeVenuePng,
    wireframeMediaPng,
    adPlacementPng,
    securityShieldPng,
    iconIg,
    iconWa,
    iconMail,
    iconWeb,
  ] = await Promise.all([
    loadLogoPng("logo-lockup-white.png"),
    loadLogoPng("logo-mark-pink.png"),
    buildCompositedBackdrop("arena-backdrop.webp", { opacity: 0.34, mode: "cover" }),
    buildCompositedBackdrop("arena-backdrop.webp", { opacity: 0.2, mode: "full" }),
    buildCompositedBackdrop("topo-backdrop.webp", { opacity: 0.25, mode: "full" }),
    buildCompositedBackdrop("media-backdrop.webp", { opacity: 0.24, mode: "full" }),
    buildCompositedBackdrop("arena-backdrop.webp", { opacity: 0.34, mode: "closing" }),
    buildCoverHeroSvg(),
    buildEcosystemHubSvg(),
    buildMarawaFrontBackSvg(),
    buildFiveSpecialCardsSvg(),
    buildMultiDivisionTreeSvg(),
    buildRealSumbarMapSvg(),
    buildEsbrDonutSvg(),
    buildFeatureWireframeSvg("eo"),
    buildFeatureWireframeSvg("venue"),
    buildFeatureWireframeSvg("media"),
    buildAdPlacementWireframeSvg(),
    buildSecurityShieldSvg(),
    buildContactIconSvg("instagram", "#E11D48"),
    buildContactIconSvg("whatsapp", "#10B981"),
    buildContactIconSvg("email", "#D4AF37"),
    buildContactIconSvg("web", "#38BDF8"),
  ]);

  console.log("Assembling 11-slide 16:9 executive PDF deck...");

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: [W, H],
    compress: true,
  });

  doc.setProperties({
    title: "ESPORT SUMBAR - Proposal Presentasi Eksekutif 2026",
    subject: "Infrastruktur Digital, Identitas Resmi & Rating Esport Sumatera Barat",
    author: "ESPORT SUMBAR",
    creator: "ESPORT SUMBAR Pitch Deck Architect",
  });

  // ===========================================================================
  // SLIDE 1: COVER (Obsidian + Arena Backdrop)
  // ===========================================================================
  drawSlideBase(doc, { theme: "dark", backdropDataUri: bgArenaCover });

  // Official White Lockup Logo
  const logoH = 17.5;
  const logoW = logoH * logoLockupWhite.aspect;
  doc.addImage(logoLockupWhite.dataUri, "PNG", M, 18, logoW, logoH, undefined, "FAST");

  // Year & Edition Pill
  setFill(doc, [28, 22, 16]);
  setDraw(doc, C.gold);
  doc.setLineWidth(0.35);
  doc.roundedRect(M, 46, 56, 7.2, 3.6, 3.6, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  setText(doc, C.goldBright);
  doc.text("PROPOSAL EKSEKUTIF  |  2026", M + 28, 50.8, { align: "center" });

  // Bold Display Headline
  doc.setFont("helvetica", "bold");
  doc.setFontSize(34);
  setText(doc, C.inkLight);
  doc.text("ESPORT SUMBAR", M, 70);

  // Crimson Marawa Accent Underline
  setFill(doc, C.crimson);
  doc.rect(M, 74.5, 36, 1.6, "F");
  setFill(doc, C.gold);
  doc.rect(M + 38, 74.5, 16, 1.6, "F");

  // Crisp 2-line Subtitle
  doc.setFont("helvetica", "normal");
  doc.setFontSize(13.2);
  setText(doc, [216, 222, 233]);
  doc.text("Infrastruktur Digital, Identitas Resmi", M, 87);
  doc.text("& Rating Esport Sumatera Barat", M, 94.5);

  // 3 Crisp KPI Pills
  const kpis = [
    { val: "8 Entitas", lbl: "Ekosistem Terhubung", accent: C.crimson },
    { val: "19 Kab/Kota", lbl: "Cakupan Sumbar", accent: C.gold },
    { val: "ESBR V2", lbl: "Rating Analitik", accent: C.cyan },
  ];
  kpis.forEach((k, i) => {
    const kx = M + i * 50.5;
    const ky = 109;
    setFill(doc, [17, 20, 28]);
    setDraw(doc, C.obsidianLine);
    doc.setLineWidth(0.3);
    doc.roundedRect(kx, ky, 46.5, 22, 3, 3, "FD");
    setFill(doc, k.accent);
    doc.rect(kx, ky + 3, 1.4, 16, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12.5);
    setText(doc, C.inkLight);
    doc.text(k.val, kx + 5.2, ky + 10.2);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.6);
    setText(doc, C.mist);
    doc.text(k.lbl, kx + 5.2, ky + 16.8);
  });

  // Right Hero Card Fan Showcase
  doc.addImage(heroCoverPng, "PNG", 174, 10, 114, 128.25, undefined, "FAST");

  // Cover Footer
  drawSlideFooter(doc, { theme: "dark", pageNum: 1, logoMark: logoMarkPink });

  // ===========================================================================
  // SLIDE 2: TANTANGAN & VISI (Warm Paper Bone)
  // ===========================================================================
  doc.addPage([W, H], "landscape");
  drawSlideBase(doc, { theme: "light" });
  drawSlideHeader(doc, {
    theme: "light",
    eyebrow: "01  TANTANGAN & VISI",
    title: "Menyatukan Ekosistem Esport Ranah Minang",
    subtitle: "Transformasi dari komunitas terpisah menuju fondasi digital resmi yang terverifikasi.",
  });

  // Left Panel: SEBELUM
  const pY = 43;
  const pH = 103;
  const pW = 119;
  setFill(doc, C.white);
  setDraw(doc, C.boneLine);
  doc.setLineWidth(0.4);
  doc.roundedRect(M, pY, pW, pH, 4, 4, "FD");
  setFill(doc, [148, 163, 184]);
  doc.roundedRect(M + 6, pY + 0.4, pW - 12, 1.8, 0.9, 0.9, "F");

  setFill(doc, C.boneSoft);
  doc.roundedRect(M + 8, pY + 9, 44, 6.8, 3.4, 3.4, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  setText(doc, C.slateDark);
  doc.text("SEBELUMNYA", M + 30, pY + 13.5, { align: "center" });

  const beforeItems = [
    { t: "Komunitas Terpecah", d: "Atlet, tim, dan EO berjalan sendiri tanpa pusat data." },
    { t: "Roster Tanpa Verifikasi", d: "Identitas ganda dan perpindahan pemain sulit dilacak." },
    { t: "Turnamen Tidak Tercatat", d: "Prestasi daerah hilang tanpa standar rating objektif." },
  ];
  beforeItems.forEach((it, idx) => {
    const iy = pY + 26 + idx * 25.5;
    setFill(doc, [241, 245, 249]);
    doc.circle(M + 14, iy + 5.5, 5.2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    setText(doc, [100, 116, 139]);
    doc.text(`0${idx + 1}`, M + 14, iy + 7, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    setText(doc, C.inkDark);
    doc.text(it.t, M + 23.5, iy + 3.8);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    setText(doc, C.inkMutedDark);
    doc.text(it.d, M + 23.5, iy + 10.2, { maxWidth: 86 });
  });

  // Center Directional Bridge Emblem
  const cxBridge = W / 2;
  const cyBridge = pY + pH / 2;
  setFill(doc, C.crimson);
  doc.circle(cxBridge, cyBridge, 9.2, "F");
  setDraw(doc, C.white);
  doc.setLineWidth(1.1);
  doc.line(cxBridge - 3.6, cyBridge, cxBridge + 3.4, cyBridge);
  doc.line(cxBridge + 0.6, cyBridge - 2.8, cxBridge + 3.8, cyBridge);
  doc.line(cxBridge + 0.6, cyBridge + 2.8, cxBridge + 3.8, cyBridge);

  // Right Panel: VISI ESPORT SUMBAR (Obsidian Contrast)
  const rX = W - M - pW;
  setFill(doc, C.obsidianCard);
  setDraw(doc, C.gold);
  doc.setLineWidth(0.45);
  doc.roundedRect(rX, pY, pW, pH, 4, 4, "FD");
  setFill(doc, C.gold);
  doc.roundedRect(rX + 6, pY + 0.4, pW - 12, 1.8, 0.9, 0.9, "F");

  setFill(doc, [38, 30, 16]);
  setDraw(doc, C.gold);
  doc.setLineWidth(0.25);
  doc.roundedRect(rX + 8, pY + 9, 54, 6.8, 3.4, 3.4, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  setText(doc, C.goldBright);
  doc.text("SOLUSI ESPORT SUMBAR", rX + 35, pY + 13.5, { align: "center" });

  const afterItems = [
    { t: "Satu Fondasi Digital", d: "8 entitas terintegrasi resmi di 19 wilayah Sumbar.", col: C.crimson },
    { t: "Kartu Marawa & QR", d: "Identitas terverifikasi emas dengan rekam jejak permanen.", col: C.gold },
    { t: "Rating Analitik ESBR V2", d: "Penilaian atlet, divisi tim, dan pelatih berbasis performa.", col: C.emerald },
  ];
  afterItems.forEach((it, idx) => {
    const iy = pY + 26 + idx * 25.5;
    setFill(doc, [28, 33, 46]);
    setDraw(doc, it.col);
    doc.setLineWidth(0.45);
    doc.circle(rX + 14, iy + 5.5, 5.2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    setText(doc, C.inkLight);
    doc.text(`0${idx + 1}`, rX + 14, iy + 7, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    setText(doc, C.inkLight);
    doc.text(it.t, rX + 23.5, iy + 3.8);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    setText(doc, C.mist);
    doc.text(it.d, rX + 23.5, iy + 10.2, { maxWidth: 86 });
  });

  drawSlideFooter(doc, { theme: "light", pageNum: 2, logoMark: logoMarkPink });

  // ===========================================================================
  // SLIDE 3: EKOSISTEM 8 ENTITAS (Obsidian + Topo Backdrop)
  // ===========================================================================
  doc.addPage([W, H], "landscape");
  drawSlideBase(doc, { theme: "dark", backdropDataUri: bgTopoSubtle });
  drawSlideHeader(doc, {
    theme: "dark",
    eyebrow: "02  EKOSISTEM 8 ENTITAS",
    title: "8 Entitas Terhubung dalam Satu Jaringan",
    subtitle: "Seluruh pelaku esport Sumatera Barat terintegrasi resmi dengan validasi koneksi ketat.",
  });

  // High-DPI 8-Node Hub Diagram (aspect 1320/555 = 2.378)
  const hubW = CW;
  const hubH = hubW / (1320 / 555); // 111.4mm
  doc.addImage(ecosystemHubPng, "PNG", M, 39, hubW, hubH, undefined, "FAST");

  drawSlideFooter(doc, { theme: "dark", pageNum: 3, logoMark: logoMarkPink });

  // ===========================================================================
  // SLIDE 4: KARTU KOLEKTOR MARAWA & 5 KARTU KHUSUS (Obsidian + Arena Backdrop)
  // ===========================================================================
  doc.addPage([W, H], "landscape");
  drawSlideBase(doc, { theme: "dark", backdropDataUri: bgArenaSubtle });
  drawSlideHeader(doc, {
    theme: "dark",
    eyebrow: "03  KARTU KOLEKTOR & PRESTISE",
    title: "Kartu Marawa 5:7 & 5 Kasta Hologram Khusus",
    subtitle: "Identitas kolektor fisik-digital untuk semua entitas plus 5 kartu prestise eksklusif Admin.",
  });

  // Left Stage: Marawa Front + Back QR Showcase
  setFill(doc, [17, 20, 28]);
  setDraw(doc, C.obsidianLine);
  doc.setLineWidth(0.35);
  doc.roundedRect(M, 39.5, 98, 111, 4, 4, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  setText(doc, C.goldBright);
  doc.text("KARTU STANDAR MARAWA (DEPAN & QR)", M + 49, 46.2, { align: "center" });

  // aspect 540/465 = 1.161
  doc.addImage(marawaFrontBackPng, "PNG", M + 4, 49, 90, 77.5, undefined, "FAST");

  // 4 Standard Rarity Pills
  const rarities = [
    { n: "Bronze", c: [229, 170, 128] },
    { n: "Silver", c: [203, 213, 225] },
    { n: "24K Gold", c: [246, 215, 118] },
    { n: "Legend", c: [225, 29, 72] },
  ];
  rarities.forEach((r, idx) => {
    const rx = M + 4.5 + idx * 22.8;
    setFill(doc, [25, 29, 40]);
    setDraw(doc, r.c);
    doc.setLineWidth(0.3);
    doc.roundedRect(rx, 134, 20.6, 8, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.6);
    setText(doc, r.c);
    doc.text(r.n, rx + 10.3, 139.2, { align: "center" });
  });

  // Right Stage: 5 Admin Hologram Prestige Cards
  const spX = M + 103;
  const spW = CW - 103; // 162mm
  setFill(doc, [15, 18, 26]);
  setDraw(doc, C.gold);
  doc.setLineWidth(0.35);
  doc.roundedRect(spX, 39.5, spW, 111, 4, 4, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  setText(doc, C.goldBright);
  doc.text("5 KASTA KARTU HOLOGRAM EKSKLUSIF (KASTA #1 HINGGA #5)", spX + spW / 2, 46.5, { align: "center" });

  // 5 cards row (aspect 1078/380 = 2.837)
  const rowW = spW - 8;
  const rowH = rowW / (1078 / 380); // 54.3mm
  doc.addImage(fiveSpecialPng, "PNG", spX + 4, 57, rowW, rowH, undefined, "FAST");

  // Governance Strip inside Right Panel
  setFill(doc, [26, 20, 24]);
  setDraw(doc, C.crimson);
  doc.setLineWidth(0.3);
  doc.roundedRect(spX + 8, 126, spW - 16, 17, 3, 3, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.6);
  setText(doc, C.inkLight);
  doc.text("Otoritas Eksklusif & Anti-Manipulasi", spX + 14, 133.2);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  setText(doc, C.mist);
  doc.text("Dianugerahkan langsung oleh Admin Platform dan tampil seragam di seluruh direktori.", spX + 14, 139.5);

  drawSlideFooter(doc, { theme: "dark", pageNum: 4, logoMark: logoMarkPink });

  // ===========================================================================
  // SLIDE 5: KLUB MULTI-DIVISI & KONEKSI SATU GAME (Warm Paper Bone)
  // ===========================================================================
  doc.addPage([W, H], "landscape");
  drawSlideBase(doc, { theme: "light" });
  drawSlideHeader(doc, {
    theme: "light",
    eyebrow: "04  ARSITEKTUR KLUB MULTI-DIVISI",
    title: "Satu Klub, Divisi Game Tanpa Batas",
    subtitle: "Setiap divisi game memiliki Kartu Marawa, roster pemain, dan rating OVR independen.",
  });

  // High-DPI Org Tree Diagram (aspect 1300/520 = 2.5)
  const treeW = CW;
  const treeH = treeW / 2.5; // 106mm
  doc.addImage(multiDivisionPng, "PNG", M, 41, treeW, treeH, undefined, "FAST");

  drawSlideFooter(doc, { theme: "light", pageNum: 5, logoMark: logoMarkPink });

  // ===========================================================================
  // SLIDE 6: PETA GEOSPASIAL 19 WILAYAH SUMBAR (Obsidian + Topo Backdrop)
  // ===========================================================================
  doc.addPage([W, H], "landscape");
  drawSlideBase(doc, { theme: "dark", backdropDataUri: bgTopoSubtle });
  drawSlideHeader(doc, {
    theme: "dark",
    eyebrow: "05  PETA GEOSPASIAL SUMATERA BARAT",
    title: "Jangkauan Penuh 19 Kabupaten & Kota",
    subtitle: "Pemetaan interaktif seluruh daratan Sumatera Barat hingga Kepulauan Mentawai.",
  });

  // Left: Real 19-Region Choropleth Map (aspect 760/640 = 1.1875)
  const mapH = 111;
  const mapW = mapH * (760 / 640); // 131.8mm
  doc.addImage(sumbarMapPng, "PNG", M, 39.5, mapW, mapH, undefined, "FAST");

  // Right: Telemetry Breakdown Panel
  const rMapX = M + mapW + 8;
  const rMapW = CW - mapW - 8; // 125.2mm
  setFill(doc, C.obsidianCard);
  setDraw(doc, C.obsidianLine);
  doc.setLineWidth(0.35);
  doc.roundedRect(rMapX, 39.5, rMapW, 111, 4, 4, "FD");

  // Dual Big KPI Boxes (7 Kota + 12 Kabupaten)
  const statW = (rMapW - 18) / 2;
  setFill(doc, [32, 17, 24]);
  setDraw(doc, C.crimson);
  doc.setLineWidth(0.35);
  doc.roundedRect(rMapX + 6, 46, statW, 25, 3, 3, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  setText(doc, C.inkLight);
  doc.text("7", rMapX + 13, 60.5);
  doc.setFontSize(9);
  setText(doc, [253, 164, 175]);
  doc.text("KOTA", rMapX + 24, 57);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  setText(doc, C.mist);
  doc.text("Hub Kompetisi", rMapX + 24, 63);

  setFill(doc, [30, 25, 16]);
  setDraw(doc, C.gold);
  doc.setLineWidth(0.35);
  doc.roundedRect(rMapX + 12 + statW, 46, statW, 25, 3, 3, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  setText(doc, C.inkLight);
  doc.text("12", rMapX + 18 + statW, 60.5);
  doc.setFontSize(9);
  setText(doc, C.goldBright);
  doc.text("KABUPATEN", rMapX + 33 + statW, 57);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.6);
  setText(doc, C.mist);
  doc.text("Termasuk Mentawai", rMapX + 33 + statW, 63);

  // Key Hubs Grid
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.2);
  setText(doc, C.goldBright);
  doc.text("CAKUPAN WILAYAH AKTIF", rMapX + 7, 81);

  const regionPills = [
    ["PDG", "Kota Padang (Ibu Kota)", true],
    ["BKT", "Kota Bukittinggi", true],
    ["PYK", "Kota Payakumbuh", true],
    ["MTW", "Kab. Kep. Mentawai", false],
    ["PPJ", "Kota Padang Panjang", true],
    ["PRM", "Kota Pariaman", true],
    ["SLK", "Kota Solok", true],
    ["SWL", "Kota Sawahlunto", true],
  ];
  regionPills.forEach(([code, name, isCity], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const px = rMapX + 6 + col * (statW + 6);
    const py = 85.5 + row * 10.6;
    setFill(doc, [24, 29, 40]);
    setDraw(doc, C.obsidianLine);
    doc.setLineWidth(0.25);
    doc.roundedRect(px, py, statW, 8.6, 2, 2, "FD");

    setFill(doc, isCity ? C.crimson : C.gold);
    doc.roundedRect(px + 2, py + 1.6, 11, 5.4, 1.3, 1.3, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.6);
    setText(doc, isCity ? C.white : C.inkDark);
    doc.text(code, px + 7.5, py + 5.4, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.6);
    setText(doc, C.inkLight);
    doc.text(name, px + 15.2, py + 5.5);
  });

  // Bottom Note inside Panel
  setFill(doc, [22, 26, 36]);
  setDraw(doc, C.gold);
  doc.setLineWidth(0.25);
  doc.roundedRect(rMapX + 6, 131.5, rMapW - 12, 13.5, 2.5, 2.5, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  setText(doc, C.goldBright);
  doc.text("+11 Kabupaten Daratan Lainnya Terhubung Penuh", rMapX + 11, 137.2);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  setText(doc, C.mist);
  doc.text("Filter direktori atlet, klub, venue, dan jadwal turnamen per daerah.", rMapX + 11, 142.3);

  drawSlideFooter(doc, { theme: "dark", pageNum: 6, logoMark: logoMarkPink });

  // ===========================================================================
  // SLIDE 7: SISTEM RATING ANALITIK ESBR V2 (Warm Paper Bone)
  // ===========================================================================
  doc.addPage([W, H], "landscape");
  drawSlideBase(doc, { theme: "light" });
  drawSlideHeader(doc, {
    theme: "light",
    eyebrow: "06  SISTEM RATING ESBR V2",
    title: "Penilaian Objektif 4 Pilar & Anti-Manipulasi",
    subtitle: "Rumus seimbang untuk mengukur performa atlet, divisi tim, dan pelatih secara adil.",
  });

  // Left: High-DPI 4-Pillar Donut & Weight Card (aspect 560/530 = 1.0566)
  const dH = 110;
  const dW = dH * (560 / 530); // 116.2mm
  doc.addImage(esbrDonutPng, "PNG", M, 40, dW, dH, undefined, "FAST");

  // Right: Connected Pipeline + 2 Mathematical Guarantees
  const rtX = M + dW + 9;
  const rtW = CW - dW - 9; // 139.8mm

  // Top White Card: Connected Rating Flow
  setFill(doc, C.white);
  setDraw(doc, C.boneLine);
  doc.setLineWidth(0.4);
  doc.roundedRect(rtX, 40, rtW, 59, 4, 4, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  setText(doc, C.crimson);
  doc.text("ALUR PEMBARUAN RATING TERHUBUNG", rtX + 8, 49);

  const flowSteps = [
    { num: "1", title: "Match Turnamen", desc: "Hasil laga resmi terklasifikasi tier.", col: C.crimson },
    { num: "2", title: "OVR Atlet", desc: "Kalkulasi 4 pilar otomatis per game.", col: C.gold },
    { num: "3", title: "OVR Tim & Pelatih", desc: "Agregasi langsung ke divisi terhubung.", col: C.slateDark },
  ];
  const stepW = (rtW - 24) / 3;
  flowSteps.forEach((st, idx) => {
    const sx = rtX + 8 + idx * (stepW + 4);
    const sy = 55;
    setFill(doc, C.bone);
    setDraw(doc, C.boneLine);
    doc.setLineWidth(0.3);
    doc.roundedRect(sx, sy, stepW, 37, 3, 3, "FD");

    setFill(doc, st.col);
    doc.circle(sx + 7.5, sy + 8.5, 4.2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    setText(doc, C.white);
    doc.text(st.num, sx + 7.5, sy + 10, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    setText(doc, C.inkDark);
    doc.text(st.title, sx + 4.5, sy + 20.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    setText(doc, C.inkMutedDark);
    doc.text(st.desc, sx + 4.5, sy + 26.8, { maxWidth: stepW - 9 });

    if (idx < 2) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      setText(doc, C.crimson);
      doc.text(">", sx + stepW + 1.1, sy + 20.5);
    }
  });

  // Bottom 2 Obsidian Guarantee Tiles
  const gW = (rtW - 6) / 2;
  const guarantees = [
    {
      badge: "PERLINDUNGAN ATLET",
      title: "Zero Single-Game Drop",
      desc: "Satu kekalahan atau perbedaan lawan tidak menjatuhkan rating secara drastis.",
      accent: C.crimson,
    },
    {
      badge: "STABILITAS KLASEMEN",
      title: "Anti-Spike Progression",
      desc: "Kenaikan OVR berjalan bertahap dan terkalibrasi sesuai tier turnamen.",
      accent: C.gold,
    },
  ];
  guarantees.forEach((g, idx) => {
    const gx = rtX + idx * (gW + 6);
    const gy = 105;
    setFill(doc, C.obsidianCard);
    setDraw(doc, g.accent);
    doc.setLineWidth(0.4);
    doc.roundedRect(gx, gy, gW, 45, 4, 4, "FD");
    setFill(doc, g.accent);
    doc.roundedRect(gx + 5, gy + 0.4, gW - 10, 1.6, 0.8, 0.8, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    setText(doc, g.accent);
    doc.text(g.badge, gx + 6.5, gy + 11.5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11.5);
    setText(doc, C.inkLight);
    doc.text(g.title, gx + 6.5, gy + 21);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    setText(doc, C.mist);
    doc.text(g.desc, gx + 6.5, gy + 29, { maxWidth: gW - 13 });
  });

  drawSlideFooter(doc, { theme: "light", pageNum: 7, logoMark: logoMarkPink });

  // ===========================================================================
  // SLIDE 8: TURNAMEN EO, BOOKING VENUE & SOCIAL NEWSROOM (Obsidian + Media)
  // ===========================================================================
  doc.addPage([W, H], "landscape");
  drawSlideBase(doc, { theme: "dark", backdropDataUri: bgMediaSubtle });
  drawSlideHeader(doc, {
    theme: "dark",
    eyebrow: "07  FITUR OPERASIONAL EKOSISTEM",
    title: "Turnamen EO, Booking Venue & Media Sosial",
    subtitle: "Tiga modul aktif yang menggerakkan kompetisi, arena fisik, dan liputan esport setiap hari.",
  });

  const colW8 = (CW - 12) / 3; // 84.33mm
  const modules8 = [
    {
      num: "01",
      title: "Turnamen & EO Resmi",
      accent: C.crimson,
      img: wireframeEoPng,
      bullets: [
        "Onboarding EO ketat dengan verifikasi & T&C resmi.",
        "Klasifikasi tier langsung terhubung ke rating ESBR V2.",
      ],
    },
    {
      num: "02",
      title: "Booking Venue / Warnet",
      accent: C.gold,
      img: wireframeVenuePng,
      bullets: [
        "Inventaris multi-zona: PC Regular, VIP, dan Bootcamp.",
        "Validasi jadwal atomik anti-bentrok untuk gamer & pemilik.",
      ],
    },
    {
      num: "03",
      title: "Berita & Media Sosial",
      accent: C.cyan,
      img: wireframeMediaPng,
      bullets: [
        "Embed instan Instagram Post/Reel dan YouTube Video.",
        "Ringan tanpa bloat, cepat di ponsel, ramah SEO.",
      ],
    },
  ];

  modules8.forEach((m8, idx) => {
    const mx = M + idx * (colW8 + 6);
    const my = 42;
    setFill(doc, C.obsidianCard);
    setDraw(doc, C.obsidianLine);
    doc.setLineWidth(0.35);
    doc.roundedRect(mx, my, colW8, 105, 4, 4, "FD");
    setFill(doc, m8.accent);
    doc.roundedRect(mx + 6, my + 0.4, colW8 - 12, 1.6, 0.8, 0.8, "F");

    // Mini UI Wireframe (420x240 => aspect 1.75)
    const imgW = colW8 - 10;
    const imgH = imgW / 1.75; // 42.5mm
    doc.addImage(m8.img, "PNG", mx + 5, my + 7.5, imgW, imgH, undefined, "FAST");

    // Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    setText(doc, C.inkLight);
    doc.text(m8.title, mx + 6, my + 59.5);

    // 2 concise bullet rows
    m8.bullets.forEach((b, bi) => {
      const by = my + 69.5 + bi * 18;
      setFill(doc, m8.accent);
      doc.circle(mx + 8, by - 1.2, 1.3, "F");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.4);
      setText(doc, C.mist);
      doc.text(b, mx + 12.2, by, { maxWidth: colW8 - 18 });
    });
  });

  drawSlideFooter(doc, { theme: "dark", pageNum: 8, logoMark: logoMarkPink });

  // ===========================================================================
  // SLIDE 9: PAKET SPONSORSHIP & RUANG IKLAN (Warm Paper Bone)
  // ===========================================================================
  doc.addPage([W, H], "landscape");
  drawSlideBase(doc, { theme: "light" });
  drawSlideHeader(doc, {
    theme: "light",
    eyebrow: "08  SPONSORSHIP & RUANG IKLAN",
    title: "Penempatan Strategis dengan Analitik Transparan",
    subtitle: "Tampil elegan bersama brand esport daerah dengan laporan performa langsung.",
  });

  // Left: Website Placement Wireframe (aspect 540/530 = 1.0189)
  const wH = 110;
  const wW = wH * (540 / 530); // 112.1mm
  doc.addImage(adPlacementPng, "PNG", M, 40, wW, wH, undefined, "FAST");

  // Right: 4-Tier Matrix + Ad Insights Dark Telemetry Strip
  const spRX = M + wW + 9;
  const spRW = CW - wW - 9; // 143.9mm

  const tiers = [
    {
      name: "SPONSOR UTAMA",
      tag: "FLAGSHIP",
      desc: "Logo full-color tanpa border di pita utama seluruh halaman.",
      dark: true,
      accent: C.gold,
    },
    {
      name: "PAKET PREMIUM",
      tag: "HERO / TOP",
      desc: "Slot hero & puncak beranda dengan visibilitas prioritas tertinggi.",
      dark: false,
      accent: C.crimson,
    },
    {
      name: "PAKET STANDARD",
      tag: "MID-FEED",
      desc: "Banner integrasi di halaman turnamen, peta wilayah, dan berita.",
      dark: false,
      accent: C.slateDark,
    },
    {
      name: "PAKET BASIC",
      tag: "SIDEBAR",
      desc: "Penempatan sidebar pada direktori profil dan artikel komunitas.",
      dark: false,
      accent: [100, 116, 139],
    },
  ];

  tiers.forEach((t, idx) => {
    const ty = 40 + idx * 21;
    setFill(doc, t.dark ? C.obsidianCard : C.white);
    setDraw(doc, t.dark ? C.gold : C.boneLine);
    doc.setLineWidth(t.dark ? 0.45 : 0.35);
    doc.roundedRect(spRX, ty, spRW, 18.2, 3, 3, "FD");
    setFill(doc, t.accent);
    doc.rect(spRX, ty + 2, 2, 14.2, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.2);
    setText(doc, t.dark ? C.goldBright : C.inkDark);
    doc.text(t.name, spRX + 7, ty + 7.2);

    // Right tag pill
    setFill(doc, t.dark ? [40, 32, 16] : C.boneSoft);
    doc.roundedRect(spRX + spRW - 28, ty + 3.2, 23, 5.4, 2.7, 2.7, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    setText(doc, t.dark ? C.goldBright : C.slateDark);
    doc.text(t.tag, spRX + spRW - 16.5, ty + 6.9, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    setText(doc, t.dark ? C.mist : C.inkMutedDark);
    doc.text(t.desc, spRX + 7, ty + 14);
  });

  // Live Ad Insights Telemetry Strip
  setFill(doc, C.obsidianCard);
  setDraw(doc, C.crimson);
  doc.setLineWidth(0.4);
  doc.roundedRect(spRX, 126.5, spRW, 23.5, 3.5, 3.5, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.6);
  setText(doc, C.goldBright);
  doc.text("AD INSIGHTS REAL-TIME UNTUK SETIAP MITRA", spRX + 7, 134);

  const metrics = [
    { k: "Impresi Harian", c: C.crimson },
    { k: "Klik Terukur", c: C.gold },
    { k: "CTR Transparan", c: C.emerald },
  ];
  metrics.forEach((mt, idx) => {
    const mx = spRX + 7 + idx * 45.5;
    setFill(doc, [24, 29, 40]);
    setDraw(doc, mt.c);
    doc.setLineWidth(0.28);
    doc.roundedRect(mx, 137.5, 42, 8.8, 2.2, 2.2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    setText(doc, C.inkLight);
    doc.text(mt.k, mx + 21, 143.2, { align: "center" });
  });

  drawSlideFooter(doc, { theme: "light", pageNum: 9, logoMark: logoMarkPink });

  // ===========================================================================
  // SLIDE 10: KEAMANAN, VERIFIKASI EMAS & PRIVASI UU PDP (Obsidian + Topo)
  // ===========================================================================
  doc.addPage([W, H], "landscape");
  drawSlideBase(doc, { theme: "dark", backdropDataUri: bgTopoSubtle });
  drawSlideHeader(doc, {
    theme: "dark",
    eyebrow: "09  KEAMANAN & TATA KELOLA",
    title: "Verifikasi Emas, Privasi UU PDP & Keamanan Berlapis",
    subtitle: "Standar rekayasa siap audit untuk menjaga integritas data atlet dan kepercayaan mitra.",
  });

  // Left: 4-Layer Security Defense Shield (aspect 460/520 = 0.8846)
  const shH = 110;
  const shW = shH * (460 / 520); // 97.3mm
  doc.addImage(securityShieldPng, "PNG", M, 40, shW, shH, undefined, "FAST");

  // Right: 2x2 Security Pillar Grid
  const secX = M + shW + 9;
  const secW = (CW - shW - 9 - 6) / 2; // 76.35mm
  const secH = 52;
  const secCards = [
    {
      num: "01",
      title: "Verifikasi Identitas & QR",
      desc: "Lencana emas terverifikasi dan QR publik untuk cek keaslian profil dalam hitungan detik.",
      col: C.gold,
    },
    {
      num: "02",
      title: "Perlindungan Data UU PDP",
      desc: "Kontrol privasi ketat memisahkan data publik dan kontak pribadi sesuai regulasi.",
      col: C.emerald,
    },
    {
      num: "03",
      title: "Hardening RLS & Magic-Byte",
      desc: "Proteksi database tingkat baris, validasi file biner, dan rate limit anti-serangan.",
      col: C.crimson,
    },
    {
      num: "04",
      title: "Panel Admin & Export Data",
      desc: "Moderasi real-time, audit log lengkap, serta export laporan Excel dan PDF instan.",
      col: C.cyan,
    },
  ];

  secCards.forEach((sc, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = secX + col * (secW + 6);
    const cy = 40 + row * (secH + 6);

    setFill(doc, C.obsidianCard);
    setDraw(doc, C.obsidianLine);
    doc.setLineWidth(0.35);
    doc.roundedRect(cx, cy, secW, secH, 4, 4, "FD");
    setFill(doc, sc.col);
    doc.roundedRect(cx + 6, cy + 0.4, secW - 12, 1.6, 0.8, 0.8, "F");

    setFill(doc, [26, 31, 43]);
    setDraw(doc, sc.col);
    doc.setLineWidth(0.35);
    doc.circle(cx + 10.5, cy + 14, 5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    setText(doc, sc.col);
    doc.text(sc.num, cx + 10.5, cy + 15.4, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    setText(doc, C.inkLight);
    doc.text(sc.title, cx + 6.5, cy + 28.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.4);
    setText(doc, C.mist);
    doc.text(sc.desc, cx + 6.5, cy + 36, { maxWidth: secW - 13 });
  });

  drawSlideFooter(doc, { theme: "dark", pageNum: 10, logoMark: logoMarkPink });

  // ===========================================================================
  // SLIDE 11: HUBUNGI KAMI & AJAKAN KEMITRAAN (Obsidian + Arena Closing)
  // ===========================================================================
  doc.addPage([W, H], "landscape");
  drawSlideBase(doc, { theme: "dark", backdropDataUri: bgArenaClosing });

  // Centered Official White Lockup Logo
  const cLogoH = 14.5;
  const cLogoW = cLogoH * logoLockupWhite.aspect;
  doc.addImage(logoLockupWhite.dataUri, "PNG", (W - cLogoW) / 2, 16, cLogoW, cLogoH, undefined, "FAST");

  // Eyebrow Pill
  setFill(doc, [32, 24, 16]);
  setDraw(doc, C.gold);
  doc.setLineWidth(0.32);
  doc.roundedRect(W / 2 - 34, 36.5, 68, 6.8, 3.4, 3.4, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  setText(doc, C.goldBright);
  doc.text("KEMITRAAN & KOLABORASI 2026", W / 2, 41.1, { align: "center" });

  // Bold 2-Line Closing CTA Headline
  doc.setFont("helvetica", "bold");
  doc.setFontSize(26);
  setText(doc, C.inkLight);
  doc.text("MARI BANGUN EKOSISTEM", W / 2, 57.5, { align: "center" });
  setText(doc, C.goldBright);
  doc.text("ESPORT RANAH MINANG", W / 2, 69.2, { align: "center" });

  // Concise Invitation Subtitle
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  setText(doc, [212, 220, 232]);
  doc.text(
    "Terbuka untuk sponsor, pemerintah daerah, kampus, EO, pengelola venue, dan komunitas.",
    W / 2,
    80,
    { align: "center" }
  );

  // 4 Official Contact Cards (Instagram, WhatsApp, Email, Website only)
  const contacts = [
    {
      label: "INSTAGRAM",
      main: "@esport.sumbar",
      sub: "instagram.com/esport.sumbar",
      icon: iconIg,
      accent: C.crimson,
    },
    {
      label: "WHATSAPP",
      main: "0895-1423-6189",
      sub: "wa.me/6289514236189",
      icon: iconWa,
      accent: C.emerald,
    },
    {
      label: "EMAIL RESMI",
      main: "esportssumbar@gmail.com",
      sub: "Kemitraan & Proposal Sponsor",
      icon: iconMail,
      accent: C.gold,
    },
    {
      label: "WEBSITE",
      main: "esport-sumbar-v2.vercel.app",
      sub: "Akses Platform Resmi Online",
      icon: iconWeb,
      accent: C.cyan,
    },
  ];

  const ccW = (CW - 15) / 4; // 62.5mm
  const ccH = 49;
  const ccY = 92.5;
  contacts.forEach((ct, idx) => {
    const cx = M + idx * (ccW + 5);
    setFill(doc, C.obsidianCard);
    setDraw(doc, ct.accent);
    doc.setLineWidth(0.38);
    doc.roundedRect(cx, ccY, ccW, ccH, 4, 4, "FD");
    setFill(doc, ct.accent);
    doc.roundedRect(cx + 5, ccY + 0.4, ccW - 10, 1.6, 0.8, 0.8, "F");

    // Vector Contact Icon
    doc.addImage(ct.icon, "PNG", cx + ccW / 2 - 6.5, ccY + 7.5, 13, 13, undefined, "FAST");

    // Label
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.4);
    setText(doc, ct.accent);
    doc.text(ct.label, cx + ccW / 2, ccY + 27.5, { align: "center" });

    // Main Handle/Value (auto-sized slightly for email/URL so zero overflow!)
    doc.setFont("helvetica", "bold");
    doc.setFontSize(ct.main.length > 22 ? 8.6 : 10.2);
    setText(doc, C.inkLight);
    doc.text(ct.main, cx + ccW / 2, ccY + 35.5, { align: "center" });

    // Subtext
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.4);
    setText(doc, C.mist);
    doc.text(ct.sub, cx + ccW / 2, ccY + 42.5, { align: "center" });
  });

  drawSlideFooter(doc, { theme: "dark", pageNum: 11, logoMark: logoMarkPink });

  // ===========================================================================
  // SAVE PDF TO DISK
  // ===========================================================================
  fs.mkdirSync(path.dirname(OUTPUT_PDF), { recursive: true });
  const pdfArrayBuffer = doc.output("arraybuffer");
  fs.writeFileSync(OUTPUT_PDF, Buffer.from(pdfArrayBuffer));

  const stats = fs.statSync(OUTPUT_PDF);
  const pageCount = doc.getNumberOfPages();
  console.log(`SUCCESS: Generated ${OUTPUT_PDF}`);
  console.log(`Pages: ${pageCount} | Size: ${(stats.size / 1024).toFixed(1)} KB (${(stats.size / (1024 * 1024)).toFixed(2)} MB)`);
}

generateDeck().catch((err) => {
  console.error("Deck generation failed:", err);
  process.exit(1);
});
