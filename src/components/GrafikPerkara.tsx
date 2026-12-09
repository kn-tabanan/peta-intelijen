/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Grafik Rekapitulasi Summary Perkara Kejaksaan Negeri Tabanan (Slide D.IN.11)
 * - Rolling 5 tahun otomatis: (tahunBerjalan - 4) s.d. tahunBerjalan
 * - Terhubung ke Neon PostgreSQL (`perkara_summary_tahunan`) agar tahun historis terkunci permanen
 * - Tahun berjalan disinkronkan dari CMS Publik Kejaksaan RI (Satker 22.08.00) dengan fallback cache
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
  ResponsiveContainer,
  LabelList
} from 'recharts';
import { PerkaraStatTahun, PenkumPerKecamatan, PeneranganHukum, UserRole } from '../types';
import {
  getPerkaraProvider,
  getRollingYearWindowClient,
  CmsStatusInfo
} from '../services/perkaraProvider';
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
  Lock,
  Edit3,
  X,
  Save
} from 'lucide-react';

interface GrafikPerkaraProps {
  penkumList?: PeneranganHukum[];
  userRole?: UserRole;
}

export const GrafikPerkara: React.FC<GrafikPerkaraProps> = ({
  penkumList = [],
  userRole = 'pembaca'
}) => {
  const rolling = useMemo(() => getRollingYearWindowClient(), []);
  const yearOptions = useMemo(() => {
    const arr: number[] = [];
    for (let y = rolling.currentYear - 5; y <= rolling.currentYear; y++) {
      arr.push(y);
    }
    return arr;
  }, [rolling.currentYear]);

  const [perkaraData, setPerkaraData] = useState<PerkaraStatTahun[]>([]);
  const [kecamatanData, setKecamatanData] = useState<PenkumPerKecamatan[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [healthChecking, setHealthChecking] = useState<boolean>(false);
  const [sumberDataKecamatan, setSumberDataKecamatan] = useState<'aplikasi' | 'rekap'>('aplikasi');
  const [tahunFilter, setTahunFilter] = useState<{ mulai: number; selesai: number }>({
    mulai: rolling.startYear,
    selesai: rolling.endYear
  });

  const [cmsStatus, setCmsStatus] = useState<CmsStatusInfo>({
    source: 'cached_cms',
    isDown: false,
    dbConnected: false,
    dbWriteEnabled: false,
    message: 'Memuat ringkasan statistik perkara...',
    satker: '22.08.00',
    satkerName: 'Kejaksaan Negeri Tabanan',
    currentYear: rolling.currentYear,
    rollingWindow: { startYear: rolling.startYear, endYear: rolling.endYear },
    totalCasesCurrentYear: 253
  });

  const [healthResult, setHealthResult] = useState<{ online: boolean; latencyMs: number; message: string } | null>(null);

  // Modal Kelola Summary Tahunan (Neon PostgreSQL)
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [editingStat, setEditingStat] = useState<PerkaraStatTahun | null>(null);
  const [savingEdit, setSavingEdit] = useState<boolean>(false);
  const [editFeedback, setEditFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const canEditSummary = userRole === 'admin' || userRole === 'penginput';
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

  const openEditModal = () => {
    const defaultItem =
      perkaraData[perkaraData.length - 1] || {
        tahun: rolling.currentYear,
        korupsi: { lid: 0, dikKejaksaan: 0, dikKepolisian: 0, tut: 0 },
        narkotika: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
        terorisme: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
        perhatianMasyarakat: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
        isLocked: false
      };
    setEditingStat(JSON.parse(JSON.stringify(defaultItem)));
    setEditFeedback(null);
    setShowEditModal(true);
  };

  const handleSelectEditYear = (tahun: number) => {
    const found = perkaraData.find((d) => d.tahun === tahun);
    if (found) {
      setEditingStat(JSON.parse(JSON.stringify(found)));
    } else {
      setEditingStat({
        tahun,
        korupsi: { lid: 0, dikKejaksaan: 0, dikKepolisian: 0, tut: 0 },
        narkotika: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
        terorisme: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
        perhatianMasyarakat: { spdp: 0, tahap1: 0, tahap2: 0, tut: 0 },
        isLocked: tahun < rolling.currentYear
      });
    }
    setEditFeedback(null);
  };

  const handleSaveEditStat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStat) return;
    setSavingEdit(true);
    setEditFeedback(null);
    try {
      const res = await provider.saveSummaryYear(editingStat);
      setEditFeedback({ ok: res.success, text: res.message });
      if (res.success) {
        await loadData(false);
      }
    } finally {
      setSavingEdit(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [tahunFilter.mulai, tahunFilter.selesai]);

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

  const hasAppData = penkumList && penkumList.length > 0;
  const activeKecamatanChartData = (sumberDataKecamatan === 'aplikasi' && hasAppData)
    ? appKecamatanData
    : kecamatanData;

  return (
    <div className="space-y-6 print:space-y-2">
      
      {/* 1. Header Banner D.IN.11 & Status Rolling 5 Tahun + Neon DB (Layar saja; cetak pakai PrintHeaderA4 agar muat Halaman 1) */}
      <div className="bg-[#202D34] p-4 sm:p-5 rounded-lg border border-[#374853] shadow-sm space-y-4 print:hidden">
        
        {/* Title Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-[#2B3A42]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-[#8DC21F] text-[#1B292F] text-xs font-mono font-extrabold px-2 py-0.5 rounded">
                SLIDE D.IN.11
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-[#8DC21F] uppercase tracking-wide">
                GRAFIK SUMMARY PENANGANAN PERKARA KEJARI TABANAN
              </h2>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
                cmsStatus.dbConnected
                  ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-800 text-slate-300 border-slate-600'
              }`}>
                {cmsStatus.dbConnected ? 'Neon DB Terhubung' : 'Mode Arsip Lokal'}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1 max-w-3xl">
              Rentang otomatis 5 tahun ke belakang (<strong>{rolling.startYear}–{rolling.currentYear}</strong>). Tahun historis ({rolling.startYear}–{rolling.currentYear - 1}) terkunci tetap, sedangkan tahun berjalan (<strong>{rolling.currentYear}</strong>) disinkronkan dari <strong>CMS Publik Kejaksaan RI</strong> dan disimpan ke database Neon PostgreSQL.
            </p>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 text-xs print:hidden">
            {/* Periode filter dinamis */}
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
                {yearOptions.slice(0, -1).map((y) => (
                  <option key={y} value={y} className="bg-[#202D34]">{y}</option>
                ))}
              </select>
              <span className="text-slate-400">s/d</span>
              <select
                value={tahunFilter.selesai}
                onChange={(e) => {
                  const nextSelesai = Number(e.target.value);
                  setTahunFilter({
                    mulai: Math.min(tahunFilter.mulai, nextSelesai),
                    selesai: nextSelesai
                  });
                }}
                className="bg-transparent text-slate-200 font-mono font-bold focus:outline-none"
              >
                {yearOptions.slice(1).map((y) => (
                  <option key={y} value={y} className="bg-[#202D34]">{y}</option>
                ))}
              </select>
            </div>

            {/* Tombol Kelola Summary (Neon DB) */}
            {canEditSummary && (
              <button
                onClick={openEditModal}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2B3A42] hover:bg-[#344650] text-slate-100 border border-[#3E525E] rounded-md transition-colors font-semibold"
                title="Edit atau kunci summary tahunan di database Neon PostgreSQL"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#8DC21F]" />
                <span>Kelola Summary</span>
              </button>
            )}

            {/* Tombol Refresh Summary Tahun Berjalan */}
            <button
              onClick={() => loadData(true)}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2B3A42] hover:bg-[#344650] text-slate-200 border border-[#3E525E] rounded-md transition-colors"
              title={`Sinkronkan Ulang Summary ${rolling.currentYear} dengan CMS Kejaksaan`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#8DC21F]' : ''}`} />
              <span className="font-semibold">Sinkronkan {rolling.currentYear}</span>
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
          {/* Label Periode khusus Cetakan A4 */}
          <div className="hidden print:block text-[10.5px] font-mono font-bold text-slate-700">
            Periode Cetak: {tahunFilter.mulai} s/d {tahunFilter.selesai} · Satker 22.08.00 (Kejari Tabanan)
          </div>
        </div>

        {/* 2. Banner Status Summary */}
        {cmsStatus.source === 'historical' || (cmsStatus.source === 'neon_db' && !cmsStatus.isDown) ? (
          <div className="bg-sky-950/40 border border-sky-500/50 rounded-lg p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-sky-400 shrink-0" />
              <div className="space-y-0.5 text-sky-200">
                <div className="flex items-center gap-2">
                  <strong className="text-sky-300">
                    {cmsStatus.dbConnected ? 'Summary Tersinkron dari Database Neon:' : 'Data Historis Tetap:'}
                  </strong>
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
                    FALLBACK CACHE {rolling.currentYear} AKTIF: Server CMS Publik Kejaksaan RI Sedang Offline / Down
                  </span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-amber-900/80 text-amber-200 border border-amber-500/50">
                    {cmsStatus.dbConnected ? 'Tersimpan di Neon DB' : 'Arsip Lokal'}
                  </span>
                </div>
                <p className="text-[11.5px] text-amber-200/90">
                  {cmsStatus.message}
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
                  <strong className="text-emerald-300">Summary {rolling.currentYear} Tersinkron Live ke CMS Publik Kejaksaan RI:</strong>
                  <span className="font-mono text-[11px] bg-emerald-900/60 px-1.5 py-0.2 rounded text-emerald-300 border border-emerald-500/30">
                    Satker {cmsStatus.satker} · {cmsStatus.satkerName}
                  </span>
                </div>
                <p className="text-[11px] text-emerald-200/90">
                  {cmsStatus.latencyMs ? `Respons: ${cmsStatus.latencyMs} ms · ` : ''}
                  {cmsStatus.message}
                </p>
              </div>
            </div>

            <span className="text-[10px] font-mono text-emerald-300/70 shrink-0">
              Rolling 5 Tahun ({rolling.startYear}–{rolling.currentYear})
            </span>
          </div>
        )}

        {/* Feedback Health Check Test */}
        {healthResult && (
          <div className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 print:hidden ${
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

      {/* Strip Info Ringkas khusus Cetakan A4 Halaman 1 */}
      <div className="hidden print:flex items-center justify-between text-[10px] font-mono font-semibold text-slate-700 border-b border-slate-300 pb-1">
        <span>Periode Statistik: {tahunFilter.mulai} s.d. {tahunFilter.selesai} (5 Tahun)</span>
        <span>Satker 22.08.00 Kejari Tabanan · Sumber: {cmsStatus.dbConnected ? 'Neon DB & CMS Kejaksaan RI' : 'Arsip Resmi'}</span>
      </div>

      {/* 3. EMPAT GRAFIK BATANG D.IN.11 & HORIZONTAL PER KECAMATAN */}
      <div className="space-y-6 print:space-y-2">
        <div className="grid grid-cols-1 lg:grid-cols-2 print:grid-cols-2 gap-5 print:gap-2.5">
          
          {/* 1. Grafik Korupsi */}
          <div className="bg-[#202D34] p-4 print:p-2 rounded-lg border border-[#374853] shadow-md space-y-3 print:space-y-1 print-avoid-break">
            <div className="flex items-center justify-between pb-2 print:pb-1 border-b border-[#2B3A42]">
              <h3 className="text-xs print:text-[10.5px] font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                1. Tindak Pidana Korupsi (Tipikor)
              </h3>
              <span className="text-[10px] print:text-[9px] text-slate-400 font-mono">Lid · Dik Kejaksaan · Dik Polri · Tut</span>
            </div>
            <div className="h-64 w-full print:hidden">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartKorupsi} margin={{ top: 15, right: 15, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374853" opacity={0.5} />
                  <XAxis dataKey="tahun" stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} />
                  <YAxis stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#1E293B', borderColor: '#EF4444', borderRadius: '6px', fontSize: '11px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="Lid" fill="#F87171" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="Dik Kejaksaan" fill="#DC2626" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="Dik Kepolisian" fill="#FB923C" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="Penuntutan" fill="#8DC21F" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="hidden print:block print-chart-svg">
              <BarChart width={450} height={142} data={chartKorupsi} margin={{ top: 14, right: 12, left: -12, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                <XAxis dataKey="tahun" stroke="#475569" tick={{ fill: '#0F172A', fontSize: 10, fontWeight: 600 }} />
                <YAxis stroke="#475569" tick={{ fill: '#0F172A', fontSize: 10 }} allowDecimals={false} />
                <Bar dataKey="Lid" fill="#E11D48" radius={[2, 2, 0, 0]} isAnimationActive={false}>
                  <LabelList dataKey="Lid" position="top" style={{ fill: '#0F172A', fontSize: 8.5, fontWeight: 700 }} />
                </Bar>
                <Bar dataKey="Dik Kejaksaan" fill="#B91C1C" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="Dik Kepolisian" fill="#EA580C" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="Penuntutan" fill="#65A30D" radius={[2, 2, 0, 0]} isAnimationActive={false}>
                  <LabelList dataKey="Penuntutan" position="top" style={{ fill: '#0F172A', fontSize: 8.5, fontWeight: 700 }} />
                </Bar>
              </BarChart>
              <div className="flex flex-wrap items-center justify-center gap-3 text-[9px] font-semibold text-slate-900 pt-0.5">
                <span className="flex items-center gap-1"><span className="w-2 h-2 inline-block bg-[#E11D48]" /> Lid</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 inline-block bg-[#B91C1C]" /> Dik Kejaksaan</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 inline-block bg-[#EA580C]" /> Dik Kepolisian</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 inline-block bg-[#65A30D]" /> Penuntutan</span>
              </div>
            </div>
          </div>

          {/* 2. Grafik Narkotika */}
          <div className="bg-[#202D34] p-4 print:p-2 rounded-lg border border-[#374853] shadow-md space-y-3 print:space-y-1 print-avoid-break">
            <div className="flex items-center justify-between pb-2 print:pb-1 border-b border-[#2B3A42]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <h3 className="text-xs print:text-[10.5px] font-bold text-white uppercase tracking-wider">
                  2. Narkotika dan Zat Adiktif Lainnya
                </h3>
                <span className="text-[10px] font-mono bg-emerald-950 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.2 rounded font-bold print:hidden">
                  CMS {rolling.currentYear}
                </span>
              </div>
              <span className="text-[10px] print:text-[9px] text-slate-400 font-mono">SPDP · Tahap I · Tahap II · Tut</span>
            </div>
            <div className="h-64 w-full print:hidden">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartNarkotika} margin={{ top: 15, right: 15, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374853" opacity={0.5} />
                  <XAxis dataKey="tahun" stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} />
                  <YAxis stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#1E293B', borderColor: '#10B981', borderRadius: '6px', fontSize: '11px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="SPDP" fill="#34D399" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="Tahap I" fill="#059669" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="Tahap II" fill="#38BDF8" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="Penuntutan" fill="#8DC21F" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="hidden print:block print-chart-svg">
              <BarChart width={450} height={142} data={chartNarkotika} margin={{ top: 14, right: 12, left: -12, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                <XAxis dataKey="tahun" stroke="#475569" tick={{ fill: '#0F172A', fontSize: 10, fontWeight: 600 }} />
                <YAxis stroke="#475569" tick={{ fill: '#0F172A', fontSize: 10 }} allowDecimals={false} />
                <Bar dataKey="SPDP" fill="#10B981" radius={[2, 2, 0, 0]} isAnimationActive={false}>
                  <LabelList dataKey="SPDP" position="top" style={{ fill: '#0F172A', fontSize: 8.5, fontWeight: 700 }} />
                </Bar>
                <Bar dataKey="Tahap I" fill="#047857" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="Tahap II" fill="#0284C7" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="Penuntutan" fill="#65A30D" radius={[2, 2, 0, 0]} isAnimationActive={false}>
                  <LabelList dataKey="Penuntutan" position="top" style={{ fill: '#0F172A', fontSize: 8.5, fontWeight: 700 }} />
                </Bar>
              </BarChart>
              <div className="flex flex-wrap items-center justify-center gap-3 text-[9px] font-semibold text-slate-900 pt-0.5">
                <span className="flex items-center gap-1"><span className="w-2 h-2 inline-block bg-[#10B981]" /> SPDP</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 inline-block bg-[#047857]" /> Tahap I</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 inline-block bg-[#0284C7]" /> Tahap II</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 inline-block bg-[#65A30D]" /> Penuntutan</span>
              </div>
            </div>
          </div>

          {/* 3. Grafik Terorisme */}
          <div className="bg-[#202D34] p-4 print:p-2 rounded-lg border border-[#374853] shadow-md space-y-3 print:space-y-1 print-avoid-break">
            <div className="flex items-center justify-between pb-2 print:pb-1 border-b border-[#2B3A42]">
              <h3 className="text-xs print:text-[10.5px] font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span>
                3. Tindak Pidana Terorisme
              </h3>
              <span className="text-[10px] print:text-[9px] text-slate-400 font-mono">Wilayah Kondusif (Nihil)</span>
            </div>
            <div className="h-64 w-full print:hidden">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartTerorisme} margin={{ top: 15, right: 15, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374853" opacity={0.5} />
                  <XAxis dataKey="tahun" stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} />
                  <YAxis stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} domain={[0, 4]} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#1E293B', borderColor: '#A855F7', borderRadius: '6px', fontSize: '11px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="SPDP" fill="#C084FC" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="Tahap I" fill="#9333EA" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="Tahap II" fill="#38BDF8" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="Penuntutan" fill="#8DC21F" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="hidden print:block print-chart-svg">
              <BarChart width={450} height={142} data={chartTerorisme} margin={{ top: 14, right: 12, left: -12, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                <XAxis dataKey="tahun" stroke="#475569" tick={{ fill: '#0F172A', fontSize: 10, fontWeight: 600 }} />
                <YAxis stroke="#475569" tick={{ fill: '#0F172A', fontSize: 10 }} domain={[0, 4]} allowDecimals={false} />
                <Bar dataKey="SPDP" fill="#A855F7" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="Tahap I" fill="#7E22CE" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="Tahap II" fill="#0284C7" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="Penuntutan" fill="#65A30D" radius={[2, 2, 0, 0]} isAnimationActive={false} />
              </BarChart>
              <div className="flex flex-wrap items-center justify-center gap-3 text-[9px] font-semibold text-slate-900 pt-0.5">
                <span className="flex items-center gap-1"><span className="w-2 h-2 inline-block bg-[#A855F7]" /> SPDP</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 inline-block bg-[#7E22CE]" /> Tahap I</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 inline-block bg-[#0284C7]" /> Tahap II</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 inline-block bg-[#65A30D]" /> Penuntutan</span>
              </div>
            </div>
          </div>

          {/* 4. Grafik Perkara Menarik Perhatian Masyarakat */}
          <div className="bg-[#202D34] p-4 print:p-2 rounded-lg border border-[#374853] shadow-md space-y-3 print:space-y-1 print-avoid-break">
            <div className="flex items-center justify-between pb-2 print:pb-1 border-b border-[#2B3A42]">
              <h3 className="text-xs print:text-[10.5px] font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                4. Perkara Menarik Perhatian Masyarakat
              </h3>
              <span className="text-[10px] print:text-[9px] text-slate-400 font-mono">SPDP · Tahap I · Tahap II · Tut</span>
            </div>
            <div className="h-64 w-full print:hidden">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartPerhatian} margin={{ top: 15, right: 15, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374853" opacity={0.5} />
                  <XAxis dataKey="tahun" stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} />
                  <YAxis stroke="#94A3B8" tick={{ fill: '#CBD5E1', fontSize: 11 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#1E293B', borderColor: '#F59E0B', borderRadius: '6px', fontSize: '11px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="SPDP" fill="#FCD34D" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="Tahap I" fill="#D97706" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="Tahap II" fill="#38BDF8" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="Penuntutan" fill="#8DC21F" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="hidden print:block print-chart-svg">
              <BarChart width={450} height={142} data={chartPerhatian} margin={{ top: 14, right: 12, left: -12, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
                <XAxis dataKey="tahun" stroke="#475569" tick={{ fill: '#0F172A', fontSize: 10, fontWeight: 600 }} />
                <YAxis stroke="#475569" tick={{ fill: '#0F172A', fontSize: 10 }} allowDecimals={false} />
                <Bar dataKey="SPDP" fill="#F59E0B" radius={[2, 2, 0, 0]} isAnimationActive={false}>
                  <LabelList dataKey="SPDP" position="top" style={{ fill: '#0F172A', fontSize: 8.5, fontWeight: 700 }} />
                </Bar>
                <Bar dataKey="Tahap I" fill="#B45309" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="Tahap II" fill="#0284C7" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="Penuntutan" fill="#65A30D" radius={[2, 2, 0, 0]} isAnimationActive={false}>
                  <LabelList dataKey="Penuntutan" position="top" style={{ fill: '#0F172A', fontSize: 8.5, fontWeight: 700 }} />
                </Bar>
              </BarChart>
              <div className="flex flex-wrap items-center justify-center gap-3 text-[9px] font-semibold text-slate-900 pt-0.5">
                <span className="flex items-center gap-1"><span className="w-2 h-2 inline-block bg-[#F59E0B]" /> SPDP</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 inline-block bg-[#B45309]" /> Tahap I</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 inline-block bg-[#0284C7]" /> Tahap II</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 inline-block bg-[#65A30D]" /> Penuntutan</span>
              </div>
            </div>
          </div>

        </div>

        {/* 5. Halaman 2 Cetakan A4: Grafik Batang Horizontal 10 Kecamatan + Lampiran Angka */}
        <div className="space-y-4 print:space-y-2.5 print-page-break">
          <div className="bg-[#202D34] p-5 print:p-2.5 rounded-lg border border-[#374853] shadow-md space-y-4 print:space-y-1.5 print-avoid-break">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 print:pb-1 border-b border-[#2B3A42]">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs sm:text-sm print:text-xs font-bold text-white uppercase tracking-wider">
                    Sebaran Kegiatan Penkum & Luhkum per 10 Kecamatan (Grafik Horizontal)
                  </h3>
                  <span className="text-xs print:text-[10px] font-mono font-bold text-[#8DC21F] bg-[#8DC21F]/10 px-2 py-0.5 rounded border border-[#8DC21F]/30">
                    10 Wilayah
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 print:hidden">
                  Distribusi intensitas pembinaan kesadaran hukum masyarakat pada masing-masing kecamatan di Kabupaten Tabanan.
                </p>
              </div>

              <div className="flex items-center gap-1.5 bg-[#1B292F] p-1 rounded-md border border-[#374853] text-xs print:hidden">
                <button
                  type="button"
                  onClick={() => setSumberDataKecamatan('aplikasi')}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors flex items-center gap-1.5 ${
                    sumberDataKecamatan === 'aplikasi'
                      ? 'bg-[#8DC21F] text-[#1B292F] font-bold shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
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
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>Summary CMS Kejaksaan</span>
                </button>
              </div>
            </div>

            <div className="bg-[#1A262D] p-3 rounded-lg border border-[#32434D] flex items-start gap-2.5 text-[11px] text-slate-300 print:hidden">
              <Info className="w-4 h-4 text-[#8DC21F] shrink-0 mt-0.5" />
              <div className="space-y-0.5 leading-relaxed">
                <p>
                  <strong className="text-white">Asal Sumber Data: </strong>
                  {sumberDataKecamatan === 'aplikasi'
                    ? `Dihitung secara otomatis dari data tabel Penerangan & Penyuluhan Hukum (Slide D.IN.7 & D.IN.8) berdasarkan kolom 'Kecamatan' yang diinput oleh petugas (${penkumList.length} data tersimpan).`
                    : `Diagregasi dari summary sebaran wilayah perkara CMS Tabanan (Satker 22.08.00) tahun ${rolling.currentYear} pada 10 kecamatan Kabupaten Tabanan.`}
                </p>
              </div>
            </div>

            <div className="h-80 w-full print:hidden">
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
                  <Bar dataKey="penkum" fill="#8DC21F" name="Penerangan Hukum" radius={[0, 4, 4, 0]} isAnimationActive={false} />
                  <Bar dataKey="luhkum" fill="#38BDF8" name="Penyuluhan Hukum" radius={[0, 4, 4, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="hidden print:block print-chart-svg">
              <BarChart
                layout="vertical"
                width={880}
                height={220}
                data={activeKecamatanChartData}
                margin={{ top: 6, right: 30, left: 24, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" horizontal={false} />
                <XAxis type="number" stroke="#475569" tick={{ fill: '#0F172A', fontSize: 10 }} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="kecamatan"
                  stroke="#475569"
                  tick={{ fill: '#0F172A', fontSize: 10, fontWeight: 600 }}
                  width={110}
                />
                <Bar dataKey="penkum" fill="#65A30D" name="Penerangan Hukum" radius={[0, 3, 3, 0]} isAnimationActive={false}>
                  <LabelList dataKey="penkum" position="right" style={{ fill: '#0F172A', fontSize: 9, fontWeight: 700 }} />
                </Bar>
                <Bar dataKey="luhkum" fill="#0284C7" name="Penyuluhan Hukum" radius={[0, 3, 3, 0]} isAnimationActive={false}>
                  <LabelList dataKey="luhkum" position="right" style={{ fill: '#0F172A', fontSize: 9, fontWeight: 700 }} />
                </Bar>
              </BarChart>
              <div className="flex flex-wrap items-center justify-center gap-4 text-[10px] font-semibold text-slate-900 pt-1">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 inline-block rounded-xs bg-[#65A30D]" /> Penerangan Hukum
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 inline-block rounded-xs bg-[#0284C7]" /> Penyuluhan Hukum
                </span>
              </div>
            </div>
          </div>

          {/* Tabel Angka Summary Perkara khusus Cetakan A4 */}
          <div className="hidden print:block print-avoid-break">
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-900 mb-1">
              Lampiran Angka Rekapitulasi Perkara ({tahunFilter.mulai}–{tahunFilter.selesai})
            </h4>
          <table className="w-full border-collapse border border-slate-500 text-[9.5px]">
            <thead>
              <tr className="bg-[#8DC21F] text-[#1B292F] font-extrabold">
                <th rowSpan={2} className="border border-slate-600 px-2 py-1 text-center">TAHUN</th>
                <th colSpan={4} className="border border-slate-600 px-1 py-1 text-center">TIPIKOR</th>
                <th colSpan={4} className="border border-slate-600 px-1 py-1 text-center">NARKOTIKA</th>
                <th colSpan={4} className="border border-slate-600 px-1 py-1 text-center">TERORISME</th>
                <th colSpan={4} className="border border-slate-600 px-1 py-1 text-center">PERHATIAN MASYARAKAT</th>
              </tr>
              <tr className="bg-[#DCE9D0] text-[#1B292F] font-bold text-[8.5px]">
                <th className="border border-slate-500 px-1 py-0.5 text-center">Lid</th>
                <th className="border border-slate-500 px-1 py-0.5 text-center">Dik J</th>
                <th className="border border-slate-500 px-1 py-0.5 text-center">Dik P</th>
                <th className="border border-slate-500 px-1 py-0.5 text-center">Tut</th>
                <th className="border border-slate-500 px-1 py-0.5 text-center">SPDP</th>
                <th className="border border-slate-500 px-1 py-0.5 text-center">Thp I</th>
                <th className="border border-slate-500 px-1 py-0.5 text-center">Thp II</th>
                <th className="border border-slate-500 px-1 py-0.5 text-center">Tut</th>
                <th className="border border-slate-500 px-1 py-0.5 text-center">SPDP</th>
                <th className="border border-slate-500 px-1 py-0.5 text-center">Thp I</th>
                <th className="border border-slate-500 px-1 py-0.5 text-center">Thp II</th>
                <th className="border border-slate-500 px-1 py-0.5 text-center">Tut</th>
                <th className="border border-slate-500 px-1 py-0.5 text-center">SPDP</th>
                <th className="border border-slate-500 px-1 py-0.5 text-center">Thp I</th>
                <th className="border border-slate-500 px-1 py-0.5 text-center">Thp II</th>
                <th className="border border-slate-500 px-1 py-0.5 text-center">Tut</th>
              </tr>
            </thead>
            <tbody>
              {perkaraData.map((row, idx) => (
                <tr key={row.tahun} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'} font-mono text-center`}>
                  <td className="border border-slate-400 px-2 py-1 font-bold">{row.tahun}</td>
                  <td className="border border-slate-400 px-1 py-1">{row.korupsi.lid}</td>
                  <td className="border border-slate-400 px-1 py-1">{row.korupsi.dikKejaksaan}</td>
                  <td className="border border-slate-400 px-1 py-1">{row.korupsi.dikKepolisian}</td>
                  <td className="border border-slate-400 px-1 py-1 font-bold">{row.korupsi.tut}</td>
                  <td className="border border-slate-400 px-1 py-1">{row.narkotika.spdp}</td>
                  <td className="border border-slate-400 px-1 py-1">{row.narkotika.tahap1}</td>
                  <td className="border border-slate-400 px-1 py-1">{row.narkotika.tahap2}</td>
                  <td className="border border-slate-400 px-1 py-1 font-bold">{row.narkotika.tut}</td>
                  <td className="border border-slate-400 px-1 py-1">{row.terorisme.spdp}</td>
                  <td className="border border-slate-400 px-1 py-1">{row.terorisme.tahap1}</td>
                  <td className="border border-slate-400 px-1 py-1">{row.terorisme.tahap2}</td>
                  <td className="border border-slate-400 px-1 py-1 font-bold">{row.terorisme.tut}</td>
                  <td className="border border-slate-400 px-1 py-1">{row.perhatianMasyarakat.spdp}</td>
                  <td className="border border-slate-400 px-1 py-1">{row.perhatianMasyarakat.tahap1}</td>
                  <td className="border border-slate-400 px-1 py-1">{row.perhatianMasyarakat.tahap2}</td>
                  <td className="border border-slate-400 px-1 py-1 font-bold">{row.perhatianMasyarakat.tut}</td>
                </tr>
              ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 4. MODAL KELOLA SUMMARY TAHUNAN (NEON POSTGRESQL) */}
      {showEditModal && editingStat && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#202D34] border border-[#3E525E] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#2B3A42] bg-[#1A262D]">
              <div>
                <h3 className="text-sm font-extrabold text-[#8DC21F] uppercase tracking-wide">
                  Kelola Summary Perkara Tahunan (Neon PostgreSQL)
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Perbarui angka summary per tahun dan kunci tahun yang telah selesai agar tidak berubah saat pergantian tahun.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-[#2B3A42]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditStat} className="p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1A262D] p-3 rounded-lg border border-[#32434D]">
                <div className="flex items-center gap-2">
                  <label className="font-semibold text-slate-300">Pilih Tahun:</label>
                  <select
                    value={editingStat.tahun}
                    onChange={(e) => handleSelectEditYear(Number(e.target.value))}
                    className="bg-[#2B3A42] border border-[#3E525E] text-white font-mono font-bold px-2.5 py-1.5 rounded-md focus:outline-none focus:border-[#8DC21F]"
                  >
                    {yearOptions.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 cursor-pointer select-none text-slate-200">
                  <input
                    type="checkbox"
                    checked={Boolean(editingStat.isLocked)}
                    onChange={(e) => setEditingStat({ ...editingStat, isLocked: e.target.checked })}
                    className="accent-[#8DC21F] w-4 h-4"
                  />
                  <span>Kunci Tahun Ini (Tahan Timpa CMS)</span>
                </label>
              </div>

              {editFeedback && (
                <div className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                  editFeedback.ok
                    ? 'bg-emerald-950/50 border-emerald-500/50 text-emerald-200'
                    : 'bg-rose-950/50 border-rose-500/50 text-rose-200'
                }`}>
                  {editFeedback.ok ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />}
                  <span>{editFeedback.text}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Korupsi */}
                <div className="bg-[#1A262D] p-3 rounded-lg border border-[#32434D] space-y-2">
                  <div className="font-bold text-rose-300 uppercase text-[11px]">1. Tindak Pidana Korupsi</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['lid', 'dikKejaksaan', 'dikKepolisian', 'tut'] as const).map((field) => (
                      <label key={field} className="block">
                        <span className="text-[10px] text-slate-400 uppercase">{field}</span>
                        <input
                          type="number"
                          min={0}
                          value={editingStat.korupsi[field]}
                          onChange={(e) =>
                            setEditingStat({
                              ...editingStat,
                              korupsi: { ...editingStat.korupsi, [field]: Number(e.target.value) || 0 }
                            })
                          }
                          className="mt-0.5 w-full bg-[#2B3A42] border border-[#3E525E] rounded px-2 py-1 text-white font-mono"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Narkotika */}
                <div className="bg-[#1A262D] p-3 rounded-lg border border-[#32434D] space-y-2">
                  <div className="font-bold text-emerald-300 uppercase text-[11px]">2. Narkotika & Zat Adiktif</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['spdp', 'tahap1', 'tahap2', 'tut'] as const).map((field) => (
                      <label key={field} className="block">
                        <span className="text-[10px] text-slate-400 uppercase">{field}</span>
                        <input
                          type="number"
                          min={0}
                          value={editingStat.narkotika[field]}
                          onChange={(e) =>
                            setEditingStat({
                              ...editingStat,
                              narkotika: { ...editingStat.narkotika, [field]: Number(e.target.value) || 0 }
                            })
                          }
                          className="mt-0.5 w-full bg-[#2B3A42] border border-[#3E525E] rounded px-2 py-1 text-white font-mono"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Terorisme */}
                <div className="bg-[#1A262D] p-3 rounded-lg border border-[#32434D] space-y-2">
                  <div className="font-bold text-purple-300 uppercase text-[11px]">3. Tindak Pidana Terorisme</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['spdp', 'tahap1', 'tahap2', 'tut'] as const).map((field) => (
                      <label key={field} className="block">
                        <span className="text-[10px] text-slate-400 uppercase">{field}</span>
                        <input
                          type="number"
                          min={0}
                          value={editingStat.terorisme[field]}
                          onChange={(e) =>
                            setEditingStat({
                              ...editingStat,
                              terorisme: { ...editingStat.terorisme, [field]: Number(e.target.value) || 0 }
                            })
                          }
                          className="mt-0.5 w-full bg-[#2B3A42] border border-[#3E525E] rounded px-2 py-1 text-white font-mono"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Perhatian Masyarakat */}
                <div className="bg-[#1A262D] p-3 rounded-lg border border-[#32434D] space-y-2">
                  <div className="font-bold text-amber-300 uppercase text-[11px]">4. Perhatian Masyarakat</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['spdp', 'tahap1', 'tahap2', 'tut'] as const).map((field) => (
                      <label key={field} className="block">
                        <span className="text-[10px] text-slate-400 uppercase">{field}</span>
                        <input
                          type="number"
                          min={0}
                          value={editingStat.perhatianMasyarakat[field]}
                          onChange={(e) =>
                            setEditingStat({
                              ...editingStat,
                              perhatianMasyarakat: {
                                ...editingStat.perhatianMasyarakat,
                                [field]: Number(e.target.value) || 0
                              }
                            })
                          }
                          className="mt-0.5 w-full bg-[#2B3A42] border border-[#3E525E] rounded px-2 py-1 text-white font-mono"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#2B3A42]">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 rounded-md bg-[#2B3A42] hover:bg-[#344650] text-slate-200 font-semibold"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-md bg-[#8DC21F] hover:bg-[#9dd824] text-[#1B292F] font-bold flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingEdit ? 'Menyimpan...' : 'Simpan ke Neon DB'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default GrafikPerkara;
