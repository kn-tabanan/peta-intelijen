/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Server Express & Vite Dev Middleware
 * Menyediakan endpoint /api/login dan /api/perkara (summary grafik D.IN.11)
 */

import express from 'express';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import {
  fetchPerkaraDataWithResilience,
  checkCmsHealth,
  HISTORICAL_PERKARA_2022_2025,
  CMS_SATKER_TABANAN
} from './src/services/cmsPerkaraService';
import { KECAMATAN_TABANAN } from './src/config/symbols.config';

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
  return res.json({
    success: true,
    user: {
      id: 'usr-admin-env',
      email: displayEmail,
      nama_lengkap: 'Administrator Seksi Intelijen',
      jabatan: 'Kejaksaan Negeri Tabanan',
      role: 'admin'
    }
  });
});

// 1. Endpoint Utama /api/perkara (Summary Grafik D.IN.11)
app.get('/api/perkara', async (req, res) => {
  const action = String(req.query.action || '').toLowerCase();
  const forceRefresh = req.query.refresh === 'true';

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
        totalCases2026: summary.totalCases2026,
        data
      });
    } catch (err: any) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  // Default: Summary Perkara Multi-Tahun (2022-2025 tetap + 2026 CMS)
  const tahunMulai = parseInt(String(req.query.tahunMulai || '2022'), 10);
  const tahunSelesai = parseInt(String(req.query.tahunSelesai || '2026'), 10);

  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=900');

  if (tahunSelesai <= 2025) {
    const historicalOnly = HISTORICAL_PERKARA_2022_2025.filter(
      (d) => d.tahun >= tahunMulai && d.tahun <= tahunSelesai
    );
    return res.json({
      status: 'success',
      source: 'historical',
      isDown: false,
      message: 'Menampilkan data historis tetap tahun 2022–2025 (tidak berubah).',
      satker: CMS_SATKER_TABANAN,
      satkerName: 'Kejaksaan Negeri Tabanan',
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
      message: summary.message,
      satker: summary.satker,
      satkerName: summary.satkerName,
      totalCases2026: summary.totalCases2026,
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
      totalCases2026: summary.totalCases2026,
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
