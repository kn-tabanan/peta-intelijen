-- ==============================================================================
-- SKEMA BASIS DATA NEON POSTGRESQL (VERCEL POSTGRES / NEON)
-- File Migrasi: 001_initial_neon_schema.sql
-- Tabel Summary Statistik Perkara Tahunan (Slide D.IN.11)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.perkara_summary_tahunan (
  tahun INTEGER PRIMARY KEY CHECK (tahun BETWEEN 2015 AND 2100),

  -- 1. Tindak Pidana Korupsi
  korupsi_lid INTEGER NOT NULL DEFAULT 0 CHECK (korupsi_lid >= 0),
  korupsi_dik_kejaksaan INTEGER NOT NULL DEFAULT 0 CHECK (korupsi_dik_kejaksaan >= 0),
  korupsi_dik_kepolisian INTEGER NOT NULL DEFAULT 0 CHECK (korupsi_dik_kepolisian >= 0),
  korupsi_tut INTEGER NOT NULL DEFAULT 0 CHECK (korupsi_tut >= 0),

  -- 2. Narkotika & Zat Adiktif Lainnya
  narkotika_spdp INTEGER NOT NULL DEFAULT 0 CHECK (narkotika_spdp >= 0),
  narkotika_tahap1 INTEGER NOT NULL DEFAULT 0 CHECK (narkotika_tahap1 >= 0),
  narkotika_tahap2 INTEGER NOT NULL DEFAULT 0 CHECK (narkotika_tahap2 >= 0),
  narkotika_tut INTEGER NOT NULL DEFAULT 0 CHECK (narkotika_tut >= 0),

  -- 3. Tindak Pidana Terorisme
  terorisme_spdp INTEGER NOT NULL DEFAULT 0 CHECK (terorisme_spdp >= 0),
  terorisme_tahap1 INTEGER NOT NULL DEFAULT 0 CHECK (terorisme_tahap1 >= 0),
  terorisme_tahap2 INTEGER NOT NULL DEFAULT 0 CHECK (terorisme_tahap2 >= 0),
  terorisme_tut INTEGER NOT NULL DEFAULT 0 CHECK (terorisme_tut >= 0),

  -- 4. Perkara Menarik Perhatian Masyarakat
  perhatian_spdp INTEGER NOT NULL DEFAULT 0 CHECK (perhatian_spdp >= 0),
  perhatian_tahap1 INTEGER NOT NULL DEFAULT 0 CHECK (perhatian_tahap1 >= 0),
  perhatian_tahap2 INTEGER NOT NULL DEFAULT 0 CHECK (perhatian_tahap2 >= 0),
  perhatian_tut INTEGER NOT NULL DEFAULT 0 CHECK (perhatian_tut >= 0),

  -- Ringkasan kewilayahan & metadata sinkronisasi
  total_cases INTEGER NOT NULL DEFAULT 0 CHECK (total_cases >= 0),
  sebaran_kecamatan JSONB NOT NULL DEFAULT '{}'::jsonb,
  sumber TEXT NOT NULL DEFAULT 'historical',
  is_locked BOOLEAN NOT NULL DEFAULT false,
  last_synced_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_perkara_summary_tahun
  ON public.perkara_summary_tahunan(tahun DESC);

-- Seed data historis tetap 2022–2025 (terkunci) & baseline awal 2026
-- ON CONFLICT DO NOTHING memastikan data yang sudah diubah/tersimpan tidak tertimpa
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
    '{"Selemadeg Barat": 2, "Selemadeg": 4, "Selemadeg Timur": 3, "Kerambitan": 23, "Tabanan": 62, "Kediri": 91, "Marga": 10, "Penebel": 17, "Baturiti": 26, "Pupuan": 15}'::jsonb,
    'cached_cms',
    false,
    NOW()
  )
ON CONFLICT (tahun) DO NOTHING;
