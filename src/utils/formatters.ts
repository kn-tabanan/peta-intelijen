/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Helper pemformatan Bahasa Indonesia & Generator Kalimat Narasi Intelijen
 */

const NAMA_HARI = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu'
];

const NAMA_BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember'
];

/**
 * Format tanggal lengkap ke Bahasa Indonesia: "Selasa, 23 Desember 2025"
 */
export function formatTanggalIndonesia(dateStr: string): string {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const hari = NAMA_HARI[d.getDay()];
    const tanggal = d.getDate();
    const bulan = NAMA_BULAN[d.getMonth()];
    const tahun = d.getFullYear();
    return `${hari}, ${tanggal} ${bulan} ${tahun}`;
  } catch {
    return dateStr;
  }
}

/**
 * Mengambil nama hari saja: "Senin", "Selasa", dll.
 */
export function getNamaHariIndonesia(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    return NAMA_HARI[d.getDay()];
  } catch {
    return '';
  }
}

/**
 * Menghitung triwulan (1 s.d. 4) dari tanggal
 */
export function getTriwulan(dateStr: string): 1 | 2 | 3 | 4 {
  try {
    const d = new Date(dateStr);
    const month = d.getMonth() + 1; // 1-12
    if (month <= 3) return 1;
    if (month <= 6) return 2;
    if (month <= 9) return 3;
    return 4;
  } catch {
    return 1;
  }
}

/**
 * Otomatisasi draf kalimat narasi intelijen berstandar Kejaksaan RI:
 * "Bahwa pada hari [Hari], tanggal [Tanggal Bulan Tahun], bertempat di [Tempat], telah ..."
 */
export function generateDraftUraian(params: {
  tanggal: string;
  waktu?: string;
  tempat: string;
  sektor: string;
  kecamatan?: string;
  subjek?: string;
}): string {
  const { tanggal, tempat, sektor, kecamatan, subjek } = params;
  const d = tanggal ? new Date(tanggal) : new Date();
  const hari = isNaN(d.getTime()) ? 'Senin' : NAMA_HARI[d.getDay()];
  const tgl = isNaN(d.getTime()) ? 1 : d.getDate();
  const bln = isNaN(d.getTime()) ? 'Januari' : NAMA_BULAN[d.getMonth()];
  const thn = isNaN(d.getTime()) ? 2025 : d.getFullYear();

  const formattedDate = `${tgl} ${bln} ${thn}`;
  const lok = tempat || (kecamatan ? `Kecamatan ${kecamatan}, Kabupaten Tabanan` : 'Kabupaten Tabanan');
  const aktivitas = subjek
    ? subjek
    : `telah dilaksanakan kegiatan pemantauan dan pengumpulan bahan keterangan terkait sektor ${sektor}`;

  return `Bahwa pada hari ${hari}, tanggal ${formattedDate}, bertempat di ${lok}, Tim Intelijen Kejaksaan Negeri Tabanan ${aktivitas}. Situasi dan kondisi berlangsung tertib, aman, dan kondusif.`;
}

/**
 * Format angka ribuan dengan pemisah titik
 */
export function formatAngka(num: number): string {
  if (num === undefined || num === null) return '0';
  return new Intl.NumberFormat('id-ID').format(num);
}

/**
 * Ekstrak File ID dari berbagai format URL Google Drive
 */
export function extractGoogleDriveFileId(rawUrl: string): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();

  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i,
    /drive\.google\.com\/(?:open|uc|thumbnail)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/i,
    /lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/i
  ];

  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match && match[1]) {
      return match[1];
    }
  }
  return null;
}

/**
 * Daftar kandidat URL gambar langsung untuk tag <img> (mendukung Google Drive share link)
 */
export function getImageUrlCandidates(rawUrl: string): string[] {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return [];

  const fileId = extractGoogleDriveFileId(trimmed);
  if (fileId) {
    return [
      `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`,
      `https://lh3.googleusercontent.com/d/${fileId}=w1600`,
      `https://drive.google.com/uc?export=view&id=${fileId}`
    ];
  }

  return [trimmed];
}

/**
 * Konversi otomatis URL share (misal Google Drive /view?usp=drive_link) ke URL gambar langsung
 */
export function normalizeImageUrl(rawUrl: string): string {
  const candidates = getImageUrlCandidates(rawUrl);
  return candidates[0] || rawUrl.trim();
}

/**
 * Konversi angka bulat positif ke angka Romawi (untuk label Kegiatan I, II, III pada D.IN.8)
 */
export function toRoman(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return 'I';
  const numerals: [number, string][] = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I']
  ];
  let n = Math.floor(num);
  let result = '';
  for (const [value, symbol] of numerals) {
    while (n >= value) {
      result += symbol;
      n -= value;
    }
  }
  return result;
}

