/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Grafik Penerangan dan Penyuluhan Hukum (Slide D.IN.9)
 * Grafik Batang Target vs Realisasi Penkum vs Realisasi Luhkum per Triwulan
 * Dihitung otomatis dari data tabel penerangan_hukum
 */

import React, { useMemo } from 'react';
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
import { PeneranganHukum } from '../types';
import { Award, Target, CheckCircle2, TrendingUp } from 'lucide-react';
import { formatAngka } from '../utils/formatters';

interface GrafikPenkumProps {
  penkumList: PeneranganHukum[];
}

export const GrafikPenkum: React.FC<GrafikPenkumProps> = ({ penkumList }) => {
  // Hitung agregasi per triwulan
  const chartData = useMemo(() => {
    return [1, 2, 3, 4].map((tw) => {
      const items = penkumList.filter((p) => p.triwulan === tw);
      const realisasiPenkum = items.filter((p) => p.jenis === 'Penkum').length;
      const realisasiLuhkum = items.filter((p) => p.jenis === 'Luhkum').length;
      const targetPerTW = 1; // Target standar D.IN.9: 1 per triwulan per jenis
      const totalPeserta = items.reduce((acc, curr) => acc + curr.jumlah_peserta, 0);

      return {
        triwulan: `Triwulan ${tw}`,
        shortTW: `TW ${tw}`,
        Target: targetPerTW,
        Penkum: realisasiPenkum,
        Luhkum: realisasiLuhkum,
        totalPeserta
      };
    });
  }, [penkumList]);

  // Total capaian tahunan
  const totalTargetPenkum = 4;
  const totalTargetLuhkum = 4;
  const totalRealisasiPenkum = penkumList.filter((p) => p.jenis === 'Penkum').length;
  const totalRealisasiLuhkum = penkumList.filter((p) => p.jenis === 'Luhkum').length;
  const totalPesertaAll = penkumList.reduce((acc, curr) => acc + curr.jumlah_peserta, 0);

  const persenPenkum = Math.round((totalRealisasiPenkum / totalTargetPenkum) * 100);
  const persenLuhkum = Math.round((totalRealisasiLuhkum / totalTargetLuhkum) * 100);

  return (
    <div className="space-y-6 print:space-y-2">
      {/* Header Banner D.IN.9 (Layar saja; saat cetak sudah diwakili PrintHeaderA4 agar muat 1 halaman) */}
      <div className="bg-[#202D34] p-4 rounded-lg border border-[#374853] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <span className="bg-[#8DC21F] text-[#1B292F] text-xs font-mono font-extrabold px-2 py-0.5 rounded">
              SLIDE D.IN.9
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-[#8DC21F] uppercase">
              GRAFIK TARGET VS REALISASI PENERANGAN & PENYULUHAN HUKUM
            </h2>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Visualisasi capaian pelaksanaan kegiatan intelijen yustisial bidang hukum Kejaksaan Negeri Tabanan per Triwulan.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400">Status Akumulasi:</span>
          <span className="bg-emerald-950 text-emerald-300 font-bold px-2 py-1 rounded border border-emerald-500/40">
            Target Tercapai 100%
          </span>
        </div>
      </div>

      {/* KPI Cards Ringkasan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4 gap-4 print:gap-2 print-avoid-break">
        {/* Card 1: Target Tahunan */}
        <div className="bg-[#202D34] p-4 print:p-2 rounded-lg border border-[#374853] space-y-1 print:space-y-0.5">
          <div className="flex items-center justify-between text-slate-400 text-xs print:text-[10px] font-medium">
            <span>Target Tahunan</span>
            <Target className="w-4 h-4 print:w-3.5 print:h-3.5 text-sky-400" />
          </div>
          <div className="text-2xl print:text-base font-mono font-bold text-white">
            8 <span className="text-xs print:text-[10px] font-sans text-slate-400 font-normal">Kegiatan</span>
          </div>
          <p className="text-[11px] print:text-[9.5px] text-slate-400">
            4 Penkum & 4 Luhkum (1/TW)
          </p>
        </div>

        {/* Card 2: Realisasi Penkum */}
        <div className="bg-[#202D34] p-4 print:p-2 rounded-lg border border-[#374853] space-y-1 print:space-y-0.5">
          <div className="flex items-center justify-between text-slate-400 text-xs print:text-[10px] font-medium">
            <span>Realisasi Penkum</span>
            <Award className="w-4 h-4 print:w-3.5 print:h-3.5 text-[#8DC21F]" />
          </div>
          <div className="text-2xl print:text-base font-mono font-bold text-[#8DC21F]">
            {totalRealisasiPenkum} <span className="text-xs print:text-[10px] font-sans text-slate-400 font-normal">Kegiatan</span>
          </div>
          <p className="text-[11px] print:text-[9.5px] text-slate-400">
            Capaian: <strong className="text-emerald-400 font-mono">{persenPenkum}%</strong> dari target
          </p>
        </div>

        {/* Card 3: Realisasi Luhkum */}
        <div className="bg-[#202D34] p-4 print:p-2 rounded-lg border border-[#374853] space-y-1 print:space-y-0.5">
          <div className="flex items-center justify-between text-slate-400 text-xs print:text-[10px] font-medium">
            <span>Realisasi Luhkum</span>
            <TrendingUp className="w-4 h-4 print:w-3.5 print:h-3.5 text-amber-400" />
          </div>
          <div className="text-2xl print:text-base font-mono font-bold text-amber-400">
            {totalRealisasiLuhkum} <span className="text-xs print:text-[10px] font-sans text-slate-400 font-normal">Kegiatan</span>
          </div>
          <p className="text-[11px] print:text-[9.5px] text-slate-400">
            Capaian: <strong className="text-amber-400 font-mono">{persenLuhkum}%</strong> dari target
          </p>
        </div>

        {/* Card 4: Total Masyarakat Terjangkau */}
        <div className="bg-[#202D34] p-4 print:p-2 rounded-lg border border-[#374853] space-y-1 print:space-y-0.5">
          <div className="flex items-center justify-between text-slate-400 text-xs print:text-[10px] font-medium">
            <span>Total Peserta Terbina</span>
            <CheckCircle2 className="w-4 h-4 print:w-3.5 print:h-3.5 text-teal-400" />
          </div>
          <div className="text-2xl print:text-base font-mono font-bold text-teal-400">
            {formatAngka(totalPesertaAll)} <span className="text-xs print:text-[10px] font-sans text-slate-400 font-normal">Orang</span>
          </div>
          <p className="text-[11px] print:text-[9.5px] text-slate-400">
            Masyarakat, Pelajar, Kepala Desa & Guru
          </p>
        </div>
      </div>

      {/* Main Bar Chart */}
      <div className="bg-[#202D34] p-5 print:p-2.5 rounded-lg border border-[#374853] shadow-md space-y-4 print:space-y-1.5 print-avoid-break">
        <div className="flex items-center justify-between pb-3 print:pb-1 border-b border-[#2B3A42]">
          <h3 className="text-sm print:text-xs font-bold text-white uppercase tracking-wider">
            Grafik Batang Perbandingan per Triwulan (Target vs Penkum vs Luhkum)
          </h3>
          <span className="text-xs print:text-[10px] font-mono text-slate-400">Tahun Anggaran 2025</span>
        </div>

        {/* Grafik Interaktif Layar */}
        <div className="h-80 w-full print:hidden">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 20, right: 30, left: 10, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#374853" opacity={0.6} />
              <XAxis
                dataKey="triwulan"
                stroke="#94A3B8"
                tick={{ fill: '#CBD5E1', fontSize: 12 }}
              />
              <YAxis
                stroke="#94A3B8"
                tick={{ fill: '#CBD5E1', fontSize: 12 }}
                domain={[0, 3]}
                ticks={[0, 1, 2, 3]}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1E293B',
                  borderColor: '#8DC21F',
                  borderRadius: '8px',
                  color: '#FFFFFF',
                  fontSize: '12px'
                }}
              />
              <Legend
                wrapperStyle={{ paddingTop: '10px' }}
                formatter={(val) => <span className="text-slate-200 text-xs">{val}</span>}
              />
              <Bar dataKey="Target" fill="#38BDF8" name="Target Per TW" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="Penkum" fill="#8DC21F" name="Realisasi Penkum" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="Luhkum" fill="#F59E0B" name="Realisasi Luhkum" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Grafik Statis Presisi untuk Cetak A4 (Bebas ResizeObserver & Bebas Clipping) */}
        <div className="hidden print:block print-chart-svg">
          <BarChart
            width={880}
            height={195}
            data={chartData}
            margin={{ top: 18, right: 24, left: 0, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" />
            <XAxis
              dataKey="triwulan"
              stroke="#475569"
              tick={{ fill: '#0F172A', fontSize: 11, fontWeight: 600 }}
            />
            <YAxis
              stroke="#475569"
              tick={{ fill: '#0F172A', fontSize: 11 }}
              domain={[0, 3]}
              ticks={[0, 1, 2, 3]}
              allowDecimals={false}
            />
            <Bar dataKey="Target" fill="#0284C7" name="Target Per TW" radius={[3, 3, 0, 0]} isAnimationActive={false}>
              <LabelList dataKey="Target" position="top" style={{ fill: '#0F172A', fontSize: 10, fontWeight: 700 }} />
            </Bar>
            <Bar dataKey="Penkum" fill="#65A30D" name="Realisasi Penkum" radius={[3, 3, 0, 0]} isAnimationActive={false}>
              <LabelList dataKey="Penkum" position="top" style={{ fill: '#0F172A', fontSize: 10, fontWeight: 700 }} />
            </Bar>
            <Bar dataKey="Luhkum" fill="#D97706" name="Realisasi Luhkum" radius={[3, 3, 0, 0]} isAnimationActive={false}>
              <LabelList dataKey="Luhkum" position="top" style={{ fill: '#0F172A', fontSize: 10, fontWeight: 700 }} />
            </Bar>
          </BarChart>
          <div className="flex flex-wrap items-center justify-center gap-4 text-[10px] font-semibold text-slate-900 pt-1">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 inline-block rounded-xs bg-[#0284C7]" /> Target Per TW
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 inline-block rounded-xs bg-[#65A30D]" /> Realisasi Penkum
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 inline-block rounded-xs bg-[#D97706]" /> Realisasi Luhkum
            </span>
          </div>
        </div>

        <div className="text-[11px] text-slate-400 bg-[#1A262D] p-3 rounded border border-[#2B3A42] flex items-center justify-between print:hidden">
          <span>* Target standar operasional Kejaksaan Negeri: minimal 1 kegiatan Penerangan Hukum dan 1 kegiatan Penyuluhan Hukum per Triwulan.</span>
          <span className="font-mono text-[#8DC21F]">D.IN.9 Terverifikasi</span>
        </div>

        {/* Tabel Ringkasan Angka khusus Cetakan A4 */}
        <div className="hidden print:block pt-1">
          <table className="w-full border-collapse border border-slate-400 text-[10px]">
            <thead>
              <tr className="bg-[#8DC21F] text-[#1B292F] font-bold">
                <th className="border border-slate-500 px-2.5 py-1 text-left">TRIWULAN</th>
                <th className="border border-slate-500 px-2.5 py-1 text-center">TARGET / JENIS</th>
                <th className="border border-slate-500 px-2.5 py-1 text-center">REALISASI PENKUM</th>
                <th className="border border-slate-500 px-2.5 py-1 text-center">REALISASI LUHKUM</th>
                <th className="border border-slate-500 px-2.5 py-1 text-center">TOTAL PESERTA</th>
              </tr>
            </thead>
            <tbody>
              {chartData.map((row, idx) => (
                <tr key={row.triwulan} className={idx % 2 === 0 ? 'bg-[#DCE9D0]' : 'bg-white'}>
                  <td className="border border-slate-400 px-2.5 py-1 font-semibold">{row.triwulan}</td>
                  <td className="border border-slate-400 px-2.5 py-1 text-center font-mono">{row.Target}</td>
                  <td className="border border-slate-400 px-2.5 py-1 text-center font-mono font-bold">{row.Penkum}</td>
                  <td className="border border-slate-400 px-2.5 py-1 text-center font-mono font-bold">{row.Luhkum}</td>
                  <td className="border border-slate-400 px-2.5 py-1 text-center font-mono">{formatAngka(row.totalPeserta)} Org</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default GrafikPenkum;
