/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Modal Pengaturan Cetak ke Kertas A4
 * Mendukung Cetak Halaman Aktif & Cetak Laporan Lengkap Multi-Halaman
 */

import React, { useState, useEffect } from 'react';
import { Printer, X, FileText, Layers, CheckSquare, Square } from 'lucide-react';
import { BidangIntelijen, BIDANG_CONFIG } from '../config/symbols.config';

export type PrintScope = 'active' | 'full';
export type PrintOrientation = 'portrait' | 'landscape';

export interface FullReportSections {
  ringkasan: boolean;
  bidangList: BidangIntelijen[];
  penkum: boolean;
  perkara: boolean;
}

export interface PrintA4Options {
  scope: PrintScope;
  orientation: PrintOrientation;
  includeKop: boolean;
  includeSignature: boolean;
  sections: FullReportSections;
}

interface PrintA4ModalProps {
  isOpen: boolean;
  activeTab: string;
  selectedBidang: BidangIntelijen;
  defaultOrientation: PrintOrientation;
  onClose: () => void;
  onConfirmPrint: (options: PrintA4Options) => void;
}

const TAB_LABELS: Record<string, { kode: string; nama: string }> = {
  dashboard: { kode: 'D.IN.1–D.IN.11', nama: 'Ringkasan Papan Data Intelijen' },
  'tabel-bidang': { kode: 'D.IN.1–D.IN.6', nama: 'Tabel SIADIBIBAM Bidang Aktif' },
  peta: { kode: 'D.IN.2', nama: 'Peta Sebaran Potensi Wilayah Tabanan' },
  penkum: { kode: 'D.IN.7–D.IN.8', nama: 'Penerangan & Penyuluhan Hukum' },
  'grafik-penkum': { kode: 'D.IN.9', nama: 'Grafik Target vs Realisasi Penkum' },
  'grafik-perkara': { kode: 'D.IN.11', nama: 'Grafik Summary Perkara 5 Tahun' }
};

export const PrintA4Modal: React.FC<PrintA4ModalProps> = ({
  isOpen,
  activeTab,
  selectedBidang,
  defaultOrientation,
  onClose,
  onConfirmPrint
}) => {
  const allBidang = Object.keys(BIDANG_CONFIG) as BidangIntelijen[];

  const [scope, setScope] = useState<PrintScope>('active');
  const [orientation, setOrientation] = useState<PrintOrientation>(defaultOrientation);
  const [includeKop, setIncludeKop] = useState<boolean>(true);
  const [includeSignature, setIncludeSignature] = useState<boolean>(true);
  const [sections, setSections] = useState<FullReportSections>({
    ringkasan: true,
    bidangList: allBidang,
    penkum: true,
    perkara: true
  });

  useEffect(() => {
    if (isOpen) {
      setOrientation(defaultOrientation);
    }
  }, [isOpen, defaultOrientation]);

  if (!isOpen) return null;

  const activeInfo = TAB_LABELS[activeTab] || { kode: 'D.IN', nama: 'Halaman Aktif' };

  const toggleBidang = (b: BidangIntelijen) => {
    setSections((prev) => {
      const exists = prev.bidangList.includes(b);
      return {
        ...prev,
        bidangList: exists
          ? prev.bidangList.filter((x) => x !== b)
          : [...prev.bidangList, b]
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmPrint({
      scope,
      orientation,
      includeKop,
      includeSignature,
      sections
    });
  };

  return (
    <div
      className="fixed inset-0 z-[1200] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 print:hidden"
      onClick={onClose}
    >
      <div
        className="bg-[#202D34] border border-[#3E525E] rounded-xl w-full max-w-xl overflow-hidden shadow-2xl text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="bg-[#1A262D] px-5 py-4 border-b border-[#2B3A42] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#8DC21F]/15 border border-[#8DC21F]/40 flex items-center justify-center text-[#8DC21F]">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white uppercase tracking-wide">
                Pengaturan Cetak Kertas A4
              </h3>
              <p className="text-[11px] text-slate-400">
                Format dokumen resmi siap cetak atau simpan ke PDF ukuran A4 (210 × 297 mm)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-[#2B3A42]"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
          {/* 1. Pilih Cakupan Cetak */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">
              1. Pilih Data yang Akan Dicetak
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setScope('active')}
                className={`p-3 rounded-lg border text-left transition-all flex items-start gap-2.5 ${
                  scope === 'active'
                    ? 'bg-[#8DC21F]/15 border-[#8DC21F] text-white'
                    : 'bg-[#2B3A42] border-[#3E525E] text-slate-300 hover:border-slate-500'
                }`}
              >
                <FileText className={`w-4 h-4 mt-0.5 shrink-0 ${scope === 'active' ? 'text-[#8DC21F]' : 'text-slate-400'}`} />
                <div>
                  <div className="font-bold">Halaman Aktif Saat Ini</div>
                  <div className="text-[10.5px] text-slate-400 mt-0.5 leading-snug">
                    {activeInfo.kode} · {activeTab === 'tabel-bidang' ? BIDANG_CONFIG[selectedBidang].kodeSlide : activeInfo.nama}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setScope('full')}
                className={`p-3 rounded-lg border text-left transition-all flex items-start gap-2.5 ${
                  scope === 'full'
                    ? 'bg-[#8DC21F]/15 border-[#8DC21F] text-white'
                    : 'bg-[#2B3A42] border-[#3E525E] text-slate-300 hover:border-slate-500'
                }`}
              >
                <Layers className={`w-4 h-4 mt-0.5 shrink-0 ${scope === 'full' ? 'text-[#8DC21F]' : 'text-slate-400'}`} />
                <div>
                  <div className="font-bold">Laporan Lengkap A4</div>
                  <div className="text-[10.5px] text-slate-400 mt-0.5 leading-snug">
                    Gabungan Ringkasan, Semua Tabel SIADIBIBAM, Penkum, & Summary Perkara
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* 2. Pilih Orientasi Kertas A4 */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">
              2. Orientasi Kertas A4
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setOrientation('portrait')}
                className={`px-3 py-2.5 rounded-lg border flex items-center gap-3 transition-all ${
                  orientation === 'portrait'
                    ? 'bg-[#8DC21F] text-[#1B292F] border-[#8DC21F] font-bold'
                    : 'bg-[#2B3A42] text-slate-200 border-[#3E525E] hover:border-slate-500'
                }`}
              >
                <span
                  className={`w-4 h-6 rounded-xs border-2 shrink-0 ${
                    orientation === 'portrait' ? 'border-[#1B292F] bg-white/60' : 'border-slate-400'
                  }`}
                />
                <div className="text-left">
                  <div className="text-xs leading-tight">A4 Portrait (Tegak)</div>
                  <div className={`text-[10px] ${orientation === 'portrait' ? 'text-[#1B292F]/80' : 'text-slate-400'}`}>
                    210 × 297 mm
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setOrientation('landscape')}
                className={`px-3 py-2.5 rounded-lg border flex items-center gap-3 transition-all ${
                  orientation === 'landscape'
                    ? 'bg-[#8DC21F] text-[#1B292F] border-[#8DC21F] font-bold'
                    : 'bg-[#2B3A42] text-slate-200 border-[#3E525E] hover:border-slate-500'
                }`}
              >
                <span
                  className={`w-6 h-4 rounded-xs border-2 shrink-0 ${
                    orientation === 'landscape' ? 'border-[#1B292F] bg-white/60' : 'border-slate-400'
                  }`}
                />
                <div className="text-left">
                  <div className="text-xs leading-tight">A4 Landscape (Mendatar)</div>
                  <div className={`text-[10px] ${orientation === 'landscape' ? 'text-[#1B292F]/80' : 'text-slate-400'}`}>
                    297 × 210 mm · Ideal Tabel & Grafik
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* 3. Pilihan Bagian Laporan Lengkap (jika mode full) */}
          {scope === 'full' && (
            <div className="bg-[#1A262D] p-3.5 rounded-lg border border-[#32434D] space-y-2.5">
              <div className="text-[11px] font-bold text-[#8DC21F] uppercase tracking-wider">
                Bagian dalam Laporan Lengkap A4:
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setSections((p) => ({ ...p, ringkasan: !p.ringkasan }))}
                  className="flex items-center gap-2 text-left py-1 px-2 rounded bg-[#202D34] border border-[#374853]"
                >
                  {sections.ringkasan ? (
                    <CheckSquare className="w-3.5 h-3.5 text-[#8DC21F] shrink-0" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  )}
                  <span>Ringkasan Eksekutif</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSections((p) => ({ ...p, penkum: !p.penkum }))}
                  className="flex items-center gap-2 text-left py-1 px-2 rounded bg-[#202D34] border border-[#374853]"
                >
                  {sections.penkum ? (
                    <CheckSquare className="w-3.5 h-3.5 text-[#8DC21F] shrink-0" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  )}
                  <span>Penkum & Luhkum</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSections((p) => ({ ...p, perkara: !p.perkara }))}
                  className="flex items-center gap-2 text-left py-1 px-2 rounded bg-[#202D34] border border-[#374853]"
                >
                  {sections.perkara ? (
                    <CheckSquare className="w-3.5 h-3.5 text-[#8DC21F] shrink-0" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  )}
                  <span>Summary Perkara (5 Thn)</span>
                </button>
              </div>

              <div className="pt-1 border-t border-[#2B3A42]">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10.5px] text-slate-300 font-semibold">
                    Tabel SIADIBIBAM per Bidang:
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSections((p) => ({
                        ...p,
                        bidangList: p.bidangList.length === allBidang.length ? [] : allBidang
                      }))
                    }
                    className="text-[10px] text-[#8DC21F] hover:underline font-semibold"
                  >
                    {sections.bidangList.length === allBidang.length ? 'Kosongkan Semua' : 'Pilih Semua Bidang'}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {allBidang.map((b) => {
                    const checked = sections.bidangList.includes(b);
                    return (
                      <button
                        key={b}
                        type="button"
                        onClick={() => toggleBidang(b)}
                        className="flex items-center gap-2 text-left py-1 px-2 rounded bg-[#202D34] border border-[#374853] text-[11px]"
                      >
                        {checked ? (
                          <CheckSquare className="w-3.5 h-3.5 text-[#8DC21F] shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        )}
                        <span className="font-mono font-bold text-[#8DC21F] shrink-0">
                          {BIDANG_CONFIG[b].kodeSlide}
                        </span>
                        <span className="truncate text-slate-200">{b}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 4. Elemen Resmi */}
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeKop}
                onChange={(e) => setIncludeKop(e.target.checked)}
                className="accent-[#8DC21F] w-4 h-4"
              />
              <span>Sertakan Kop Resmi Kejari Tabanan</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeSignature}
                onChange={(e) => setIncludeSignature(e.target.checked)}
                className="accent-[#8DC21F] w-4 h-4"
              />
              <span>Sertakan Blok Tanda Tangan Kasi Intel</span>
            </label>
          </div>

          <div className="bg-[#1A262D] border border-[#32434D] rounded-lg p-2.5 text-[11px] text-slate-300 leading-relaxed">
            Tip: Pada dialog cetak browser, aktifkan opsi <strong className="text-white">Background graphics / Grafis latar</strong> agar warna header hijau Kejaksaan (<span className="text-[#8DC21F] font-mono">#8DC21F</span>) dan baris tabel ikut tercetak rapi di kertas A4 atau PDF.
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#2B3A42]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md bg-[#2B3A42] hover:bg-[#344650] text-slate-200 font-semibold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-md bg-[#8DC21F] hover:bg-[#9dd824] text-[#1B292F] font-extrabold flex items-center gap-2 shadow-md"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak ke Kertas A4</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PrintA4Modal;
