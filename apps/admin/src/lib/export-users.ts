"use client";

import type { ExportUserRow, ExportUsersPayload } from "@/app/actions/users";
import { formatIsoToJakartaDisplay, getSpecialCardMeta } from "@esport-sumbar/domain";

export type { ExportUserRow, ExportUsersPayload };

const FORMULA_INJECTION_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Sanitizes spreadsheet string cells against Excel formula injection (OWASP CSV/XLSX Injection).
 * Valid finite numbers and Date objects are preserved natively so Excel sorting/formulas work.
 */
export function sanitizeSpreadsheetCell(
  value: string | number | Date | null | undefined
): string | number | Date {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (value instanceof Date) {
    return value;
  }
  if (value === null || value === undefined) {
    return "";
  }
  const rawStr = String(value);
  const startsWithTabOrCr = /^[\t\r]/.test(rawStr);
  const cleaned = rawStr
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
  if (!cleaned) {
    return "";
  }
  if (startsWithTabOrCr || FORMULA_INJECTION_PREFIX_RE.test(cleaned)) {
    return `'${cleaned}`;
  }
  return cleaned;
}

function cleanPdfText(value: string | null | undefined, fallback = "Tidak diisi"): string {
  if (!value) return fallback;
  const cleaned = String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\u2014/g, ":")
    .trim();
  return cleaned || fallback;
}

function getJakartaDateStamp(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function slugifyFileSegment(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 42);
  return cleaned || "pengguna";
}

function formatVerificationStatus(status: string): string {
  switch (status) {
    case "verified":
      return "Terverifikasi";
    case "submitted":
      return "Diajukan";
    case "under_review":
      return "Dalam Tinjauan";
    case "revision_requested":
      return "Perlu Revisi";
    case "rejected":
      return "Ditolak";
    case "suspended":
      return "Ditangguhkan";
    case "expired":
      return "Kedaluwarsa";
    default:
      return "Belum Terverifikasi";
  }
}

function formatApprovalStatus(status: string): string {
  switch (status) {
    case "approved":
      return "Disetujui";
    case "pending_approval":
      return "Menunggu Persetujuan";
    case "rejected":
      return "Ditolak";
    default:
      return "";
  }
}

function formatRarityTier(rarity: string): string {
  switch (rarity) {
    case "legend":
      return "Legend";
    case "elite":
      return "Elite";
    case "contender":
      return "Contender";
    default:
      return "Rookie";
  }
}

function formatAccountStatus(row: ExportUserRow): string {
  if (row.isActive) return "Aktif";
  if (row.bannedUntil) {
    return `Banned (s/d ${formatIsoToJakartaDisplay(row.bannedUntil)})`;
  }
  return "Banned Permanen";
}

function formatAccountRole(role: string): string {
  if (role === "platform_admin" || role === "admin") {
    return "Administrator Platform";
  }
  return "Pengguna";
}

function formatPrivateNameOrPic(row: ExportUserRow): string {
  if (row.privateFullName && row.managerName && row.privateFullName !== row.managerName) {
    return `${row.privateFullName} (PIC: ${row.managerName})`;
  }
  if (row.privateFullName) return row.privateFullName;
  if (row.managerName) {
    return row.managerRole ? `${row.managerName} (${row.managerRole})` : row.managerName;
  }
  return "";
}

function formatPrivateWhatsapp(row: ExportUserRow): string {
  return row.privateWhatsapp || row.managerWhatsapp || "";
}

function formatPrivateDomicile(row: ExportUserRow): string {
  const parts = [row.privateAddress, row.privateKecamatan]
    .map((v) => v.trim())
    .filter(Boolean);
  return parts.join(", ");
}

function formatPrivateInGameId(row: ExportUserRow): string {
  if (!row.privateGameAccountId) return "";
  if (row.privateGameServer) {
    return `${row.privateGameAccountId} (${row.privateGameServer})`;
  }
  return row.privateGameAccountId;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  setTimeout(() => {
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, 150);
}

/**
 * Generates and downloads a 2-sheet executive-styled Excel workbook (.xlsx)
 * containing strictly ESPORT SUMBAR user & user detail data.
 */
export async function downloadUsersExcelWorkbook(
  payload: ExportUsersPayload,
  filename?: string
): Promise<string> {
  const excelMod = await import("exceljs");
  const WorkbookCtor =
    excelMod.Workbook ??
    (excelMod as unknown as { default?: { Workbook?: typeof excelMod.Workbook } }).default
      ?.Workbook;

  if (!WorkbookCtor) {
    throw new Error("Modul ExcelJS tidak tersedia di browser.");
  }

  const wb = new WorkbookCtor();
  wb.creator = "ESPORT SUMBAR Admin Portal";
  wb.lastModifiedBy = "ESPORT SUMBAR Admin Portal";
  wb.created = new Date();
  wb.modified = new Date();

  const { rows, summary } = payload;

  // Brand ARGB palette (Ranah Minang Obsidian, Crimson, Songket Gold)
  const C_OBSIDIAN = "FF0B0C10";
  const C_CHARCOAL = "FF14161D";
  const C_CRIMSON = "FFD91147";
  const C_GOLD = "FFD8A93A";
  const C_GOLD_TEXT = "FFF6D776";
  const C_ZEBRA = "FFF8F9FB";
  const C_WHITE = "FFFFFFFF";
  const C_BORDER = "FFD6DCE5";
  const C_INK = "FF111827";
  const C_MUTED = "FF4B5563";
  const C_EMERALD_BG = "FFECFDF5";
  const C_EMERALD_TXT = "FF047857";
  const C_ROSE_BG = "FFFEF2F2";
  const C_ROSE_TXT = "FFB91C1C";
  const C_GOLD_BG = "FFFFFBEB";
  const C_GOLD_INK = "FF92400E";
  const C_SUBHEAD_BG = "FFEDF0F5";

  const thinBorder = {
    top: { style: "thin" as const, color: { argb: C_BORDER } },
    left: { style: "thin" as const, color: { argb: C_BORDER } },
    bottom: { style: "thin" as const, color: { argb: C_BORDER } },
    right: { style: "thin" as const, color: { argb: C_BORDER } },
  };

  // ============================================================================
  // SHEET 1: RINGKASAN EKSEKUTIF
  // ============================================================================
  const wsSummary = wb.addWorksheet("Ringkasan Eksekutif", {
    views: [{ showGridLines: true }],
    pageSetup: {
      paperSize: 9,
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  wsSummary.columns = [
    { width: 8 },
    { width: 28 },
    { width: 18 },
    { width: 18 },
    { width: 16 },
    { width: 30 },
    { width: 18 },
  ];

  // Title Header
  wsSummary.mergeCells("A1:G1");
  const s1Title = wsSummary.getCell("A1");
  s1Title.value = "ESPORT SUMBAR : LAPORAN DATA PENGGUNA & PROFIL EKOSISTEM";
  s1Title.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C_OBSIDIAN } };
  s1Title.font = { name: "Calibri", size: 16, bold: true, color: { argb: C_WHITE } };
  s1Title.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  wsSummary.getRow(1).height = 36;

  // Subtitle Row
  wsSummary.mergeCells("A2:G2");
  const s1Sub = wsSummary.getCell("A2");
  s1Sub.value =
    "Pusat Data Resmi Olahraga Elektronik Sumatera Barat | Dokumen Internal Administrator (Dilindungi UU PDP)";
  s1Sub.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C_CHARCOAL } };
  s1Sub.font = { name: "Calibri", size: 10, bold: true, color: { argb: C_GOLD } };
  s1Sub.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  wsSummary.getRow(2).height = 22;

  // Marawa Tri-Color Accent Divider
  wsSummary.getRow(3).height = 5;
  for (let col = 1; col <= 7; col++) {
    const color = col <= 2 ? C_OBSIDIAN : col <= 5 ? C_CRIMSON : C_GOLD;
    wsSummary.getCell(3, col).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: color },
    };
  }
  wsSummary.getRow(4).height = 10;

  // Section Headers: Metadata (Left) & Key KPIs (Right)
  wsSummary.mergeCells("A5:D5");
  wsSummary.mergeCells("F5:G5");
  const metaHeader = wsSummary.getCell("A5");
  metaHeader.value = "INFORMASI LAPORAN & CAKUPAN FILTER";
  metaHeader.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C_CHARCOAL } };
  metaHeader.font = { name: "Calibri", size: 10, bold: true, color: { argb: C_GOLD_TEXT } };
  metaHeader.alignment = { vertical: "middle", horizontal: "left", indent: 1 };

  const kpiHeader = wsSummary.getCell("F5");
  kpiHeader.value = "RINGKASAN STATISTIK PENGGUNA";
  kpiHeader.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C_CHARCOAL } };
  kpiHeader.font = { name: "Calibri", size: 10, bold: true, color: { argb: C_GOLD_TEXT } };
  kpiHeader.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  wsSummary.getRow(5).height = 24;

  const metadataPairs: Array<[string, string | number]> = [
    ["Tanggal Export (WIB)", summary.exportedAtWib],
    ["Filter Aktif", summary.filterLabel],
    ["Cakupan Data", "Khusus Pengguna & Detail Profil Ekosistem"],
    ["Klasifikasi Keamanan", "Internal Administrator (UU PDP No. 27/2022)"],
    ["Total Baris Diekspor", rows.length],
    ["Sumber Portal", "ESPORT SUMBAR Admin Portal"],
  ];

  const kpiPairs: Array<[string, number, string?]> = [
    ["Total Akun", summary.totalAccounts],
    ["Total Profil Terdaftar", summary.totalProfiles],
    ["Profil Terverifikasi", summary.verifiedCount, C_EMERALD_TXT],
    ["Kartu Khusus Hologram", summary.specialCardCount, C_GOLD_INK],
    ["Akun Aktif", summary.activeCount, C_EMERALD_TXT],
    ["Akun Diblokir / Banned", summary.blockedCount, summary.blockedCount > 0 ? C_ROSE_TXT : C_MUTED],
  ];

  for (let i = 0; i < metadataPairs.length; i++) {
    const rIdx = 6 + i;
    const rowBg = i % 2 === 0 ? C_WHITE : C_ZEBRA;
    wsSummary.getRow(rIdx).height = 22;

    wsSummary.mergeCells(rIdx, 1, rIdx, 2);
    wsSummary.mergeCells(rIdx, 3, rIdx, 4);

    const mLabel = wsSummary.getCell(rIdx, 1);
    mLabel.value = sanitizeSpreadsheetCell(metadataPairs[i][0]);
    mLabel.font = { name: "Calibri", size: 10, bold: true, color: { argb: C_MUTED } };
    mLabel.fill = { type: "pattern", pattern: "solid", fgColor: { argb: rowBg } };
    mLabel.alignment = { vertical: "middle", horizontal: "left", indent: 1 };

    const mVal = wsSummary.getCell(rIdx, 3);
    mVal.value = sanitizeSpreadsheetCell(metadataPairs[i][1]);
    mVal.font = { name: "Calibri", size: 10, bold: i <= 1, color: { argb: C_INK } };
    mVal.fill = { type: "pattern", pattern: "solid", fgColor: { argb: rowBg } };
    mVal.alignment = {
      vertical: "middle",
      horizontal: typeof metadataPairs[i][1] === "number" ? "right" : "left",
      wrapText: true,
    };
    if (typeof metadataPairs[i][1] === "number") {
      mVal.numFmt = "#,##0";
    }

    for (let c = 1; c <= 4; c++) {
      wsSummary.getCell(rIdx, c).border = thinBorder;
    }

    const kpi = kpiPairs[i];
    if (kpi) {
      const kLabel = wsSummary.getCell(rIdx, 6);
      kLabel.value = sanitizeSpreadsheetCell(kpi[0]);
      kLabel.font = { name: "Calibri", size: 10, bold: true, color: { argb: C_MUTED } };
      kLabel.fill = { type: "pattern", pattern: "solid", fgColor: { argb: rowBg } };
      kLabel.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
      kLabel.border = thinBorder;

      const kVal = wsSummary.getCell(rIdx, 7);
      kVal.value = kpi[1];
      kVal.numFmt = "#,##0";
      kVal.font = { name: "Calibri", size: 11, bold: true, color: { argb: kpi[2] || C_INK } };
      kVal.fill = { type: "pattern", pattern: "solid", fgColor: { argb: rowBg } };
      kVal.alignment = { vertical: "middle", horizontal: "right" };
      kVal.border = thinBorder;
    }
  }

  // Table 1: Distribusi 8 Bidang Entitas
  let cursorRow = 14;
  wsSummary.mergeCells(cursorRow, 1, cursorRow, 5);
  const entTitle = wsSummary.getCell(cursorRow, 1);
  entTitle.value = "DISTRIBUSI 8 BIDANG ENTITAS EKOSISTEM";
  entTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C_CHARCOAL } };
  entTitle.font = { name: "Calibri", size: 10, bold: true, color: { argb: C_GOLD_TEXT } };
  entTitle.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  wsSummary.getRow(cursorRow).height = 24;

  cursorRow++;
  const entHeaders = ["No", "Bidang Entitas", "Jumlah Data", "Terverifikasi", "Porsi (%)"];
  wsSummary.getRow(cursorRow).height = 22;
  entHeaders.forEach((h, idx) => {
    const cell = wsSummary.getCell(cursorRow, idx + 1);
    cell.value = h;
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C_SUBHEAD_BG } };
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: C_INK } };
    cell.alignment = {
      vertical: "middle",
      horizontal: idx === 0 ? "center" : idx >= 2 ? "right" : "left",
    };
    cell.border = thinBorder;
  });

  const totalEntityRows = Math.max(1, rows.length);
  summary.byEntity.forEach((item, idx) => {
    cursorRow++;
    const bg = idx % 2 === 0 ? C_WHITE : C_ZEBRA;
    wsSummary.getRow(cursorRow).height = 20;

    const values: Array<string | number> = [
      idx + 1,
      item.label,
      item.count,
      item.verifiedCount,
      item.count / totalEntityRows,
    ];
    values.forEach((v, cIdx) => {
      const cell = wsSummary.getCell(cursorRow, cIdx + 1);
      cell.value = sanitizeSpreadsheetCell(v);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
      cell.font = {
        name: "Calibri",
        size: 10,
        bold: cIdx === 2,
        color: { argb: cIdx === 3 && item.verifiedCount > 0 ? C_EMERALD_TXT : C_INK },
      };
      cell.alignment = {
        vertical: "middle",
        horizontal: cIdx === 0 ? "center" : cIdx >= 2 ? "right" : "left",
      };
      if (cIdx === 2 || cIdx === 3) cell.numFmt = "#,##0";
      if (cIdx === 4) cell.numFmt = "0.0%";
      cell.border = thinBorder;
    });
  });

  // Total Row for Entity Table
  cursorRow++;
  wsSummary.getRow(cursorRow).height = 22;
  const entTotalVals: Array<string | number> = [
    "",
    "Total Seluruh Bidang",
    rows.length,
    summary.verifiedCount,
    rows.length > 0 ? 1 : 0,
  ];
  entTotalVals.forEach((v, cIdx) => {
    const cell = wsSummary.getCell(cursorRow, cIdx + 1);
    cell.value = v;
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C_SUBHEAD_BG } };
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: C_INK } };
    cell.alignment = {
      vertical: "middle",
      horizontal: cIdx >= 2 ? "right" : "left",
    };
    if (cIdx === 2 || cIdx === 3) cell.numFmt = "#,##0";
    if (cIdx === 4) cell.numFmt = "0.0%";
    cell.border = thinBorder;
  });

  // Table 2: Distribusi Wilayah Sumatera Barat
  cursorRow += 2;
  wsSummary.mergeCells(cursorRow, 1, cursorRow, 6);
  const regTitle = wsSummary.getCell(cursorRow, 1);
  regTitle.value = "DISTRIBUSI WILAYAH SUMATERA BARAT (KABUPATEN / KOTA)";
  regTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C_CHARCOAL } };
  regTitle.font = { name: "Calibri", size: 10, bold: true, color: { argb: C_GOLD_TEXT } };
  regTitle.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  wsSummary.getRow(cursorRow).height = 24;

  cursorRow++;
  const regHeaders = [
    "No",
    "Kabupaten / Kota",
    "Kode",
    "Jumlah Profil",
    "Terverifikasi",
    "Porsi (%)",
  ];
  wsSummary.getRow(cursorRow).height = 22;
  regHeaders.forEach((h, idx) => {
    const cell = wsSummary.getCell(cursorRow, idx + 1);
    cell.value = h;
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C_SUBHEAD_BG } };
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: C_INK } };
    cell.alignment = {
      vertical: "middle",
      horizontal: idx === 0 || idx === 2 ? "center" : idx >= 3 ? "right" : "left",
    };
    cell.border = thinBorder;
  });

  const totalRegProfiles = Math.max(1, summary.totalProfiles);
  if (summary.byRegion.length === 0) {
    cursorRow++;
    wsSummary.mergeCells(cursorRow, 1, cursorRow, 6);
    const emptyCell = wsSummary.getCell(cursorRow, 1);
    emptyCell.value = "Belum ada distribusi wilayah untuk cakupan filter ini.";
    emptyCell.font = { name: "Calibri", size: 10, italic: true, color: { argb: C_MUTED } };
    emptyCell.alignment = { vertical: "middle", horizontal: "center" };
    wsSummary.getRow(cursorRow).height = 22;
  } else {
    summary.byRegion.forEach((reg, idx) => {
      cursorRow++;
      const bg = idx % 2 === 0 ? C_WHITE : C_ZEBRA;
      wsSummary.getRow(cursorRow).height = 20;

      const vals: Array<string | number> = [
        idx + 1,
        reg.regionName,
        reg.regionCode || "",
        reg.count,
        reg.verifiedCount,
        reg.count / totalRegProfiles,
      ];
      vals.forEach((v, cIdx) => {
        const cell = wsSummary.getCell(cursorRow, cIdx + 1);
        cell.value = sanitizeSpreadsheetCell(v);
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
        cell.font = {
          name: "Calibri",
          size: 10,
          bold: cIdx === 3,
          color: { argb: cIdx === 4 && reg.verifiedCount > 0 ? C_EMERALD_TXT : C_INK },
        };
        cell.alignment = {
          vertical: "middle",
          horizontal: cIdx === 0 || cIdx === 2 ? "center" : cIdx >= 3 ? "right" : "left",
        };
        if (cIdx === 3 || cIdx === 4) cell.numFmt = "#,##0";
        if (cIdx === 5) cell.numFmt = "0.0%";
        cell.border = thinBorder;
      });
    });

    cursorRow++;
    wsSummary.getRow(cursorRow).height = 22;
    const regTotals: Array<string | number> = [
      "",
      "Total Profil Berwilayah",
      "",
      summary.totalProfiles,
      summary.verifiedCount,
      summary.totalProfiles > 0 ? 1 : 0,
    ];
    regTotals.forEach((v, cIdx) => {
      const cell = wsSummary.getCell(cursorRow, cIdx + 1);
      cell.value = v;
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C_SUBHEAD_BG } };
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: C_INK } };
      cell.alignment = {
        vertical: "middle",
        horizontal: cIdx >= 3 ? "right" : "left",
      };
      if (cIdx === 3 || cIdx === 4) cell.numFmt = "#,##0";
      if (cIdx === 5) cell.numFmt = "0.0%";
      cell.border = thinBorder;
    });
  }

  // ============================================================================
  // SHEET 2: DATA LENGKAP PENGGUNA
  // ============================================================================
  const wsData = wb.addWorksheet("Data Lengkap Pengguna", {
    views: [{ state: "frozen", ySplit: 4, showGridLines: true }],
    pageSetup: {
      paperSize: 9,
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  const dataColumns: Array<{
    header: string;
    minWidth: number;
    maxWidth: number;
    align?: "left" | "center" | "right";
    wrap?: boolean;
  }> = [
    { header: "No", minWidth: 7, maxWidth: 9, align: "center" },
    { header: "ESPORT ID", minWidth: 19, maxWidth: 24, align: "left" },
    { header: "Nama Tampilan", minWidth: 22, maxWidth: 34, align: "left" },
    { header: "IGN", minWidth: 16, maxWidth: 24, align: "left" },
    { header: "Email Akun", minWidth: 26, maxWidth: 36, align: "left" },
    { header: "Bidang Entitas", minWidth: 18, maxWidth: 24, align: "left" },
    { header: "Cabang Game", minWidth: 18, maxWidth: 26, align: "left" },
    { header: "Peran / Role", minWidth: 16, maxWidth: 24, align: "left" },
    { header: "Wilayah", minWidth: 20, maxWidth: 28, align: "left" },
    { header: "Status Verifikasi", minWidth: 18, maxWidth: 22, align: "center" },
    { header: "No. Lencana", minWidth: 17, maxWidth: 22, align: "left" },
    { header: "Persetujuan Org", minWidth: 18, maxWidth: 22, align: "center" },
    { header: "Kartu Khusus", minWidth: 18, maxWidth: 24, align: "center" },
    { header: "Label Kartu", minWidth: 18, maxWidth: 28, align: "left" },
    { header: "Tier Rarity", minWidth: 13, maxWidth: 16, align: "center" },
    { header: "OVR", minWidth: 9, maxWidth: 11, align: "right" },
    { header: "Pertandingan", minWidth: 14, maxWidth: 16, align: "right" },
    { header: "Status Akun", minWidth: 18, maxWidth: 28, align: "center" },
    { header: "Alasan Ban", minWidth: 22, maxWidth: 38, align: "left", wrap: true },
    { header: "Nama Lengkap / PIC (Privat)", minWidth: 24, maxWidth: 34, align: "left" },
    { header: "WhatsApp (Privat)", minWidth: 20, maxWidth: 24, align: "left" },
    { header: "Email Kontak (Privat)", minWidth: 24, maxWidth: 34, align: "left" },
    { header: "Domisili / Alamat (Privat)", minWidth: 28, maxWidth: 42, align: "left", wrap: true },
    { header: "ID In-Game (Privat)", minWidth: 20, maxWidth: 28, align: "left" },
    { header: "Tanggal Daftar (WIB)", minWidth: 23, maxWidth: 26, align: "left" },
  ];

  // Top Frozen Banner
  wsData.mergeCells(1, 1, 1, dataColumns.length);
  const dTitle = wsData.getCell(1, 1);
  dTitle.value = "ESPORT SUMBAR : DATA LENGKAP PENGGUNA & DETAIL PROFIL";
  dTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C_OBSIDIAN } };
  dTitle.font = { name: "Calibri", size: 14, bold: true, color: { argb: C_WHITE } };
  dTitle.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  wsData.getRow(1).height = 30;

  wsData.mergeCells(2, 1, 2, dataColumns.length);
  const dSub = wsData.getCell(2, 1);
  dSub.value = sanitizeSpreadsheetCell(
    `Diekspor: ${summary.exportedAtWib}  |  ${summary.filterLabel}  |  Total Baris: ${rows.length}  |  Dokumen Internal Administrator (UU PDP)`
  );
  dSub.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C_CHARCOAL } };
  dSub.font = { name: "Calibri", size: 9.5, bold: true, color: { argb: C_GOLD } };
  dSub.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  wsData.getRow(2).height = 20;

  // Marawa Accent Strip on Row 3
  wsData.getRow(3).height = 4;
  for (let col = 1; col <= dataColumns.length; col++) {
    const color = col <= 8 ? C_OBSIDIAN : col <= 17 ? C_CRIMSON : C_GOLD;
    wsData.getCell(3, col).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: color },
    };
  }

  // Column Header Row (Row 4)
  wsData.getRow(4).height = 28;
  const maxContentLengths = dataColumns.map((c) => c.header.length + 3);
  dataColumns.forEach((col, idx) => {
    const cell = wsData.getCell(4, idx + 1);
    cell.value = col.header;
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: C_CHARCOAL } };
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: C_GOLD_TEXT } };
    cell.alignment = { vertical: "middle", horizontal: col.align || "left", wrapText: true };
    cell.border = thinBorder;
  });

  // Data Rows (Row 5+)
  rows.forEach((item, idx) => {
    const excelRowIdx = 5 + idx;
    const isEven = idx % 2 === 0;
    const baseBg = isEven ? C_WHITE : C_ZEBRA;

    const verifText = formatVerificationStatus(item.verificationStatus);
    const approvalText = formatApprovalStatus(item.approvalStatus);
    const rarityText = formatRarityTier(item.rarityTier);
    const accStatusText = formatAccountStatus(item);
    const privName = formatPrivateNameOrPic(item);
    const privWa = formatPrivateWhatsapp(item);
    const privDomicile = formatPrivateDomicile(item);
    const privInGame = formatPrivateInGameId(item);

    const rowValues: Array<string | number> = [
      idx + 1,
      item.esportId,
      item.displayName,
      item.ign,
      item.email,
      item.entityLabel,
      item.gameName,
      item.roleName,
      item.regionName,
      verifText,
      item.verifiedBadgeNo,
      approvalText,
      item.specialCardName,
      item.specialCardLabel,
      rarityText,
      item.ovr !== null ? item.ovr : "",
      item.matchesPlayed,
      accStatusText,
      item.bannedReason,
      privName,
      privWa,
      item.privateContactEmail,
      privDomicile,
      privInGame,
      item.createdAtWib,
    ];

    let maxLines = 1;
    rowValues.forEach((rawVal, cIdx) => {
      const colSpec = dataColumns[cIdx];
      const safeVal = sanitizeSpreadsheetCell(rawVal);
      const cell = wsData.getCell(excelRowIdx, cIdx + 1);
      cell.value = safeVal;

      let cellBg = baseBg;
      let fontColor = C_INK;
      let isBold = cIdx === 1 || cIdx === 2;

      // Semantic Status Highlights
      if (cIdx === 9) {
        if (item.verificationStatus === "verified") {
          cellBg = C_EMERALD_BG;
          fontColor = C_EMERALD_TXT;
          isBold = true;
        } else if (item.verificationStatus === "suspended" || item.verificationStatus === "rejected") {
          cellBg = C_ROSE_BG;
          fontColor = C_ROSE_TXT;
          isBold = true;
        }
      } else if (cIdx === 12 && item.specialCardName) {
        cellBg = C_GOLD_BG;
        fontColor = C_GOLD_INK;
        isBold = true;
      } else if (cIdx === 17) {
        if (!item.isActive) {
          cellBg = C_ROSE_BG;
          fontColor = C_ROSE_TXT;
          isBold = true;
        } else {
          fontColor = C_EMERALD_TXT;
          isBold = true;
        }
      }

      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: cellBg } };
      cell.font = { name: "Calibri", size: 10, bold: isBold, color: { argb: fontColor } };
      cell.alignment = {
        vertical: "middle",
        horizontal: colSpec.align || "left",
        wrapText: Boolean(colSpec.wrap),
      };
      if (cIdx === 0 || cIdx === 15 || cIdx === 16) {
        if (typeof safeVal === "number") {
          cell.numFmt = "#,##0";
        }
      }
      cell.border = thinBorder;

      const textLen = String(safeVal).length;
      if (textLen > maxContentLengths[cIdx]) {
        maxContentLengths[cIdx] = textLen;
      }
      if (colSpec.wrap && textLen > colSpec.maxWidth) {
        const estimatedLines = Math.ceil(textLen / (colSpec.maxWidth - 4));
        if (estimatedLines > maxLines) maxLines = estimatedLines;
      }
    });

    wsData.getRow(excelRowIdx).height = Math.max(21, Math.min(72, maxLines * 15 + 6));
  });

  // Apply generous auto-sized widths so ZERO ### truncation occurs
  dataColumns.forEach((col, idx) => {
    const computed = Math.max(col.minWidth, Math.min(col.maxWidth, maxContentLengths[idx] + 4));
    wsData.getColumn(idx + 1).width = computed;
  });

  // Enable Excel AutoFilter on Header Row 4
  wsData.autoFilter = {
    from: { row: 4, column: 1 },
    to: { row: Math.max(4, 4 + rows.length), column: dataColumns.length },
  };

  const finalFilename =
    filename || `ESPORT_SUMBAR_Data_Pengguna_${getJakartaDateStamp()}.xlsx`;
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  triggerBlobDownload(blob, finalFilename);
  return finalFilename;
}

/**
 * Generates and downloads a magazine-grade Landscape A4 Branded PDF Report
 * of ESPORT SUMBAR users & user details.
 */
export async function downloadUsersPdfReport(
  payload: ExportUsersPayload,
  filename?: string
): Promise<string> {
  const [jspdfMod, autoTableMod] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const JsPDFCtor = jspdfMod.jsPDF ?? jspdfMod.default;
  const autoTable = autoTableMod.default ?? autoTableMod.autoTable;

  const doc = new JsPDFCtor({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const { rows, summary } = payload;
  const pageWidth = doc.internal.pageSize.getWidth(); // 297mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 210mm

  // Page 1 Masthead Banner (Deep Obsidian + Marawa Tri-Color Rule)
  doc.setFillColor(11, 12, 16);
  doc.rect(0, 0, pageWidth, 28, "F");

  // Marawa Tri-Color Stripe (Obsidian / Minang Crimson / Songket Gold)
  doc.setFillColor(28, 31, 41);
  doc.rect(0, 28, pageWidth / 3, 1.8, "F");
  doc.setFillColor(217, 17, 71);
  doc.rect(pageWidth / 3, 28, pageWidth / 3, 1.8, "F");
  doc.setFillColor(216, 169, 58);
  doc.rect((pageWidth / 3) * 2, 28, pageWidth / 3, 1.8, "F");

  // Left Masthead Typography
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(216, 169, 58);
  doc.text("PORTAL ADMINISTRATOR RESMI  |  SUMATERA BARAT", 10, 8.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14.5);
  doc.setTextColor(255, 255, 255);
  doc.text("ESPORT SUMBAR : LAPORAN RESMI DATA PENGGUNA", 10, 16.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(196, 203, 224);
  doc.text(
    "Pusat Data & Identitas Digital Olahraga Elektronik Sumatera Barat",
    10,
    22.8
  );

  // Right Masthead Metadata
  const filterShort =
    summary.filterLabel.length > 68
      ? `${summary.filterLabel.slice(0, 65)}...`
      : summary.filterLabel;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(`Diekspor: ${cleanPdfText(summary.exportedAtWib, "-")}`, pageWidth - 10, 10.5, {
    align: "right",
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(246, 215, 118);
  doc.text(cleanPdfText(filterShort, "Semua Data"), pageWidth - 10, 16.5, {
    align: "right",
  });

  doc.setFontSize(7);
  doc.setTextColor(155, 163, 194);
  doc.text("Klasifikasi: Internal Admin (Dilindungi UU PDP)", pageWidth - 10, 22.5, {
    align: "right",
  });

  // 5-Metric Executive KPI Strip
  const kpiCards: Array<{
    label: string;
    value: string;
    accent: [number, number, number];
  }> = [
    {
      label: "TOTAL AKUN",
      value: summary.totalAccounts.toLocaleString("id-ID"),
      accent: [20, 22, 29],
    },
    {
      label: "TOTAL PROFIL",
      value: summary.totalProfiles.toLocaleString("id-ID"),
      accent: [51, 65, 85],
    },
    {
      label: "TERVERIFIKASI",
      value: summary.verifiedCount.toLocaleString("id-ID"),
      accent: [16, 185, 129],
    },
    {
      label: "KARTU KHUSUS",
      value: summary.specialCardCount.toLocaleString("id-ID"),
      accent: [216, 169, 58],
    },
    {
      label: "AKTIF / BANNED",
      value: `${summary.activeCount.toLocaleString("id-ID")} / ${summary.blockedCount.toLocaleString("id-ID")}`,
      accent: [217, 17, 71],
    },
  ];

  const kpiStartY = 33.5;
  const kpiGap = 3;
  const kpiWidth = (pageWidth - 20 - kpiGap * 4) / 5; // 53mm each
  const kpiHeight = 16;

  kpiCards.forEach((card, i) => {
    const x = 10 + i * (kpiWidth + kpiGap);
    doc.setFillColor(248, 249, 251);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, kpiStartY, kpiWidth, kpiHeight, 1.5, 1.5, "FD");

    doc.setFillColor(card.accent[0], card.accent[1], card.accent[2]);
    doc.rect(x, kpiStartY, kpiWidth, 1.6, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(card.label, x + 3.2, kpiStartY + 6.3);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(17, 24, 39);
    doc.text(card.value, x + 3.2, kpiStartY + 13.2);
  });

  // Build Table Body Rows (exact 277mm width budget across 10 readable columns)
  const tableBody = rows.map((row, idx) => {
    const userBlock = [
      row.ign ? `${row.displayName} (${row.ign})` : row.displayName,
      row.email,
    ]
      .filter(Boolean)
      .join("\n");

    const branchGameBlock = [
      row.entityLabel,
      [row.gameShortName || row.gameName, row.roleName].filter(Boolean).join(" / "),
    ]
      .filter(Boolean)
      .join("\n");

    const verifCardBlock = [
      formatVerificationStatus(row.verificationStatus),
      row.specialCardName || formatRarityTier(row.rarityTier),
    ].join("\n");

    const ovrMatchBlock = `${row.ovr !== null ? row.ovr : "-"}\n${row.matchesPlayed} match`;

    const statusBlock = row.isActive
      ? "Aktif"
      : `Banned${row.bannedReason ? `\n${row.bannedReason.slice(0, 38)}` : ""}`;

    const privName = formatPrivateNameOrPic(row);
    const privWa = formatPrivateWhatsapp(row);
    const privGame = formatPrivateInGameId(row);
    const privateLines = [
      privName ? privName : "",
      privWa ? `WA: ${privWa}` : "",
      privGame ? `ID: ${privGame}` : "",
    ].filter(Boolean);
    const privateBlock = privateLines.length > 0 ? privateLines.join("\n") : "Belum diisi";

    const domisili = formatPrivateDomicile(row);
    const regDateBlock = [
      domisili ? (domisili.length > 42 ? `${domisili.slice(0, 39)}...` : domisili) : "",
      row.createdAtWib,
    ]
      .filter(Boolean)
      .join("\n");

    return [
      String(idx + 1),
      cleanPdfText(row.esportId, "-"),
      cleanPdfText(userBlock, "-"),
      cleanPdfText(branchGameBlock, "-"),
      cleanPdfText(row.regionName, "-"),
      cleanPdfText(verifCardBlock, "-"),
      ovrMatchBlock,
      cleanPdfText(statusBlock, "-"),
      cleanPdfText(privateBlock, "-"),
      cleanPdfText(regDateBlock, "-"),
    ];
  });

  autoTable(doc, {
    startY: 54,
    margin: { top: 18, right: 10, bottom: 16, left: 10 },
    theme: "striped",
    showHead: "everyPage",
    head: [
      [
        "No",
        "ESPORT ID",
        "Pengguna & Email",
        "Bidang & Game",
        "Wilayah",
        "Verifikasi & Kartu",
        "OVR / Match",
        "Status Akun",
        "Kontak Privat (UU PDP)",
        "Domisili & Daftar",
      ],
    ],
    body: tableBody,
    styles: {
      font: "helvetica",
      fontSize: 7.5,
      textColor: [17, 24, 39],
      lineColor: [226, 232, 240],
      lineWidth: 0.15,
      cellPadding: { top: 2.3, right: 1.9, bottom: 2.3, left: 1.9 },
      overflow: "linebreak",
      valign: "middle",
    },
    headStyles: {
      fillColor: [20, 22, 29],
      textColor: [246, 215, 118],
      fontStyle: "bold",
      fontSize: 7.5,
      cellPadding: { top: 2.8, right: 1.9, bottom: 2.8, left: 1.9 },
    },
    alternateRowStyles: {
      fillColor: [248, 249, 251],
    },
    columnStyles: {
      0: { cellWidth: 9, halign: "center" },
      1: { cellWidth: 24, fontStyle: "bold", textColor: [120, 84, 14] },
      2: { cellWidth: 43 },
      3: { cellWidth: 31 },
      4: { cellWidth: 24 },
      5: { cellWidth: 29 },
      6: { cellWidth: 18, halign: "center" },
      7: { cellWidth: 22, halign: "center" },
      8: { cellWidth: 45 },
      9: { cellWidth: 32 },
    },
    didParseCell: (hookData) => {
      if (hookData.section !== "body") return;
      const rowData = rows[hookData.row.index];
      if (!rowData) return;

      if (hookData.column.index === 5) {
        if (rowData.specialCardType) {
          hookData.cell.styles.textColor = [146, 64, 14];
          hookData.cell.styles.fontStyle = "bold";
          hookData.cell.styles.fillColor = [255, 251, 235];
        } else if (rowData.verificationStatus === "verified") {
          hookData.cell.styles.textColor = [4, 120, 87];
          hookData.cell.styles.fontStyle = "bold";
        }
      }

      if (hookData.column.index === 7) {
        if (!rowData.isActive) {
          hookData.cell.styles.textColor = [185, 28, 28];
          hookData.cell.styles.fontStyle = "bold";
          hookData.cell.styles.fillColor = [254, 242, 242];
        } else {
          hookData.cell.styles.textColor = [4, 120, 87];
          hookData.cell.styles.fontStyle = "bold";
        }
      }
    },
    didDrawPage: (hookData) => {
      if (hookData.pageNumber > 1) {
        doc.setFillColor(11, 12, 16);
        doc.rect(0, 0, pageWidth, 11.5, "F");
        doc.setFillColor(217, 17, 71);
        doc.rect(0, 11.5, pageWidth / 2, 1, "F");
        doc.setFillColor(216, 169, 58);
        doc.rect(pageWidth / 2, 11.5, pageWidth / 2, 1, "F");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(255, 255, 255);
        doc.text("ESPORT SUMBAR : LAPORAN RESMI DATA PENGGUNA", 10, 7.2);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(246, 215, 118);
        doc.text(cleanPdfText(summary.exportedAtWib, "-"), pageWidth - 10, 7.2, {
          align: "right",
        });
      }
    },
  });

  // Consistent Page X of Y Footer on Every Page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(10, pageHeight - 11.5, pageWidth - 10, pageHeight - 11.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Dokumen Internal Administrator ESPORT SUMBAR (Dilindungi UU PDP) | Halaman ${p} dari ${totalPages}`,
      10,
      pageHeight - 6.8
    );

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text(
      `Total: ${rows.length.toLocaleString("id-ID")} Baris Pengguna`,
      pageWidth - 10,
      pageHeight - 6.8,
      { align: "right" }
    );
  }

  const finalFilename =
    filename || `ESPORT_SUMBAR_Laporan_Pengguna_${getJakartaDateStamp()}.pdf`;
  doc.save(finalFilename);
  return finalFilename;
}

/**
 * Generates and downloads a Portrait A4 Executive Dossier PDF for a single user (/users/[id]).
 */
export async function downloadSingleUserDossierPdf(
  row: ExportUserRow,
  exportedAtWib: string,
  filename?: string
): Promise<string> {
  const [jspdfMod, autoTableMod] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const JsPDFCtor = jspdfMod.jsPDF ?? jspdfMod.default;
  const autoTable = autoTableMod.default ?? autoTableMod.autoTable;

  const doc = new JsPDFCtor({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm

  // Official Top Banner (Obsidian + Marawa Tri-Color Rule)
  doc.setFillColor(11, 12, 16);
  doc.rect(0, 0, pageWidth, 43, "F");

  doc.setFillColor(28, 31, 41);
  doc.rect(0, 43, pageWidth / 3, 2, "F");
  doc.setFillColor(217, 17, 71);
  doc.rect(pageWidth / 3, 43, pageWidth / 3, 2, "F");
  doc.setFillColor(216, 169, 58);
  doc.rect((pageWidth / 3) * 2, 43, pageWidth / 3, 2, "F");

  // Banner Left Identity Block
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(216, 169, 58);
  doc.text("ESPORT SUMBAR : DOSSIER DETAIL PENGGUNA RESMI", 14, 10);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16.5);
  doc.setTextColor(255, 255, 255);
  const titleName = cleanPdfText(row.displayName, "Pengguna Terdaftar");
  doc.text(titleName.length > 36 ? `${titleName.slice(0, 33)}...` : titleName, 14, 19);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `IGN: ${cleanPdfText(row.ign, "-")}   |   ESPORT ID: ${cleanPdfText(row.esportId, "-")}   |   Bidang: ${row.entityLabel}`,
    14,
    25.5
  );

  // Drawn Status Badges inside Header Banner
  let badgeX = 14;
  const badgeY = 31;
  const drawPill = (
    text: string,
    bg: [number, number, number],
    fg: [number, number, number]
  ) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    const w = doc.getTextWidth(text) + 6;
    doc.setFillColor(bg[0], bg[1], bg[2]);
    doc.roundedRect(badgeX, badgeY, w, 6.2, 1.4, 1.4, "F");
    doc.setTextColor(fg[0], fg[1], fg[2]);
    doc.text(text, badgeX + 3, badgeY + 4.2);
    badgeX += w + 2.5;
  };

  if (row.isActive) {
    drawPill("AKUN AKTIF", [16, 185, 129], [255, 255, 255]);
  } else {
    drawPill("AKUN BANNED", [217, 17, 71], [255, 255, 255]);
  }

  if (row.verificationStatus === "verified") {
    drawPill("TERVERIFIKASI", [6, 95, 70], [167, 243, 208]);
  } else {
    drawPill(
      formatVerificationStatus(row.verificationStatus).toUpperCase(),
      [51, 65, 85],
      [226, 232, 240]
    );
  }

  const spMeta = row.specialCardType ? getSpecialCardMeta(row.specialCardType) : null;
  if (spMeta) {
    drawPill(`#${spMeta.kastaRank} ${spMeta.shortLabel}`, [216, 169, 58], [11, 12, 16]);
  }

  // Right Banner Timestamp & ID
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(155, 163, 194);
  doc.text("Diekspor (WIB):", pageWidth - 14, 10, { align: "right" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(cleanPdfText(exportedAtWib, "-"), pageWidth - 14, 15.2, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.8);
  doc.setTextColor(155, 163, 194);
  doc.text(`UUID: ${row.accountId}`, pageWidth - 14, 21.5, { align: "right" });

  // 4-Metric Dossier Highlight Strip
  const statCards: Array<{ label: string; value: string; accent: [number, number, number] }> = [
    {
      label: "OVR RATING",
      value: row.ovr !== null ? String(row.ovr) : "Belum Dinilai",
      accent: [216, 169, 58],
    },
    {
      label: "PERTANDINGAN (M / K)",
      value: `${row.matchesPlayed} (${row.wins}M / ${row.losses}K)`,
      accent: [217, 17, 71],
    },
    {
      label: "TIER RARITY",
      value: formatRarityTier(row.rarityTier),
      accent: [20, 22, 29],
    },
    {
      label: "KELENGKAPAN PROFIL",
      value: `${row.completenessScore}%`,
      accent: [16, 185, 129],
    },
  ];

  const statY = 50;
  const statGap = 3;
  const statW = (pageWidth - 28 - statGap * 3) / 4;
  statCards.forEach((sc, i) => {
    const x = 14 + i * (statW + statGap);
    doc.setFillColor(248, 249, 251);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, statY, statW, 15.5, 1.5, 1.5, "FD");

    doc.setFillColor(sc.accent[0], sc.accent[1], sc.accent[2]);
    doc.rect(x, statY, statW, 1.5, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(sc.label, x + 3, statY + 6);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(17, 24, 39);
    doc.text(sc.value, x + 3, statY + 12.6);
  });

  // Section 1: Identitas Akun & Profil Publik
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(20, 22, 29);
  doc.text("1. IDENTITAS AKUN & PROFIL PUBLIK", 14, 73);

  const publicSpecs: Array<[string, string]> = [
    ["ID Akun (UUID)", row.accountId],
    ["Email Akun", cleanPdfText(row.email, "-")],
    ["Peran Sistem", formatAccountRole(row.accountRole)],
    ["Status Akun", formatAccountStatus(row)],
    ["ESPORT ID", cleanPdfText(row.esportId, "Belum diterbitkan")],
    [
      "Nama Tampilan / IGN",
      `${cleanPdfText(row.displayName, "-")}  (${cleanPdfText(row.ign, "Tanpa IGN")})`,
    ],
    ["Bidang Entitas", row.entityLabel],
    [
      "Cabang Game & Peran",
      [row.gameName, row.roleName].filter(Boolean).join(" / ") || "Belum diisi",
    ],
    [
      "Wilayah Sumatera Barat",
      row.regionName
        ? row.regionCode
          ? `${row.regionName} (${row.regionCode})`
          : row.regionName
        : "Belum diisi",
    ],
    [
      "Status Verifikasi & Lencana",
      `${formatVerificationStatus(row.verificationStatus)}${
        row.verifiedBadgeNo ? ` | No. Lencana: ${row.verifiedBadgeNo}` : ""
      }`,
    ],
    [
      "Tanggal Verifikasi (WIB)",
      row.verifiedAt ? formatIsoToJakartaDisplay(row.verifiedAt) : "Belum terverifikasi",
    ],
    [
      "Persetujuan Organisasi",
      formatApprovalStatus(row.approvalStatus) || "Tidak diperlukan / Otomatis",
    ],
    [
      "Kartu Khusus Hologram",
      spMeta
        ? `#${spMeta.kastaRank} ${spMeta.name}${row.specialCardLabel ? ` (${row.specialCardLabel})` : ""}`
        : "Standar (Marawa Monolith)",
    ],
    [
      "Rating ESBR & Interaksi",
      `OVR: ${row.ovr !== null ? row.ovr : "-"} | Poin ESBR: ${
        row.esbrPoints !== null ? row.esbrPoints : "-"
      } | ${row.likesCount} Suka | ${row.followersCount} Pengikut | ${row.followingCount} Mengikuti`,
    ],
    ["Bio Singkat", cleanPdfText(row.bio, "Tidak ada bio")],
    ["Tanggal Daftar (WIB)", cleanPdfText(row.createdAtWib, "-")],
  ];

  autoTable(doc, {
    startY: 75.5,
    margin: { left: 14, right: 14, bottom: 18 },
    theme: "grid",
    head: [["Atribut Identitas", "Nilai Terdaftar"]],
    body: publicSpecs,
    styles: {
      font: "helvetica",
      fontSize: 8.2,
      textColor: [17, 24, 39],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      cellPadding: { top: 2.2, right: 3, bottom: 2.2, left: 3 },
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: [20, 22, 29],
      textColor: [246, 215, 118],
      fontStyle: "bold",
      fontSize: 8.2,
    },
    columnStyles: {
      0: { cellWidth: 54, fontStyle: "bold", fillColor: [248, 249, 251], textColor: [51, 65, 85] },
      1: { cellWidth: 128 },
    },
  });

  const lastTableEnd =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 185;
  let section2Y = lastTableEnd + 8;

  if (section2Y > pageHeight - 75) {
    doc.addPage();
    section2Y = 18;
  }

  // Section 2: Data Privat & Kontak Terproteksi UU PDP
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(185, 28, 28);
  doc.text("2. DATA PRIVAT & KONTAK TERPROTEKSI (UU PDP)", 14, section2Y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    "Data berikut bersifat rahasia berdasarkan UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.",
    14,
    section2Y + 4.2
  );

  const managerSummary = row.managerName
    ? [
        row.managerName,
        row.managerRole ? `(${row.managerRole})` : "",
        row.managerWhatsapp ? `WA: ${row.managerWhatsapp}` : "",
      ]
        .filter(Boolean)
        .join(" ")
    : "Tidak ada data manajer / PIC tambahan";

  const banSummary = row.isActive
    ? "Tidak ada catatan pemblokiran aktif"
    : `${formatAccountStatus(row)}${row.bannedReason ? ` | Alasan: ${row.bannedReason}` : ""}${
        row.bannedAt ? ` | Sejak: ${formatIsoToJakartaDisplay(row.bannedAt)}` : ""
      }`;

  const privateSpecs: Array<[string, string]> = [
    ["Nama Lengkap / PIC", cleanPdfText(formatPrivateNameOrPic(row), "Belum diisi")],
    ["Nomor WhatsApp", cleanPdfText(formatPrivateWhatsapp(row), "Belum diisi")],
    ["Email Kontak Privat", cleanPdfText(row.privateContactEmail, "Belum diisi")],
    ["Alamat Domisili", cleanPdfText(row.privateAddress, "Belum diisi")],
    ["Kecamatan", cleanPdfText(row.privateKecamatan, "Belum diisi")],
    ["ID In-Game & Server", cleanPdfText(formatPrivateInGameId(row), "Belum diisi")],
    ["Pengurus / Manajer", managerSummary],
    ["Catatan Moderasi / Ban", cleanPdfText(banSummary, "-")],
  ];

  autoTable(doc, {
    startY: section2Y + 6.5,
    margin: { left: 14, right: 14, bottom: 26 },
    theme: "grid",
    head: [["Atribut Privat (UU PDP)", "Informasi Terproteksi"]],
    body: privateSpecs,
    styles: {
      font: "helvetica",
      fontSize: 8.2,
      textColor: [17, 24, 39],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      cellPadding: { top: 2.2, right: 3, bottom: 2.2, left: 3 },
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: [127, 29, 29],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8.2,
    },
    columnStyles: {
      0: { cellWidth: 54, fontStyle: "bold", fillColor: [254, 242, 242], textColor: [127, 29, 29] },
      1: { cellWidth: 128 },
    },
  });

  // Formal Admin Verification Notice Box
  const sec2End =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 255;
  let verifyBoxY = sec2End + 7;
  if (verifyBoxY > pageHeight - 30) {
    doc.addPage();
    verifyBoxY = 20;
  }

  doc.setFillColor(248, 249, 251);
  doc.setDrawColor(216, 169, 58);
  doc.setLineWidth(0.4);
  doc.roundedRect(14, verifyBoxY, pageWidth - 28, 15, 1.5, 1.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(20, 22, 29);
  doc.text("PENGESAHAN DOKUMEN DIGITAL ADMINISTRATOR", 18, verifyBoxY + 5.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Diterbitkan secara elektronik oleh Portal Administrator ESPORT SUMBAR pada ${cleanPdfText(exportedAtWib, "-")}. Hanya untuk kebutuhan tata kelola internal.`,
    18,
    verifyBoxY + 10.8
  );

  // Page Footer on All Pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Dokumen Internal Administrator ESPORT SUMBAR (Dilindungi UU PDP) | Halaman ${p} dari ${totalPages}`,
      14,
      pageHeight - 7
    );
  }

  const slugPart = slugifyFileSegment(row.esportId || row.displayName || row.accountId.slice(0, 8));
  const finalFilename =
    filename || `ESPORT_SUMBAR_Dossier_${slugPart}_${getJakartaDateStamp()}.pdf`;
  doc.save(finalFilename);
  return finalFilename;
}
