/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Server Express & Vite Dev Middleware
 * Menyediakan endpoint /api/login dan /api/perkara (rolling 5 tahun + Neon PostgreSQL)
 */

import express from 'express';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import {
  fetchPerkaraDataWithResilience,
  checkCmsHealth,
  readNeonSummaries,
  upsertNeonSummary,
  getRollingYearWindow,
  HISTORICAL_PERKARA_BASELINE,
  CMS_SATKER_TABANAN
} from './src/services/cmsPerkaraService';
import { KECAMATAN_TABANAN } from './src/config/symbols.config';
import { PerkaraStatTahun } from './src/types';

dotenv.config();

const app = express();
const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const isProduction = process.env.NODE_ENV === 'production';

app.use(express.json());

function safeCompareSecret(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function getSigningKey(envUser: string, envPass: string): Buffer {
  const configuredSecret = process.env.AUTH_SESSION_SECRET;
  if (configuredSecret && configuredSecret.trim().length >= 16) {
    return crypto.createHash('sha256').update(configuredSecret.trim()).digest();
  }
  return crypto
    .createHmac('sha256', 'kejari-tabanan-session-key')
    .update(`${envUser}:${envPass}`)
    .digest();
}

function createSessionToken(username: string, role: string, signingKey: Buffer): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      role,
      exp: Date.now() + 12 * 60 * 60 * 1000
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', signingKey).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyBearerToken(authHeader?: string): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;

  const envUser = process.env.USER_LOGIN || '';
  const envPass = process.env.USER_PASS || '';
  const configuredSecret = process.env.AUTH_SESSION_SECRET;
  if (!configuredSecret && (!envUser || !envPass)) return false;

  const signingKey = getSigningKey(envUser.trim(), envPass);
  const expectedSig = crypto.createHmac('sha256', signingKey).update(payloadB64).digest('base64url');
  const bufActual = Buffer.from(sigB64, 'utf8');
  const bufExpected = Buffer.from(expectedSig, 'utf8');
  if (bufActual.length !== bufExpected.length || !crypto.timingSafeEqual(bufActual, bufExpected)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!parsed?.exp || Date.now() > Number(parsed.exp)) return false;
    return parsed.role === 'admin' || parsed.role === 'penginput';
  } catch {
    return false;
  }
}

function clampInt(val: any): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(100_000, Math.round(n));
}

// 0. Endpoint Autentikasi /api/login menggunakan USER_LOGIN & USER_PASS dari .env
app.post('/api/login', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const envUser = process.env.USER_LOGIN;
  const envPass = process.env.USER_PASS;

  if (!envUser || !envPass) {
    return res.status(503).json({
      success: false,
      notConfigured: true,
      message: 'Konfigurasi autentikasi server belum diatur (USER_LOGIN dan USER_PASS pada .env / Vercel Environment Variables).'
    });
  }

  const username = String(req.body?.username || req.body?.email || '').trim();
  const password = String(req.body?.password || '');

  if (!username || !password) {
    return res.status(400).json({
      success: false,
      message: 'Username/Email dan kata sandi wajib diisi.'
    });
  }

  const userValid = safeCompareSecret(username.toLowerCase(), envUser.trim().toLowerCase());
  const passValid = safeCompareSecret(password, envPass);

  if (!userValid || !passValid) {
    return res.status(401).json({
      success: false,
      message: 'Username/Email atau kata sandi tidak sesuai.'
    });
  }

  const displayEmail = envUser.includes('@') ? envUser : `${envUser}@kejari-tabanan.go.id`;
  const signingKey = getSigningKey(envUser.trim(), envPass);
  const token = createSessionToken(displayEmail, 'admin', signingKey);

  return res.json({
    success: true,
    token,
    user: {
      id: 'usr-admin-env',
      email: displayEmail,
      nama_lengkap: 'Administrator Seksi Intelijen',
      jabatan: 'Kejaksaan Negeri Tabanan',
      role: 'admin'
    }
  });
});

// 1. Endpoint GET /api/perkara (Summary Grafik D.IN.11)
app.get('/api/perkara', async (req, res) => {
  const action = String(req.query.action || '').toLowerCase();
  const forceRefresh = req.query.refresh === 'true';
  const { currentYear, startYear, endYear } = getRollingYearWindow();

  if (action === 'db-status') {
    res.setHeader('Cache-Control', 'no-store');
    const dbRead = await readNeonSummaries(startYear, endYear);
    return res.json({ dbConnected: dbRead.connected, provider: 'neon' });
  }

  if (action === 'health') {
    res.setHeader('Cache-Control', 'no-store');
    const health = await checkCmsHealth();
    return res.json(health);
  }

  if (action === 'kecamatan') {
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=900');
    try {
      const summary = await fetchPerkaraDataWithResilience(forceRefresh);
      const data = KECAMATAN_TABANAN.map((kec) => {
        const caseCount = summary.sebaranKecamatan[kec] || 0;
        return {
          kecamatan: kec,
          penkum: Math.max(1, Math.round(caseCount * 0.15)),
          luhkum: Math.max(2, Math.round(caseCount * 0.25)),
          totalPeserta: Math.max(50, caseCount * 15),
          totalPerkara: caseCount
        };
      });
      return res.json({
        status: summary.status,
        source: summary.source,
        isDown: summary.isDown,
        dbConnected: summary.dbConnected,
        totalCasesCurrentYear: summary.totalCasesCurrentYear,
        totalCases2026: summary.totalCasesCurrentYear,
        data
      });
    } catch (err: any) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  const tahunMulai = parseInt(String(req.query.tahunMulai || String(startYear)), 10);
  const tahunSelesai = parseInt(String(req.query.tahunSelesai || String(endYear)), 10);

  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=900');

  if (tahunSelesai < currentYear) {
    const dbRead = await readNeonSummaries(tahunMulai, tahunSelesai);
    const baselineByYear = new Map<number, PerkaraStatTahun>(
      HISTORICAL_PERKARA_BASELINE.map((b) => [b.tahun, b])
    );
    const historicalOnly: PerkaraStatTahun[] = [];
    for (let y = tahunMulai; y <= tahunSelesai; y++) {
      const fromDb = dbRead.rowsByYear.get(y)?.stat;
      if (fromDb) {
        historicalOnly.push({ ...fromDb, isLocked: fromDb.isLocked ?? true });
      } else if (baselineByYear.has(y)) {
        historicalOnly.push(baselineByYear.get(y)!);
      } else {
        historicalOnly.push({
          tahun: y,
          korupsi: { lid: 0, dikKejaksaan: 0, dikKepolisian: 0, tut: 0 },
          narkotika: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
          terorisme: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
          perhatianMasyarakat: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
          isLocked: true,
          sumber: 'historical'
        });
      }
    }

    return res.json({
      status: 'success',
      source: dbRead.connected && dbRead.rowsByYear.size > 0 ? 'neon_db' : 'historical',
      isDown: false,
      dbConnected: dbRead.connected,
      dbWriteEnabled: dbRead.writeEnabled,
      message: `Menampilkan data historis tetap tahun ${tahunMulai}–${tahunSelesai}${dbRead.connected ? ' (tersinkron dari Neon PostgreSQL)' : ' (arsip tetap)'}.`,
      satker: CMS_SATKER_TABANAN,
      satkerName: 'Kejaksaan Negeri Tabanan',
      currentYear,
      rollingWindow: { startYear, endYear },
      totalCasesCurrentYear: 253,
      totalCases2026: 253,
      lastSync: new Date().toISOString(),
      data: historicalOnly
    });
  }

  try {
    const summary = await fetchPerkaraDataWithResilience(forceRefresh);
    const filteredData = summary.perkaraStatTahun.filter(
      (d) => d.tahun >= tahunMulai && d.tahun <= tahunSelesai
    );

    return res.json({
      status: summary.status,
      source: summary.source,
      isDown: summary.isDown,
      dbConnected: summary.dbConnected,
      dbWriteEnabled: summary.dbWriteEnabled,
      message: summary.message,
      satker: summary.satker,
      satkerName: summary.satkerName,
      currentYear: summary.currentYear,
      rollingWindow: summary.rollingWindow,
      totalCasesCurrentYear: summary.totalCasesCurrentYear,
      totalCases2026: summary.totalCasesCurrentYear,
      lastSync: summary.lastSync,
      latencyMs: summary.latencyMs,
      data: filteredData
    });
  } catch (err: any) {
    console.error('Error fetching perkara summary:', err);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memproses summary data perkara',
      error: err.message
    });
  }
});

// 2. Endpoint POST /api/perkara (Simpan / Kunci Summary Tahunan ke Neon PostgreSQL)
app.post('/api/perkara', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!verifyBearerToken(req.headers.authorization)) {
    return res.status(401).json({
      success: false,
      message: 'Sesi otentikasi tidak valid atau telah berakhir. Silakan login ulang.'
    });
  }

  const tahun = Number(req.body?.tahun);
  if (!Number.isInteger(tahun) || tahun < 2015 || tahun > 2100) {
    return res.status(400).json({ success: false, message: 'Tahun tidak valid (2015–2100).' });
  }

  const stat: PerkaraStatTahun = {
    tahun,
    korupsi: {
      lid: clampInt(req.body?.korupsi?.lid),
      dikKejaksaan: clampInt(req.body?.korupsi?.dikKejaksaan),
      dikKepolisian: clampInt(req.body?.korupsi?.dikKepolisian),
      tut: clampInt(req.body?.korupsi?.tut)
    },
    narkotika: {
      spdp: clampInt(req.body?.narkotika?.spdp),
      tahap1: clampInt(req.body?.narkotika?.tahap1),
      tahap2: clampInt(req.body?.narkotika?.tahap2),
      tut: clampInt(req.body?.narkotika?.tut)
    },
    terorisme: {
      spdp: clampInt(req.body?.terorisme?.spdp),
      tahap1: clampInt(req.body?.terorisme?.tahap1),
      tahap2: clampInt(req.body?.terorisme?.tahap2),
      tut: clampInt(req.body?.terorisme?.tut)
    },
    perhatianMasyarakat: {
      spdp: clampInt(req.body?.perhatianMasyarakat?.spdp),
      tahap1: clampInt(req.body?.perhatianMasyarakat?.tahap1),
      tahap2: clampInt(req.body?.perhatianMasyarakat?.tahap2),
      tut: clampInt(req.body?.perhatianMasyarakat?.tut)
    },
    isLocked: Boolean(req.body?.isLocked),
    sumber: 'manual_neon',
    totalCases: clampInt(req.body?.totalCases)
  };

  const result = await upsertNeonSummary(stat, {
    sumber: 'manual_neon',
    isLocked: Boolean(req.body?.isLocked),
    totalCases: clampInt(req.body?.totalCases)
  });

  if (!result.saved) {
    return res.status(400).json({ success: false, message: result.error || 'Gagal menyimpan ke Neon DB.' });
  }

  return res.json({
    success: true,
    data: stat,
    message: `Summary tahun ${tahun} berhasil disimpan ke Neon PostgreSQL.`
  });
});

// Subpath backward-compatible
app.get('/api/perkara/kecamatan', async (req, res) => {
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=900');
  try {
    const summary = await fetchPerkaraDataWithResilience(req.query.refresh === 'true');
    const data = KECAMATAN_TABANAN.map((kec) => {
      const caseCount = summary.sebaranKecamatan[kec] || 0;
      return {
        kecamatan: kec,
        penkum: Math.max(1, Math.round(caseCount * 0.15)),
        luhkum: Math.max(2, Math.round(caseCount * 0.25)),
        totalPeserta: Math.max(50, caseCount * 15),
        totalPerkara: caseCount
      };
    });
    return res.json({
      status: summary.status,
      source: summary.source,
      isDown: summary.isDown,
      dbConnected: summary.dbConnected,
      totalCasesCurrentYear: summary.totalCasesCurrentYear,
      totalCases2026: summary.totalCasesCurrentYear,
      data
    });
  } catch (err: any) {
    return res.status(500).json({ status: 'error', error: err.message });
  }
});

app.get('/api/perkara/health', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const health = await checkCmsHealth();
  return res.json(health);
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server Kejaksaan Negeri Tabanan berjalan di http://0.0.0.0:${port}`);
  });
}

startServer();
