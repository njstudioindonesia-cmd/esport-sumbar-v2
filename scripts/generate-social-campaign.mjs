import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const BRAND_DIR = path.join(ROOT, "apps", "web", "public", "brand");
const BACKDROP_DIR = path.join(ROOT, "apps", "web", "public", "images", "backdrops");
const MAP_GEOM_PATH = path.join(ROOT, "apps", "web", "src", "data", "sumbar-map-geometry.ts");

const OUT_ROOT = path.join(ROOT, "marketing", "social-pack-v16");
const POSTS_DIR = path.join(OUT_ROOT, "posts");
const STORIES_DIR = path.join(OUT_ROOT, "stories");

const FONT_DISPLAY = "Impact, Bahnschrift, Arial Black, sans-serif";
const FONT_HEADING = "Bahnschrift, Segoe UI, Arial, sans-serif";
const FONT_BODY = "Segoe UI, Arial, sans-serif";
const FONT_MONO = "Consolas, Courier New, monospace";

// =============================================================================
// UTILITIES: GEOMETRY LOADER, LOGO RESIZER, ATMOSPHERIC COMPOSITOR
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

async function loadScaledLogo(filename, targetHeight) {
  const fullPath = path.join(BRAND_DIR, filename);
  const meta = await sharp(fullPath).metadata();
  const aspect = meta.width / meta.height;
  const width = Math.round(targetHeight * aspect);
  const buffer = await sharp(fullPath)
    .resize({ width, height: targetHeight, fit: "inside" })
    .png()
    .toBuffer();
  const outMeta = await sharp(buffer).metadata();
  return { buffer, width: outMeta.width, height: outMeta.height, aspect };
}

async function buildBackdropCanvas(
  webpFilename,
  { width, height, opacity = 0.32, brightness = 1.08, saturation = 1.12, tint = "arena" }
) {
  const fullPath = path.join(BACKDROP_DIR, webpFilename);
  const imgBuf = await sharp(fullPath)
    .resize(width, height, { fit: "cover", position: "center" })
    .modulate({ brightness, saturation })
    .ensureAlpha()
    .raw()
    .toBuffer();

  for (let i = 3; i < imgBuf.length; i += 4) {
    imgBuf[i] = Math.round(imgBuf[i] * opacity);
  }

  const alphaLayer = await sharp(imgBuf, {
    raw: { width, height, channels: 4 },
  })
    .png()
    .toBuffer();

  // Atmospheric volumetric glow & vignette scrims per mood
  let glowColorA = "#E11D48";
  let glowColorB = "#D4AF37";
  let glowOpacityA = "0.22";
  let glowOpacityB = "0.18";
  if (tint === "prism") {
    glowColorA = "#A855F7";
    glowColorB = "#F4D37E";
    glowOpacityA = "0.24";
    glowOpacityB = "0.22";
  } else if (tint === "topo") {
    glowColorA = "#D4AF37";
    glowColorB = "#E11D48";
    glowOpacityA = "0.20";
    glowOpacityB = "0.18";
  } else if (tint === "broadcast") {
    glowColorA = "#38BDF8";
    glowColorB = "#E11D48";
    glowOpacityA = "0.18";
    glowOpacityB = "0.20";
  } else if (tint === "gold") {
    glowColorA = "#F6D776";
    glowColorB = "#E11D48";
    glowOpacityA = "0.26";
    glowOpacityB = "0.16";
  }

  const scrimSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs>
      <radialGradient id="vg1" cx="50%" cy="54%" r="58%">
        <stop offset="0%" stop-color="${glowColorA}" stop-opacity="${glowOpacityA}"/>
        <stop offset="55%" stop-color="${glowColorB}" stop-opacity="${glowOpacityB}"/>
        <stop offset="100%" stop-color="#0B0C10" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="vg2" cx="84%" cy="18%" r="44%">
        <stop offset="0%" stop-color="${glowColorB}" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#0B0C10" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="vEdge" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0B0C10" stop-opacity="0.78"/>
        <stop offset="22%" stop-color="#0B0C10" stop-opacity="0.34"/>
        <stop offset="76%" stop-color="#0B0C10" stop-opacity="0.36"/>
        <stop offset="100%" stop-color="#0B0C10" stop-opacity="0.86"/>
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#vg1)"/>
    <rect width="${width}" height="${height}" fill="url(#vg2)"/>
    <rect width="${width}" height="${height}" fill="url(#vEdge)"/>
  </svg>`;

  return sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 11, g: 12, b: 16, alpha: 1 },
    },
  })
    .composite([
      { input: alphaLayer, blend: "over" },
      { input: Buffer.from(scrimSvg), blend: "over" },
    ])
    .png()
    .toBuffer();
}

async function buildWarmBoneCanvas({ width, height }) {
  const boneSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs>
      <linearGradient id="bgBone" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FAF8F3"/>
        <stop offset="52%" stop-color="#F6F4EE"/>
        <stop offset="100%" stop-color="#EDE8DC"/>
      </linearGradient>
      <radialGradient id="bgWarmGlow" cx="76%" cy="22%" r="55%">
        <stop offset="0%" stop-color="#D4AF37" stop-opacity="0.10"/>
        <stop offset="100%" stop-color="#F6F4EE" stop-opacity="0"/>
      </radialGradient>
      <pattern id="swissDots" width="24" height="24" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1.15" fill="#0B0C10" fill-opacity="0.06"/>
      </pattern>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#bgBone)"/>
    <rect width="${width}" height="${height}" fill="url(#bgWarmGlow)"/>
    <rect width="${width}" height="${height}" fill="url(#swissDots)"/>
  </svg>`;

  return sharp(Buffer.from(boneSvg)).png().toBuffer();
}

// =============================================================================
// AUTHENTIC CARD SPECS (EXACT GEOMETRY FROM apps/web/src/components/card/EsportCard.tsx)
// =============================================================================
const MONOLITH_OUTER_PATH =
  "M 14 4 L 280 4 L 296 20 L 296 406 Q 296 416 286 416 L 20 416 L 4 400 L 4 14 Q 4 4 14 4 Z";
const MONOLITH_INNER_PATH =
  "M 17 10 L 277 10 L 290 23 L 290 403 Q 290 410 283 410 L 23 410 L 10 397 L 10 17 Q 10 10 17 10 Z";

const SPECIAL_SPECS = [
  {
    rank: "#1",
    code: "BLACK CARD",
    sub: "Sovereign Obsidian",
    ovr: "99",
    role: "EXP",
    game: "MLBB",
    region: "PDG",
    ign: "RANGGA MINANG",
    subline: "Kota Padang · Minang Apex",
    ribbon: "SOVEREIGN EDITION",
    serial: "ESB-SB-PL-0001",
    outerPath:
      "M 15 9 L 106 9 L 119 3 L 181 3 L 194 9 L 285 9 L 296 20 L 296 196 L 292 204 L 292 216 L 296 224 L 296 400 L 285 416 L 15 416 L 4 400 L 4 224 L 8 216 L 8 204 L 4 196 L 4 20 Z",
    innerPath:
      "M 16 14 L 107 14 L 120 8 L 180 8 L 193 14 L 284 14 L 290 20 L 290 195 L 286.5 203 L 286.5 217 L 290 225 L 290 399 L 283 411 L 17 411 L 10 399 L 10 225 L 13.5 217 L 13.5 203 L 10 195 L 10 20 Z",
    rim: ["#FFF1B8", "#3F3F46", "#E11D48", "#F4D37E"],
    body: ["#111118", "#040407"],
    beam: ["#E11D48", "#F4D37E", "#38BDF8", "#A855F7"],
    accent: "#F4D37E",
    text: "#FEF08A",
    crown: "black",
  },
  {
    rank: "#2",
    code: "LEGENDS",
    sub: "Ikon Prestasi",
    ovr: "96",
    role: "MID",
    game: "MLBB",
    region: "BKT",
    ign: "DATUAK ZERO",
    subline: "Bukittinggi · Aura Minang",
    ribbon: "MYTHIC AURORA",
    serial: "ESB-SB-PL-0008",
    outerPath:
      "M 12 3 L 36 10 L 118 10 L 150 3 L 182 10 L 264 10 L 288 3 L 296 17 L 296 404 L 284 416 L 16 416 L 4 404 L 4 17 Z",
    innerPath:
      "M 15 9 L 36 14 L 119 14 L 150 8 L 181 14 L 264 14 L 285 9 L 290 19 L 290 403 L 283 410 L 17 410 L 10 403 L 10 19 Z",
    rim: ["#F5D06B", "#C084FC", "#7E22CE", "#FDE68A"],
    body: ["#1B0F30", "#080512"],
    beam: ["#C084FC", "#FDE68A", "#F472B6", "#A855F7"],
    accent: "#E9D5FF",
    text: "#F5D0FE",
    crown: "legends",
  },
  {
    rank: "#3",
    code: "PRO",
    sub: "Atlet Profesional",
    ovr: "93",
    role: "DUEL",
    game: "VAL",
    region: "PYK",
    ign: "AERO VORTEX",
    subline: "Payakumbuh · Strike V",
    ribbon: "AERO BLADE PRO",
    serial: "ESB-SB-PL-0042",
    outerPath:
      "M 20 4 L 284 4 L 296 16 L 296 398 L 280 416 L 16 416 L 4 404 L 4 22 Z",
    innerPath:
      "M 20 10 L 282 10 L 290 18 L 290 399 L 280 410 L 18 410 L 10 402 L 10 21 Z",
    rim: ["#38BDF8", "#FF2A6D", "#0EA5E9", "#FF4D79"],
    body: ["#0C1A30", "#050914"],
    beam: ["#38BDF8", "#FF2A6D", "#FACC15", "#0EA5E9"],
    accent: "#38BDF8",
    text: "#BAE6FD",
    crown: null,
  },
  {
    rank: "#4",
    code: "OFFICIAL",
    sub: "Mitra &amp; Pengurus",
    ovr: "90",
    role: "EO",
    game: "ALL",
    region: "PDG",
    ign: "PADANG ARENA",
    subline: "Event Organizer Resmi",
    ribbon: "OFFICIAL CREDENTIAL",
    serial: "ESB-SB-EO-0012",
    outerPath:
      "M 16 8 L 90 8 L 100 3 L 200 3 L 210 8 L 284 8 L 296 20 L 296 404 L 284 416 L 16 416 L 4 404 L 4 20 Z",
    innerPath:
      "M 17 13 L 92 13 L 102 8 L 198 8 L 208 13 L 283 13 L 290 20 L 290 403 L 283 410 L 17 410 L 10 403 L 10 20 Z",
    rim: ["#6EE7B7", "#E5B94E", "#0F766E", "#A7F3D0"],
    body: ["#0B1E1F", "#050D0E"],
    beam: ["#34D399", "#E5B94E", "#2DD4BF", "#6EE7B7"],
    accent: "#6EE7B7",
    text: "#A7F3D0",
    crown: null,
  },
  {
    rank: "#5",
    code: "GOLD ESB",
    sub: "Apresiasi 24K",
    ovr: "88",
    role: "IGL",
    game: "PUBGM",
    region: "SLK",
    ign: "SOLOK PRIDE",
    subline: "Kota Solok · Divisi PUBGM",
    ribbon: "24K BULLION CREST",
    serial: "ESB-SB-TM-0091",
    outerPath:
      "M 17 4 L 283 4 L 283 11 L 296 11 L 296 409 L 283 409 L 283 416 L 17 416 L 17 409 L 4 409 L 4 11 L 17 11 Z",
    innerPath:
      "M 20 9 L 280 9 L 280 15 L 290 15 L 290 405 L 280 405 L 280 411 L 20 411 L 20 405 L 10 405 L 10 15 L 20 15 Z",
    rim: ["#FFF7C2", "#F5C542", "#9A6708", "#FDE68A"],
    body: ["#271B08", "#0F0A02"],
    beam: ["#FFF7C2", "#F5C542", "#FB923C", "#FDE68A"],
    accent: "#FDE68A",
    text: "#FEF3C7",
    crown: null,
  },
];

// Render crisp stylized athlete silhouette + jersey collar + gold crest
function renderPortraitSilhouette(cx, cy, accentColor, rimColor) {
  return `
    <circle cx="${cx}" cy="${cy - 18}" r="48" fill="${accentColor}" fill-opacity="0.14"/>
    <circle cx="${cx}" cy="${cy - 18}" r="30" fill="#1D2230" stroke="${accentColor}" stroke-opacity="0.52" stroke-width="1.6"/>
    <path d="M ${cx - 56} ${cy + 74} C ${cx - 54} ${cy + 26}, ${cx - 32} ${cy + 14}, ${cx} ${cy + 14} C ${cx + 32} ${cy + 14}, ${cx + 54} ${cy + 26}, ${cx + 56} ${cy + 74} Z" fill="#181D2A" stroke="${accentColor}" stroke-opacity="0.45" stroke-width="1.5"/>
    <path d="M ${cx - 24} ${cy + 18} L ${cx} ${cy + 46} L ${cx + 24} ${cy + 18}" fill="none" stroke="${rimColor}" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M ${cx - 18} ${cy - 26} L ${cx - 6} ${cy - 6} L ${cx} ${cy - 15} L ${cx + 6} ${cy - 6} L ${cx + 18} ${cy - 26} L ${cx + 12} ${cy - 2} L ${cx} ${cy - 10} L ${cx - 12} ${cy - 2} Z" fill="${rimColor}" fill-opacity="0.92"/>
  `;
}

// Render authentic Special Hologram Card (300x420 local coords)
function renderSpecialCardSvg(spec, idPrefix, { showVerifiedSeal = true, showCrown = true } = {}) {
  const p = idPrefix;
  let crownSvg = "";
  if (showCrown && spec.crown === "black") {
    crownSvg = `
      <g transform="translate(110, -14)">
        <path d="M 8 18 L 20 6 L 31 12 L 40 1 L 49 12 L 60 6 L 72 18 Z" fill="#0B0C10" stroke="#F4D37E" stroke-width="2"/>
        <polygon points="40,4 44,10 40,15 36,10" fill="#E11D48"/>
      </g>
    `;
  } else if (showCrown && spec.crown === "legends") {
    crownSvg = `
      <g transform="translate(113, -12)">
        <path d="M 4 16 L 16 3 L 29 11 L 37 1 L 45 11 L 58 3 L 70 16 Z" fill="#C084FC" stroke="#FDE68A" stroke-width="1.6"/>
      </g>
    `;
  }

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
      <linearGradient id="${p}_holo" x1="0" y1="0" x2="1" y2="0.88">
        <stop offset="8%" stop-color="${spec.beam[0]}" stop-opacity="0"/>
        <stop offset="32%" stop-color="${spec.beam[0]}" stop-opacity="0.34"/>
        <stop offset="50%" stop-color="${spec.beam[1]}" stop-opacity="0.40"/>
        <stop offset="68%" stop-color="${spec.beam[2]}" stop-opacity="0.30"/>
        <stop offset="88%" stop-color="${spec.beam[3]}" stop-opacity="0"/>
      </linearGradient>
      <clipPath id="${p}_clip">
        <path d="${spec.innerPath}"/>
      </clipPath>
    </defs>

    ${crownSvg}
    <path d="${spec.outerPath}" fill="url(#${p}_rim)"/>
    <path d="${spec.innerPath}" fill="url(#${p}_body)"/>

    <g clip-path="url(#${p}_clip)">
      <rect x="0" y="0" width="300" height="420" fill="url(#${p}_holo)"/>
      <!-- Diagonal holographic foil streaks -->
      <path d="M -20 90 L 320 15 M -20 148 L 320 73 M -20 326 L 320 251" stroke="${spec.accent}" stroke-opacity="0.18" stroke-width="1.6"/>
      <!-- Marawa 3-Color Heritage Spine -->
      <rect x="15" y="56" width="2.4" height="296" fill="#0B0C10"/>
      <rect x="17.4" y="56" width="2.4" height="296" fill="#E11D48"/>
      <rect x="19.8" y="56" width="2.4" height="296" fill="#D4AF37"/>

      <!-- Zone 1: Top Credential Rail -->
      <text x="27" y="42" font-family="${FONT_HEADING}" font-size="11.5" font-weight="bold" fill="#F8FAFC" letter-spacing="0.8">ESPORT SUMBAR</text>
      <text x="27" y="53" font-family="${FONT_MONO}" font-size="8.2" font-weight="bold" fill="${spec.accent}">+ ATLET</text>
      <!-- Center Bagonjong -->
      <path d="M 136 32 L 145 48 L 150 42 L 155 48 L 164 32 L 155 40 L 150 36 L 145 40 Z" fill="${spec.rim[0]}"/>
      <!-- Right Tier Pill -->
      <rect x="184" y="31" width="94" height="21" rx="4" fill="#0B0C10" fill-opacity="0.82" stroke="${spec.accent}" stroke-opacity="0.8" stroke-width="1.2"/>
      <text x="231" y="45" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.8" font-weight="bold" fill="${spec.text}">${spec.code}</text>
      <line x1="24" y1="60" x2="276" y2="60" stroke="${spec.accent}" stroke-opacity="0.34" stroke-width="1"/>

      <!-- Zone 2: Portrait Stage (Left-Center) + Right OVR Rail -->
      <rect x="28" y="68" width="164" height="156" rx="8" fill="#0B0D14" stroke="${spec.accent}" stroke-opacity="0.26" stroke-width="1"/>
      ${renderPortraitSilhouette(110, 148, spec.accent, spec.rim[0])}
      ${
        showVerifiedSeal
          ? `<g transform="translate(120, 74)">
              <rect width="66" height="19" rx="9.5" fill="#1A1407" stroke="#F6D776" stroke-width="1.2"/>
              <circle cx="10" cy="9.5" r="5.5" fill="#D4AF37"/>
              <path d="M 7.6 9.5 L 9.4 11.4 L 12.6 7.8" fill="none" stroke="#0B0C10" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
              <text x="19" y="12.8" font-family="${FONT_MONO}" font-size="7.8" font-weight="bold" fill="#FEF08A">VERIFIED</text>
            </g>`
          : ""
      }

      <!-- Right OVR Rail -->
      <line x1="202" y1="66" x2="202" y2="226" stroke="${spec.accent}" stroke-opacity="0.32" stroke-width="1"/>
      <text x="241" y="120" text-anchor="middle" font-family="${FONT_DISPLAY}" font-size="52" fill="#FFFFFF">${spec.ovr}</text>
      <text x="241" y="140" text-anchor="middle" font-family="${FONT_HEADING}" font-size="13" font-weight="bold" fill="${spec.accent}" letter-spacing="1.2">${spec.role}</text>
      <rect x="213" y="150" width="56" height="22" rx="4" fill="${spec.accent}" fill-opacity="0.18" stroke="${spec.accent}" stroke-opacity="0.65" stroke-width="1"/>
      <text x="241" y="165" text-anchor="middle" font-family="${FONT_MONO}" font-size="11" font-weight="bold" fill="#FFFFFF">${spec.game}</text>
      <text x="241" y="191" text-anchor="middle" font-family="${FONT_MONO}" font-size="11" font-weight="bold" fill="#CBD5E1">${spec.region}</text>
      <line x1="24" y1="232" x2="276" y2="232" stroke="${spec.accent}" stroke-opacity="0.34" stroke-width="1"/>

      <!-- Zone 3: Nameplate + Inline Gold Check + Prestige Ribbon -->
      <text x="136" y="258" text-anchor="middle" font-family="${FONT_HEADING}" font-size="${spec.ign.length >= 12 ? 17.5 : 19}" font-weight="bold" fill="#FFFFFF" letter-spacing="0.6">${spec.ign}</text>
      <circle cx="${Math.min(256, 136 + Math.round(spec.ign.length * 5.2) + 22)}" cy="251" r="7.5" fill="#D4AF37"/>
      <path d="M ${Math.min(256, 136 + Math.round(spec.ign.length * 5.2) + 22) - 3.5} 251 L ${Math.min(256, 136 + Math.round(spec.ign.length * 5.2) + 22) - 1} 253.6 L ${Math.min(256, 136 + Math.round(spec.ign.length * 5.2) + 22) + 3.6} 248.4" fill="none" stroke="#0B0C10" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="150" y="274" text-anchor="middle" font-family="${FONT_BODY}" font-size="10.5" fill="#CBD5E1">${spec.subline}</text>
      <rect x="78" y="282" width="144" height="19" rx="9.5" fill="${spec.accent}" fill-opacity="0.18" stroke="${spec.accent}" stroke-opacity="0.6" stroke-width="1"/>
      <text x="150" y="294.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.6" font-weight="bold" fill="${spec.text}" letter-spacing="1">${spec.ribbon}</text>
      <line x1="24" y1="310" x2="276" y2="310" stroke="${spec.accent}" stroke-opacity="0.34" stroke-width="1"/>

      <!-- Zone 4: 4-Pillar ESBR Telemetry Strip -->
      <text x="58" y="332" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" font-weight="bold" fill="${spec.accent}">MEC</text>
      <text x="58" y="354" text-anchor="middle" font-family="${FONT_HEADING}" font-size="20" font-weight="bold" fill="#FFFFFF">96</text>
      <line x1="90" y1="320" x2="90" y2="360" stroke="${spec.accent}" stroke-opacity="0.28" stroke-width="1"/>
      <text x="120" y="332" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" font-weight="bold" fill="${spec.accent}">PRF</text>
      <text x="120" y="354" text-anchor="middle" font-family="${FONT_HEADING}" font-size="20" font-weight="bold" fill="#FFFFFF">94</text>
      <line x1="150" y1="320" x2="150" y2="360" stroke="${spec.accent}" stroke-opacity="0.28" stroke-width="1"/>
      <text x="180" y="332" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" font-weight="bold" fill="${spec.accent}">MAC</text>
      <text x="180" y="354" text-anchor="middle" font-family="${FONT_HEADING}" font-size="20" font-weight="bold" fill="#FFFFFF">92</text>
      <line x1="210" y1="320" x2="210" y2="360" stroke="${spec.accent}" stroke-opacity="0.28" stroke-width="1"/>
      <text x="242" y="332" text-anchor="middle" font-family="${FONT_MONO}" font-size="10" font-weight="bold" fill="${spec.accent}">MNT</text>
      <text x="242" y="354" text-anchor="middle" font-family="${FONT_HEADING}" font-size="20" font-weight="bold" fill="#FFFFFF">91</text>
      <line x1="24" y1="366" x2="276" y2="366" stroke="${spec.accent}" stroke-opacity="0.34" stroke-width="1"/>

      <!-- Zone 5: Serial Bar -->
      <text x="30" y="388" font-family="${FONT_MONO}" font-size="9.5" font-weight="bold" fill="${spec.accent}" letter-spacing="0.8">${spec.serial}</text>
      <rect x="216" y="375" width="58" height="19" rx="4" fill="${spec.accent}" fill-opacity="0.16" stroke="${spec.accent}" stroke-opacity="0.65" stroke-width="1"/>
      <text x="245" y="388" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" font-weight="bold" fill="${spec.text}">KASTA ${spec.rank}</text>
    </g>

    <path d="${spec.innerPath}" fill="none" stroke="${spec.accent}" stroke-opacity="0.65" stroke-width="1.5"/>
  `;
}

// Render Standard Marawa Monolith 5:7 Front (with NEW V16 Gold Verified Seal on portrait + inline Gold Check beside name!)
function renderMarawaMonolithFrontSvg(idPrefix, { ovr = "92", ign = "RANGGA MINANG", region = "Kota Padang", team = "Minang Apex", game = "MLBB", role = "EXP", regionCode = "PDG" } = {}) {
  const p = idPrefix;
  return `
    <defs>
      <linearGradient id="${p}_rim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFF1AC"/>
        <stop offset="38%" stop-color="#E2B542"/>
        <stop offset="72%" stop-color="#8F6512"/>
        <stop offset="100%" stop-color="#F6D776"/>
      </linearGradient>
      <linearGradient id="${p}_body" x1="0" y1="0" x2="0.6" y2="1">
        <stop offset="0%" stop-color="#20190B"/>
        <stop offset="100%" stop-color="#0D0A04"/>
      </linearGradient>
      <pattern id="${p}_songket" width="22" height="22" patternUnits="userSpaceOnUse">
        <path d="M11 2 L20 11 L11 20 L2 11 Z M11 6 L16 11 L11 16 L6 11 Z" fill="none" stroke="#F6D776" stroke-width="0.7" stroke-opacity="0.22"/>
      </pattern>
      <clipPath id="${p}_clip">
        <path d="${MONOLITH_INNER_PATH}"/>
      </clipPath>
    </defs>

    <path d="${MONOLITH_OUTER_PATH}" fill="url(#${p}_rim)"/>
    <path d="${MONOLITH_INNER_PATH}" fill="url(#${p}_body)"/>

    <g clip-path="url(#${p}_clip)">
      <rect x="190" y="10" width="102" height="224" fill="url(#${p}_songket)"/>
      <polygon points="0,30 190,0 265,0 0,210" fill="#FFFFFF" fill-opacity="0.06"/>

      <!-- Signature Vertical 3-Color Marawa Heritage Spine -->
      <rect x="14" y="56" width="2.4" height="304" fill="#0B0C10"/>
      <rect x="16.4" y="56" width="2.6" height="304" fill="#E11D48"/>
      <rect x="19" y="56" width="2.4" height="304" fill="#D4AF37"/>

      <!-- Zone 1: Top Credential Rail -->
      <text x="26" y="34" font-family="${FONT_HEADING}" font-size="12" font-weight="bold" fill="#F8FAFC" letter-spacing="0.8">ESPORT SUMBAR</text>
      <text x="26" y="46" font-family="${FONT_MONO}" font-size="8.5" font-weight="bold" fill="#D8BC74">+ ATLET</text>
      <path d="M 136 25 L 145 41 L 150 35 L 155 41 L 164 25 L 155 33 L 150 29 L 145 33 Z" fill="#FFF0A6"/>
      <!-- Tier + Verified Shield -->
      <rect x="194" y="23" width="84" height="22" rx="4.5" fill="#171206" stroke="#F6D776" stroke-opacity="0.8" stroke-width="1.2"/>
      <text x="228" y="37.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.5" font-weight="bold" fill="#F6D776">ELITE</text>
      <path d="M 262 28 L 270 31 L 270 36 C 270 39.5 266.5 41.5 262 43 C 257.5 41.5 254 39.5 254 36 L 254 31 Z" fill="#D4AF37"/>
      <path d="M 259 35.5 L 261.2 37.7 L 265.2 33.4" fill="none" stroke="#0B0C10" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="22" y1="54" x2="278" y2="54" stroke="#F6D776" stroke-opacity="0.34" stroke-width="1"/>

      <!-- Zone 2: Portrait Stage + NEW V16 GOLD VERIFIED SEAL TOP-RIGHT ON PORTRAIT -->
      <rect x="28" y="62" width="166" height="168" rx="8" fill="#0B0D14" stroke="#F6D776" stroke-opacity="0.3" stroke-width="1"/>
      ${renderPortraitSilhouette(111, 152, "#F6D776", "#FFF1AC")}

      <!-- NEW V16 GOLD VERIFIED SEAL (TOP-RIGHT ON PORTRAIT) -->
      <g transform="translate(106, 68)">
        <rect width="82" height="24" rx="12" fill="#181205" stroke="#FFF1AC" stroke-width="1.6"/>
        <circle cx="12.5" cy="12" r="7.5" fill="#D4AF37"/>
        <path d="M 9.3 12 L 11.6 14.4 L 15.8 9.8" fill="none" stroke="#0B0C10" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="24" y="15.8" font-family="${FONT_MONO}" font-size="9.2" font-weight="bold" fill="#FFF7C2" letter-spacing="0.5">VERIFIED</text>
      </g>

      <!-- Connected Club Emblem Bottom of Portrait -->
      <rect x="44" y="203" width="134" height="20" rx="5" fill="#0B0C10" fill-opacity="0.88" stroke="#E11D48" stroke-opacity="0.65" stroke-width="1"/>
      <rect x="48" y="206.5" width="13" height="13" rx="3" fill="#E11D48"/>
      <text x="54.5" y="216" text-anchor="middle" font-family="${FONT_HEADING}" font-size="8.2" font-weight="bold" fill="#FFFFFF">MA</text>
      <text x="67" y="216.2" font-family="${FONT_HEADING}" font-size="9.8" font-weight="bold" fill="#F8FAFC" letter-spacing="0.6">MINANG APEX</text>

      <!-- Right High-Contrast OVR Rail -->
      <line x1="204" y1="60" x2="204" y2="232" stroke="#F6D776" stroke-opacity="0.34" stroke-width="1"/>
      <text x="242" y="118" text-anchor="middle" font-family="${FONT_DISPLAY}" font-size="54" fill="#FFF9E0">${ovr}</text>
      <text x="242" y="140" text-anchor="middle" font-family="${FONT_HEADING}" font-size="13.5" font-weight="bold" fill="#F6D776" letter-spacing="1.2">${role}</text>
      <rect x="214" y="150" width="56" height="22" rx="4.5" fill="#E11D48" fill-opacity="0.28" stroke="#E11D48" stroke-width="1.2"/>
      <text x="242" y="165" text-anchor="middle" font-family="${FONT_MONO}" font-size="11.5" font-weight="bold" fill="#FFFFFF">${game}</text>
      <text x="242" y="193" text-anchor="middle" font-family="${FONT_MONO}" font-size="11.5" font-weight="bold" fill="#D8BC74">${regionCode}</text>
      <line x1="22" y1="238" x2="278" y2="238" stroke="#F6D776" stroke-opacity="0.34" stroke-width="1"/>

      <!-- Zone 3: Identity Nameplate + INLINE GOLD CHECK BESIDE NAME -->
      <text x="132" y="269" text-anchor="middle" font-family="${FONT_HEADING}" font-size="19.5" font-weight="bold" fill="#FFFFFF" letter-spacing="0.6">${ign}</text>
      <!-- Prominent Inline Gold Check Seal right beside name -->
      <g transform="translate(226, 250)">
        <circle cx="11" cy="11" r="10.5" fill="#D4AF37" stroke="#FFF7C2" stroke-width="1.5"/>
        <path d="M 6.5 11.2 L 9.8 14.5 L 15.8 8.2" fill="none" stroke="#0B0C10" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <text x="150" y="289" text-anchor="middle" font-family="${FONT_BODY}" font-size="11" fill="#D8BC74">${region} · ${team}</text>
      <line x1="22" y1="304" x2="278" y2="304" stroke="#F6D776" stroke-opacity="0.34" stroke-width="1"/>

      <!-- Zone 4: 4-Pillar ESBR Telemetry Strip -->
      <text x="56" y="328" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="bold" fill="#D8BC74">MEC</text>
      <text x="56" y="352" text-anchor="middle" font-family="${FONT_HEADING}" font-size="21" font-weight="bold" fill="#FFFFFF">94</text>
      <line x1="88" y1="314" x2="88" y2="358" stroke="#F6D776" stroke-opacity="0.28" stroke-width="1"/>
      <text x="119" y="328" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="bold" fill="#D8BC74">PRF</text>
      <text x="119" y="352" text-anchor="middle" font-family="${FONT_HEADING}" font-size="21" font-weight="bold" fill="#FFFFFF">91</text>
      <line x1="150" y1="314" x2="150" y2="358" stroke="#F6D776" stroke-opacity="0.28" stroke-width="1"/>
      <text x="181" y="328" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="bold" fill="#D8BC74">MAC</text>
      <text x="181" y="352" text-anchor="middle" font-family="${FONT_HEADING}" font-size="21" font-weight="bold" fill="#FFFFFF">89</text>
      <line x1="212" y1="314" x2="212" y2="358" stroke="#F6D776" stroke-opacity="0.28" stroke-width="1"/>
      <text x="244" y="328" text-anchor="middle" font-family="${FONT_MONO}" font-size="10.5" font-weight="bold" fill="#D8BC74">MNT</text>
      <text x="244" y="352" text-anchor="middle" font-family="${FONT_HEADING}" font-size="21" font-weight="bold" fill="#FFFFFF">90</text>
      <line x1="22" y1="366" x2="278" y2="366" stroke="#F6D776" stroke-opacity="0.34" stroke-width="1"/>

      <!-- Zone 5: Serial Bar -->
      <text x="28" y="391" font-family="${FONT_MONO}" font-size="10" font-weight="bold" fill="#C5A85E" letter-spacing="0.8">ESB-SB-PL-0419</text>
      <rect x="218" y="376" width="58" height="20" rx="5" fill="#F6D776" fill-opacity="0.16" stroke="#F6D776" stroke-opacity="0.65" stroke-width="1"/>
      <text x="247" y="390" text-anchor="middle" font-family="${FONT_HEADING}" font-size="10" font-weight="bold" fill="#FFF1AC">BALIK QR</text>
    </g>
    <path d="${MONOLITH_INNER_PATH}" fill="none" stroke="#F6D776" stroke-opacity="0.68" stroke-width="1.5"/>
  `;
}

// Render Standard Marawa Monolith Back Face with QR & TERVERIFIKASI EMAS Seal
function renderMarawaMonolithBackSvg(idPrefix) {
  const p = idPrefix;
  const qrPattern = [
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
  let qrCells = "";
  qrPattern.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] === "1") {
        qrCells += `<rect x="${97 + c * 8.2}" y="${208 + r * 8.2}" width="6.9" height="6.9" rx="1" fill="#0B0C10"/>`;
      }
    }
  });

  return `
    <defs>
      <linearGradient id="${p}_rim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFF1AC"/>
        <stop offset="40%" stop-color="#E2B542"/>
        <stop offset="75%" stop-color="#8F6512"/>
        <stop offset="100%" stop-color="#F6D776"/>
      </linearGradient>
      <clipPath id="${p}_clip">
        <path d="${MONOLITH_INNER_PATH}"/>
      </clipPath>
    </defs>

    <path d="${MONOLITH_OUTER_PATH}" fill="url(#${p}_rim)"/>
    <path d="${MONOLITH_INNER_PATH}" fill="#110E08"/>

    <g clip-path="url(#${p}_clip)">
      <rect x="14" y="56" width="2.4" height="304" fill="#0B0C10"/>
      <rect x="16.4" y="56" width="2.6" height="304" fill="#E11D48"/>
      <rect x="19" y="56" width="2.4" height="304" fill="#D4AF37"/>

      <!-- Back Zone 1: Header -->
      <text x="26" y="34" font-family="${FONT_HEADING}" font-size="12" font-weight="bold" fill="#F8FAFC" letter-spacing="0.8">ESPORT SUMBAR</text>
      <text x="26" y="46" font-family="${FONT_MONO}" font-size="8.6" font-weight="bold" fill="#F6D776">+ TERVERIFIKASI EMAS</text>
      <text x="234" y="41" text-anchor="end" font-family="${FONT_DISPLAY}" font-size="22" fill="#F6D776">92</text>
      <path d="M 244 26 L 252 40 L 256 35 L 260 40 L 268 26 L 260 33 L 256 30 L 252 33 Z" fill="#FFF0A6"/>
      <line x1="22" y1="54" x2="278" y2="54" stroke="#F6D776" stroke-opacity="0.34" stroke-width="1"/>

      <!-- Back Zone 2: Structured Telemetry Rows -->
      ${[
        ["WILAYAH", "KOTA PADANG"],
        ["GAME", "MOBILE LEGENDS"],
        ["AFILIASI", "MINANG APEX"],
        ["REKOR", "24W - 6L (1640 PTS)"],
      ]
        .map(
          ([k, v], i) => `
        <text x="28" y="${78 + i * 28}" font-family="${FONT_MONO}" font-size="9.2" font-weight="bold" fill="#D8BC74">${k}</text>
        <text x="272" y="${78 + i * 28}" text-anchor="end" font-family="${FONT_HEADING}" font-size="12.5" font-weight="bold" fill="#FFFFFF">${v}</text>
        <line x1="28" y1="${87 + i * 28}" x2="272" y2="${87 + i * 28}" stroke="#F6D776" stroke-opacity="0.22" stroke-width="1"/>
      `
        )
        .join("")}

      <!-- Back Zone 3: Pure-White Quiet-Zone QR Code + TERVERIFIKASI EMAS Stamp -->
      <rect x="86" y="197" width="128" height="128" rx="12" fill="#FFFFFF"/>
      ${qrCells}

      <!-- Prominent Gold Seal Badge under QR -->
      <g transform="translate(52, 333)">
        <rect width="196" height="24" rx="12" fill="#241B08" stroke="#FFF1AC" stroke-width="1.4"/>
        <circle cx="15" cy="12" r="7" fill="#D4AF37"/>
        <path d="M 11.8 12 L 14 14.2 L 18 9.8" fill="none" stroke="#0B0C10" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="108" y="15.8" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.8" font-weight="bold" fill="#FFF7C2" letter-spacing="0.8">TERVERIFIKASI EMAS</text>
      </g>

      <!-- Back Zone 4: Registry Serial -->
      <line x1="22" y1="368" x2="278" y2="368" stroke="#F6D776" stroke-opacity="0.34" stroke-width="1"/>
      <text x="150" y="390" text-anchor="middle" font-family="${FONT_MONO}" font-size="9.5" font-weight="bold" fill="#D8BC74" letter-spacing="0.8">PINDAI QR · ESPORT SUMBAR REGISTRY</text>
    </g>
    <path d="${MONOLITH_INNER_PATH}" fill="none" stroke="#F6D776" stroke-opacity="0.68" stroke-width="1.5"/>
  `;
}

// =============================================================================
// SHARED CHROME & PROCEDURAL ESPORTS MOTION OVERLAYS
// =============================================================================
function renderEsportsMotionFrame({ width, height, theme, seriesNum, watermarkText, format }) {
  const isDark = theme === "dark";
  const strokeCol = isDark ? "#FFFFFF" : "#0B0C10";
  const wmOpacity = isDark ? "0.045" : "0.055";
  const slashOpacity = isDark ? "0.18" : "0.12";
  const hudCol = isDark ? "#64748B" : "#78716C";
  const wmY = format === "story" ? 1080 : 815;
  const wmSize = watermarkText.length > 8 ? 168 : 228;

  // Crosshair helper
  const cross = (x, y) => `
    <g stroke="${hudCol}" stroke-opacity="0.45" stroke-width="1.5">
      <line x1="${x - 10}" y1="${y}" x2="${x + 10}" y2="${y}"/>
      <line x1="${x}" y1="${y - 10}" x2="${x}" y2="${y + 10}"/>
    </g>
  `;

  return `
    <defs>
      <pattern id="halftoneGrid" width="18" height="18" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1.2" fill="${strokeCol}" fill-opacity="${isDark ? "0.07" : "0.05"}"/>
      </pattern>
      <linearGradient id="slashRed" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E11D48" stop-opacity="0.85"/>
        <stop offset="100%" stop-color="#E11D48" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="slashGold" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#D4AF37" stop-opacity="0.75"/>
        <stop offset="100%" stop-color="#D4AF37" stop-opacity="0"/>
      </linearGradient>
    </defs>

    <!-- Top Signature Marawa 3-Color Edge Strip -->
    <rect x="0" y="0" width="${Math.round(width * 0.34)}" height="${format === "story" ? 8 : 6}" fill="${isDark ? "#1B1F2A" : "#0B0C10"}"/>
    <rect x="${Math.round(width * 0.34)}" y="0" width="${Math.round(width * 0.32)}" height="${format === "story" ? 8 : 6}" fill="#D4AF37"/>
    <rect x="${Math.round(width * 0.66)}" y="0" width="${width - Math.round(width * 0.66)}" height="${format === "story" ? 8 : 6}" fill="#E11D48"/>

    <!-- Subtle Halftone Texture Corner Bands -->
    <rect x="0" y="${format === "story" ? 260 : 80}" width="220" height="320" fill="url(#halftoneGrid)"/>
    <rect x="${width - 220}" y="${height - 460}" width="220" height="320" fill="url(#halftoneGrid)"/>

    <!-- Kinetic Diagonal Esports Energy Slashes -->
    <polygon points="${width - 280},0 ${width},0 ${width - 140},340 ${width - 220},340" fill="url(#slashRed)" fill-opacity="${slashOpacity}"/>
    <polygon points="${width - 150},0 ${width - 96},0 ${width - 236},310 ${width - 260},310" fill="url(#slashGold)" fill-opacity="${slashOpacity}"/>
    <line x1="0" y1="${height - 290}" x2="360" y2="${height}" stroke="#E11D48" stroke-opacity="${isDark ? "0.22" : "0.14"}" stroke-width="2"/>
    <line x1="0" y1="${height - 255}" x2="290" y2="${height}" stroke="#D4AF37" stroke-opacity="${isDark ? "0.24" : "0.18"}" stroke-width="1.5"/>

    <!-- Giant Ghosted Background Display Watermark -->
    <text x="${width / 2}" y="${wmY}" text-anchor="middle" font-family="${FONT_DISPLAY}" font-size="${wmSize}" fill="none" stroke="${strokeCol}" stroke-opacity="${wmOpacity}" stroke-width="2.5" letter-spacing="8">${watermarkText}</text>

    <!-- Tactical Broadcast HUD Corner Crosshairs -->
    ${cross(38, format === "story" ? 278 : 74)}
    ${cross(width - 38, format === "story" ? 278 : 74)}
    ${cross(38, format === "story" ? 1595 : height - 74)}
    ${cross(width - 38, format === "story" ? 1595 : height - 74)}

    <!-- Subtle Vertical Edge Coordinate Tag (Left Gutter, safe margin) -->
    <text x="26" y="${format === "story" ? 1030 : 720}" text-anchor="middle" font-family="${FONT_MONO}" font-size="13" font-weight="bold" fill="${hudCol}" fill-opacity="0.55" letter-spacing="3" transform="rotate(-90 26 ${format === "story" ? 1030 : 720})">// ESB-SUMBAR-2026 · SERIES ${seriesNum}/08 · 19 KAB/KOTA</text>
  `;
}

function renderHeaderAndHeadline({
  width,
  format,
  theme,
  seriesTag,
  headlineLine1,
  headlineLine2Parts,
  subhook,
}) {
  const isDark = theme === "dark";
  const inkPrimary = isDark ? "#FFFFFF" : "#0B0C10";
  const inkMuted = isDark ? "#CBD5E1" : "#475569";

  const isStory = format === "story";
  const headerY = isStory ? 294 : 84;
  const tagBg = isDark ? "#131722" : "#0B0C10";
  const tagStroke = isDark ? "#D4AF37" : "#E11D48";
  const tagInk = isDark ? "#F6D776" : "#FFFFFF";

  const line1Y = isStory ? 438 : 210;
  const line2Y = isStory ? 524 : 288;
  const headlineSize = isStory ? 84 : 74;
  const barY = isStory ? 544 : 306;
  const subY = isStory ? 592 : 348;
  const subSize = isStory ? 26.5 : 24.5;

  const line2Tspans = headlineLine2Parts
    .map(
      (part, idx) =>
        `<tspan${idx > 0 ? ` dx="${isStory ? 22 : 19}"` : ""} fill="${part.color || inkPrimary}">${part.text.trim()}</tspan>`
    )
    .join("");

  return `
    <!-- Top Series Tag Pill (Right-Aligned, Logo composited on Left via Sharp) -->
    <g transform="translate(${width - 68 - 356}, ${headerY - 22})">
      <rect width="356" height="44" rx="22" fill="${tagBg}" stroke="${tagStroke}" stroke-opacity="0.72" stroke-width="1.6"/>
      <circle cx="24" cy="22" r="5.5" fill="#E11D48"/>
      <text x="190" y="27.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="16.5" font-weight="bold" fill="${tagInk}" letter-spacing="1.2">${seriesTag}</text>
    </g>

    <!-- Thin Editorial Rule below Header -->
    <line x1="68" y1="${headerY + 34}" x2="${width - 68}" y2="${headerY + 34}" stroke="${isDark ? "#2A3142" : "#D6D0C2"}" stroke-width="1.2"/>

    <!-- Hero Display Headline (Condensed Impact, 2 Tight Lines) -->
    <text x="68" y="${line1Y}" font-family="${FONT_DISPLAY}" font-size="${headlineSize}" fill="${inkPrimary}" letter-spacing="1.8">${headlineLine1}</text>
    <text x="68" y="${line2Y}" font-family="${FONT_DISPLAY}" font-size="${headlineSize}" letter-spacing="1.8">${line2Tspans}</text>

    <!-- Signature Crimson + Gold Motion Accent Bar -->
    <rect x="68" y="${barY}" width="64" height="6" rx="3" fill="#E11D48"/>
    <rect x="140" y="${barY}" width="28" height="6" rx="3" fill="#D4AF37"/>
    <rect x="176" y="${barY}" width="10" height="6" rx="3" fill="${isDark ? "#475569" : "#0B0C10"}"/>

    <!-- Crisp 1-Line Sub-Hook -->
    <text x="68" y="${subY}" font-family="${FONT_BODY}" font-size="${subSize}" font-weight="600" fill="${inkMuted}">${subhook}</text>
  `;
}

function renderPostFooter({ width, height, theme, pills }) {
  const isDark = theme === "dark";
  const pillY = 1146;
  const pillH = 52;
  const gap = 16;
  const totalW = width - 136; // 944px
  const pillW = Math.floor((totalW - gap * (pills.length - 1)) / pills.length);

  const pillsSvg = pills
    .map((p, i) => {
      const x = 68 + i * (pillW + gap);
      const accent = p.accent || (i === 0 ? "#E11D48" : i === 1 ? "#D4AF37" : "#38BDF8");
      return `
        <g transform="translate(${x}, ${pillY})">
          <rect width="${pillW}" height="${pillH}" rx="12" fill="${isDark ? "#131722" : "#0B0C10"}" stroke="${accent}" stroke-opacity="0.65" stroke-width="1.6"/>
          <rect x="0" y="10" width="5" height="32" rx="2.5" fill="${accent}"/>
          <text x="${pillW / 2 + 2}" y="33" text-anchor="middle" font-family="${FONT_HEADING}" font-size="20" font-weight="bold" fill="#FFFFFF" letter-spacing="0.6">${p.label}</text>
        </g>
      `;
    })
    .join("");

  return `
    ${pillsSvg}
    <line x1="68" y1="1226" x2="${width - 68}" y2="1226" stroke="${isDark ? "#2A3142" : "#CFC8B8"}" stroke-width="1.4"/>
    <text x="68" y="1266" font-family="${FONT_HEADING}" font-size="22" font-weight="bold" fill="${isDark ? "#FFFFFF" : "#0B0C10"}" letter-spacing="0.8">@esport.sumbar</text>
    <text x="${width / 2}" y="1265" text-anchor="middle" font-family="${FONT_MONO}" font-size="17" font-weight="bold" fill="${isDark ? "#F6D776" : "#B45309"}">esport-sumbar-v2.vercel.app</text>
    <!-- Marawa 3-color signature mark right -->
    <g transform="translate(${width - 68 - 72}, 1252)">
      <rect x="0" y="0" width="20" height="10" rx="2" fill="${isDark ? "#334155" : "#0B0C10"}"/>
      <rect x="26" y="0" width="20" height="10" rx="2" fill="#D4AF37"/>
      <rect x="52" y="0" width="20" height="10" rx="2" fill="#E11D48"/>
    </g>
    <!-- Bottom Edge Accent Strip -->
    <rect x="0" y="${height - 6}" width="${width}" height="6" fill="#0B0C10" fill-opacity="0.45"/>
  `;
}

function renderStoryCtaZone({ width, height, theme, ctaTitle, ctaSub, badgeText = "TAP LINK DI BIO / STICKER" }) {
  const isDark = theme === "dark";
  // STRICT SAFE ZONE: CTA box sits cleanly in Y: 1446..1598 (leaving Y: 1620..1920 100% CLEAR!)
  const boxY = 1446;
  const boxH = 152;
  const boxW = width - 136; // 944px

  return `
    <g transform="translate(68, ${boxY})">
      <rect width="${boxW}" height="${boxH}" rx="22" fill="${isDark ? "#121621" : "#0B0C10"}" stroke="#D4AF37" stroke-opacity="0.82" stroke-width="2.2"/>
      <!-- Left Marawa Vertical Accent -->
      <rect x="0" y="22" width="7" height="36" fill="#334155"/>
      <rect x="0" y="58" width="7" height="36" fill="#D4AF37"/>
      <rect x="0" y="94" width="7" height="36" fill="#E11D48"/>

      <!-- Top Micro Action Badge -->
      <rect x="34" y="20" width="332" height="32" rx="16" fill="#E11D48"/>
      <text x="200" y="41.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="15.5" font-weight="bold" fill="#FFFFFF" letter-spacing="1">${badgeText}</text>

      <!-- Handle Top-Right -->
      <text x="${boxW - 32}" y="42" text-anchor="end" font-family="${FONT_HEADING}" font-size="21" font-weight="bold" fill="#F6D776">@esport.sumbar</text>

      <!-- Main CTA Headline -->
      <text x="34" y="96" font-family="${FONT_DISPLAY}" font-size="38" fill="#FFFFFF" letter-spacing="1.2">${ctaTitle}</text>
      <!-- CTA Supporting Detail -->
      <text x="34" y="130" font-family="${FONT_MONO}" font-size="18.5" font-weight="bold" fill="#CBD5E1">${ctaSub}</text>

      <!-- Right Chevron Action Circle -->
      <circle cx="${boxW - 58}" cy="100" r="28" fill="#D4AF37"/>
      <path d="M ${boxW - 64} 90 L ${boxW - 52} 100 L ${boxW - 64} 110" fill="none" stroke="#0B0C10" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
    </g>

    <!-- Ultra-subtle bottom edge Marawa strip (Y: 1912..1920, completely outside UI interference) -->
    <rect x="0" y="${height - 8}" width="${Math.round(width * 0.34)}" height="8" fill="#1B1F2A"/>
    <rect x="${Math.round(width * 0.34)}" y="${height - 8}" width="${Math.round(width * 0.32)}" height="8" fill="#D4AF37"/>
    <rect x="${Math.round(width * 0.66)}" y="${height - 8}" width="${width - Math.round(width * 0.66)}" height="8" fill="#E11D48"/>
  `;
}

// =============================================================================
// 8 BESPOKE HERO VISUAL STAGE BUILDERS (Local stage coords: 944 x 740)
// =============================================================================

// 01: BRAND LAUNCH — Tri-Card Collector Fan + 8-Entity Ecosystem Ribbon
function buildHero01BrandLaunch() {
  const black = SPECIAL_SPECS[0];
  const legends = SPECIAL_SPECS[1];
  const pro = SPECIAL_SPECS[2];

  const entities = ["ATLET", "TIM", "PELATIH", "EO", "VENUE", "KOMUNITAS", "KAMPUS", "SEKOLAH"];
  const pillW = 109;
  const pillGap = 10;

  return `
    <defs>
      <radialGradient id="h01_aura" cx="50%" cy="46%" r="48%">
        <stop offset="0%" stop-color="#E11D48" stop-opacity="0.38"/>
        <stop offset="48%" stop-color="#D4AF37" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#0B0C10" stop-opacity="0"/>
      </radialGradient>
      <filter id="h01_sh" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="22" stdDeviation="18" flood-color="#000000" flood-opacity="0.78"/>
      </filter>
    </defs>

    <!-- Volumetric Arena Stage Aura & Tactical Rings -->
    <circle cx="472" cy="340" r="340" fill="url(#h01_aura)"/>
    <circle cx="472" cy="340" r="295" fill="none" stroke="#D4AF37" stroke-opacity="0.26" stroke-width="1.6" stroke-dasharray="8 10"/>
    <circle cx="472" cy="340" r="245" fill="none" stroke="#E11D48" stroke-opacity="0.24" stroke-width="1.2"/>

    <!-- Left Wing Card: PRO AERO-BLADE -->
    <g transform="translate(86, 138) rotate(-11) scale(0.96)" filter="url(#h01_sh)">
      ${renderSpecialCardSvg(pro, "h01_pro", { showVerifiedSeal: true, showCrown: false })}
    </g>

    <!-- Right Wing Card: LEGENDS AURORA -->
    <g transform="translate(572, 92) rotate(11) scale(0.96)" filter="url(#h01_sh)">
      ${renderSpecialCardSvg(legends, "h01_leg", { showVerifiedSeal: true, showCrown: true })}
    </g>

    <!-- Center Hero Foreground Card: BLACK CARD (#1) -->
    <g transform="translate(292, 66) scale(1.20)" filter="url(#h01_sh)">
      ${renderSpecialCardSvg(black, "h01_blk", { showVerifiedSeal: true, showCrown: true })}
    </g>

    <!-- Floating Live Badge Top-Left -->
    <g transform="translate(18, 22)">
      <rect width="232" height="58" rx="14" fill="#10131C" fill-opacity="0.92" stroke="#D4AF37" stroke-opacity="0.65" stroke-width="1.6"/>
      <text x="18" y="25" font-family="${FONT_MONO}" font-size="12.5" font-weight="bold" fill="#F6D776" letter-spacing="1">CAKUPAN RESMI</text>
      <text x="18" y="47" font-family="${FONT_HEADING}" font-size="21" font-weight="bold" fill="#FFFFFF">19 KAB &amp; KOTA</text>
    </g>

    <!-- Floating Live Badge Top-Right -->
    <g transform="translate(694, 22)">
      <rect width="232" height="58" rx="14" fill="#10131C" fill-opacity="0.92" stroke="#E11D48" stroke-opacity="0.75" stroke-width="1.6"/>
      <text x="18" y="25" font-family="${FONT_MONO}" font-size="12.5" font-weight="bold" fill="#FDA4AF" letter-spacing="1">STANDAR RATING</text>
      <text x="18" y="47" font-family="${FONT_HEADING}" font-size="21" font-weight="bold" fill="#FFFFFF">ESBR ANALITIK V2</text>
    </g>

    <!-- Bottom 8-Entity Ecosystem Strip -->
    <g transform="translate(0, 628)">
      <rect width="944" height="96" rx="18" fill="#10141F" fill-opacity="0.94" stroke="#2A3142" stroke-width="1.6"/>
      <text x="24" y="30" font-family="${FONT_MONO}" font-size="14" font-weight="bold" fill="#F6D776" letter-spacing="1.5">// 8 ENTITAS EKOSISTEM TERHUBUNG DALAM 1 PLATFORM</text>
      ${entities
        .map((e, i) => {
          const x = 16 + i * (pillW + pillGap);
          const col = i < 4 ? "#E11D48" : "#D4AF37";
          return `
            <rect x="${x}" y="45" width="${pillW}" height="36" rx="8" fill="#181D2B" stroke="${col}" stroke-opacity="0.55" stroke-width="1.3"/>
            <text x="${x + pillW / 2}" y="68" text-anchor="middle" font-family="${FONT_HEADING}" font-size="14" font-weight="bold" fill="#FFFFFF">${e}</text>
          `;
        })
        .join("")}
    </g>
  `;
}

// 02: KARTU MARAWA 5:7 & LENCANA VERIFIKASI EMAS V16 (Front + Back QR + Callouts)
function buildHero02MarawaVerified() {
  const rarities = [
    { name: "ROOKIE", sub: "Bronze", col: "#E5AA80" },
    { name: "CONTENDER", sub: "Silver", col: "#CBD5E1" },
    { name: "ELITE", sub: "24K Gold", col: "#F6D776" },
    { name: "LEGEND", sub: "Carbon", col: "#E11D48" },
  ];

  return `
    <defs>
      <radialGradient id="h02_glow" cx="50%" cy="44%" r="50%">
        <stop offset="0%" stop-color="#D4AF37" stop-opacity="0.34"/>
        <stop offset="55%" stop-color="#E11D48" stop-opacity="0.14"/>
        <stop offset="100%" stop-color="#0B0C10" stop-opacity="0"/>
      </radialGradient>
      <filter id="h02_sh" x="-15%" y="-15%" width="130%" height="130%">
        <feDropShadow dx="0" dy="20" stdDeviation="16" flood-color="#000000" flood-opacity="0.76"/>
      </filter>
    </defs>

    <circle cx="472" cy="326" r="340" fill="url(#h02_glow)"/>

    <!-- Callout Banner Top: 3 V16 Gold Verified Seal Proofs -->
    <g transform="translate(0, 10)">
      <rect width="944" height="58" rx="14" fill="#181308" fill-opacity="0.94" stroke="#F6D776" stroke-opacity="0.75" stroke-width="1.6"/>
      <circle cx="32" cy="29" r="14" fill="#D4AF37"/>
      <path d="M 25.5 29 L 30 33.5 L 38.5 24.5" fill="none" stroke="#0B0C10" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="58" y="35" font-family="${FONT_HEADING}" font-size="20" font-weight="bold" fill="#FFF7C2" letter-spacing="0.6">3 LAPIS SEGEL EMAS V16: FOTO PORTRAIT  ·  CEKLIS NAMA  ·  QR PUBLIK</text>
    </g>

    <!-- Front Face Marawa 5:7 (Left Hero, 342x479 at scale 1.14, X: 14..356) -->
    <g transform="translate(14, 102) scale(1.14)" filter="url(#h02_sh)">
      ${renderMarawaMonolithFrontSvg("h02_front")}
    </g>

    <!-- Back Face Marawa 5:7 (Right Hero, 342x479 at scale 1.14, X: 588..930) -->
    <g transform="translate(588, 102) scale(1.14)" filter="url(#h02_sh)">
      ${renderMarawaMonolithBackSvg("h02_back")}
    </g>

    <!-- CLEAN CENTER CORRIDOR CALLOUTS (X: 374..570, ZERO CARD OVERLAP!) -->
    <!-- Callout 1: Portrait VERIFIED Seal -> Arrow LEFT to Portrait Top-Right -->
    <g transform="translate(374, 152)">
      <rect width="196" height="72" rx="14" fill="#13110A" stroke="#FFF1AC" stroke-width="1.8"/>
      <text x="98" y="29" text-anchor="middle" font-family="${FONT_MONO}" font-size="13" font-weight="bold" fill="#FFF7C2">01 · SEGEL FOTO</text>
      <text x="98" y="52" text-anchor="middle" font-family="${FONT_BODY}" font-size="13.5" font-weight="600" fill="#E2E8F0">Lencana VERIFIED</text>
      <path d="M 0 36 L -142 36" stroke="#FFF1AC" stroke-width="2.2" stroke-dasharray="5 4"/>
      <circle cx="-142" cy="36" r="5" fill="#FFF1AC"/>
    </g>

    <!-- Callout 2: Inline Gold Check beside Name -> Arrow LEFT to Checkmark -->
    <g transform="translate(374, 362)">
      <rect width="196" height="72" rx="14" fill="#13110A" stroke="#F6D776" stroke-width="1.8"/>
      <text x="98" y="29" text-anchor="middle" font-family="${FONT_MONO}" font-size="13" font-weight="bold" fill="#F6D776">02 · CEKLIS NAMA</text>
      <text x="98" y="52" text-anchor="middle" font-family="${FONT_BODY}" font-size="13.5" font-weight="600" fill="#E2E8F0">Inline Gold Check</text>
      <path d="M 0 36 L -82 36" stroke="#F6D776" stroke-width="2.2" stroke-dasharray="5 4"/>
      <circle cx="-82" cy="36" r="5" fill="#F6D776"/>
    </g>

    <!-- Callout 3: Back QR TERVERIFIKASI EMAS -> Arrow RIGHT to Back Stamp -->
    <g transform="translate(374, 466)">
      <rect width="196" height="72" rx="14" fill="#0C1714" stroke="#10B981" stroke-width="1.8"/>
      <text x="98" y="29" text-anchor="middle" font-family="${FONT_MONO}" font-size="13" font-weight="bold" fill="#6EE7B7">03 · QR VALIDASI</text>
      <text x="98" y="52" text-anchor="middle" font-family="${FONT_BODY}" font-size="13.5" font-weight="600" fill="#E2E8F0">Terverifikasi Emas</text>
      <path d="M 196 36 L 268 36" stroke="#6EE7B7" stroke-width="2.2" stroke-dasharray="5 4"/>
      <circle cx="268" cy="36" r="5" fill="#6EE7B7"/>
    </g>

    <!-- Bottom 4 Standard Materiality Strip -->
    <g transform="translate(0, 634)">
      <rect width="944" height="90" rx="16" fill="#10141F" fill-opacity="0.94" stroke="#2A3142" stroke-width="1.5"/>
      <text x="24" y="28" font-family="${FONT_MONO}" font-size="13.5" font-weight="bold" fill="#94A3B8" letter-spacing="1.4">// 4 MATERIAL STANDAR MARAWA MONOLITH (RASIO FISIK 5:7)</text>
      ${rarities
        .map((r, i) => {
          const w = 216;
          const x = 18 + i * (w + 15);
          return `
            <rect x="${x}" y="40" width="${w}" height="38" rx="9" fill="#171C28" stroke="${r.col}" stroke-opacity="0.7" stroke-width="1.4"/>
            <circle cx="${x + 20}" cy="59" r="6" fill="${r.col}"/>
            <text x="${x + 36}" y="64" font-family="${FONT_HEADING}" font-size="16" font-weight="bold" fill="#FFFFFF">${r.name}</text>
            <text x="${x + w - 14}" y="63.5" text-anchor="end" font-family="${FONT_MONO}" font-size="12.5" fill="${r.col}">${r.sub}</text>
          `;
        })
        .join("")}
    </g>
  `;
}

// 03: 5 KASTA KARTU HOLOGRAM KHUSUS ADMIN (Tiered Championship Podium of All 5 Real Silhouettes)
function buildHero03FiveHologram() {
  const [black, legends, pro, official, goldEsb] = SPECIAL_SPECS;

  const renderCardTile = (spec, x, y, scale, id) => {
    const w = 300 * scale;
    const h = 420 * scale;
    const pillW = 214;
    return `
      <g transform="translate(${x}, ${y})">
        <!-- Rank Pill Above (Clear above crown!) -->
        <rect x="${w / 2 - pillW / 2}" y="-42" width="${pillW}" height="28" rx="14" fill="#0B0C10" stroke="${spec.accent}" stroke-width="1.6"/>
        <text x="${w / 2}" y="-23.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="12.5" font-weight="bold" fill="${spec.text}" letter-spacing="0.8">KASTA ${spec.rank} · ${spec.code}</text>
        <!-- Real Chassis -->
        <g transform="scale(${scale})" filter="url(#h03_sh)">
          ${renderSpecialCardSvg(spec, id, { showVerifiedSeal: true, showCrown: true })}
        </g>
        <!-- Label Below -->
        <text x="${w / 2}" y="${h + 21}" text-anchor="middle" font-family="${FONT_HEADING}" font-size="15" font-weight="bold" fill="${spec.accent}">${spec.sub}</text>
      </g>
    `;
  };

  return `
    <defs>
      <radialGradient id="h03_aura" cx="50%" cy="38%" r="54%">
        <stop offset="0%" stop-color="#F4D37E" stop-opacity="0.34"/>
        <stop offset="42%" stop-color="#A855F7" stop-opacity="0.22"/>
        <stop offset="76%" stop-color="#38BDF8" stop-opacity="0.14"/>
        <stop offset="100%" stop-color="#0B0C10" stop-opacity="0"/>
      </radialGradient>
      <filter id="h03_sh" x="-18%" y="-18%" width="136%" height="136%">
        <feDropShadow dx="0" dy="18" stdDeviation="14" flood-color="#000000" flood-opacity="0.78"/>
      </filter>
    </defs>

    <circle cx="472" cy="310" r="360" fill="url(#h03_aura)"/>

    <!-- TOP ROW (Kasta #2 LEGENDS | Kasta #1 BLACK CARD elevated center | Kasta #3 PRO) -->
    ${renderCardTile(legends, 62, 54, 0.65, "h03_c2")}
    ${renderCardTile(pro, 687, 54, 0.65, "h03_c3")}
    ${renderCardTile(black, 367, 46, 0.70, "h03_c1")}

    <!-- BOTTOM ROW (Kasta #4 OFFICIAL | Kasta #5 GOLD ESB — generous clear gap below top row!) -->
    ${renderCardTile(official, 160, 444, 0.62, "h03_c4")}
    ${renderCardTile(goldEsb, 598, 444, 0.62, "h03_c5")}

    <!-- Center Governance Crest between #4 and #5 -->
    <g transform="translate(388, 476)">
      <rect width="168" height="202" rx="18" fill="#10131C" fill-opacity="0.94" stroke="#D4AF37" stroke-opacity="0.7" stroke-width="1.6"/>
      <circle cx="84" cy="52" r="28" fill="#E11D48" fill-opacity="0.2" stroke="#E11D48" stroke-width="1.8"/>
      <path d="M 69 44 L 78 60 L 84 53 L 90 60 L 99 44 L 91 52 L 84 48 L 77 52 Z" fill="#F6D776"/>
      <text x="84" y="104" text-anchor="middle" font-family="${FONT_HEADING}" font-size="16.5" font-weight="bold" fill="#FFFFFF">OTORITAS</text>
      <text x="84" y="125" text-anchor="middle" font-family="${FONT_HEADING}" font-size="16.5" font-weight="bold" fill="#F6D776">ADMIN RESMI</text>
      <line x1="24" y1="140" x2="144" y2="140" stroke="#2A3142" stroke-width="1.2"/>
      <text x="84" y="162" text-anchor="middle" font-family="${FONT_MONO}" font-size="11.5" font-weight="bold" fill="#CBD5E1">ANTI-MANIPULASI</text>
      <text x="84" y="180" text-anchor="middle" font-family="${FONT_MONO}" font-size="11" fill="#6EE7B7">TAMPIL GLOBAL</text>
    </g>
  `;
}

// 04: KLUB MULTI-DIVISI & WAJIB 1 GAME (Editorial Warm Bone #F6F4EE)
function buildHero04MultiDivision() {
  const divisions = [
    { game: "MLBB", color: "#E11D48", ovr: "89", roster: "6 Atlet MLBB", id: "ESB-SB-TM-101", role: "Divisi Utama" },
    { game: "VALORANT", color: "#2563EB", ovr: "84", roster: "5 Atlet VAL", id: "ESB-SB-TM-102", role: "Divisi FPS" },
    { game: "PUBG MOBILE", color: "#D97706", ovr: "81", roster: "5 Atlet PUBGM", id: "ESB-SB-TM-103", role: "Divisi Battle" },
    { game: "FREE FIRE", color: "#059669", ovr: "86", roster: "5 Atlet FF", id: "ESB-SB-TM-104", role: "Divisi Cepat" },
  ];

  const cardW = 456;
  const cardH = 196;
  const colGap = 32;
  const rowGap = 24;

  const cardsSvg = divisions
    .map((d, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = col * (cardW + colGap);
      const y = 190 + row * (cardH + rowGap);
      return `
        <g transform="translate(${x}, ${y})">
          <rect width="${cardW}" height="${cardH}" rx="18" fill="#FFFFFF" stroke="#D2CBB9" stroke-width="2"/>
          <rect x="0" y="0" width="${cardW}" height="10" rx="5" fill="${d.color}"/>

          <!-- Game Badge -->
          <rect x="22" y="26" width="184" height="32" rx="16" fill="${d.color}" fill-opacity="0.12" stroke="${d.color}" stroke-width="1.4"/>
          <text x="114" y="47.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="14" font-weight="bold" fill="${d.color}">DIVISI ${d.game}</text>

          <!-- Independent OVR Module -->
          <rect x="${cardW - 102}" y="22" width="80" height="58" rx="12" fill="#0B0C10"/>
          <text x="${cardW - 62}" y="53" text-anchor="middle" font-family="${FONT_DISPLAY}" font-size="32" fill="#F6D776">${d.ovr}</text>
          <text x="${cardW - 62}" y="72" text-anchor="middle" font-family="${FONT_MONO}" font-size="11" font-weight="bold" fill="#94A3B8">OVR</text>

          <!-- Division Title & ID -->
          <text x="22" y="94" font-family="${FONT_HEADING}" font-size="23" font-weight="bold" fill="#0B0C10">Minang Apex ${d.game === "PUBG MOBILE" ? "PUBGM" : d.game}</text>
          <text x="22" y="117" font-family="${FONT_MONO}" font-size="13.5" font-weight="bold" fill="#64748B">Kartu Marawa Terpisah · ${d.id}</text>

          <!-- Bottom Two Structured Info Pills -->
          <rect x="22" y="134" width="194" height="44" rx="10" fill="#F6F4EE" stroke="#DDD6C7" stroke-width="1.2"/>
          <circle cx="42" cy="156" r="7" fill="${d.color}"/>
          <text x="58" y="162" font-family="${FONT_HEADING}" font-size="16" font-weight="bold" fill="#0B0C10">${d.roster}</text>

          <rect x="228" y="134" width="206" height="44" rx="10" fill="#0B0C10"/>
          <text x="331" y="161" text-anchor="middle" font-family="${FONT_MONO}" font-size="13.5" font-weight="bold" fill="#F6D776">RATING INDEPENDEN</text>
        </g>
      `;
    })
    .join("");

  return `
    <!-- Top Master Club Owner Monolith -->
    <g transform="translate(82, 10)">
      <rect width="780" height="130" rx="20" fill="#0B0C10" stroke="#D4AF37" stroke-width="2.6"/>
      <!-- Marawa Left Bar -->
      <rect x="0" y="18" width="8" height="31" fill="#334155"/>
      <rect x="0" y="49" width="8" height="31" fill="#D4AF37"/>
      <rect x="0" y="80" width="8" height="31" fill="#E11D48"/>

      <rect x="28" y="20" width="194" height="30" rx="15" fill="#D4AF37" fill-opacity="0.18" stroke="#D4AF37" stroke-width="1.3"/>
      <text x="125" y="40" text-anchor="middle" font-family="${FONT_MONO}" font-size="13.5" font-weight="bold" fill="#F6D776">1 PEMILIK KLUB</text>

      <rect x="524" y="20" width="228" height="30" rx="15" fill="#E11D48"/>
      <text x="638" y="40" text-anchor="middle" font-family="${FONT_MONO}" font-size="13.5" font-weight="bold" fill="#FFFFFF">+ DIVISI TANPA BATAS</text>

      <text x="28" y="88" font-family="${FONT_DISPLAY}" font-size="36" fill="#FFFFFF" letter-spacing="1.4">MINANG APEX ESPORTS</text>
      <text x="28" y="114" font-family="${FONT_BODY}" font-size="17" font-weight="600" fill="#CBD5E1">Satu identitas klub resmi · Co-Manager bersama · 1-klik pindah divisi</text>
    </g>

    <!-- Precision Architectural Tree Connectors -->
    <path d="M 472 140 L 472 164 M 228 164 L 716 164 M 228 164 L 228 190 M 716 164 L 716 190" fill="none" stroke="#0B0C10" stroke-width="3"/>
    <circle cx="228" cy="188" r="6" fill="#E11D48"/>
    <circle cx="716" cy="188" r="6" fill="#2563EB"/>

    <!-- 2x2 Independent Game Divisions Grid -->
    ${cardsSvg}

    <!-- Strict Same-Game Governance Callout Strip -->
    <g transform="translate(0, 628)">
      <rect width="944" height="96" rx="18" fill="#0B0C10" stroke="#E11D48" stroke-width="2.4"/>
      <rect x="22" y="24" width="224" height="48" rx="12" fill="#E11D48"/>
      <text x="134" y="54.5" text-anchor="middle" font-family="${FONT_HEADING}" font-size="19" font-weight="bold" fill="#FFFFFF" letter-spacing="0.8">WAJIB 1 GAME SAMA</text>
      <text x="268" y="45" font-family="${FONT_HEADING}" font-size="21" font-weight="bold" fill="#FFFFFF">Roster Atlet &amp; Pelatih Tervalidasi Otomatis</text>
      <text x="268" y="72" font-family="${FONT_BODY}" font-size="16.5" fill="#CBD5E1">Mencegah pemain lintas game tercampur dan menjaga kemurnian OVR tiap divisi.</text>
    </g>
  `;
}

// 05: PETA GEOSPASIAL 19 WILAYAH SUMATERA BARAT (Direct from sumbar-map-geometry.ts)
function buildHero05SumbarMap(geom) {
  const { NEIGHBOR_SUMATRA_BACKDROP, MENTAWAI_FRAME, SUMBAR_REGION_GEOMETRIES } = geom;

  const tierFill = {
    PDG: "#E11D48",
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
    MTW: "#9F1239",
    PPJ: "#E11D48",
    PRM: "#D4AF37",
    SLK: "#D4AF37",
    SWL: "#C89B2B",
  };

  const neighborsSvg = NEIGHBOR_SUMATRA_BACKDROP.map((n) => {
    const lx = n.id === "sumut" ? 286 : n.labelX;
    const ly = n.id === "sumut" ? 36 : n.labelY;
    return `
      <path d="${n.path}" fill="#141824" stroke="#242C40" stroke-width="1.3"/>
      <text x="${lx}" y="${ly}" text-anchor="middle" font-family="${FONT_MONO}" font-size="14" font-weight="bold" fill="#475569" letter-spacing="2.5">${n.label}</text>
    `;
  }).join("");

  const regionsSvg = SUMBAR_REGION_GEOMETRIES.map((r) => {
    const fill = tierFill[r.code] || "#2A2135";
    const stroke = r.isCapital ? "#FFF1AC" : r.type === "kota" ? "#F6D776" : "#94A3B8";
    const strokeW = r.isCapital ? 2.8 : r.type === "kota" ? 2 : 1.2;
    const isCity = r.type === "kota";
    const labelX = r.isCapital ? r.labelX + 10 : r.labelX;
    const labelY = r.isCapital ? r.labelY + 14 : r.labelY;
    return `
      <path d="${r.path}" fill="${fill}" fill-opacity="${isCity ? 0.96 : 0.86}" stroke="${stroke}" stroke-width="${strokeW}" stroke-linejoin="round"/>
      ${
        r.isCapital
          ? `<circle cx="${r.markerX}" cy="${r.markerY}" r="14" fill="#F6D776" fill-opacity="0.32"/>
             <circle cx="${r.markerX}" cy="${r.markerY}" r="5" fill="#FFFFFF" stroke="#E11D48" stroke-width="2.2"/>`
          : isCity && r.markerX
          ? `<circle cx="${r.markerX}" cy="${r.markerY}" r="3.8" fill="#FFF1AC"/>`
          : ""
      }
      <text x="${labelX}" y="${labelY}" text-anchor="middle" font-family="${FONT_HEADING}" font-size="${isCity ? 13 : 11.5}" font-weight="bold" fill="${isCity ? "#FFFFFF" : "#E2E8F0"}">${r.shortLabel}</text>
    `;
  }).join("");

  // Map container: 944 x 608 (we center the 760x640 map cleanly at scale 0.91 => 691 x 582 inside a crisp tactical console!)
  return `
    <g transform="translate(0, 6)">
      <rect width="944" height="606" rx="24" fill="#0B0F18" fill-opacity="0.95" stroke="#D4AF37" stroke-opacity="0.55" stroke-width="2"/>

      <!-- Left Authentic 19-Region Map Viewport (scaled 0.90 = 684 x 576) -->
      <g transform="translate(18, 15) scale(0.90)">
        <rect x="0" y="0" width="760" height="640" rx="18" fill="#0A0E16" stroke="#242C40" stroke-width="1.6"/>
        <g stroke="#1C2436" stroke-width="1">
          <line x1="0" y1="160" x2="760" y2="160"/>
          <line x1="0" y1="320" x2="760" y2="320"/>
          <line x1="0" y1="480" x2="760" y2="480"/>
          <line x1="190" y1="0" x2="190" y2="640"/>
          <line x1="380" y1="0" x2="380" y2="640"/>
          <line x1="570" y1="0" x2="570" y2="640"/>
        </g>

        ${neighborsSvg}

        <text x="148" y="218" text-anchor="middle" font-family="${FONT_MONO}" font-size="13.5" font-weight="bold" fill="#334155" letter-spacing="3">SAMUDERA HINDIA</text>

        <!-- Mentawai Archipelago Frame -->
        <rect x="${MENTAWAI_FRAME.x}" y="${MENTAWAI_FRAME.y}" width="${MENTAWAI_FRAME.width}" height="${MENTAWAI_FRAME.height}" rx="16" fill="#0E1524" fill-opacity="0.92" stroke="#D4AF37" stroke-opacity="0.65" stroke-width="1.8" stroke-dasharray="6 4"/>
        <text x="${MENTAWAI_FRAME.titleX}" y="${MENTAWAI_FRAME.titleY}" font-family="${FONT_MONO}" font-size="12.5" font-weight="bold" fill="#F6D776" letter-spacing="1.2">KEP. MENTAWAI (MTW)</text>
        <path d="${MENTAWAI_FRAME.corridorPath}" fill="none" stroke="#F6D776" stroke-opacity="0.75" stroke-width="2" stroke-dasharray="5 5"/>

        ${regionsSvg}

        <!-- Compact Legend Top-Left inside Ocean -->
        <g transform="translate(18, 18)">
          <rect width="234" height="86" rx="12" fill="#0B0C10" fill-opacity="0.92" stroke="#2D364C" stroke-width="1.4"/>
          <text x="14" y="24" font-family="${FONT_MONO}" font-size="11.5" font-weight="bold" fill="#F6D776">SUMATERA BARAT · 19</text>
          <circle cx="22" cy="46" r="5.5" fill="#E11D48" stroke="#FFF1AC" stroke-width="1.6"/>
          <text x="36" y="50" font-family="${FONT_BODY}" font-size="12.5" font-weight="600" fill="#F8FAFC">7 Kota Hub Kompetisi</text>
          <rect x="17" y="61" width="11" height="11" rx="2.5" fill="#6B1D34" stroke="#94A3B8" stroke-width="1.1"/>
          <text x="36" y="71" font-family="${FONT_BODY}" font-size="12.5" fill="#CBD5E1">12 Kabupaten &amp; Mentawai</text>
        </g>
      </g>

      <!-- Right Vertical Tactical Telemetry Column (X: 716..926, W: 210) -->
      <g transform="translate(718, 22)">
        <rect width="208" height="122" rx="14" fill="#151926" stroke="#E11D48" stroke-opacity="0.7" stroke-width="1.5"/>
        <text x="18" y="30" font-family="${FONT_MONO}" font-size="12" font-weight="bold" fill="#FDA4AF">TOTAL WILAYAH</text>
        <text x="18" y="84" font-family="${FONT_DISPLAY}" font-size="54" fill="#FFFFFF">19</text>
        <text x="18" y="108" font-family="${FONT_HEADING}" font-size="14.5" font-weight="bold" fill="#CBD5E1">KABUPATEN &amp; KOTA</text>

        <rect y="138" width="208" height="118" rx="14" fill="#151926" stroke="#D4AF37" stroke-opacity="0.65" stroke-width="1.5"/>
        <text x="18" y="168" font-family="${FONT_MONO}" font-size="12" font-weight="bold" fill="#F6D776">HUB PERKOTAAN</text>
        <text x="18" y="218" font-family="${FONT_DISPLAY}" font-size="48" fill="#F6D776">7 KOTA</text>
        <text x="18" y="242" font-family="${FONT_BODY}" font-size="13" fill="#CBD5E1">PDG · BKT · PYK · SLK+</text>

        <rect y="272" width="208" height="118" rx="14" fill="#151926" stroke="#38BDF8" stroke-opacity="0.55" stroke-width="1.5"/>
        <text x="18" y="302" font-family="${FONT_MONO}" font-size="12" font-weight="bold" fill="#7DD3FC">DARAT &amp; LAUT</text>
        <text x="18" y="352" font-family="${FONT_DISPLAY}" font-size="48" fill="#FFFFFF">12 KAB</text>
        <text x="18" y="376" font-family="${FONT_BODY}" font-size="13" fill="#CBD5E1">Hingga Kep. Mentawai</text>

        <rect y="406" width="208" height="156" rx="14" fill="#181216" stroke="#E11D48" stroke-opacity="0.55" stroke-width="1.5"/>
        <text x="18" y="434" font-family="${FONT_MONO}" font-size="12" font-weight="bold" fill="#F6D776">KLASEMEN DAERAH</text>
        <text x="18" y="464" font-family="${FONT_HEADING}" font-size="16" font-weight="bold" fill="#FFFFFF">1. Kota Padang</text>
        <text x="18" y="490" font-family="${FONT_HEADING}" font-size="16" font-weight="bold" fill="#FFFFFF">2. Bukittinggi</text>
        <text x="18" y="516" font-family="${FONT_HEADING}" font-size="16" font-weight="bold" fill="#FFFFFF">3. Payakumbuh</text>
        <text x="18" y="544" font-family="${FONT_MONO}" font-size="11.5" fill="#6EE7B7">LIVE PER WILAYAH</text>
      </g>
    </g>

    <!-- Bottom Regional Unity Bar -->
    <g transform="translate(0, 632)">
      <rect width="944" height="92" rx="16" fill="#121622" fill-opacity="0.95" stroke="#2A3142" stroke-width="1.6"/>
      <rect x="20" y="22" width="186" height="48" rx="10" fill="#D4AF37"/>
      <text x="113" y="52.5" text-anchor="middle" font-family="${FONT_HEADING}" font-size="18.5" font-weight="bold" fill="#0B0C10">100% SUMBAR</text>
      <text x="228" y="44" font-family="${FONT_HEADING}" font-size="21" font-weight="bold" fill="#FFFFFF">Filter Atlet, Tim, Turnamen &amp; Venue Berdasarkan Daerah</text>
      <text x="228" y="70" font-family="${FONT_BODY}" font-size="16.5" fill="#94A3B8">Bawa nama kabupaten atau kotamu naik ke puncak klasemen Sumatera Barat.</text>
    </g>
  `;
}

// 06: SISTEM RATING ANALITIK ESBR V2 (Editorial Warm Bone #F6F4EE)
function buildHero06EsbrV2() {
  const R = 132;
  const C_LEN = 2 * Math.PI * R;
  const segs = [
    { code: "MEC", name: "Mechanic &amp; Eksekusi", pct: 40, color: "#E11D48", desc: "KDA, akurasi, dan dampak duel individu." },
    { code: "PRF", name: "Performance Match", pct: 30, color: "#C89B2B", desc: "Hasil menang-kalah &amp; kontribusi tim." },
    { code: "MAC", name: "Macro &amp; Objektif", pct: 20, color: "#0F172A", desc: "Rotasi, kontrol map, dan disiplin tim." },
    { code: "MNT", name: "Mentality &amp; Stabil", pct: 10, color: "#059669", desc: "Konsistensi di laga krusial turnamen." },
  ];

  let offset = 0;
  const arcs = segs
    .map((s) => {
      const len = (s.pct / 100) * C_LEN - 7;
      const dashOffset = -offset;
      offset += (s.pct / 100) * C_LEN;
      return `<circle cx="196" cy="214" r="${R}" fill="none" stroke="${s.color}" stroke-width="46" stroke-dasharray="${len.toFixed(1)} ${(C_LEN - len).toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}" transform="rotate(-90 196 214)"/>`;
    })
    .join("");

  const barsSvg = segs
    .map((s, i) => {
      const y = 26 + i * 116;
      const barW = Math.round((s.pct / 40) * 432);
      return `
        <g transform="translate(422, ${y})">
          <rect width="522" height="100" rx="16" fill="#FFFFFF" stroke="#D5CEBE" stroke-width="1.8"/>
          <rect x="0" y="0" width="9" height="100" rx="4.5" fill="${s.color}"/>
          <rect x="24" y="16" width="66" height="30" rx="7" fill="${s.color}"/>
          <text x="57" y="36.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="15" font-weight="bold" fill="#FFFFFF">${s.code}</text>
          <text x="104" y="37" font-family="${FONT_HEADING}" font-size="21" font-weight="bold" fill="#0B0C10">${s.name}</text>
          <text x="498" y="42" text-anchor="end" font-family="${FONT_DISPLAY}" font-size="34" fill="${s.color}">${s.pct}%</text>
          <text x="24" y="65" font-family="${FONT_BODY}" font-size="14.5" fill="#475569">${s.desc}</text>
          <rect x="24" y="76" width="474" height="10" rx="5" fill="#EAE4D7"/>
          <rect x="24" y="76" width="${barW}" height="10" rx="5" fill="${s.color}"/>
        </g>
      `;
    })
    .join("");

  return `
    <!-- Left Giant ESBR Donut Module -->
    <g transform="translate(0, 26)">
      <rect width="394" height="448" rx="22" fill="#FFFFFF" stroke="#D5CEBE" stroke-width="2"/>
      ${arcs}
      <circle cx="196" cy="214" r="98" fill="#0B0C10"/>
      <text x="196" y="182" text-anchor="middle" font-family="${FONT_MONO}" font-size="14.5" font-weight="bold" fill="#F6D776" letter-spacing="2">ESBR ENGINE V2</text>
      <text x="196" y="236" text-anchor="middle" font-family="${FONT_DISPLAY}" font-size="60" fill="#FFFFFF">OVR</text>
      <text x="196" y="264" text-anchor="middle" font-family="${FONT_MONO}" font-size="14" font-weight="bold" fill="#94A3B8">SKALA 0 - 99</text>

      <!-- Formula Strip at Bottom of Donut Card -->
      <rect x="20" y="384" width="354" height="44" rx="10" fill="#0B0C10"/>
      <text x="197" y="411" text-anchor="middle" font-family="${FONT_MONO}" font-size="13.5" font-weight="bold" fill="#F6D776">0.4 MEC + 0.3 PRF + 0.2 MAC + 0.1 MNT</text>
    </g>

    <!-- Right 4-Pillar Weight Breakdown Cards -->
    ${barsSvg}

    <!-- Bottom Dual Protection Guarantee Cards (Obsidian High-Contrast) -->
    <g transform="translate(0, 504)">
      <rect width="460" height="218" rx="20" fill="#0B0C10" stroke="#E11D48" stroke-width="2.2"/>
      <rect x="26" y="24" width="246" height="32" rx="16" fill="#E11D48"/>
      <text x="149" y="45" text-anchor="middle" font-family="${FONT_MONO}" font-size="14" font-weight="bold" fill="#FFFFFF">ZERO SINGLE-GAME DROP</text>
      <text x="26" y="96" font-family="${FONT_DISPLAY}" font-size="32" fill="#FFFFFF">1 KALAH TIDAK JATUH</text>
      <text x="26" y="132" font-family="${FONT_BODY}" font-size="17.5" fill="#CBD5E1">Satu pertandingan buruk atau beda level</text>
      <text x="26" y="158" font-family="${FONT_BODY}" font-size="17.5" fill="#CBD5E1">lawan tidak langsung menjatuhkan OVR.</text>
      <text x="26" y="194" font-family="${FONT_MONO}" font-size="14" font-weight="bold" fill="#F6D776">ADIL UNTUK ATLET, TIM &amp; PELATIH</text>
    </g>

    <g transform="translate(484, 504)">
      <rect width="460" height="218" rx="20" fill="#0B0C10" stroke="#D4AF37" stroke-width="2.2"/>
      <rect x="26" y="24" width="246" height="32" rx="16" fill="#D4AF37"/>
      <text x="149" y="45" text-anchor="middle" font-family="${FONT_MONO}" font-size="14" font-weight="bold" fill="#0B0C10">ANTI-SPIKE PROGRESSION</text>
      <text x="26" y="96" font-family="${FONT_DISPLAY}" font-size="32" fill="#F6D776">NAIK DARI KONSISTENSI</text>
      <text x="26" y="132" font-family="${FONT_BODY}" font-size="17.5" fill="#CBD5E1">Plafon tier turnamen menjaga kualitas</text>
      <text x="26" y="158" font-family="${FONT_BODY}" font-size="17.5" fill="#CBD5E1">rating agar tidak dimanipulasi instan.</text>
      <text x="26" y="194" font-family="${FONT_MONO}" font-size="14" font-weight="bold" fill="#6EE7B7">BERBASIS DATA LAGA RESMI</text>
    </g>
  `;
}

// 07: TURNAMEN EO RESMI, BOOKING VENUE/WARNET & BERITA SOSIAL (Obsidian Broadcast)
function buildHero07TournamentVenueNews() {
  return `
    <!-- TOP MODULE: TURNAMEN EO RESMI & LIVE BRACKET (Full Width 944 x 332) -->
    <g transform="translate(0, 8)">
      <rect width="944" height="334" rx="22" fill="#10141F" fill-opacity="0.96" stroke="#E11D48" stroke-opacity="0.72" stroke-width="2"/>
      <rect x="26" y="22" width="218" height="34" rx="17" fill="#E11D48"/>
      <text x="135" y="44.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="14.5" font-weight="bold" fill="#FFFFFF">01 · TURNAMEN EO RESMI</text>

      <rect x="700" y="22" width="218" height="34" rx="17" fill="#1B160B" stroke="#D4AF37" stroke-width="1.5"/>
      <text x="809" y="44.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="14" font-weight="bold" fill="#F6D776">TIER PROVINSI · ESBR</text>

      <!-- Bracket Matchups Left -->
      <rect x="30" y="80" width="256" height="50" rx="10" fill="#191F2E" stroke="#334155" stroke-width="1.5"/>
      <text x="48" y="111" font-family="${FONT_HEADING}" font-size="19" font-weight="bold" fill="#FFFFFF">MINANG APEX</text>
      <text x="268" y="112" text-anchor="end" font-family="${FONT_DISPLAY}" font-size="24" fill="#F6D776">2</text>

      <rect x="30" y="140" width="256" height="50" rx="10" fill="#141824" stroke="#262F42" stroke-width="1.3"/>
      <text x="48" y="171" font-family="${FONT_HEADING}" font-size="18" fill="#94A3B8">PADANG VEX</text>
      <text x="268" y="172" text-anchor="end" font-family="${FONT_DISPLAY}" font-size="24" fill="#64748B">0</text>

      <rect x="30" y="204" width="256" height="50" rx="10" fill="#191F2E" stroke="#334155" stroke-width="1.5"/>
      <text x="48" y="235" font-family="${FONT_HEADING}" font-size="19" font-weight="bold" fill="#FFFFFF">BKT LEGENDS</text>
      <text x="268" y="236" text-anchor="end" font-family="${FONT_DISPLAY}" font-size="24" fill="#F6D776">2</text>

      <rect x="30" y="264" width="256" height="50" rx="10" fill="#141824" stroke="#262F42" stroke-width="1.3"/>
      <text x="48" y="295" font-family="${FONT_HEADING}" font-size="18" fill="#94A3B8">SOLOK PRIDE</text>
      <text x="268" y="296" text-anchor="end" font-family="${FONT_DISPLAY}" font-size="24" fill="#64748B">1</text>

      <!-- Bracket Connectors -->
      <path d="M 286 105 L 336 105 L 336 165 L 286 165 M 336 135 L 408 135" fill="none" stroke="#E11D48" stroke-width="3"/>
      <path d="M 286 229 L 336 229 L 336 289 L 286 289 M 336 259 L 408 259" fill="none" stroke="#E11D48" stroke-width="3"/>
      <path d="M 408 135 L 408 259 M 408 197 L 472 197" fill="none" stroke="#D4AF37" stroke-width="3.5"/>

      <!-- Grand Final Spotlight Card -->
      <rect x="472" y="84" width="444" height="226" rx="18" fill="#181217" stroke="#D4AF37" stroke-width="2"/>
      <text x="502" y="122" font-family="${FONT_MONO}" font-size="14" font-weight="bold" fill="#F6D776" letter-spacing="1.6">GRAND FINAL · EO TERVERIFIKASI</text>
      <text x="502" y="170" font-family="${FONT_DISPLAY}" font-size="42" fill="#FFFFFF" letter-spacing="1.2">SUMBAR CUP 2026</text>
      <text x="502" y="204" font-family="${FONT_BODY}" font-size="17" fill="#CBD5E1">Pendaftaran roster terkunci, anti-fraud EO,</text>
      <text x="502" y="228" font-family="${FONT_BODY}" font-size="17" fill="#CBD5E1">dan hasil pertandingan otomatis masuk ESBR.</text>
      <rect x="502" y="248" width="184" height="38" rx="10" fill="#10B981" fill-opacity="0.2" stroke="#10B981" stroke-width="1.4"/>
      <text x="594" y="272.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="13.5" font-weight="bold" fill="#6EE7B7">SINKRON OVR LIVE</text>
      <rect x="700" y="248" width="186" height="38" rx="10" fill="#E11D48" fill-opacity="0.2" stroke="#E11D48" stroke-width="1.4"/>
      <text x="793" y="272.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="13.5" font-weight="bold" fill="#FDA4AF">VERIFIKASI 1 PINTU</text>
    </g>

    <!-- BOTTOM-LEFT MODULE: BOOKING VENUE & WARNET (460 x 362) -->
    <g transform="translate(0, 364)">
      <rect width="460" height="362" rx="22" fill="#10141F" fill-opacity="0.96" stroke="#D4AF37" stroke-opacity="0.68" stroke-width="2"/>
      <rect x="24" y="22" width="230" height="32" rx="16" fill="#D4AF37"/>
      <text x="139" y="43.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="13.5" font-weight="bold" fill="#0B0C10">02 · BOOKING VENUE &amp; PC</text>

      <text x="24" y="92" font-family="${FONT_HEADING}" font-size="24" font-weight="bold" fill="#FFFFFF">Arena &amp; Warnet Anti-Bentrok</text>
      <text x="24" y="118" font-family="${FONT_BODY}" font-size="16" fill="#94A3B8">Pilih kursi PC, ruang VIP, atau Bootcamp tim.</text>

      <!-- Interactive PC Station Grid -->
      ${[0, 1, 2, 3]
        .map((c) => {
          const x = 24 + c * 106;
          const booked = c === 1 || c === 2;
          return `
            <g transform="translate(${x}, 142)">
              <rect width="94" height="74" rx="12" fill="${booked ? "#28141E" : "#11241E"}" stroke="${booked ? "#E11D48" : "#10B981"}" stroke-width="1.6"/>
              <text x="47" y="34" text-anchor="middle" font-family="${FONT_HEADING}" font-size="16" font-weight="bold" fill="#FFFFFF">VIP 0${c + 1}</text>
              <text x="47" y="56" text-anchor="middle" font-family="${FONT_MONO}" font-size="11.5" font-weight="bold" fill="${booked ? "#FDA4AF" : "#6EE7B7"}">${booked ? "TERISI" : "TERSEDIA"}</text>
            </g>
          `;
        })
        .join("")}

      <!-- Bootcamp Slot Timeline -->
      <rect x="24" y="236" width="412" height="102" rx="14" fill="#161B28" stroke="#2A3142" stroke-width="1.4"/>
      <text x="42" y="266" font-family="${FONT_HEADING}" font-size="16.5" font-weight="bold" fill="#FFFFFF">Ruang Bootcamp (5 PC · 144Hz)</text>
      <rect x="42" y="282" width="118" height="38" rx="8" fill="#E11D48" fill-opacity="0.28" stroke="#E11D48" stroke-width="1.3"/>
      <text x="101" y="306" text-anchor="middle" font-family="${FONT_MONO}" font-size="13" font-weight="bold" fill="#FDA4AF">14:00 - 17:00</text>
      <rect x="172" y="282" width="118" height="38" rx="8" fill="#10B981" fill-opacity="0.24" stroke="#10B981" stroke-width="1.3"/>
      <text x="231" y="306" text-anchor="middle" font-family="${FONT_MONO}" font-size="13" font-weight="bold" fill="#6EE7B7">17:00 - 20:00</text>
      <rect x="302" y="282" width="118" height="38" rx="8" fill="#D4AF37" fill-opacity="0.22" stroke="#D4AF37" stroke-width="1.3"/>
      <text x="361" y="306" text-anchor="middle" font-family="${FONT_MONO}" font-size="13" font-weight="bold" fill="#F6D776">20:00 - 23:00</text>
    </g>

    <!-- BOTTOM-RIGHT MODULE: PORTAL BERITA & SOROTAN SOSIAL (460 x 362) -->
    <g transform="translate(484, 364)">
      <rect width="460" height="362" rx="22" fill="#10141F" fill-opacity="0.96" stroke="#38BDF8" stroke-opacity="0.68" stroke-width="2"/>
      <rect x="24" y="22" width="234" height="32" rx="16" fill="#38BDF8"/>
      <text x="141" y="43.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="13.5" font-weight="bold" fill="#0B0C10">03 · PORTAL BERITA LIVE</text>

      <text x="24" y="92" font-family="${FONT_HEADING}" font-size="24" font-weight="bold" fill="#FFFFFF">Berita, Reel &amp; Video Sorotan</text>
      <text x="24" y="118" font-family="${FONT_BODY}" font-size="16" fill="#94A3B8">Embed liputan laga dan artikel esport cepat.</text>

      <!-- Two Crisp Embedded Feed Cards -->
      <rect x="24" y="142" width="206" height="196" rx="14" fill="#161C2A" stroke="#2D364D" stroke-width="1.5"/>
      <rect x="36" y="154" width="182" height="106" rx="10" fill="#0B0C10"/>
      <circle cx="127" cy="207" r="24" fill="#E11D48"/>
      <polygon points="120,196 140,207 120,218" fill="#FFFFFF"/>
      <text x="38" y="286" font-family="${FONT_HEADING}" font-size="15.5" font-weight="bold" fill="#FFFFFF">Highlight Laga Final</text>
      <text x="38" y="310" font-family="${FONT_MONO}" font-size="12" fill="#7DD3FC">EMBED VIDEO · /NEWS</text>

      <rect x="244" y="142" width="192" height="196" rx="14" fill="#1E1426" stroke="#E11D48" stroke-opacity="0.6" stroke-width="1.5"/>
      <rect x="256" y="154" width="168" height="106" rx="10" fill="#120C18"/>
      <rect x="319" y="186" width="42" height="42" rx="12" fill="none" stroke="#F472B6" stroke-width="3"/>
      <circle cx="340" cy="207" r="9.5" fill="none" stroke="#F472B6" stroke-width="3"/>
      <circle cx="351" cy="196" r="2.2" fill="#F472B6"/>
      <text x="340" y="286" text-anchor="middle" font-family="${FONT_HEADING}" font-size="15.5" font-weight="bold" fill="#FFFFFF">IG Post &amp; Reel</text>
      <text x="340" y="310" text-anchor="middle" font-family="${FONT_MONO}" font-size="12" fill="#F472B6">ZERO-BLOAT FEED</text>
    </g>
  `;
}

// 08: OPEN PARTNER & SPONSOR RESMI (Championship Gold + Exact Official Contacts, ZERO YouTube!)
function buildHero08Sponsorship() {
  const tiers = [
    {
      name: "PREMIUM",
      tag: "VISIBILITAS #1",
      desc: "Banner Hero Beranda & Puncak Layar",
      col: "#E11D48",
      bg: "#1D1117",
    },
    {
      name: "STANDARD",
      tag: "ALUR NATURAL",
      desc: "Banner Tengah Direktori & Turnamen",
      col: "#D4AF37",
      bg: "#1B170D",
    },
    {
      name: "BASIC",
      tag: "HEMAT &amp; STABIL",
      desc: "Slot Sidebar Profil & Portal Berita",
      col: "#38BDF8",
      bg: "#101924",
    },
  ];

  const contacts = [
    { label: "INSTAGRAM", val: "@esport.sumbar", col: "#E11D48" },
    { label: "WHATSAPP", val: "0895-1423-6189", col: "#10B981" },
    { label: "EMAIL RESMI", val: "esportssumbar@gmail.com", col: "#F6D776" },
    { label: "PLATFORM WEB", val: "esport-sumbar-v2.vercel.app", col: "#38BDF8" },
  ];

  return `
    <!-- TOP CHAMPIONSHIP STRIP: BORDERLESS OFFICIAL SPONSOR SHOWCASE -->
    <g transform="translate(0, 10)">
      <rect width="944" height="120" rx="20" fill="#14120B" fill-opacity="0.96" stroke="#F6D776" stroke-width="2.2"/>
      <rect x="26" y="20" width="328" height="30" rx="15" fill="#D4AF37"/>
      <text x="190" y="40.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="13.5" font-weight="bold" fill="#0B0C10">SPONSOR UTAMA · STRIP BORDERLESS</text>
      <text x="918" y="40.5" text-anchor="end" font-family="${FONT_MONO}" font-size="13.5" font-weight="bold" fill="#6EE7B7">ZERO POP-UP · FULL COLOR</text>

      <text x="26" y="88" font-family="${FONT_HEADING}" font-size="25" font-weight="bold" fill="#FFFFFF">Logo Brand Anda Tampil Gagah di Puncak Platform</text>
      <text x="918" y="87" text-anchor="end" font-family="${FONT_MONO}" font-size="14" font-weight="bold" fill="#F6D776">19 KAB &amp; KOTA SUMBAR</text>
    </g>

    <!-- MIDDLE: 3-TIER AD PACKAGES -->
    ${tiers
      .map((t, i) => {
        const w = 300;
        const x = i * (w + 22);
        return `
          <g transform="translate(${x}, 154)">
            <rect width="${w}" height="198" rx="18" fill="${t.bg}" stroke="${t.col}" stroke-opacity="0.78" stroke-width="2"/>
            <rect x="0" y="0" width="${w}" height="8" rx="4" fill="${t.col}"/>
            <rect x="20" y="24" width="154" height="28" rx="14" fill="${t.col}" fill-opacity="0.2" stroke="${t.col}" stroke-width="1.2"/>
            <text x="97" y="43" text-anchor="middle" font-family="${FONT_MONO}" font-size="12.5" font-weight="bold" fill="${t.col}">${t.tag}</text>
            <text x="20" y="96" font-family="${FONT_DISPLAY}" font-size="36" fill="#FFFFFF" letter-spacing="1">${t.name}</text>
            <line x1="20" y1="112" x2="${w - 20}" y2="112" stroke="${t.col}" stroke-opacity="0.35" stroke-width="1.2"/>
            <text x="20" y="144" font-family="${FONT_BODY}" font-size="16.5" font-weight="600" fill="#E2E8F0">${t.desc.split("&")[0].trim()}</text>
            <text x="20" y="168" font-family="${FONT_BODY}" font-size="16.5" font-weight="600" fill="#CBD5E1">${t.desc.includes("&") ? "&amp; " + t.desc.split("&")[1].trim() : "Eksposur Terukur Harian"}</text>
          </g>
        `;
      })
      .join("")}

    <!-- AD INSIGHTS TRANSPARENCY BAR -->
    <g transform="translate(0, 374)">
      <rect width="944" height="104" rx="18" fill="#101522" stroke="#2D364D" stroke-width="1.6"/>
      <text x="28" y="34" font-family="${FONT_MONO}" font-size="13.5" font-weight="bold" fill="#F6D776" letter-spacing="1.4">// AD INSIGHTS REAL-TIME UNTUK SETIAP PARTNER &amp; SPONSOR</text>
      <text x="28" y="76" font-family="${FONT_DISPLAY}" font-size="30" fill="#FFFFFF">IMPRESI HARIAN</text>
      <text x="336" y="76" font-family="${FONT_DISPLAY}" font-size="30" fill="#F6D776">KLIK TERUKUR</text>
      <text x="640" y="76" font-family="${FONT_DISPLAY}" font-size="30" fill="#6EE7B7">LAPORAN CTR LIVE</text>
      <circle cx="304" cy="66" r="5" fill="#E11D48"/>
      <circle cx="608" cy="66" r="5" fill="#D4AF37"/>
    </g>

    <!-- OFFICIAL PARTNERSHIP CONTACT PANEL (EXACT 4 CHANNELS, ZERO YOUTUBE!) -->
    <g transform="translate(0, 502)">
      <rect width="944" height="224" rx="22" fill="#0E121B" stroke="#D4AF37" stroke-opacity="0.72" stroke-width="2"/>
      <text x="28" y="38" font-family="${FONT_MONO}" font-size="14" font-weight="bold" fill="#F6D776" letter-spacing="1.4">// KONTAK RESMI PARTNERSHIP &amp; SPONSORSHIP ESPORT SUMBAR</text>
      ${contacts
        .map((c, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const w = 434;
          const h = 70;
          const x = 28 + col * (w + 20);
          const y = 56 + row * (h + 14);
          return `
            <g transform="translate(${x}, ${y})">
              <rect width="${w}" height="${h}" rx="14" fill="#161C2A" stroke="${c.col}" stroke-opacity="0.65" stroke-width="1.5"/>
              <rect x="0" y="12" width="6" height="46" rx="3" fill="${c.col}"/>
              <text x="22" y="27" font-family="${FONT_MONO}" font-size="12" font-weight="bold" fill="${c.col}" letter-spacing="1">${c.label}</text>
              <text x="22" y="54" font-family="${FONT_HEADING}" font-size="22" font-weight="bold" fill="#FFFFFF">${c.val}</text>
            </g>
          `;
        })
        .join("")}
    </g>
  `;
}

// =============================================================================
// CAMPAIGN MANIFEST (8 PILLARS x 2 FORMATS = 16 ASSETS)
// =============================================================================
function getCampaignPillars(geom) {
  return [
    {
      id: "01",
      slug: "brand-launch",
      theme: "dark",
      backdrop: "arena-backdrop.webp",
      tint: "arena",
      opacity: 0.34,
      seriesTag: "01 / 08 · IDENTITAS RESMI",
      watermark: "SUMBAR",
      headlineLine1: "IDENTITAS RESMI",
      headlineLine2: [
        { text: "ESPORT " },
        { text: "RANAH MINANG", color: "#F6D776" },
      ],
      subhook: "Satu fondasi digital resmi untuk atlet, tim, EO, dan venue Sumatera Barat.",
      pills: [
        { label: "8 Entitas Resmi", accent: "#E11D48" },
        { label: "19 Kab &amp; Kota", accent: "#D4AF37" },
        { label: "Daftar Gratis", accent: "#38BDF8" },
      ],
      ctaTitle: "BUAT KARTU MARAWA GRATIS",
      ctaSub: "esport-sumbar-v2.vercel.app  ·  Daftar dalam 2 menit",
      ctaBadge: "TAP LINK DI BIO / STICKER",
      heroSvg: buildHero01BrandLaunch(),
    },
    {
      id: "02",
      slug: "kartu-marawa-verified",
      theme: "dark",
      backdrop: "arena-backdrop.webp",
      tint: "gold",
      opacity: 0.32,
      seriesTag: "02 / 08 · KARTU MARAWA",
      watermark: "VERIFIED",
      headlineLine1: "KARTU MARAWA 5:7",
      headlineLine2: [
        { text: "LENCANA " },
        { text: "VERIFIKASI EMAS", color: "#F6D776" },
      ],
      subhook: "Segel emas resmi di foto portrait, ceklis nama, dan QR validasi publik.",
      pills: [
        { label: "Rasio Fisik 5:7", accent: "#D4AF37" },
        { label: "Segel Emas V16", accent: "#E11D48" },
        { label: "QR Anti-Palsu", accent: "#10B981" },
      ],
      ctaTitle: "AJUKAN VERIFIKASI EMAS",
      ctaSub: "Validasi resmi 1 pintu  ·  esport-sumbar-v2.vercel.app",
      ctaBadge: "TAP LINK DI BIO / STICKER",
      heroSvg: buildHero02MarawaVerified(),
    },
    {
      id: "03",
      slug: "hologram-5-kasta",
      theme: "dark",
      backdrop: "arena-backdrop.webp",
      tint: "prism",
      opacity: 0.30,
      seriesTag: "03 / 08 · KASTA HOLOGRAM",
      watermark: "PRISM",
      headlineLine1: "5 KASTA KARTU",
      headlineLine2: [
        { text: "HOLOGRAM " },
        { text: "EKSKLUSIF", color: "#F6D776" },
      ],
      subhook: "Siluet khusus anugerah resmi Admin. Tidak bisa dibeli, hanya diraih.",
      pills: [
        { label: "Black Card #1", accent: "#F4D37E" },
        { label: "5 Siluet Unik", accent: "#C084FC" },
        { label: "Anugerah Admin", accent: "#E11D48" },
      ],
      ctaTitle: "INCAR KASTA HOLOGRAMMU",
      ctaSub: "Buktikan prestasi resmi di ekosistem @esport.sumbar",
      ctaBadge: "POLL: INCAR KASTA MANA?",
      heroSvg: buildHero03FiveHologram(),
    },
    {
      id: "04",
      slug: "klub-multi-divisi",
      theme: "light",
      backdrop: null,
      tint: "bone",
      opacity: 0,
      seriesTag: "04 / 08 · MULTI-DIVISI",
      watermark: "DIVISI",
      headlineLine1: "SATU KLUB,",
      headlineLine2: [
        { text: "DIVISI " },
        { text: "TANPA BATAS", color: "#E11D48" },
      ],
      subhook: "Buka divisi game sebanyak mungkin dengan Kartu Marawa dan OVR terpisah.",
      pills: [
        { label: "Unlimited Divisi", accent: "#E11D48" },
        { label: "OVR Terpisah", accent: "#D4AF37" },
        { label: "Wajib 1 Game", accent: "#10B981" },
      ],
      ctaTitle: "DAFTARKAN KLUB &amp; DIVISIMU",
      ctaSub: "Kelola MLBB, Valorant, PUBGM &amp; Free Fire dari 1 akun",
      ctaBadge: "TAP LINK DI BIO / STICKER",
      heroSvg: buildHero04MultiDivision(),
    },
    {
      id: "05",
      slug: "peta-19-wilayah-sumbar",
      theme: "dark",
      backdrop: "topo-backdrop.webp",
      tint: "topo",
      opacity: 0.34,
      seriesTag: "05 / 08 · PETA SUMBAR",
      watermark: "19 WILAYAH",
      headlineLine1: "SATU PETA RESMI",
      headlineLine2: [
        { text: "19 WILAYAH ", color: "#F6D776" },
        { text: "SUMBAR", color: "#E11D48" },
      ],
      subhook: "Dari Padang hingga Kepulauan Mentawai, semua talenta esport terpetakan.",
      pills: [
        { label: "7 Kota Hub", accent: "#E11D48" },
        { label: "12 Kabupaten", accent: "#D4AF37" },
        { label: "Kep. Mentawai", accent: "#38BDF8" },
      ],
      ctaTitle: "CEK PETA WILAYAHMU",
      ctaSub: "Wakili kabupaten atau kotamu di esport-sumbar-v2.vercel.app",
      ctaBadge: "TAP LINK DI BIO / STICKER",
      heroSvg: buildHero05SumbarMap(geom),
    },
    {
      id: "06",
      slug: "rating-esbr-v2",
      theme: "light",
      backdrop: null,
      tint: "bone",
      opacity: 0,
      seriesTag: "06 / 08 · RATING ESBR V2",
      watermark: "ESBR V2",
      headlineLine1: "RATING OBJEKTIF",
      headlineLine2: [
        { text: "SISTEM " },
        { text: "ESBR V2", color: "#E11D48" },
      ],
      subhook: "Formula 4 pilar seimbang. Anti jatuh dari 1 kekalahan, anti lonjakan instan.",
      pills: [
        { label: "4 Pilar Seimbang", accent: "#E11D48" },
        { label: "Zero Single-Game Drop", accent: "#D4AF37" },
        { label: "Atlet, Tim &amp; Pelatih", accent: "#059669" },
      ],
      ctaTitle: "NAIKKAN OVR RESMIMU",
      ctaSub: "Main di turnamen EO terverifikasi  ·  Pantau statistik live",
      ctaBadge: "TAP LINK DI BIO / STICKER",
      heroSvg: buildHero06EsbrV2(),
    },
    {
      id: "07",
      slug: "turnamen-venue-berita",
      theme: "dark",
      backdrop: "media-backdrop.webp",
      tint: "broadcast",
      opacity: 0.34,
      seriesTag: "07 / 08 · ARENA LIVE",
      watermark: "ARENA",
      headlineLine1: "TURNAMEN, VENUE",
      headlineLine2: [
        { text: "&amp; BERITA " },
        { text: "TERINTEGRASI", color: "#E11D48" },
      ],
      subhook: "Daftar turnamen EO resmi, booking PC anti-bentrok, dan pantau sorotan daerah.",
      pills: [
        { label: "EO Anti-Fraud", accent: "#E11D48" },
        { label: "Booking Anti-Bentrok", accent: "#D4AF37" },
        { label: "Portal Berita Live", accent: "#38BDF8" },
      ],
      ctaTitle: "JELAJAHI TURNAMEN &amp; VENUE",
      ctaSub: "Semua agenda esport Sumbar di esport-sumbar-v2.vercel.app",
      ctaBadge: "TAP LINK DI BIO / STICKER",
      heroSvg: buildHero07TournamentVenueNews(),
    },
    {
      id: "08",
      slug: "sponsorship-partner",
      theme: "dark",
      backdrop: "arena-backdrop.webp",
      tint: "gold",
      opacity: 0.34,
      seriesTag: "08 / 08 · OPEN PARTNER",
      watermark: "PARTNER",
      headlineLine1: "JADI PARTNER &amp;",
      headlineLine2: [
        { text: "SPONSOR ", color: "#F6D776" },
        { text: "RESMI" },
      ],
      subhook: "Jangkau generasi muda gamer Sumbar dengan eksposur terukur setiap hari.",
      pills: [
        { label: "19 Kab &amp; Kota", accent: "#D4AF37" },
        { label: "Ad Insights Live", accent: "#10B981" },
        { label: "WA 0895-1423-6189", accent: "#E11D48" },
      ],
      ctaTitle: "HUBUNGI TIM PARTNERSHIP",
      ctaSub: "WA 0895-1423-6189  ·  esportssumbar@gmail.com",
      ctaBadge: "DM ATAU KLIK WA RESMI",
      heroSvg: buildHero08Sponsorship(),
    },
  ];
}

// =============================================================================
// COMPOSITOR ENGINE: GENERATE POST (1080x1350) & STORY (1080x1920)
// =============================================================================
async function renderGraphic({ pillar, format, logoWhite, logoNavy, backdropCache }) {
  const isStory = format === "story";
  const width = 1080;
  const height = isStory ? 1920 : 1350;

  // 1. Base Backdrop Layer
  let baseBuffer;
  if (pillar.theme === "light") {
    baseBuffer = await buildWarmBoneCanvas({ width, height });
  } else {
    const cacheKey = `${pillar.backdrop}|${pillar.tint}|${pillar.opacity}|${format}`;
    if (!backdropCache.has(cacheKey)) {
      backdropCache.set(
        cacheKey,
        await buildBackdropCanvas(pillar.backdrop, {
          width,
          height,
          opacity: pillar.opacity,
          tint: pillar.tint,
        })
      );
    }
    baseBuffer = backdropCache.get(cacheKey);
  }

  // 2. Hero Stage Placement & Scaling
  // Hero SVG local space is 944 x 740.
  // Post stage box: X=68, Y=378..1122 (height 744) -> scale 1.0!
  // Story stage box: X=68, Y=636..1414 (height 778) -> centered nicely at Y=652, scale 1.0!
  const heroX = 68;
  const heroY = isStory ? 654 : 380;

  // 3. Full Vector Overlay SVG
  const overlaySvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    ${renderEsportsMotionFrame({
      width,
      height,
      theme: pillar.theme,
      seriesNum: pillar.id,
      watermarkText: pillar.watermark,
      format,
    })}
    ${renderHeaderAndHeadline({
      width,
      format,
      theme: pillar.theme,
      seriesTag: pillar.seriesTag,
      headlineLine1: pillar.headlineLine1,
      headlineLine2Parts: pillar.headlineLine2,
      subhook: pillar.subhook,
    })}
    <g transform="translate(${heroX}, ${heroY})">
      ${pillar.heroSvg}
    </g>
    ${
      isStory
        ? renderStoryCtaZone({
            width,
            height,
            theme: pillar.theme,
            ctaTitle: pillar.ctaTitle,
            ctaSub: pillar.ctaSub,
            badgeText: pillar.ctaBadge,
          })
        : renderPostFooter({
            width,
            height,
            theme: pillar.theme,
            pills: pillar.pills,
          })
    }
  </svg>`;

  const overlayPng = await sharp(Buffer.from(overlaySvg)).png().toBuffer();

  // 4. Composite Real Official Brand Logo (NEVER stretched — exact aspect ratio from sharp metadata!)
  const logoObj = pillar.theme === "light" ? logoNavy : logoWhite;
  const logoTop = isStory
    ? Math.round(294 - logoObj.height / 2)
    : Math.round(84 - logoObj.height / 2);

  const outFile = isStory
    ? path.join(STORIES_DIR, `${pillar.id}-${pillar.slug}-story.png`)
    : path.join(POSTS_DIR, `${pillar.id}-${pillar.slug}-post.png`);

  await sharp(baseBuffer)
    .composite([
      { input: overlayPng, top: 0, left: 0 },
      { input: logoObj.buffer, top: logoTop, left: 68 },
    ])
    .png({ compressionLevel: 9 })
    .toFile(outFile);

  const stat = fs.statSync(outFile);
  const outMeta = await sharp(outFile).metadata();
  return {
    file: outFile,
    width: outMeta.width,
    height: outMeta.height,
    bytes: stat.size,
  };
}

// =============================================================================
// MAIN RUNNER
// =============================================================================
async function main() {
  fs.mkdirSync(POSTS_DIR, { recursive: true });
  fs.mkdirSync(STORIES_DIR, { recursive: true });

  console.log("Loading official brand lockups and 19-region West Sumatra geometry...");
  const geom = loadSumbarGeometry();
  const [logoWhite, logoNavy] = await Promise.all([
    loadScaledLogo("logo-lockup-white.png", 44),
    loadScaledLogo("logo-lockup-navy-cropped.png", 48),
  ]);

  console.log(
    `Loaded logos cleanly: white=${logoWhite.width}x${logoWhite.height}, navy=${logoNavy.width}x${logoNavy.height}`
  );

  const pillars = getCampaignPillars(geom);
  const backdropCache = new Map();
  const results = [];

  for (const pillar of pillars) {
    const postRes = await renderGraphic({
      pillar,
      format: "post",
      logoWhite,
      logoNavy,
      backdropCache,
    });
    const storyRes = await renderGraphic({
      pillar,
      format: "story",
      logoWhite,
      logoNavy,
      backdropCache,
    });
    results.push(postRes, storyRes);
    console.log(
      `[OK] Pillar ${pillar.id} (${pillar.slug}) -> Post ${postRes.width}x${postRes.height} (${(postRes.bytes / 1024).toFixed(1)} KB) | Story ${storyRes.width}x${storyRes.height} (${(storyRes.bytes / 1024).toFixed(1)} KB)`
    );
  }

  console.log(`\nGenerated ${results.length} campaign graphics cleanly!`);
}

main().catch((err) => {
  console.error("Failed generating social campaign:", err);
  process.exit(1);
});
