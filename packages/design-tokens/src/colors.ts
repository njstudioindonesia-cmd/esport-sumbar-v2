/**
 * ESPORT SUMBAR V3: Official Color Design Tokens (DESIGN.md)
 * Sumber tunggal nilai warna resmi Editorial Sports Dark Matte.
 * Seluruh pasangan teks/latar terverifikasi lulus WCAG AA (>= 4.5:1 teks normal, >= 3.0:1 batas UI).
 */

export const colors = {
  // Palet Netral & Tonal Permukaan (Solid Matte Bertingkat)
  ink: {
    base: "#05051A",
    surface1: "#0C0C26",
    surface2: "#14143A",
    surface3: "#1D1D4A",
  },

  // Garis Pemisah Halus & Batas Interaktif
  divider: {
    subtle: "rgba(255, 255, 255, 0.08)",
    interactive: "#6A7396",
    focus: "#FF4D79",
    bold: "rgba(255, 255, 255, 0.30)",
  },

  // Teks Monokrom Bersih (WCAG AA/AAA Terverifikasi)
  text: {
    primary: "#FFFFFF",
    secondary: "#B8C0D8",
    muted: "#8E97B4",
  },

  // Aksen Merek Tunggal (Terbelah Fill & Text agar lulus WCAG AA >= 4.5:1)
  brand: {
    pink: "#D91147",
    pinkHover: "#B80D3B",
    pinkText: "#FF4D79",
    pinkMark: "#FF1752",
    pinkSubtle: "rgba(217, 17, 71, 0.16)",
    pinkBorder: "rgba(217, 17, 71, 0.40)",
  },

  // Status Verifikasi & Rarity Elite (KHUSUS Lencana Terverifikasi & Frame Elite)
  status: {
    verifiedGold: "#D4AF37",
    verifiedGoldSubtle: "rgba(212, 175, 55, 0.12)",
    verifiedGoldBorder: "rgba(212, 175, 55, 0.45)",
  },

  // Warna Semantik Fungsional (Terverifikasi WCAG AA)
  semantic: {
    success: "#2BB673",
    successSubtle: "rgba(43, 182, 115, 0.14)",
    warning: "#F2A33A",
    warningSubtle: "rgba(242, 163, 58, 0.14)",
    danger: "#D92D20",
    dangerText: "#FF6B63",
    dangerSubtle: "rgba(217, 45, 32, 0.14)",
    info: "#60A5FA",
    infoSubtle: "rgba(96, 165, 250, 0.14)",
  },

  // Efek Kaca Matte (Dibatasi maksimal 2 elemen: header scroll & backdrop modal)
  glass: {
    scrim: "rgba(5, 5, 26, 0.86)",
    blur: "16px",
  },
} as const;

export type ColorTokens = typeof colors;
