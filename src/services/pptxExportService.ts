/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * PPTX Export Service menggunakan pptxgenjs
 * Menghasilkan deck presentasi resmi format Papan Peta Intelijen Kejaksaan Negeri Tabanan:
 * - Slide Cover Papan Data Intelijen (dengan Lambang Kejaksaan RI)
 * - Slide Tabel SIADIBIBAM per Bidang (D.IN.1, D.IN.3, D.IN.4, D.IN.5, D.IN.6)
 * - Slide Peta Wilayah Kabupaten Tabanan & Sebaran 10 Kecamatan (D.IN.2)
 * - Slide Penerangan & Penyuluhan Hukum (D.IN.7 - D.IN.8)
 * - Slide Grafik Capaian Penkum & Luhkum (D.IN.9)
 * - Slide Grafik & Summary Perkara 5 Tahun Kejari Tabanan (D.IN.11)
 */

import PptxGenJS from 'pptxgenjs';
import { KegiatanPeta, PeneranganHukum, PerkaraStatTahun } from '../types';
import {
  BIDANG_CONFIG,
  SEKTOREN_CONFIG,
  KECAMATAN_TABANAN,
  PETA_BIDANG_LIST,
  getMapSlideMeta,
  KecamatanTabanan,
  BidangIntelijen
} from '../config/symbols.config';
import {
  formatAngka,
  formatTanggalIndonesia,
  getImageUrlCandidates,
  toRoman
} from '../utils/formatters';

const KEJAKSAAN_LOGO_URL = '/assets/aistudio/Kejaksaan_Agung_Republik_Indonesia_new_logo_0f5a8219.png';

const KECAMATAN_MAP_HOTSPOTS: Record<KecamatanTabanan, { x: number; y: number }> = {
  Pupuan: { x: 33, y: 25 },
  Baturiti: { x: 80, y: 25 },
  Penebel: { x: 67, y: 45 },
  Marga: { x: 77, y: 57 },
  'Selemadeg Barat': { x: 23, y: 58 },
  Selemadeg: { x: 42, y: 56 },
  'Selemadeg Timur': { x: 48, y: 62 },
  Kerambitan: { x: 53, y: 74 },
  Tabanan: { x: 67.5, y: 74 },
  Kediri: { x: 65, y: 83 }
};

async function fetchAssetAsDataUrl(url: string, timeoutMs = 4000): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith('image/')) return null;
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve(typeof reader.result === 'string' ? reader.result : null);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchImageWithCandidates(rawUrl: string): Promise<string | null> {
  const candidates = getImageUrlCandidates(rawUrl);
  for (const candidate of candidates) {
    const dataUrl = await fetchAssetAsDataUrl(candidate, 2500);
    if (dataUrl) return dataUrl;
  }
  return null;
}

export async function exportToPptx(params: {
  kegiatanList: KegiatanPeta[];
  penkumList: PeneranganHukum[];
  perkaraList: PerkaraStatTahun[];
  tahun?: number;
}) {
  const { kegiatanList, penkumList, perkaraList, tahun = new Date().getFullYear() } = params;
  const pptx = new PptxGenJS();

  // Layout 16:9 Widescreen standard
  pptx.layout = 'LAYOUT_16x9';

  // Tema Warna Papan Peta Asli
  const BG_COLOR = '2B3A42';
  const ACCENT_GREEN = '8DC21F';
  const ROW_LIGHT_GREEN = 'DCE9D0';
  const TEXT_WHITE = 'FFFFFF';
  const TEXT_DARK = '1A202C';

  // Preload gambar peta resmi, emblem Kejaksaan, dan seluruh simbol sektor unik
  const uniqueSymbolFiles = Array.from(
    new Set(
      kegiatanList
        .map((k) => SEKTOREN_CONFIG[k.keterangan_sektor]?.fileName)
        .filter((f): f is string => Boolean(f))
    )
  );

  const [mapImageData, emblemImageData, symbolEntries] = await Promise.all([
    fetchAssetAsDataUrl('/peta_tabanan_resmi.png'),
    fetchAssetAsDataUrl(KEJAKSAAN_LOGO_URL),
    Promise.all(
      uniqueSymbolFiles.map(async (fileName) => {
        const data = await fetchAssetAsDataUrl(`/symbols/${fileName}`);
        return [fileName, data] as const;
      })
    )
  ]);

  const symbolImageMap = new Map<string, string | null>(symbolEntries);

  // Helper membuat slide dengan kop resmi Kejaksaan
  const createBaseSlide = (slideTitle: string, kodeSlide: string) => {
    const slide = pptx.addSlide();
    slide.background = { color: BG_COLOR };

    // Header Bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 0.5,
      y: 0.3,
      w: 12.33,
      h: 0.85,
      fill: { color: '202D34' },
      line: { color: ACCENT_GREEN, width: 2 }
    });

    if (emblemImageData) {
      slide.addImage({
        data: emblemImageData,
        x: 0.62,
        y: 0.4,
        w: 0.62,
        h: 0.62
      });
    }

    const textStartX = emblemImageData ? 1.38 : 0.7;

    slide.addText('KEJAKSAAN REPUBLIK INDONESIA · KEJAKSAAN TINGGI BALI', {
      x: textStartX,
      y: 0.4,
      w: 8.5,
      h: 0.28,
      fontFace: 'Arial',
      fontSize: 9.5,
      color: ACCENT_GREEN,
      bold: true
    });

    slide.addText('KEJAKSAAN NEGERI TABANAN — SEKSI INTELIJEN', {
      x: textStartX,
      y: 0.66,
      w: 8.5,
      h: 0.36,
      fontFace: 'Arial',
      fontSize: 13,
      color: TEXT_WHITE,
      bold: true
    });

    // Kode Papan Slide di pojok kanan (contoh: D.IN.1)
    slide.addShape(pptx.ShapeType.rect, {
      x: 11.15,
      y: 0.42,
      w: 1.5,
      h: 0.6,
      fill: { color: ACCENT_GREEN }
    });

    slide.addText(kodeSlide, {
      x: 11.15,
      y: 0.44,
      w: 1.5,
      h: 0.56,
      fontFace: 'Arial',
      fontSize: 13,
      color: '1B292F',
      bold: true,
      align: 'center',
      valign: 'middle'
    });

    // Judul Papan Slide
    slide.addText(slideTitle.toUpperCase(), {
      x: 0.5,
      y: 1.25,
      w: 12.33,
      h: 0.42,
      fontFace: 'Arial',
      fontSize: 14,
      color: ACCENT_GREEN,
      bold: true
    });

    // Footer Papan
    slide.addText('Papan Data Peta Intelijen Kejaksaan Negeri Tabanan (D.IN.1 s.d. D.IN.11)', {
      x: 0.5,
      y: 7.12,
      w: 12.33,
      h: 0.28,
      fontFace: 'Arial',
      fontSize: 9,
      color: '94A3B8'
    });

    return slide;
  };

  // ===========================================================================
  // SLIDE 1: COVER PAPAN DATA PETA INTELIJEN
  // ===========================================================================
  const slideCover = pptx.addSlide();
  slideCover.background = { color: BG_COLOR };

  slideCover.addShape(pptx.ShapeType.rect, {
    x: 0.8,
    y: 0.7,
    w: 11.73,
    h: 6.1,
    fill: { color: '202D34' },
    line: { color: ACCENT_GREEN, width: 3 }
  });

  if (emblemImageData) {
    slideCover.addImage({
      data: emblemImageData,
      x: 6.04,
      y: 0.95,
      w: 1.25,
      h: 1.25
    });
  }

  slideCover.addText('KEJAKSAAN REPUBLIK INDONESIA\nKEJAKSAAN TINGGI BALI\nKEJAKSAAN NEGERI TABANAN', {
    x: 1.2,
    y: emblemImageData ? 2.3 : 1.3,
    w: 11.0,
    h: 1.1,
    fontFace: 'Arial',
    fontSize: 15,
    color: ACCENT_GREEN,
    bold: true,
    align: 'center'
  });

  slideCover.addText('PAPAN DATA PETA INTELIJEN\n(D.IN.1 s.d. D.IN.11)', {
    x: 1.2,
    y: emblemImageData ? 3.55 : 2.7,
    w: 11.0,
    h: 1.3,
    fontFace: 'Arial',
    fontSize: 27,
    color: TEXT_WHITE,
    bold: true,
    align: 'center'
  });

  slideCover.addText(`KABUPATEN TABANAN · PROVINSI BALI · TAHUN ${tahun}`, {
    x: 1.2,
    y: emblemImageData ? 5.0 : 4.4,
    w: 11.0,
    h: 0.6,
    fontFace: 'Arial',
    fontSize: 14,
    color: ROW_LIGHT_GREEN,
    align: 'center'
  });

  slideCover.addText('SEKSI INTELIJEN KEJAKSAAN NEGERI TABANAN · JL. PAHLAWAN NO. 1 TABANAN, BALI', {
    x: 1.2,
    y: 5.85,
    w: 11.0,
    h: 0.45,
    fontFace: 'Arial',
    fontSize: 10.5,
    color: '94A3B8',
    align: 'center'
  });

  // ===========================================================================
  // SLIDE 2 - 6: TABEL SIADIBIBAM PER BIDANG (D.IN.1, D.IN.3, D.IN.4, D.IN.5, D.IN.6)
  // ===========================================================================
  const daftarBidang: BidangIntelijen[] = [
    'Ideologi, Politik, Pertahanan dan Keamanan',
    'Sosial, Budaya dan Kemasyarakatan',
    'Ekonomi dan Keuangan',
    'Pengamanan dan Pembangunan Strategis',
    'Teknologi Informasi dan Produksi Intelijen'
  ];

  daftarBidang.forEach((bidangKey) => {
    const bConfig = BIDANG_CONFIG[bidangKey];
    const items = kegiatanList.filter((k) => k.bidang === bidangKey);
    const slide = createBaseSlide(bConfig.judulPapan, bConfig.kodeSlide);

    const tableHeader = [
      { text: 'NO', options: { bold: true, fill: { color: ACCENT_GREEN }, color: '1B292F', align: 'center' } },
      { text: 'SIMBOL SEKTOR', options: { bold: true, fill: { color: ACCENT_GREEN }, color: '1B292F', align: 'center' } },
      { text: 'SIADIBIBAM (5W+1H) / URAIAN PERISTIWA', options: { bold: true, fill: { color: ACCENT_GREEN }, color: '1B292F' } },
      { text: 'KETERANGAN & WILAYAH', options: { bold: true, fill: { color: ACCENT_GREEN }, color: '1B292F' } }
    ];

    const tableRows =
      items.length > 0
        ? items.map((item, idx) => {
            const sCfg = SEKTOREN_CONFIG[item.keterangan_sektor];
            const isEven = idx % 2 === 0;
            const rowBg = isEven ? ROW_LIGHT_GREEN : 'FFFFFF';
            const textColor = TEXT_DARK;

            const uraianLengkap = [
              item.uraian,
              ...(item.poin_tambahan || []).map((pt, pIdx) => `${pIdx + 1}. ${pt}`)
            ].join('\n');

            const keteranganText = [
              `Kecamatan: ${item.kecamatan}`,
              `Waktu: ${item.waktu}`,
              `Tanggal: ${formatTanggalIndonesia(item.tanggal)}`,
              `Tempat: ${item.tempat}`
            ].join('\n');

            return [
              { text: String(idx + 1), options: { fill: { color: rowBg }, color: textColor, align: 'center', bold: true } },
              {
                text: `${sCfg?.kodeHuruf || 'SEK'}\n[${sCfg?.labelPendek || item.keterangan_sektor}]`,
                options: { fill: { color: rowBg }, color: textColor, align: 'center', bold: true }
              },
              { text: uraianLengkap, options: { fill: { color: rowBg }, color: textColor, fontSize: 10 } },
              { text: keteranganText, options: { fill: { color: rowBg }, color: textColor, fontSize: 9 } }
            ];
          })
        : [
            [
              { text: '1', options: { fill: { color: ROW_LIGHT_GREEN }, color: TEXT_DARK, align: 'center' } },
              { text: '-', options: { fill: { color: ROW_LIGHT_GREEN }, color: TEXT_DARK, align: 'center' } },
              {
                text: 'Nihil / Belum ada catatan peristiwa menonjol pada triwulan berjalan.',
                options: { fill: { color: ROW_LIGHT_GREEN }, color: TEXT_DARK, italic: true }
              },
              { text: 'Kabupaten Tabanan', options: { fill: { color: ROW_LIGHT_GREEN }, color: TEXT_DARK } }
            ]
          ];

    slide.addTable([tableHeader, ...tableRows] as any, {
      x: 0.5,
      y: 1.75,
      w: 12.33,
      colW: [0.6, 1.8, 7.33, 2.6],
      border: { pt: 1, color: '8DC21F' },
      fontSize: 10,
      autoPage: true
    });
  });

  // ===========================================================================
  // SLIDE PETA SEKTOR D.IN.2 s.d. D.IN.6 + SLIDE BERULANG PER KEGIATAN
  // ===========================================================================
  PETA_BIDANG_LIST.forEach((petaMeta) => {
    const bidangItems = kegiatanList.filter((k) => k.bidang === petaMeta.bidang);
    const slidePeta = createBaseSlide(petaMeta.judulPeta, petaMeta.kodePeta);

    if (mapImageData) {
      const mapX = 0.5;
      const mapY = 1.75;
      const mapW = 4.45;
      const mapH = 5.02;

      slidePeta.addShape(pptx.ShapeType.rect, {
        x: mapX - 0.05,
        y: mapY - 0.05,
        w: mapW + 0.1,
        h: mapH + 0.1,
        fill: { color: '182329' },
        line: { color: ACCENT_GREEN, width: 1.5 }
      });

      slidePeta.addImage({
        data: mapImageData,
        x: mapX,
        y: mapY,
        w: mapW,
        h: mapH
      });

      Object.entries(KECAMATAN_MAP_HOTSPOTS).forEach(([kecName, spot]) => {
        const count = bidangItems.filter((k) => k.kecamatan === kecName).length;
        const dotSize = 0.24;
        const dotX = mapX + (spot.x / 100) * mapW - dotSize / 2;
        const dotY = mapY + (spot.y / 100) * mapH - dotSize / 2;

        slidePeta.addShape(pptx.ShapeType.ellipse, {
          x: dotX,
          y: dotY,
          w: dotSize,
          h: dotSize,
          fill: { color: count > 0 ? ACCENT_GREEN : '1E293B' },
          line: { color: 'FFFFFF', width: 1 }
        });

        slidePeta.addText(String(count), {
          x: dotX,
          y: dotY,
          w: dotSize,
          h: dotSize,
          fontFace: 'Arial',
          fontSize: 7.5,
          bold: true,
          color: count > 0 ? '1B292F' : 'FFFFFF',
          align: 'center',
          valign: 'middle'
        });
      });
    }

    const sebaranHeader = [
      { text: 'KECAMATAN', options: { bold: true, fill: { color: ACCENT_GREEN }, color: '1B292F' } },
      { text: 'JML', options: { bold: true, fill: { color: ACCENT_GREEN }, color: '1B292F', align: 'center' } },
      { text: 'SEKTOR / STATUS', options: { bold: true, fill: { color: ACCENT_GREEN }, color: '1B292F' } }
    ];

    const sebaranRows = KECAMATAN_TABANAN.map((kec, idx) => {
      const listKec = bidangItems.filter((k) => k.kecamatan === kec);
      const statusText =
        listKec.length > 0 ? `${listKec[0].keterangan_sektor} (${listKec[0].tempat})` : 'Kondusif';

      return [
        { text: `${idx + 1}. ${kec}`, options: { fill: { color: idx % 2 === 0 ? ROW_LIGHT_GREEN : 'FFFFFF' }, color: TEXT_DARK, bold: true } },
        { text: `${listKec.length}`, options: { fill: { color: idx % 2 === 0 ? ROW_LIGHT_GREEN : 'FFFFFF' }, color: TEXT_DARK, align: 'center', bold: true } },
        { text: statusText, options: { fill: { color: idx % 2 === 0 ? ROW_LIGHT_GREEN : 'FFFFFF' }, color: TEXT_DARK } }
      ];
    });

    slidePeta.addTable([sebaranHeader, ...sebaranRows] as any, {
      x: mapImageData ? 5.25 : 0.5,
      y: 1.75,
      w: mapImageData ? 7.58 : 12.33,
      colW: mapImageData ? [2.1, 0.8, 4.68] : [4.0, 2.5, 5.83],
      border: { pt: 1, color: '8DC21F' },
      fontSize: 9
    });
  });

  // Slide Peta Berulang untuk masing-masing kegiatan (1 Slide = 1 Kegiatan + Peta Fokus)
  kegiatanList.forEach((kegiatan, idx) => {
    const sCfg = SEKTOREN_CONFIG[kegiatan.keterangan_sektor];
    const mapMeta = getMapSlideMeta(kegiatan.bidang);
    const spot = KECAMATAN_MAP_HOTSPOTS[kegiatan.kecamatan] || KECAMATAN_MAP_HOTSPOTS['Tabanan'];
    const slideItem = createBaseSlide(
      `${mapMeta.judulPeta} — KEC. ${kegiatan.kecamatan.toUpperCase()} (${idx + 1}/${kegiatanList.length})`,
      `${mapMeta.kodePeta} (${idx + 1})`
    );

    if (mapImageData) {
      const mapX = 0.5;
      const mapY = 1.75;
      const mapW = 4.45;
      const mapH = 5.02;

      slideItem.addShape(pptx.ShapeType.rect, {
        x: mapX - 0.05,
        y: mapY - 0.05,
        w: mapW + 0.1,
        h: mapH + 0.1,
        fill: { color: '182329' },
        line: { color: ACCENT_GREEN, width: 1.5 }
      });

      slideItem.addImage({
        data: mapImageData,
        x: mapX,
        y: mapY,
        w: mapW,
        h: mapH
      });

      const dotSize = 0.28;
      const dotX = mapX + (spot.x / 100) * mapW - dotSize / 2;
      const dotY = mapY + (spot.y / 100) * mapH - dotSize / 2;

      // Garis penunjuk dari titik kecamatan ke kartu kanan
      const lineStartX = dotX + dotSize / 2;
      const lineStartY = dotY + dotSize / 2;
      const lineEndX = 5.25;
      const lineEndY = 2.65;
      slideItem.addShape(pptx.ShapeType.line, {
        x: Math.min(lineStartX, lineEndX),
        y: Math.min(lineStartY, lineEndY),
        w: Math.abs(lineEndX - lineStartX),
        h: Math.abs(lineEndY - lineStartY),
        line: { color: ACCENT_GREEN, width: 2 },
        flipV: lineStartY > lineEndY
      });

      slideItem.addShape(pptx.ShapeType.ellipse, {
        x: dotX,
        y: dotY,
        w: dotSize,
        h: dotSize,
        fill: { color: ACCENT_GREEN },
        line: { color: 'FFFFFF', width: 1.5 }
      });
    }

    // Kartu kanan detail 1 kegiatan
    const cardX = 5.25;
    const cardY = 1.75;
    const cardW = 7.58;
    const cardH = 5.02;

    slideItem.addShape(pptx.ShapeType.rect, {
      x: cardX,
      y: cardY,
      w: cardW,
      h: cardH,
      fill: { color: '202D34' },
      line: { color: ACCENT_GREEN, width: 2 }
    });

    const symData = sCfg ? symbolImageMap.get(sCfg.fileName) : null;
    if (symData) {
      slideItem.addShape(pptx.ShapeType.rect, {
        x: cardX + 0.2,
        y: cardY + 0.2,
        w: 1.55,
        h: 1.1,
        fill: { color: '182329' },
        line: { color: ACCENT_GREEN, width: 1 }
      });
      slideItem.addImage({
        data: symData,
        x: cardX + 0.25,
        y: cardY + 0.25,
        w: 1.45,
        h: 1.0
      });
    }

    const metaX = symData ? cardX + 1.9 : cardX + 0.25;
    const metaW = symData ? cardW - 2.1 : cardW - 0.5;

    slideItem.addText(`${kegiatan.keterangan_sektor.toUpperCase()} (${sCfg?.kodeHuruf || 'INT'})`, {
      x: metaX,
      y: cardY + 0.2,
      w: metaW,
      h: 0.32,
      fontFace: 'Arial',
      fontSize: 12,
      color: ACCENT_GREEN,
      bold: true
    });

    slideItem.addText(
      `Bidang: ${kegiatan.bidang}\nWilayah: Kec. ${kegiatan.kecamatan} · ${kegiatan.tempat}\nWaktu: ${formatTanggalIndonesia(kegiatan.tanggal)} · ${kegiatan.waktu}`,
      {
        x: metaX,
        y: cardY + 0.52,
        w: metaW,
        h: 0.8,
        fontFace: 'Arial',
        fontSize: 9.5,
        color: TEXT_WHITE
      }
    );

    const narasi = [
      kegiatan.uraian,
      ...(kegiatan.poin_tambahan || []).map((pt, pIdx) => `${pIdx + 1}. ${pt}`)
    ].join('\n');

    slideItem.addShape(pptx.ShapeType.rect, {
      x: cardX + 0.2,
      y: cardY + 1.45,
      w: cardW - 0.4,
      h: cardH - 1.65,
      fill: { color: ROW_LIGHT_GREEN },
      line: { color: ACCENT_GREEN, width: 1 }
    });

    slideItem.addText(narasi, {
      x: cardX + 0.32,
      y: cardY + 1.55,
      w: cardW - 0.64,
      h: cardH - 1.85,
      fontFace: 'Arial',
      fontSize: 10.5,
      color: TEXT_DARK,
      valign: 'top'
    });
  });

  // ===========================================================================
  // SLIDE D.IN.7: DATA PELAKSANAAN KEGIATAN PENKUM & LUHKUM (TERPISAH DARI D.IN.8)
  // ===========================================================================
  const din7Sections: { jenis: 'Penkum' | 'Luhkum'; boardTitle: string }[] = [
    { jenis: 'Penkum', boardTitle: 'PELAKSANAAN KEGIATAN PENERANGAN HUKUM' },
    { jenis: 'Luhkum', boardTitle: 'PELAKSANAAN KEGIATAN PENYULUHAN HUKUM' }
  ];

  din7Sections.forEach((sec) => {
    const slideDin7 = createBaseSlide(
      'DATA PELAKSANAAN KEGIATAN PENERANGAN HUKUM DAN PENYULUHAN HUKUM',
      'D.IN.7'
    );

    // Header Papan Internal (Logo + Judul Papan) sesuai form D.IN.7
    slideDin7.addShape(pptx.ShapeType.rect, {
      x: 0.5,
      y: 1.72,
      w: 12.33,
      h: 0.62,
      fill: { color: 'FFFFFF' },
      line: { color: '1B292F', width: 1.25 }
    });

    if (emblemImageData) {
      slideDin7.addImage({
        data: emblemImageData,
        x: 0.72,
        y: 1.78,
        w: 0.48,
        h: 0.48
      });
    }

    slideDin7.addText(sec.boardTitle, {
      x: 1.4,
      y: 1.76,
      w: 10.6,
      h: 0.54,
      fontFace: 'Arial',
      fontSize: 12.5,
      color: TEXT_DARK,
      bold: true,
      align: 'center',
      valign: 'middle'
    });

    // Tabel 4 Kolom Triwulan I - IV
    const headerRow = [1, 2, 3, 4].map((tw) => ({
      text: `TRIWULAN ${toRoman(tw)}`,
      options: {
        bold: true,
        fill: { color: ACCENT_GREEN },
        color: '1B292F',
        align: 'center',
        valign: 'middle'
      }
    }));

    const itemsJenis = penkumList.filter((p) => p.jenis === sec.jenis);
    const bodyRow = [1, 2, 3, 4].map((tw) => {
      const twItems = itemsJenis.filter((p) => p.triwulan === tw);
      const cellText =
        twItems.length === 0
          ? '- Nihil -'
          : twItems
              .map(
                (item, idx) =>
                  `${idx + 1}. Tema Kegiatan: ${(item.tema || []).join('; ')}\n` +
                  `   Waktu: ${formatTanggalIndonesia(item.tanggal)}\n` +
                  `   Tempat: ${item.tempat} (Kec. ${item.kecamatan})\n` +
                  `   Jumlah Peserta: ${formatAngka(item.jumlah_peserta)} Orang`
              )
              .join('\n\n');

      return {
        text: cellText,
        options: {
          fill: { color: 'FFFFFF' },
          color: twItems.length === 0 ? '64748B' : TEXT_DARK,
          fontSize: 9.5,
          valign: 'top',
          italic: twItems.length === 0
        }
      };
    });

    slideDin7.addTable([headerRow, bodyRow] as any, {
      x: 0.5,
      y: 2.34,
      w: 12.33,
      colW: [3.0825, 3.0825, 3.0825, 3.0825],
      rowH: [0.38, 4.18],
      border: { pt: 1, color: '1B292F' },
      fontSize: 9.5
    });
  });

  // ===========================================================================
  // SLIDE D.IN.8: DATA FOTO DOKUMENTASI KEGIATAN PENKUM & LUHKUM (TERPISAH)
  // ===========================================================================
  const allFotoUrls = Array.from(
    new Set(penkumList.flatMap((p) => (p.foto_urls || []).map((f) => f.url)).filter(Boolean))
  );
  const fotoEntries = await Promise.all(
    allFotoUrls.map(async (url) => [url, await fetchImageWithCandidates(url)] as const)
  );
  const fotoImageMap = new Map<string, string | null>(fotoEntries);

  const din8Sections: { jenis: 'Penkum' | 'Luhkum'; boardTitle: string }[] = [
    { jenis: 'Penkum', boardTitle: 'FOTO DOKUMENTASI KEGIATAN PENERANGAN HUKUM' },
    { jenis: 'Luhkum', boardTitle: 'FOTO DOKUMENTASI KEGIATAN PENYULUHAN HUKUM' }
  ];

  din8Sections.forEach((sec) => {
    const slideDin8 = createBaseSlide(
      'DATA FOTO DOKUMENTASI KEGIATAN PENERANGAN HUKUM DAN PENYULUHAN HUKUM',
      'D.IN.8'
    );

    // Banner Hijau D.IN.8 sesuai template resmi
    slideDin8.addShape(pptx.ShapeType.rect, {
      x: 0.5,
      y: 1.72,
      w: 12.33,
      h: 0.62,
      fill: { color: '76A832' },
      line: { color: '1B292F', width: 1.25 }
    });

    if (emblemImageData) {
      slideDin8.addImage({
        data: emblemImageData,
        x: 0.72,
        y: 1.78,
        w: 0.48,
        h: 0.48
      });
    }

    slideDin8.addText(sec.boardTitle, {
      x: 1.4,
      y: 1.76,
      w: 10.6,
      h: 0.54,
      fontFace: 'Arial',
      fontSize: 12.5,
      color: '1B292F',
      bold: true,
      align: 'center',
      valign: 'middle'
    });

    const colW = 12.33 / 4;
    const colStartY = 2.34;
    const subHeaderH = 0.36;
    const bodyH = 4.2;
    const itemsJenis = penkumList.filter((p) => p.jenis === sec.jenis);

    [1, 2, 3, 4].forEach((tw, colIdx) => {
      const colX = 0.5 + colIdx * colW;
      const twItems = itemsJenis.filter((p) => p.triwulan === tw);

      // Subheader Hijau Muda TRIWULAN I - IV
      slideDin8.addShape(pptx.ShapeType.rect, {
        x: colX,
        y: colStartY,
        w: colW,
        h: subHeaderH,
        fill: { color: '9AC757' },
        line: { color: '1B292F', width: 1 }
      });
      slideDin8.addText(`TRIWULAN ${toRoman(tw)}`, {
        x: colX,
        y: colStartY,
        w: colW,
        h: subHeaderH,
        fontFace: 'Arial',
        fontSize: 10,
        color: '1B292F',
        bold: true,
        align: 'center',
        valign: 'middle'
      });

      // Kotak Isi Kolom Putih
      slideDin8.addShape(pptx.ShapeType.rect, {
        x: colX,
        y: colStartY + subHeaderH,
        w: colW,
        h: bodyH,
        fill: { color: 'FFFFFF' },
        line: { color: '1B292F', width: 1 }
      });

      if (twItems.length === 0) {
        slideDin8.addText('- Belum ada dokumentasi -', {
          x: colX + 0.1,
          y: colStartY + subHeaderH + 0.25,
          w: colW - 0.2,
          h: 0.4,
          fontFace: 'Arial',
          fontSize: 9,
          color: '64748B',
          italic: true,
          align: 'center'
        });
        return;
      }

      const maxCards = Math.min(twItems.length, 2);
      const cardGap = 0.12;
      const cardPad = 0.12;
      const cardW = colW - cardPad * 2;
      const cardH = (bodyH - cardPad * 2 - (maxCards - 1) * cardGap) / maxCards;

      twItems.slice(0, maxCards).forEach((item, idx) => {
        const cardX = colX + cardPad;
        const cardY = colStartY + subHeaderH + cardPad + idx * (cardH + cardGap);
        const fotos = item.foto_urls || [];
        const firstFoto = fotos[0];
        const imgData = firstFoto ? fotoImageMap.get(firstFoto.url) : null;
        const ketText =
          fotos
            .map((f) => f.keterangan)
            .filter(Boolean)
            .join(' · ') ||
          `${(item.tema || []).join('; ')} (${item.tempat})`;

        // Frame luar kartu kegiatan
        slideDin8.addShape(pptx.ShapeType.rect, {
          x: cardX,
          y: cardY,
          w: cardW,
          h: cardH,
          fill: { color: 'FFFFFF' },
          line: { color: '76A832', width: 1 }
        });

        // Header "Kegiatan I"
        const headH = 0.28;
        slideDin8.addShape(pptx.ShapeType.rect, {
          x: cardX,
          y: cardY,
          w: cardW,
          h: headH,
          fill: { color: ROW_LIGHT_GREEN },
          line: { color: '76A832', width: 0.75 }
        });
        slideDin8.addText(`Kegiatan ${toRoman(idx + 1)}`, {
          x: cardX,
          y: cardY,
          w: cardW,
          h: headH,
          fontFace: 'Arial',
          fontSize: 9,
          color: '1B292F',
          bold: true,
          align: 'center',
          valign: 'middle'
        });

        // Kotak Bawah "Keterangan"
        const ketH = 0.56;
        const imgAreaY = cardY + headH + 0.05;
        const imgAreaH = Math.max(0.5, cardH - headH - ketH - 0.1);

        if (imgData) {
          slideDin8.addImage({
            data: imgData,
            x: cardX + 0.08,
            y: imgAreaY,
            w: cardW - 0.16,
            h: imgAreaH
          });
        } else {
          slideDin8.addShape(pptx.ShapeType.rect, {
            x: cardX + 0.08,
            y: imgAreaY,
            w: cardW - 0.16,
            h: imgAreaH,
            fill: { color: 'F1F5F9' },
            line: { color: 'CBD5E1', width: 0.75 }
          });
          slideDin8.addText(
            firstFoto ? 'Foto/Video Dokumentasi Terlampir' : 'Belum ada foto kegiatan',
            {
              x: cardX + 0.12,
              y: imgAreaY,
              w: cardW - 0.24,
              h: imgAreaH,
              fontFace: 'Arial',
              fontSize: 8,
              color: '475569',
              align: 'center',
              valign: 'middle'
            }
          );
        }

        // Keterangan bar
        const ketY = cardY + cardH - ketH;
        slideDin8.addShape(pptx.ShapeType.rect, {
          x: cardX,
          y: ketY,
          w: cardW,
          h: ketH,
          fill: { color: 'FFFFFF' },
          line: { color: '76A832', width: 0.75 }
        });
        slideDin8.addText(`Keterangan: ${ketText}`, {
          x: cardX + 0.06,
          y: ketY + 0.02,
          w: cardW - 0.12,
          h: ketH - 0.04,
          fontFace: 'Arial',
          fontSize: 7.5,
          color: TEXT_DARK,
          align: 'center',
          valign: 'middle'
        });
      });
    });
  });

  // ===========================================================================
  // SLIDE 9: GRAFIK PENKUM / LUHKUM (D.IN.9)
  // ===========================================================================
  const slideGrafikPenkum = createBaseSlide('GRAFIK PENERANGAN DAN PENYULUHAN HUKUM PER TRIWULAN', 'D.IN.9');

  const twAgg = [1, 2, 3, 4].map((tw) => {
    const items = penkumList.filter((p) => p.triwulan === tw);
    return {
      tw: `Triwulan ${tw}`,
      target: 1,
      penkum: items.filter((p) => p.jenis === 'Penkum').length,
      luhkum: items.filter((p) => p.jenis === 'Luhkum').length
    };
  });

  const chartDataPenkum = [
    { name: 'Target', labels: twAgg.map((t) => t.tw), values: twAgg.map((t) => t.target) },
    { name: 'Realisasi Penkum', labels: twAgg.map((t) => t.tw), values: twAgg.map((t) => t.penkum) },
    { name: 'Realisasi Luhkum', labels: twAgg.map((t) => t.tw), values: twAgg.map((t) => t.luhkum) }
  ];

  slideGrafikPenkum.addChart(pptx.ChartType.bar, chartDataPenkum, {
    x: 0.8,
    y: 1.85,
    w: 11.73,
    h: 5.0,
    barDir: 'col',
    chartColors: ['38BDF8', '8DC21F', 'F59E0B'],
    showLegend: true,
    legendPos: 't',
    showValue: true,
    plotArea: { fill: { color: '202D34' } }
  });

  // ===========================================================================
  // SLIDE 10: GRAFIK & TABEL SUMMARY PERKARA 5 TAHUN (D.IN.11)
  // ===========================================================================
  const slideGrafikPerkara = createBaseSlide('GRAFIK & SUMMARY PENANGANAN PERKARA (5 TAHUN)', 'D.IN.11');

  const tahunLabels = perkaraList.map((p) => String(p.tahun));
  const chartDataPerkara = [
    { name: 'Korupsi (Tut)', labels: tahunLabels, values: perkaraList.map((p) => p.korupsi.tut) },
    { name: 'Narkotika (Tut)', labels: tahunLabels, values: perkaraList.map((p) => p.narkotika.tut) },
    { name: 'Terorisme (Tut)', labels: tahunLabels, values: perkaraList.map((p) => p.terorisme.tut) },
    { name: 'Perhatian Masyarakat (Tut)', labels: tahunLabels, values: perkaraList.map((p) => p.perhatianMasyarakat.tut) }
  ];

  slideGrafikPerkara.addChart(pptx.ChartType.bar, chartDataPerkara, {
    x: 0.5,
    y: 1.75,
    w: 12.33,
    h: 2.95,
    barDir: 'col',
    chartColors: ['EF4444', '10B981', 'A855F7', '38BDF8'],
    showLegend: true,
    legendPos: 't',
    showValue: true,
    plotArea: { fill: { color: '202D34' } }
  });

  // Tabel ringkasan angka di bawah grafik perkara
  const perkaraHeader = [
    { text: 'TAHUN', options: { bold: true, fill: { color: ACCENT_GREEN }, color: '1B292F', align: 'center' } },
    { text: 'TIPIKOR (Lid/DikJ/DikP/Tut)', options: { bold: true, fill: { color: ACCENT_GREEN }, color: '1B292F', align: 'center' } },
    { text: 'NARKOTIKA (SPDP/T1/T2/Tut)', options: { bold: true, fill: { color: ACCENT_GREEN }, color: '1B292F', align: 'center' } },
    { text: 'TERORISME (SPDP/T1/T2/Tut)', options: { bold: true, fill: { color: ACCENT_GREEN }, color: '1B292F', align: 'center' } },
    { text: 'PERHATIAN MASYARAKAT', options: { bold: true, fill: { color: ACCENT_GREEN }, color: '1B292F', align: 'center' } }
  ];

  const perkaraRows = perkaraList.map((r, idx) => {
    const bg = idx % 2 === 0 ? ROW_LIGHT_GREEN : 'FFFFFF';
    return [
      { text: String(r.tahun), options: { fill: { color: bg }, color: TEXT_DARK, align: 'center', bold: true } },
      {
        text: `${r.korupsi.lid} / ${r.korupsi.dikKejaksaan} / ${r.korupsi.dikKepolisian} / ${r.korupsi.tut}`,
        options: { fill: { color: bg }, color: TEXT_DARK, align: 'center' }
      },
      {
        text: `${r.narkotika.spdp} / ${r.narkotika.tahap1} / ${r.narkotika.tahap2} / ${r.narkotika.tut}`,
        options: { fill: { color: bg }, color: TEXT_DARK, align: 'center' }
      },
      {
        text: `${r.terorisme.spdp} / ${r.terorisme.tahap1} / ${r.terorisme.tahap2} / ${r.terorisme.tut}`,
        options: { fill: { color: bg }, color: TEXT_DARK, align: 'center' }
      },
      {
        text: `${r.perhatianMasyarakat.spdp} / ${r.perhatianMasyarakat.tahap1} / ${r.perhatianMasyarakat.tahap2} / ${r.perhatianMasyarakat.tut}`,
        options: { fill: { color: bg }, color: TEXT_DARK, align: 'center' }
      }
    ];
  });

  slideGrafikPerkara.addTable([perkaraHeader, ...perkaraRows] as any, {
    x: 0.5,
    y: 4.85,
    w: 12.33,
    colW: [1.3, 2.75, 2.75, 2.75, 2.78],
    border: { pt: 1, color: '8DC21F' },
    fontSize: 9.5
  });

  // Simpan dan unduh file pptx
  const fileName = `Papan_Peta_Intelijen_Kejari_Tabanan_${tahun}_DIN1_s_d_DIN11.pptx`;
  await pptx.writeFile({ fileName });
  return fileName;
}
