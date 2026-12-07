/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Grafik Rekapitulasi Summary Perkara Kejaksaan Negeri Tabanan (Slide D.IN.11)
 * - Tahun 2022–2025: Data historis tetap (statis / tidak berubah).
 * - Tahun 2026 (berjalan): Summary real-time dari CMS Publik Kejaksaan RI (Satker 22.08.00)
 *   dengan proteksi Anti-Downtime & Fallback Cache otomatis.
 */

import React, { useEffect, useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { PerkaraStatTahun, PenkumPerKecamatan, PeneranganHukum } from '../types';
import { getPerkaraProvider, CmsStatusInfo } from '../services/perkaraProvider';
import { KECAMATAN_TABANAN } from '../config/symbols.config';
import {
  RefreshCw,
  Info,
  Database,
  Layers,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Wifi,
  WifiOff,
  Lock
} from 'lucide-react';

interface GrafikPerkaraProps {
  penkumList?: PeneranganHukum[];
}

export const GrafikPerkara: React.FC<GrafikPerkaraProps> = ({ penkumList = [] }) => {
  const [perkaraData, setPerkaraData] = useState<PerkaraStatTahun[]>([]);
  const [kecamatanData, setKecamatanData] = useState<PenkumPerKecamatan[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [healthChecking, setHealthChecking] = useState<boolean>(false);
  const [sumberDataKecamatan, setSumberDataKecamatan] = useState<'aplikasi' | 'rekap'>('aplikasi');
  const [tahunFilter, setTahunFilter] = useState<{ mulai: number; selesai: number }>({
    mulai: 2022,
    selesai: 2026
  });

  // Status integrasi summary CMS 2026 + historis tetap 2022–2025
  const [cmsStatus, setCmsStatus] = useState<CmsStatusInfo>({
    source: 'cached_cms',
    isDown: false,
    message: 'Memuat ringkasan statistik perkara...',
    satker: '22.08.00',
    satkerName: 'Kejaksaan Negeri Tabanan',
    totalCases2026: 253
  });

  // Health feedback
  const [healthResult, setHealthResult] = useState<{ online: boolean; latencyMs: number; message: string } | null>(null);

  const provider = useMemo(() => getPerkaraProvider(), []);

  const loadData = async (forceRefresh = false) => {
    setLoading(true);
    try {
      const [resPerkara, kec] = await Promise.all([
        provider.getPerkara(tahunFilter.mulai, tahunFilter.selesai, forceRefresh),
        provider.getPenkumKecamatan()
      ]);

      setPerkaraData(resPerkara.data);
      setCmsStatus(resPerkara.statusInfo);
      setKecamatanData(kec);
    } catch (err) {
      console.error('Gagal memuat summary data perkara:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTestHealth = async () => {
    setHealthChecking(true);
    try {
      const res = await provider.checkHealth();
      setHealthResult(res);
      if (res.online) {
        loadData(true);
      }
    } finally {
      setHealthChecking(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [tahunFilter.mulai, tahunFilter.selesai]);

  // Transform summary data untuk 4 kategori grafik
  const chartKorupsi = perkaraData.map((d) => ({
    tahun: String(d.tahun),
    'Lid': d.korupsi.lid,
    'Dik Kejaksaan': d.korupsi.dikKejaksaan,
    'Dik Kepolisian': d.korupsi.dikKepolisian,
    'Penuntutan': d.korupsi.tut
  }));

  const chartNarkotika = perkaraData.map((d) => ({
    tahun: String(d.tahun),
    'SPDP': d.narkotika.spdp,
    'Tahap I': d.narkotika.tahap1,
    'Tahap II': d.narkotika.tahap2,
    'Penuntutan': d.narkotika.tut
  }));

  const chartTerorisme = perkaraData.map((d) => ({
    tahun: String(d.tahun),
    'SPDP': d.terorisme.spdp,
    'Tahap I': d.terorisme.tahap1,
    'Tahap II': d.terorisme.tahap2,
    'Penuntutan': d.terorisme.tut
  }));

  const chartPerhatian = perkaraData.map((d) => ({
    tahun: String(d.tahun),
    'SPDP': d.perhatianMasyarakat.spdp,
    'Tahap I': d.perhatianMasyarakat.tahap1,
    'Tahap II': d.perhatianMasyarakat.tahap2,
    'Penuntutan': d.perhatianMasyarakat.tut
  }));

  // Agregasi otomatis dari data tabel Penerangan & Penyuluhan Hukum yang diinput di aplikasi
  const appKecamatanData = useMemo(() => {
    return KECAMATAN_TABANAN.map((kec) => {
      const items = penkumList.filter((p) => p.kecamatan === kec);
      const penkum = items.filter((p) => p.jenis === 'Penkum').length;
      const luhkum = items.filter((p) => p.jenis === 'Luhkum').length;
      const totalPeserta = items.reduce((sum, curr) => sum + curr.jumlah_peserta, 0);
      return {
        kecamatan: kec,
        penkum,
        luhkum,
        totalPeserta
      };
    });
  }, [penkumList]);

  // Dataset aktif berdasarkan pilihan sumber data
  const hasAppData = penkumList && penkumList.length > 0;
  const activeKecamatanChartData = (sumberDataKecamatan === 'aplikasi' && hasAppData)
    ? appKecamatanData
    : kecamatanData;

  return (
    <div className="space-y-6">
      
      {/* 1. Header Banner D.IN.11 & Status Ringkasan Data */}
      <div className="bg-[#202D34] p-4 sm:p-5 rounded-lg border border-[#374853] shadow-sm space-y-4">
        
        {/* Title Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-[#2B3A42]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#8DC21F] text-[#1B292F] text-xs font-mono font-extrabold px-2 py-0.5 rounded">
                SLIDE D.IN.11
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-[#8DC21F] uppercase tracking-wide">
                GRAFIK SUMMARY PENANGANAN PERKARA KEJARI TABANAN
              </h2>
            </div>
            <p className="text-xs text-slate-300 mt-1 max-w-3xl">
              Data tahun <strong>2022–2025</strong> bersifat historis tetap (tidak berubah), sedangkan tahun <strong>2026</strong> mengambil summary langsung dari <strong>CMS Publik Kejaksaan RI</strong> (Satker 22.08.00) dengan fallback cache otomatis jika server pusat down.
            </p>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Periode filter */}
            <div className="flex items-center gap-1.5 bg-[#2B3A42] border border-[#3E525E] px-2.5 py-1.5 rounded-md">
              <span className="text-slate-400">Periode:</span>
              <select
                value={tahunFilter.mulai}
                onChange={(e) => {
                  const nextMulai = Number(e.target.value);
                  setTahunFilter({
                    mulai: nextMulai,
                    selesai: Math.max(nextMulai, tahunFilter.selesai)
                  });
                }}
                className="bg-transparent text-slate-200 font-mono font-bold focus:outline-none"
              >
                <option value={2022} className="bg-[#202D34]">2022</option>
                <option value={2023} className="bg-[#202D34]">2023</option>
                <option value={2024} className="bg-[#202D34]">2024</option>
              </select>
              <span className="text-slate-400">s/d</span>
              <select
                value={tahunFilter.selesai}
                onChange={(e) => setTahunFilter({ ...tahunFilter, selesai: Number(e.target.value) })}
                className="bg-transparent text-slate-200 font-mono font-bold focus:outline-none"
              >
                <option value={2025} className="bg-[#202D34]">2025</option>
                <option value={2026} className="bg-[#202D34]">2026</option>
              </select>
            </div>

            {/* Tombol Refresh Summary 2026 */}
            <button
              onClick={() => loadData(true)}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2B3A42] hover:bg-[#344650] text-slate-200 border border-[#3E525E] rounded-md transition-colors"
              title="Sinkronkan Ulang Summary 2026 dengan CMS Kejaksaan"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#8DC21F]' : ''}`} />
              <span className="font-semibold">Sinkronkan 2026</span>
            </button>

            {/* Tombol Health Check */}
            <button
              onClick={handleTestHealth}
              disabled={healthChecking}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1A262D] hover:bg-[#25353F] text-[#8DC21F] border border-[#8DC21F]/40 rounded-md transition-colors font-mono font-bold"
              title="Cek apakah server upstream cms-publik.kejaksaan.go.id sedang aktif atau down"
            >
              <Activity className={`w-3.5 h-3.5 ${healthChecking ? 'animate-pulse' : ''}`} />
              <span>Tes Status Server</span>
            </button>
          </div>
        </div>

        {/* 2. Banner Status Summary (Historis Tetap 2022–2025 & Sinkronisasi 2026) */}
        {cmsStatus.source === 'historical' ? (
          <div className="bg-sky-950/40 border border-sky-500/50 rounded-lg p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-sky-400 shrink-0" />
              <div className="space-y-0.5 text-sky-200">
                <div className="flex items-center gap-2">
                  <strong className="text-sky-300">Data Historis Tetap (2022–2025):</strong>
                  <span className="font-mono text-[11px] bg-sky-900/60 px-1.5 py-0.2 rounded text-sky-200 border border-sky-500/30">
                    Arsip Terkunci
                  </span>
                </div>
                <p className="text-[11px] text-sky-200/90">
                  {cmsStatus.message}
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono text-sky-300/70 shrink-0">Satker 22.08.00 (Tabanan)</span>
          </div>
        ) : cmsStatus.isDown ? (
          <div className="bg-amber-950/40 border border-amber-600/50 rounded-lg p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <WifiOff className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5 leading-relaxed text-amber-200">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-amber-300">
                    FALLBACK CACHE 2026 AKTIF: Server CMS Publik Kejaksaan RI Sedang Offline / Down
                  </span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-amber-900/80 text-amber-200 border border-amber-500/50">
                    2022–2025 Tetap
                  </span>
                </div>
                <p className="text-[11.5px] text-amber-200/90">
                  Data <strong>2022–2025 tetap terkunci</strong> sesuai arsip historis, sedangkan untuk tahun <strong>2026</strong> sistem otomatis menampilkan <strong>Summary Cache Satker 22.08.00 ({cmsStatus.totalCases2026} Perkara)</strong> agar grafik tetap tampil normal.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] font-mono text-amber-300/80">Satker 22.08.00 (Tabanan)</span>
            </div>
          </div>
        ) : (
          <div className="bg-emerald-950/40 border border-emerald-500/50 rounded-lg p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Wifi className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="space-y-0.5 text-emerald-200">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <strong className="text-emerald-300">Summary 2026 Tersinkron Live ke CMS Publik Kejaksaan RI:</strong>
                  <span className="font-mono text-[11px] bg-emerald-900/60 px-1.5 py-0.2 rounded text-emerald-300 border border-emerald-500/30">
                    Satker {cmsStatus.satker} · {cmsStatus.satkerName}
                  </span>
                </div>
                <p className="text-[11px] text-emerald-200/90">
                  {cmsStatus.latencyMs ? `Respons: ${cmsStatus.latencyMs} ms · ` : ''}
                  Summary tahun 2026 ({cmsStatus.totalCases2026} perkara PIDUM) berhasil diagregasi untuk grafik; data 2022–2025 tetap tidak berubah.
                </p>
              </div>
            </div>

            <span className="text-[10px] font-mono text-emerald-300/70 shrink-0">
              Mode Summary Ringan
            </span>
          </div>
        )}

        {/* Feedback Health Check Test (jika tombol tes diklik) */}
        {healthResult && (
          <div className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${
            healthResult.online
              ? 'bg-emerald-900/30 border-emerald-500/60 text-emerald-200'
              : 'bg-rose-950/40 border-rose-600/50 text-rose-200'
          }`}>
            <div className="flex items-center gap-2">
              {healthResult.online ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400" />
              )}
              <span>
                <strong>Hasil Uji Koneksi CMS:</strong> {healthResult.message} ({healthResult.latencyMs} ms)
              </span>
            </div>
            <button
              onClick={() => setHealthResult(null)}
              className="text-[10px] font-mono underline hover:text-white"
            >
              Tutup
            </button>
          </div>
        )}

      </div>

      {/* 3. EMPAT GRAFIK BATANG D.IN.11 & HORIZONTAL PER KECAMATAN */}
      <div className="space-y-6">
        {/* 4 Grouped Bar Charts Grid (2x2) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          
          {/* 1. Grafik Korupsi */}
          <div className="bg-[#202D34] p-4 rounded-lg border border-[#374853] shadow-md space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#2B3A42]">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                1. Tindak Pidana Korupsi (Tipikor)
              </h3>
              <span className="text-[10px] text-slate-400 font-mono">Lid · Dik Kejaksaan · Dik Polri · Tut</span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartKorupsi} margin={{ top: 15, right: 15, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374853" opacity={0.5} />
                  <XAxis dataKey="tahun" stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} />
                  <YAxis stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#1E293B', borderColor: '#EF4444', borderRadius: '6px', fontSize: '11px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="Lid" fill="#F87171" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Dik Kejaksaan" fill="#DC2626" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Dik Kepolisian" fill="#FB923C" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Penuntutan" fill="#8DC21F" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 2. Grafik Narkotika (Summary dari CMS Kejaksaan Satker 22.08.00) */}
          <div className="bg-[#202D34] p-4 rounded-lg border border-[#374853] shadow-md space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#2B3A42]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  2. Narkotika dan Zat Adiktif Lainnya
                </h3>
                <span className="text-[10px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.2 rounded font-bold">
                  Summary CMS 2026
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">SPDP · Tahap I · Tahap II · Tut</span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartNarkotika} margin={{ top: 15, right: 15, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374853" opacity={0.5} />
                  <XAxis dataKey="tahun" stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} />
                  <YAxis stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#1E293B', borderColor: '#10B981', borderRadius: '6px', fontSize: '11px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="SPDP" fill="#34D399" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Tahap I" fill="#059669" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Tahap II" fill="#38BDF8" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Penuntutan" fill="#8DC21F" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 3. Grafik Terorisme */}
          <div className="bg-[#202D34] p-4 rounded-lg border border-[#374853] shadow-md space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#2B3A42]">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span>
                3. Tindak Pidana Terorisme
              </h3>
              <span className="text-[10px] text-slate-400 font-mono">Wilayah Kondusif (Nihil)</span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartTerorisme} margin={{ top: 15, right: 15, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374853" opacity={0.5} />
                  <XAxis dataKey="tahun" stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} />
                  <YAxis stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} domain={[0, 4]} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#1E293B', borderColor: '#A855F7', borderRadius: '6px', fontSize: '11px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="SPDP" fill="#C084FC" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Tahap I" fill="#9333EA" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Tahap II" fill="#38BDF8" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Penuntutan" fill="#8DC21F" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 4. Grafik Perkara Menarik Perhatian Masyarakat */}
          <div className="bg-[#202D34] p-4 rounded-lg border border-[#374853] shadow-md space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#2B3A42]">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                4. Perkara Menarik Perhatian Masyarakat
              </h3>
              <span className="text-[10px] text-slate-400 font-mono">SPDP · Tahap I · Tahap II · Tut</span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartPerhatian} margin={{ top: 15, right: 15, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374853" opacity={0.5} />
                  <XAxis dataKey="tahun" stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} />
                  <YAxis stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#1E293B', borderColor: '#F59E0B', borderRadius: '6px', fontSize: '11px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="SPDP" fill="#FCD34D" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Tahap I" fill="#D97706" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Tahap II" fill="#38BDF8" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Penuntutan" fill="#8DC21F" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

        {/* 5. Grafik Batang Horizontal Penkum/Luhkum per Kecamatan */}
        <div className="bg-[#202D34] p-5 rounded-lg border border-[#374853] shadow-md space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#2B3A42]">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider">
                  Sebaran Kegiatan Penkum & Luhkum per 10 Kecamatan (Grafik Horizontal)
                </h3>
                <span className="text-xs font-mono font-bold text-[#8DC21F] bg-[#8DC21F]/10 px-2 py-0.5 rounded border border-[#8DC21F]/30">
                  10 Wilayah
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Distribusi intensitas pembinaan kesadaran hukum masyarakat pada masing-masing kecamatan di Kabupaten Tabanan.
              </p>
            </div>

            {/* Selector Sumber Data */}
            <div className="flex items-center gap-1.5 bg-[#1B292F] p-1 rounded-md border border-[#374853] text-xs">
              <button
                type="button"
                onClick={() => setSumberDataKecamatan('aplikasi')}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors flex items-center gap-1.5 ${
                  sumberDataKecamatan === 'aplikasi'
                    ? 'bg-[#8DC21F] text-[#1B292F] font-bold shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="Data agregasi real-time dari input tabel Penkum & Luhkum di aplikasi"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Input Aplikasi ({penkumList.length} Kegiatan)</span>
              </button>
              <button
                type="button"
                onClick={() => setSumberDataKecamatan('rekap')}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors flex items-center gap-1.5 ${
                  sumberDataKecamatan === 'rekap'
                    ? 'bg-[#8DC21F] text-[#1B292F] font-bold shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="Data sebaran kewilayahan dari rekapitulasi summary CMS Tabanan"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Summary CMS Kejaksaan</span>
              </button>
            </div>
          </div>

          {/* Informasi Asal Data */}
          <div className="bg-[#1A262D] p-3 rounded-lg border border-[#32434D] flex items-start gap-2.5 text-[11px] text-slate-300">
            <Info className="w-4 h-4 text-[#8DC21F] shrink-0 mt-0.5" />
            <div className="space-y-0.5 leading-relaxed">
              <p>
                <strong className="text-white">Asal Sumber Data: </strong>
                {sumberDataKecamatan === 'aplikasi'
                  ? `Dihitung secara otomatis dari data tabel Penerangan & Penyuluhan Hukum (Slide D.IN.7 s.d. D.IN.8) berdasarkan kolom 'Kecamatan' yang diinput oleh petugas (${penkumList.length} data tersimpan).`
                  : 'Diagregasi dari summary sebaran wilayah perkara CMS Tabanan (Satker 22.08.00) pada 10 kecamatan Kabupaten Tabanan.'}
              </p>
            </div>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={activeKecamatanChartData}
                margin={{ top: 10, right: 30, left: 50, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#374853" opacity={0.5} horizontal={false} />
                <XAxis type="number" stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="kecamatan"
                  stroke="#94A3B8"
                  tick={{ fill: '#CBD5E1', fontSize: 11 }}
                  width={100}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1E293B',
                    borderColor: '#8DC21F',
                    borderRadius: '6px',
                    fontSize: '11px'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="penkum" fill="#8DC21F" name="Penerangan Hukum" radius={[0, 4, 4, 0]} />
                <Bar dataKey="luhkum" fill="#38BDF8" name="Penyuluhan Hukum" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

    </div>
  );
};

export default GrafikPerkara;
