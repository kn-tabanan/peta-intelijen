/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Service Integrasi Summary Perkara Kejaksaan Negeri Tabanan (Slide D.IN.11)
 * - Rolling 5 tahun otomatis: (tahunBerjalan - 4) s.d. tahunBerjalan
 * - Tahun historis (< tahunBerjalan): dikunci permanen di Neon PostgreSQL (`perkara_summary_tahunan`)
 *   dengan baseline awal 2022–2025 yang tidak berubah.
 * - Tahun berjalan (tahunBerjalan): sinkronisasi summary ke CMS Publik Kejaksaan RI
 *   (Satker 22.08.00) & disimpan ke Neon agar tahan downtime dan siap saat pergantian tahun.
 */

import fs from 'fs';
import path from 'path';
import https from 'https';
import { neon } from '@neondatabase/serverless';
import { PerkaraStatTahun, KecamatanTabanan } from '../types';

export const CMS_SATKER_TABANAN = '22.08.00';

export function getRollingYearWindow() {
  const currentYear = new Date().getFullYear();
  return {
    currentYear,
    startYear: currentYear - 4,
    endYear: currentYear
  };
}

export function getCmsApiUrl(tahun: number = new Date().getFullYear()): string {
  return `https://cms-publik.kejaksaan.go.id/api/pidum/filtered?tahun=${tahun}&satker=${CMS_SATKER_TABANAN}`;
}

export const CMS_API_DEFAULT_URL = getCmsApiUrl();

// Baseline historis awal 2022–2025 (dipakai bila Neon belum terhubung)
export const HISTORICAL_PERKARA_BASELINE: PerkaraStatTahun[] = [
  {
    tahun: 2022,
    korupsi: { lid: 3, dikKejaksaan: 2, dikKepolisian: 1, tut: 2 },
    narkotika: { spdp: 38, tahap1: 35, tahap2: 33, tut: 33 },
    terorisme: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
    perhatianMasyarakat: { spdp: 11, tahap1: 10, tahap2: 9, tut: 9 },
    isLocked: true,
    sumber: 'historical'
  },
  {
    tahun: 2023,
    korupsi: { lid: 4, dikKejaksaan: 3, dikKepolisian: 2, tut: 3 },
    narkotika: { spdp: 42, tahap1: 39, tahap2: 36, tut: 36 },
    terorisme: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
    perhatianMasyarakat: { spdp: 14, tahap1: 12, tahap2: 11, tut: 11 },
    isLocked: true,
    sumber: 'historical'
  },
  {
    tahun: 2024,
    korupsi: { lid: 5, dikKejaksaan: 4, dikKepolisian: 1, tut: 4 },
    narkotika: { spdp: 48, tahap1: 44, tahap2: 41, tut: 41 },
    terorisme: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
    perhatianMasyarakat: { spdp: 18, tahap1: 16, tahap2: 15, tut: 15 },
    isLocked: true,
    sumber: 'historical'
  },
  {
    tahun: 2025,
    korupsi: { lid: 3, dikKejaksaan: 2, dikKepolisian: 2, tut: 2 },
    narkotika: { spdp: 39, tahap1: 37, tahap2: 35, tut: 35 },
    terorisme: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
    perhatianMasyarakat: { spdp: 12, tahap1: 11, tahap2: 10, tut: 10 },
    isLocked: true,
    sumber: 'historical'
  }
];

export const HISTORICAL_PERKARA_2022_2025 = HISTORICAL_PERKARA_BASELINE;

// Fallback summary tahun 2026 dari snapshot terakhir CMS Satker 22.08.00
const FALLBACK_SUMMARY_2026: PerkaraStatTahun = {
  tahun: 2026,
  korupsi: { lid: 2, dikKejaksaan: 1, dikKepolisian: 1, tut: 1 },
  narkotika: { spdp: 62, tahap1: 54, tahap2: 53, tut: 53 },
  terorisme: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
  perhatianMasyarakat: { spdp: 8, tahap1: 6, tahap2: 5, tut: 5 },
  isLocked: false,
  sumber: 'cached_cms',
  totalCases: 253
};

const FALLBACK_KECAMATAN_2026: Record<KecamatanTabanan, number> = {
  'Selemadeg Barat': 2,
  'Selemadeg': 4,
  'Selemadeg Timur': 3,
  'Kerambitan': 23,
  'Tabanan': 62,
  'Kediri': 91,
  'Marga': 10,
  'Penebel': 17,
  'Baturiti': 26,
  'Pupuan': 15
};

function createEmptyStatForYear(tahun: number): PerkaraStatTahun {
  if (tahun === 2026) return { ...FALLBACK_SUMMARY_2026 };
  return {
    tahun,
    korupsi: { lid: 0, dikKejaksaan: 0, dikKepolisian: 0, tut: 0 },
    narkotika: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
    terorisme: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
    perhatianMasyarakat: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
    isLocked: false,
    sumber: 'empty',
    totalCases: 0
  };
}

export interface CmsPerkaraSummary {
  status: 'success' | 'fallback';
  source: 'live_cms' | 'cached_cms' | 'historical' | 'neon_db';
  isDown: boolean;
  dbConnected: boolean;
  dbWriteEnabled: boolean;
  message: string;
  satker: string;
  satkerName: string;
  tahun: number;
  currentYear: number;
  rollingWindow: { startYear: number; endYear: number };
  totalCasesCurrentYear: number;
  totalCases2026: number;
  lastSync: string;
  latencyMs?: number;
  perkaraStatTahun: PerkaraStatTahun[];
  sebaranKecamatan: Record<KecamatanTabanan, number>;
}

let memoryCache: {
  data: CmsPerkaraSummary;
  timestamp: number;
} | null = null;

let neonSchemaReady = false;
const CACHE_TTL_MS = 30 * 60 * 1000;

function getNeonConnectionString(): string {
  const url =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.NEON_DATABASE_URL ||
    '';
  if (!url || (!url.startsWith('postgres://') && !url.startsWith('postgresql://'))) {
    return '';
  }
  return url;
}

function getNeonClient() {
  const conn = getNeonConnectionString();
  if (!conn) return null;
  return neon(conn);
}

async function ensureNeonSchema(sql: ReturnType<typeof neon<false, false>>): Promise<void> {
  if (neonSchemaReady) return;

  await sql`
    CREATE TABLE IF NOT EXISTS public.perkara_summary_tahunan (
      tahun INTEGER PRIMARY KEY CHECK (tahun BETWEEN 2015 AND 2100),
      korupsi_lid INTEGER NOT NULL DEFAULT 0 CHECK (korupsi_lid >= 0),
      korupsi_dik_kejaksaan INTEGER NOT NULL DEFAULT 0 CHECK (korupsi_dik_kejaksaan >= 0),
      korupsi_dik_kepolisian INTEGER NOT NULL DEFAULT 0 CHECK (korupsi_dik_kepolisian >= 0),
      korupsi_tut INTEGER NOT NULL DEFAULT 0 CHECK (korupsi_tut >= 0),
      narkotika_spdp INTEGER NOT NULL DEFAULT 0 CHECK (narkotika_spdp >= 0),
      narkotika_tahap1 INTEGER NOT NULL DEFAULT 0 CHECK (narkotika_tahap1 >= 0),
      narkotika_tahap2 INTEGER NOT NULL DEFAULT 0 CHECK (narkotika_tahap2 >= 0),
      narkotika_tut INTEGER NOT NULL DEFAULT 0 CHECK (narkotika_tut >= 0),
      terorisme_spdp INTEGER NOT NULL DEFAULT 0 CHECK (terorisme_spdp >= 0),
      terorisme_tahap1 INTEGER NOT NULL DEFAULT 0 CHECK (terorisme_tahap1 >= 0),
      terorisme_tahap2 INTEGER NOT NULL DEFAULT 0 CHECK (terorisme_tahap2 >= 0),
      terorisme_tut INTEGER NOT NULL DEFAULT 0 CHECK (terorisme_tut >= 0),
      perhatian_spdp INTEGER NOT NULL DEFAULT 0 CHECK (perhatian_spdp >= 0),
      perhatian_tahap1 INTEGER NOT NULL DEFAULT 0 CHECK (perhatian_tahap1 >= 0),
      perhatian_tahap2 INTEGER NOT NULL DEFAULT 0 CHECK (perhatian_tahap2 >= 0),
      perhatian_tut INTEGER NOT NULL DEFAULT 0 CHECK (perhatian_tut >= 0),
      total_cases INTEGER NOT NULL DEFAULT 0 CHECK (total_cases >= 0),
      sebaran_kecamatan JSONB NOT NULL DEFAULT '{}'::jsonb,
      sumber TEXT NOT NULL DEFAULT 'historical',
      is_locked BOOLEAN NOT NULL DEFAULT false,
      last_synced_at TIMESTAMPTZ,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    INSERT INTO public.perkara_summary_tahunan (
      tahun,
      korupsi_lid, korupsi_dik_kejaksaan, korupsi_dik_kepolisian, korupsi_tut,
      narkotika_spdp, narkotika_tahap1, narkotika_tahap2, narkotika_tut,
      terorisme_spdp, terorisme_tahap1, terorisme_tahap2, terorisme_tut,
      perhatian_spdp, perhatian_tahap1, perhatian_tahap2, perhatian_tut,
      total_cases, sebaran_kecamatan, sumber, is_locked, last_synced_at
    ) VALUES
      (2022, 3, 2, 1, 2, 38, 35, 33, 33, 0, 0, 0, 0, 11, 10, 9, 9, 0, '{}'::jsonb, 'historical', true, '2023-01-05T00:00:00Z'),
      (2023, 4, 3, 2, 3, 42, 39, 36, 36, 0, 0, 0, 0, 14, 12, 11, 11, 0, '{}'::jsonb, 'historical', true, '2024-01-05T00:00:00Z'),
      (2024, 5, 4, 1, 4, 48, 44, 41, 41, 0, 0, 0, 0, 18, 16, 15, 15, 0, '{}'::jsonb, 'historical', true, '2025-01-05T00:00:00Z'),
      (2025, 3, 2, 2, 2, 39, 37, 35, 35, 0, 0, 0, 0, 12, 11, 10, 10, 0, '{}'::jsonb, 'historical', true, '2026-01-05T00:00:00Z'),
      (
        2026,
        2, 1, 1, 1,
        62, 54, 53, 53,
        0, 0, 0, 0,
        8, 6, 5, 5,
        253,
        ${JSON.stringify(FALLBACK_KECAMATAN_2026)}::jsonb,
        'cached_cms',
        false,
        NOW()
      )
    ON CONFLICT (tahun) DO NOTHING
  `;

  neonSchemaReady = true;
}

function mapDbRowToStat(row: any): PerkaraStatTahun {
  return {
    tahun: Number(row.tahun),
    korupsi: {
      lid: Number(row.korupsi_lid ?? 0),
      dikKejaksaan: Number(row.korupsi_dik_kejaksaan ?? 0),
      dikKepolisian: Number(row.korupsi_dik_kepolisian ?? 0),
      tut: Number(row.korupsi_tut ?? 0)
    },
    narkotika: {
      spdp: Number(row.narkotika_spdp ?? 0),
      tahap1: Number(row.narkotika_tahap1 ?? 0),
      tahap2: Number(row.narkotika_tahap2 ?? 0),
      tut: Number(row.narkotika_tut ?? 0)
    },
    terorisme: {
      spdp: Number(row.terorisme_spdp ?? 0),
      tahap1: Number(row.terorisme_tahap1 ?? 0),
      tahap2: Number(row.terorisme_tahap2 ?? 0),
      tut: Number(row.terorisme_tut ?? 0)
    },
    perhatianMasyarakat: {
      spdp: Number(row.perhatian_spdp ?? 0),
      tahap1: Number(row.perhatian_tahap1 ?? 0),
      tahap2: Number(row.perhatian_tahap2 ?? 0),
      tut: Number(row.perhatian_tut ?? 0)
    },
    isLocked: Boolean(row.is_locked),
    sumber: row.sumber || 'neon_db',
    totalCases: Number(row.total_cases ?? 0),
    lastSyncedAt: row.last_synced_at ? new Date(row.last_synced_at).toISOString() : undefined
  };
}

export async function readNeonSummaries(
  startYear: number,
  endYear: number
): Promise<{
  connected: boolean;
  writeEnabled: boolean;
  rowsByYear: Map<number, { stat: PerkaraStatTahun; sebaranKecamatan?: Record<KecamatanTabanan, number> }>;
}> {
  const sql = getNeonClient();
  const rowsByYear = new Map<number, { stat: PerkaraStatTahun; sebaranKecamatan?: Record<KecamatanTabanan, number> }>();

  if (!sql) {
    return { connected: false, writeEnabled: false, rowsByYear };
  }

  try {
    await ensureNeonSchema(sql);
    const data = await sql`
      SELECT *
      FROM public.perkara_summary_tahunan
      WHERE tahun >= ${startYear} AND tahun <= ${endYear}
      ORDER BY tahun ASC
    `;

    for (const row of data as any[]) {
      const stat = mapDbRowToStat(row);
      const rawSebaran =
        row.sebaran_kecamatan && typeof row.sebaran_kecamatan === 'object'
          ? row.sebaran_kecamatan
          : undefined;
      rowsByYear.set(stat.tahun, { stat, sebaranKecamatan: rawSebaran });
    }

    return { connected: true, writeEnabled: true, rowsByYear };
  } catch (err: any) {
    console.warn('[Neon Perkara] Error koneksi Neon PostgreSQL:', err?.message);
    return { connected: false, writeEnabled: false, rowsByYear };
  }
}

export async function upsertNeonSummary(
  stat: PerkaraStatTahun,
  options: {
    sumber?: string;
    isLocked?: boolean;
    totalCases?: number;
    sebaranKecamatan?: Record<KecamatanTabanan, number>;
  } = {}
): Promise<{ saved: boolean; error?: string }> {
  const sql = getNeonClient();
  if (!sql) {
    return { saved: false, error: 'DATABASE_URL Neon belum dikonfigurasi di Environment Variables server.' };
  }

  try {
    await ensureNeonSchema(sql);
    const kLid = Math.max(0, Math.round(stat.korupsi.lid));
    const kDikK = Math.max(0, Math.round(stat.korupsi.dikKejaksaan));
    const kDikP = Math.max(0, Math.round(stat.korupsi.dikKepolisian));
    const kTut = Math.max(0, Math.round(stat.korupsi.tut));
    const nSpdp = Math.max(0, Math.round(stat.narkotika.spdp));
    const nT1 = Math.max(0, Math.round(stat.narkotika.tahap1));
    const nT2 = Math.max(0, Math.round(stat.narkotika.tahap2));
    const nTut = Math.max(0, Math.round(stat.narkotika.tut));
    const tSpdp = Math.max(0, Math.round(stat.terorisme.spdp));
    const tT1 = Math.max(0, Math.round(stat.terorisme.tahap1));
    const tT2 = Math.max(0, Math.round(stat.terorisme.tahap2));
    const tTut = Math.max(0, Math.round(stat.terorisme.tut));
    const pSpdp = Math.max(0, Math.round(stat.perhatianMasyarakat.spdp));
    const pT1 = Math.max(0, Math.round(stat.perhatianMasyarakat.tahap1));
    const pT2 = Math.max(0, Math.round(stat.perhatianMasyarakat.tahap2));
    const pTut = Math.max(0, Math.round(stat.perhatianMasyarakat.tut));
    const totalCases = Math.max(0, Math.round(options.totalCases ?? stat.totalCases ?? 0));
    const sumber = options.sumber ?? stat.sumber ?? 'manual_neon';
    const isLocked = options.isLocked ?? stat.isLocked ?? false;
    const sebaranJson = options.sebaranKecamatan ? JSON.stringify(options.sebaranKecamatan) : null;

    if (sebaranJson !== null) {
      await sql`
        INSERT INTO public.perkara_summary_tahunan (
          tahun,
          korupsi_lid, korupsi_dik_kejaksaan, korupsi_dik_kepolisian, korupsi_tut,
          narkotika_spdp, narkotika_tahap1, narkotika_tahap2, narkotika_tut,
          terorisme_spdp, terorisme_tahap1, terorisme_tahap2, terorisme_tut,
          perhatian_spdp, perhatian_tahap1, perhatian_tahap2, perhatian_tut,
          total_cases, sebaran_kecamatan, sumber, is_locked, last_synced_at, updated_at
        ) VALUES (
          ${stat.tahun},
          ${kLid}, ${kDikK}, ${kDikP}, ${kTut},
          ${nSpdp}, ${nT1}, ${nT2}, ${nTut},
          ${tSpdp}, ${tT1}, ${tT2}, ${tTut},
          ${pSpdp}, ${pT1}, ${pT2}, ${pTut},
          ${totalCases}, ${sebaranJson}::jsonb, ${sumber}, ${isLocked}, NOW(), NOW()
        )
        ON CONFLICT (tahun) DO UPDATE SET
          korupsi_lid = EXCLUDED.korupsi_lid,
          korupsi_dik_kejaksaan = EXCLUDED.korupsi_dik_kejaksaan,
          korupsi_dik_kepolisian = EXCLUDED.korupsi_dik_kepolisian,
          korupsi_tut = EXCLUDED.korupsi_tut,
          narkotika_spdp = EXCLUDED.narkotika_spdp,
          narkotika_tahap1 = EXCLUDED.narkotika_tahap1,
          narkotika_tahap2 = EXCLUDED.narkotika_tahap2,
          narkotika_tut = EXCLUDED.narkotika_tut,
          terorisme_spdp = EXCLUDED.terorisme_spdp,
          terorisme_tahap1 = EXCLUDED.terorisme_tahap1,
          terorisme_tahap2 = EXCLUDED.terorisme_tahap2,
          terorisme_tut = EXCLUDED.terorisme_tut,
          perhatian_spdp = EXCLUDED.perhatian_spdp,
          perhatian_tahap1 = EXCLUDED.perhatian_tahap1,
          perhatian_tahap2 = EXCLUDED.perhatian_tahap2,
          perhatian_tut = EXCLUDED.perhatian_tut,
          total_cases = EXCLUDED.total_cases,
          sebaran_kecamatan = EXCLUDED.sebaran_kecamatan,
          sumber = EXCLUDED.sumber,
          is_locked = EXCLUDED.is_locked,
          last_synced_at = NOW(),
          updated_at = NOW()
      `;
    } else {
      await sql`
        INSERT INTO public.perkara_summary_tahunan (
          tahun,
          korupsi_lid, korupsi_dik_kejaksaan, korupsi_dik_kepolisian, korupsi_tut,
          narkotika_spdp, narkotika_tahap1, narkotika_tahap2, narkotika_tut,
          terorisme_spdp, terorisme_tahap1, terorisme_tahap2, terorisme_tut,
          perhatian_spdp, perhatian_tahap1, perhatian_tahap2, perhatian_tut,
          total_cases, sumber, is_locked, last_synced_at, updated_at
        ) VALUES (
          ${stat.tahun},
          ${kLid}, ${kDikK}, ${kDikP}, ${kTut},
          ${nSpdp}, ${nT1}, ${nT2}, ${nTut},
          ${tSpdp}, ${tT1}, ${tT2}, ${tTut},
          ${pSpdp}, ${pT1}, ${pT2}, ${pTut},
          ${totalCases}, ${sumber}, ${isLocked}, NOW(), NOW()
        )
        ON CONFLICT (tahun) DO UPDATE SET
          korupsi_lid = EXCLUDED.korupsi_lid,
          korupsi_dik_kejaksaan = EXCLUDED.korupsi_dik_kejaksaan,
          korupsi_dik_kepolisian = EXCLUDED.korupsi_dik_kepolisian,
          korupsi_tut = EXCLUDED.korupsi_tut,
          narkotika_spdp = EXCLUDED.narkotika_spdp,
          narkotika_tahap1 = EXCLUDED.narkotika_tahap1,
          narkotika_tahap2 = EXCLUDED.narkotika_tahap2,
          narkotika_tut = EXCLUDED.narkotika_tut,
          terorisme_spdp = EXCLUDED.terorisme_spdp,
          terorisme_tahap1 = EXCLUDED.terorisme_tahap1,
          terorisme_tahap2 = EXCLUDED.terorisme_tahap2,
          terorisme_tut = EXCLUDED.terorisme_tut,
          perhatian_spdp = EXCLUDED.perhatian_spdp,
          perhatian_tahap1 = EXCLUDED.perhatian_tahap1,
          perhatian_tahap2 = EXCLUDED.perhatian_tahap2,
          perhatian_tut = EXCLUDED.perhatian_tut,
          total_cases = EXCLUDED.total_cases,
          sumber = EXCLUDED.sumber,
          is_locked = EXCLUDED.is_locked,
          last_synced_at = NOW(),
          updated_at = NOW()
      `;
    }

    memoryCache = null;
    return { saved: true };
  } catch (err: any) {
    return { saved: false, error: err?.message || 'Gagal menyimpan ke Neon PostgreSQL' };
  }
}

function httpsGetJson(url: string, timeoutMs = 4500, allowIncompleteChain = false): Promise<{ statusCode: number; json: any }> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (err: any, result?: { statusCode: number; json: any }) => {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimer);
      if (err) reject(err);
      else resolve(result!);
    };

    const req = https.get(
      url,
      {
        rejectUnauthorized: !allowIncompleteChain,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept': 'application/json, text/plain, */*',
          'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7'
        }
      },
      (res) => {
        const statusCode = res.statusCode || 0;
        let rawBody = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          rawBody += chunk;
        });
        res.on('end', () => {
          if (statusCode < 200 || statusCode >= 300) {
            return finish(new Error(`HTTP ${statusCode}`));
          }
          try {
            const json = JSON.parse(rawBody);
            finish(null, { statusCode, json });
          } catch {
            finish(new Error('Respons server CMS bukan JSON yang valid'));
          }
        });
      }
    );

    const hardTimer = setTimeout(() => {
      req.destroy(new Error(`Timeout setelah ${timeoutMs}ms`));
    }, timeoutMs);

    req.on('error', (err: any) => {
      finish(err);
    });
  });
}

async function fetchCmsJsonResilient(url: string, timeoutMs = 4500): Promise<{ statusCode: number; json: any }> {
  try {
    return await httpsGetJson(url, timeoutMs, false);
  } catch (err: any) {
    const code = err?.code || '';
    const msg = String(err?.message || '').toLowerCase();
    if (
      code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ||
      code === 'SELF_SIGNED_CERT_IN_CHAIN' ||
      code === 'CERT_HAS_EXPIRED' ||
      msg.includes('unable to verify') ||
      msg.includes('certificate')
    ) {
      return await httpsGetJson(url, timeoutMs, true);
    }
    throw err;
  }
}

export async function checkCmsHealth() {
  const { currentYear } = getRollingYearWindow();
  const targetUrl = getCmsApiUrl(currentYear);
  const start = Date.now();
  try {
    const { statusCode, json } = await fetchCmsJsonResilient(targetUrl, 4500);
    const latencyMs = Date.now() - start;
    const totalCases = json?.data?.main?.data?.length ?? 0;
    return {
      online: true,
      statusCode,
      latencyMs,
      endpoint: targetUrl,
      satker: CMS_SATKER_TABANAN,
      tahun: currentYear,
      totalCases,
      message: `Server CMS Publik Kejaksaan RI online (${totalCases} perkara ${currentYear})`
    };
  } catch (err: any) {
    const latencyMs = Date.now() - start;
    return {
      online: false,
      statusCode: 0,
      latencyMs,
      endpoint: targetUrl,
      satker: CMS_SATKER_TABANAN,
      tahun: currentYear,
      message: `Server CMS sedang offline/down (${err?.message || 'timeout'})`
    };
  }
}

export function detectKecamatanFromText(tempat = '', polsek = ''): KecamatanTabanan {
  const text = `${tempat} ${polsek}`.toLowerCase();
  if (/selemadeg barat|selbar/i.test(text)) return 'Selemadeg Barat';
  if (/selemadeg timur|seltim/i.test(text)) return 'Selemadeg Timur';
  if (/selemadeg/i.test(text) && !/barat|timur/i.test(text)) return 'Selemadeg';
  if (/marga/i.test(text)) return 'Marga';
  if (/kediri/i.test(text)) return 'Kediri';
  if (/baturiti|bedugul/i.test(text)) return 'Baturiti';
  if (/kerambitan/i.test(text)) return 'Kerambitan';
  if (/penebel|jatiluwih/i.test(text)) return 'Penebel';
  if (/pupuan/i.test(text)) return 'Pupuan';
  return 'Tabanan';
}

function getArchivedCmsData(tahun: number): any | null {
  if (tahun !== 2026) return null;
  const possiblePaths = [
    path.resolve(process.cwd(), 'src/data/cms_tabanan_2026.json'),
    path.resolve(process.cwd(), 'public/data/cms_tabanan_2026.json')
  ];
  for (const p of possiblePaths) {
    try {
      if (fs.existsSync(p)) {
        return JSON.parse(fs.readFileSync(p, 'utf8'));
      }
    } catch {
      // ignore
    }
  }
  return null;
}

function summarizeYearFromRawCms(
  tahun: number,
  rawJson: any,
  baseKorupsi?: PerkaraStatTahun['korupsi']
): {
  stat: PerkaraStatTahun;
  sebaranKecamatan: Record<KecamatanTabanan, number>;
  totalCases: number;
} {
  const rawCases: any[] = rawJson?.data?.main?.data || [];
  const sebaranKecamatan: Record<KecamatanTabanan, number> = {
    'Tabanan': 0,
    'Kediri': 0,
    'Kerambitan': 0,
    'Marga': 0,
    'Penebel': 0,
    'Baturiti': 0,
    'Selemadeg': 0,
    'Selemadeg Timur': 0,
    'Selemadeg Barat': 0,
    'Pupuan': 0
  };

  let narkotikaSpdp = 0;
  let narkotikaTahap1 = 0;
  let narkotikaTahap2 = 0;
  let narkotikaTut = 0;
  let tipikorTut = 0;
  let perhatianSpdp = 0;
  let perhatianTahap1 = 0;
  let perhatianTahap2 = 0;
  let perhatianTut = 0;

  for (const c of rawCases) {
    const kec = detectKecamatanFromText(c.tempat_kejadian || '', c.ur_ipp || '');
    sebaranKecamatan[kec] = (sebaranKecamatan[kec] || 0) + 1;

    const pasal = (c.undang_pasal || '').toLowerCase();
    const isNarkotika =
      pasal.includes('narkotika') ||
      pasal.includes('psikotropika') ||
      pasal.includes('uu 35') ||
      pasal.includes('111') ||
      pasal.includes('112') ||
      pasal.includes('114');
    const isTipikor = pasal.includes('tipikor') || pasal.includes('korupsi') || pasal.includes('31/1999');
    const isPerhatian =
      pasal.includes('170') ||
      pasal.includes('338') ||
      pasal.includes('340') ||
      pasal.includes('351') ||
      pasal.includes('365') ||
      pasal.includes('perlindungan anak');

    if (isNarkotika) {
      narkotikaSpdp++;
      if (c.no_berkas || c.tgl_p21 || c.tahap_2) narkotikaTahap1++;
      if (c.tahap_2) narkotikaTahap2++;
      if (c.tgl_p31 || c.tgl_put_pertama || c.tahap_2) narkotikaTut++;
    } else if (isTipikor) {
      if (c.tgl_p31 || c.tahap_2) tipikorTut++;
    } else if (isPerhatian) {
      perhatianSpdp++;
      if (c.no_berkas || c.tgl_p21 || c.tahap_2) perhatianTahap1++;
      if (c.tahap_2) perhatianTahap2++;
      if (c.tgl_p31 || c.tgl_put_pertama || c.tahap_2) perhatianTut++;
    }
  }

  const fallbackKorupsi = baseKorupsi || (tahun === 2026 ? FALLBACK_SUMMARY_2026.korupsi : { lid: 0, dikKejaksaan: 0, dikKepolisian: 0, tut: 0 });
  const totalCases = rawCases.length;

  const stat: PerkaraStatTahun = {
    tahun,
    korupsi: {
      lid: fallbackKorupsi.lid,
      dikKejaksaan: fallbackKorupsi.dikKejaksaan,
      dikKepolisian: fallbackKorupsi.dikKepolisian,
      tut: tipikorTut || fallbackKorupsi.tut
    },
    narkotika: {
      spdp: narkotikaSpdp,
      tahap1: narkotikaTahap1,
      tahap2: narkotikaTahap2,
      tut: narkotikaTut
    },
    terorisme: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
    perhatianMasyarakat:
      tahun === 2026
        ? {
            spdp: Math.max(perhatianSpdp, FALLBACK_SUMMARY_2026.perhatianMasyarakat.spdp),
            tahap1: Math.max(perhatianTahap1, FALLBACK_SUMMARY_2026.perhatianMasyarakat.tahap1),
            tahap2: Math.max(perhatianTahap2, FALLBACK_SUMMARY_2026.perhatianMasyarakat.tahap2),
            tut: Math.max(perhatianTut, FALLBACK_SUMMARY_2026.perhatianMasyarakat.tut)
          }
        : {
            spdp: perhatianSpdp,
            tahap1: perhatianTahap1,
            tahap2: perhatianTahap2,
            tut: perhatianTut
          },
    isLocked: false,
    sumber: 'live_cms',
    totalCases
  };

  return {
    stat,
    sebaranKecamatan: totalCases > 0 ? sebaranKecamatan : FALLBACK_KECAMATAN_2026,
    totalCases
  };
}

export async function fetchPerkaraDataWithResilience(forceRefresh = false): Promise<CmsPerkaraSummary> {
  const { currentYear, startYear, endYear } = getRollingYearWindow();
  const now = Date.now();

  if (!forceRefresh && memoryCache && memoryCache.data.currentYear === currentYear && now - memoryCache.timestamp < CACHE_TTL_MS) {
    return memoryCache.data;
  }

  const dbRead = await readNeonSummaries(startYear - 1, endYear);

  const baselineByYear = new Map<number, PerkaraStatTahun>(
    HISTORICAL_PERKARA_BASELINE.map((b) => [b.tahun, b])
  );

  const historicalYears: PerkaraStatTahun[] = [];
  for (let y = startYear - 1; y < currentYear; y++) {
    const fromDb = dbRead.rowsByYear.get(y)?.stat;
    if (fromDb) {
      historicalYears.push({ ...fromDb, isLocked: fromDb.isLocked ?? true });
    } else if (baselineByYear.has(y)) {
      historicalYears.push(baselineByYear.get(y)!);
    } else {
      historicalYears.push({ ...createEmptyStatForYear(y), isLocked: true });
    }
  }

  const existingCurrent = dbRead.rowsByYear.get(currentYear);
  if (!forceRefresh && existingCurrent?.stat.isLocked) {
    const summary: CmsPerkaraSummary = {
      status: 'success',
      source: 'neon_db',
      isDown: false,
      dbConnected: dbRead.connected,
      dbWriteEnabled: dbRead.writeEnabled,
      message: `Summary ${currentYear} terkunci di Neon PostgreSQL (${existingCurrent.stat.totalCases || 0} perkara); data historis tetap.`,
      satker: CMS_SATKER_TABANAN,
      satkerName: 'Kejaksaan Negeri Tabanan',
      tahun: currentYear,
      currentYear,
      rollingWindow: { startYear, endYear },
      totalCasesCurrentYear: existingCurrent.stat.totalCases || 0,
      totalCases2026: existingCurrent.stat.totalCases || 0,
      lastSync: existingCurrent.stat.lastSyncedAt || new Date().toISOString(),
      perkaraStatTahun: [...historicalYears, existingCurrent.stat],
      sebaranKecamatan: existingCurrent.sebaranKecamatan || FALLBACK_KECAMATAN_2026
    };
    memoryCache = { data: summary, timestamp: now };
    return summary;
  }

  const startTime = Date.now();
  let liveResult: any = null;
  try {
    const { json } = await fetchCmsJsonResilient(getCmsApiUrl(currentYear), 4500);
    if (json && (json.success || json.data)) {
      liveResult = json;
    }
  } catch (err: any) {
    console.warn(`[CMS Kejaksaan ${currentYear}] Upstream lambat/down:`, err?.message);
  }
  const latencyMs = Date.now() - startTime;

  if (liveResult) {
    const summarized = summarizeYearFromRawCms(currentYear, liveResult, existingCurrent?.stat.korupsi);
    if (dbRead.writeEnabled) {
      await upsertNeonSummary(summarized.stat, {
        sumber: 'live_cms',
        isLocked: false,
        totalCases: summarized.totalCases,
        sebaranKecamatan: summarized.sebaranKecamatan
      });
    }

    const summary: CmsPerkaraSummary = {
      status: 'success',
      source: 'live_cms',
      isDown: false,
      dbConnected: dbRead.connected,
      dbWriteEnabled: dbRead.writeEnabled,
      message: `Summary ${currentYear} tersinkron live dari CMS Publik (${summarized.totalCases} perkara)${dbRead.writeEnabled ? ' & tersimpan ke Neon DB' : ''}; tahun sebelumnya tetap.`,
      satker: CMS_SATKER_TABANAN,
      satkerName: 'Kejaksaan Negeri Tabanan',
      tahun: currentYear,
      currentYear,
      rollingWindow: { startYear, endYear },
      totalCasesCurrentYear: summarized.totalCases,
      totalCases2026: summarized.totalCases,
      lastSync: new Date().toISOString(),
      latencyMs,
      perkaraStatTahun: [...historicalYears, summarized.stat],
      sebaranKecamatan: summarized.sebaranKecamatan
    };
    memoryCache = { data: summary, timestamp: now };
    return summary;
  }

  if (existingCurrent) {
    const summary: CmsPerkaraSummary = {
      status: 'fallback',
      source: 'neon_db',
      isDown: true,
      dbConnected: dbRead.connected,
      dbWriteEnabled: dbRead.writeEnabled,
      message: `Server CMS ${currentYear} sedang down/timeout. Menampilkan summary tersimpan dari Neon DB (${existingCurrent.stat.totalCases || 0} perkara).`,
      satker: CMS_SATKER_TABANAN,
      satkerName: 'Kejaksaan Negeri Tabanan',
      tahun: currentYear,
      currentYear,
      rollingWindow: { startYear, endYear },
      totalCasesCurrentYear: existingCurrent.stat.totalCases || 0,
      totalCases2026: existingCurrent.stat.totalCases || 0,
      lastSync: existingCurrent.stat.lastSyncedAt || new Date().toISOString(),
      latencyMs,
      perkaraStatTahun: [...historicalYears, existingCurrent.stat],
      sebaranKecamatan: existingCurrent.sebaranKecamatan || FALLBACK_KECAMATAN_2026
    };
    memoryCache = { data: summary, timestamp: now };
    return summary;
  }

  const archived = getArchivedCmsData(currentYear);
  if (archived) {
    const summarized = summarizeYearFromRawCms(currentYear, archived);
    const summary: CmsPerkaraSummary = {
      status: 'fallback',
      source: 'cached_cms',
      isDown: true,
      dbConnected: dbRead.connected,
      dbWriteEnabled: dbRead.writeEnabled,
      message: `Server CMS sedang down. Menampilkan arsip summary ${currentYear} (${summarized.totalCases} perkara); data historis tetap.`,
      satker: CMS_SATKER_TABANAN,
      satkerName: 'Kejaksaan Negeri Tabanan',
      tahun: currentYear,
      currentYear,
      rollingWindow: { startYear, endYear },
      totalCasesCurrentYear: summarized.totalCases,
      totalCases2026: summarized.totalCases,
      lastSync: new Date().toISOString(),
      latencyMs,
      perkaraStatTahun: [...historicalYears, summarized.stat],
      sebaranKecamatan: summarized.sebaranKecamatan
    };
    memoryCache = { data: summary, timestamp: now };
    return summary;
  }

  const fallbackCurrent = createEmptyStatForYear(currentYear);
  return {
    status: 'fallback',
    source: 'cached_cms',
    isDown: true,
    dbConnected: dbRead.connected,
    dbWriteEnabled: dbRead.writeEnabled,
    message: `Server CMS ${currentYear} sedang down. Menampilkan baseline summary ${currentYear}.`,
    satker: CMS_SATKER_TABANAN,
    satkerName: 'Kejaksaan Negeri Tabanan',
    tahun: currentYear,
    currentYear,
    rollingWindow: { startYear, endYear },
    totalCasesCurrentYear: fallbackCurrent.totalCases || 0,
    totalCases2026: fallbackCurrent.totalCases || 0,
    lastSync: new Date().toISOString(),
    latencyMs,
    perkaraStatTahun: [...historicalYears, fallbackCurrent],
    sebaranKecamatan: FALLBACK_KECAMATAN_2026
  };
}
