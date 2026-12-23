/**
 * Authentic 19-Region West Sumatra (Provinsi Sumatera Barat) Vector Cartography
 * Coordinate space: viewBox="0 0 760 640"
 *
 * Geographic structure:
 * - Mainland NW-to-SE crescent along Bukit Barisan & Samudera Hindia (12 Kabupaten + 7 Kota)
 * - Exact shared polygon boundaries between neighboring Kabupaten/Kota
 * - Enclave & coastal city polygons + accessible anchor points (PDG, BKT, PYK, PPJ, PRM, SLK, SWL)
 * - Offshore Kab. Kepulauan Mentawai (MTW) rendered once in a crisp western archipelago frame
 *   showing Siberut, Sipora, Pagai Utara, and Pagai Selatan
 */

export interface SumbarRegionGeometry {
  code: string;
  slug: string;
  name: string;
  shortLabel: string;
  type: "kota" | "kabupaten";
  path: string;
  labelX: number;
  labelY: number;
  markerX?: number;
  markerY?: number;
  isEnclaveCity?: boolean;
  isCapital?: boolean;
  isOffshore?: boolean;
}

export interface NeighborLandmassBackdrop {
  id: string;
  label: string;
  path: string;
  labelX: number;
  labelY: number;
}

export const SUMBAR_MAP_VIEWBOX = "0 0 760 640";

/**
 * Muted surrounding Sumatra landmass context (Sumut, Riau, Jambi, Bengkulu)
 * so West Sumatra reads immediately as authentic Indonesian cartography.
 */
export const NEIGHBOR_SUMATRA_BACKDROP: NeighborLandmassBackdrop[] = [
  {
    id: "sumut",
    label: "SUMUT",
    path: "M 134 0 L 424 0 L 388 72 L 340 36 L 278 86 L 176 128 L 136 92 L 104 42 Z",
    labelX: 238,
    labelY: 42,
  },
  {
    id: "riau",
    label: "RIAU",
    path: "M 424 0 L 760 0 L 760 282 L 652 304 L 588 276 L 548 238 L 486 232 L 518 178 L 476 124 L 392 140 L 388 72 Z",
    labelX: 604,
    labelY: 126,
  },
  {
    id: "jambi",
    label: "JAMBI",
    path: "M 652 304 L 760 282 L 760 640 L 584 640 L 544 548 L 518 492 L 580 474 L 606 420 L 678 366 Z",
    labelX: 668,
    labelY: 488,
  },
  {
    id: "bengkulu",
    label: "BENGKULU",
    path: "M 508 578 L 544 548 L 584 640 L 484 640 Z",
    labelX: 540,
    labelY: 618,
  },
];

/**
 * Offshore Mentawai cartographic frame geometry and Padang-Mentawai sea corridor.
 */
export const MENTAWAI_FRAME = {
  x: 26,
  y: 266,
  width: 264,
  height: 334,
  titleX: 40,
  titleY: 288,
  corridorPath: "M 358 336 Q 318 360 290 388",
};

/**
 * Canonical 19 regions of Provinsi Sumatera Barat (1-to-1 with public.regions & REGIONS_DETAIL).
 * Ordered with base mainland regencies + offshore Mentawai first, followed by Kota Padang and
 * the 6 enclave/coastal cities so city polygons always render crisply above surrounding counties.
 */
export const SUMBAR_REGION_GEOMETRIES: SumbarRegionGeometry[] = [
  // =========================================================================
  // 12 KABUPATEN (11 Mainland + 1 Offshore Mentawai)
  // =========================================================================
  {
    code: "PSB",
    slug: "kab-pasaman-barat",
    name: "Kab. Pasaman Barat",
    shortLabel: "PSB",
    type: "kabupaten",
    path: "M 176 128 L 228 104 L 278 86 L 298 124 L 316 166 L 294 188 L 274 204 L 238 192 L 198 162 Z",
    labelX: 248,
    labelY: 152,
  },
  {
    code: "PAS",
    slug: "kab-pasaman",
    name: "Kab. Pasaman",
    shortLabel: "PAS",
    type: "kabupaten",
    path: "M 278 86 L 310 56 L 340 36 L 368 54 L 388 72 L 396 106 L 392 140 L 378 172 L 348 168 L 316 166 L 298 124 Z",
    labelX: 342,
    labelY: 112,
  },
  {
    code: "AGM",
    slug: "kab-agam",
    name: "Kab. Agam",
    shortLabel: "AGM",
    type: "kabupaten",
    path: "M 274 204 L 294 188 L 316 166 L 348 168 L 378 172 L 402 198 L 416 224 L 392 236 L 364 246 L 328 244 L 296 240 L 282 222 Z",
    labelX: 334,
    labelY: 208,
  },
  {
    code: "LPK",
    slug: "kab-lima-puluh-kota",
    name: "Kab. Lima Puluh Kota",
    shortLabel: "LPK",
    type: "kabupaten",
    path: "M 392 140 L 434 128 L 476 124 L 502 148 L 518 178 L 504 208 L 486 232 L 450 230 L 416 224 L 402 198 L 378 172 Z",
    labelX: 462,
    labelY: 162,
  },
  {
    code: "TND",
    slug: "kab-tanah-datar",
    name: "Kab. Tanah Datar",
    shortLabel: "TND",
    type: "kabupaten",
    path: "M 364 246 L 392 236 L 416 224 L 450 230 L 486 232 L 480 258 L 468 280 L 432 288 L 392 298 L 386 286 L 374 266 Z",
    labelX: 422,
    labelY: 262,
  },
  {
    code: "PDP",
    slug: "kab-padang-pariaman",
    name: "Kab. Padang Pariaman",
    shortLabel: "PDP",
    type: "kabupaten",
    path: "M 296 240 L 328 244 L 364 246 L 374 266 L 386 286 L 392 298 L 372 304 L 352 310 L 334 290 L 316 266 Z",
    labelX: 356,
    labelY: 280,
  },
  {
    code: "SJJ",
    slug: "kab-sijunjung",
    name: "Kab. Sijunjung",
    shortLabel: "SJJ",
    type: "kabupaten",
    path: "M 486 232 L 518 234 L 548 238 L 570 256 L 588 276 L 560 306 L 526 334 L 496 308 L 468 280 L 480 258 Z",
    labelX: 528,
    labelY: 278,
  },
  {
    code: "KSL",
    slug: "kab-solok",
    name: "Kab. Solok",
    shortLabel: "KSL",
    type: "kabupaten",
    path: "M 392 298 L 432 288 L 468 280 L 496 308 L 526 334 L 528 356 L 524 376 L 496 388 L 466 396 L 440 378 L 420 356 L 406 326 Z",
    labelX: 468,
    labelY: 356,
  },
  {
    code: "DHM",
    slug: "kab-dharmasraya",
    name: "Kab. Dharmasraya",
    shortLabel: "DHM",
    type: "kabupaten",
    path: "M 588 276 L 622 288 L 652 304 L 668 334 L 678 366 L 646 396 L 606 420 L 564 398 L 524 376 L 528 356 L 526 334 L 560 306 Z",
    labelX: 598,
    labelY: 352,
  },
  {
    code: "SLS",
    slug: "kab-solok-selatan",
    name: "Kab. Solok Selatan",
    shortLabel: "SLS",
    type: "kabupaten",
    path: "M 466 396 L 496 388 L 524 376 L 564 398 L 606 420 L 594 450 L 580 474 L 548 484 L 518 492 L 492 446 Z",
    labelX: 538,
    labelY: 438,
  },
  {
    code: "PSS",
    slug: "kab-pesisir-selatan",
    name: "Kab. Pesisir Selatan",
    shortLabel: "PSS",
    type: "kabupaten",
    path: "M 380 364 L 400 360 L 420 356 L 440 378 L 466 396 L 492 446 L 518 492 L 532 522 L 544 548 L 526 566 L 508 578 L 486 550 L 464 520 L 444 492 L 428 464 L 414 438 L 402 412 L 390 388 Z",
    labelX: 456,
    labelY: 468,
  },
  {
    code: "MTW",
    slug: "kab-kepulauan-mentawai",
    name: "Kab. Kepulauan Mentawai",
    shortLabel: "MTW",
    type: "kabupaten",
    // 4 real islands rendered once cleanly: Siberut, Sipora, Pagai Utara, Pagai Selatan
    path: [
      // Siberut
      "M 64 322 L 88 308 L 112 316 L 130 346 L 140 382 L 128 412 L 106 420 L 82 400 L 64 368 L 56 340 Z",
      // Sipora
      "M 142 436 L 164 428 L 184 446 L 178 470 L 156 474 L 136 456 Z",
      // Pagai Utara
      "M 186 490 L 210 482 L 228 502 L 220 524 L 194 522 L 178 504 Z",
      // Pagai Selatan
      "M 218 534 L 242 528 L 264 552 L 254 578 L 228 572 L 212 548 Z",
    ].join(" "),
    labelX: 156,
    labelY: 556,
    markerX: 102,
    markerY: 368,
    isOffshore: true,
  },

  // =========================================================================
  // 7 KOTA (Provincial Capital + 6 Coastal / Enclave Municipalities)
  // =========================================================================
  {
    code: "PDG",
    slug: "kota-padang",
    name: "Kota Padang",
    shortLabel: "PDG",
    type: "kota",
    path: "M 352 310 L 372 304 L 392 298 L 406 326 L 420 356 L 400 360 L 380 364 L 364 336 Z",
    labelX: 382,
    labelY: 338,
    markerX: 384,
    markerY: 332,
    isCapital: true,
  },
  {
    code: "PRM",
    slug: "kota-pariaman",
    name: "Kota Pariaman",
    shortLabel: "PRM",
    type: "kota",
    path: "M 314 268 L 328 266 L 336 280 L 326 290 L 314 282 Z",
    labelX: 294,
    labelY: 282,
    markerX: 323,
    markerY: 278,
    isEnclaveCity: true,
  },
  {
    code: "BKT",
    slug: "kota-bukittinggi",
    name: "Kota Bukittinggi",
    shortLabel: "BKT",
    type: "kota",
    path: "M 368 198 L 384 198 L 388 212 L 376 218 L 364 210 Z",
    labelX: 376,
    labelY: 190,
    markerX: 376,
    markerY: 207,
    isEnclaveCity: true,
  },
  {
    code: "PYK",
    slug: "kota-payakumbuh",
    name: "Kota Payakumbuh",
    shortLabel: "PYK",
    type: "kota",
    path: "M 438 186 L 454 186 L 458 200 L 444 206 L 434 196 Z",
    labelX: 446,
    labelY: 178,
    markerX: 446,
    markerY: 195,
    isEnclaveCity: true,
  },
  {
    code: "PPJ",
    slug: "kota-padang-panjang",
    name: "Kota Padang Panjang",
    shortLabel: "PPJ",
    type: "kota",
    path: "M 366 236 L 380 236 L 384 248 L 372 254 L 362 246 Z",
    labelX: 350,
    labelY: 234,
    markerX: 373,
    markerY: 244,
    isEnclaveCity: true,
  },
  {
    code: "SWL",
    slug: "kota-sawahlunto",
    name: "Kota Sawahlunto",
    shortLabel: "SWL",
    type: "kota",
    path: "M 464 274 L 480 274 L 484 288 L 470 294 L 460 284 Z",
    labelX: 496,
    labelY: 268,
    markerX: 472,
    markerY: 283,
    isEnclaveCity: true,
  },
  {
    code: "SLK",
    slug: "kota-solok",
    name: "Kota Solok",
    shortLabel: "SLK",
    type: "kota",
    path: "M 434 306 L 450 306 L 454 320 L 440 326 L 430 316 Z",
    labelX: 442,
    labelY: 300,
    markerX: 442,
    markerY: 315,
    isEnclaveCity: true,
  },
];

export const SUMBAR_GEOMETRY_BY_CODE: Record<string, SumbarRegionGeometry> =
  Object.fromEntries(SUMBAR_REGION_GEOMETRIES.map((g) => [g.code, g]));
