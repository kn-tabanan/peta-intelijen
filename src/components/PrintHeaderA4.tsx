/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Header Kop Resmi Format Slide Presentasi A4 (Tanpa Blok TTD)
 * Hanya tampil saat mode cetak (@media print / hidden print:block)
 */

import React from 'react';

const KEJAKSAAN_LOGO_URL = '/assets/aistudio/Kejaksaan_Agung_Republik_Indonesia_new_logo_0f5a8219.png';

interface PrintHeaderA4Props {
  judulDokumen: string;
  kodeSlide?: string;
  subJudul?: string;
  orientasi?: 'portrait' | 'landscape';
}

export const PrintHeaderA4: React.FC<PrintHeaderA4Props> = ({
  judulDokumen,
  kodeSlide,
  subJudul,
  orientasi = 'landscape'
}) => {
  const tanggalCetak = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  return (
    <div className="hidden print:block mb-2 text-slate-900">
      {/* Header Slide Bar Resmi Kejaksaan */}
      <div className="flex items-center justify-between gap-4 border-b-2 border-[#8DC21F] pb-1.5 mb-1.5">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-full border border-[#8DC21F] overflow-hidden bg-white p-0.5 shrink-0 flex items-center justify-center">
            <img
              src={KEJAKSAAN_LOGO_URL}
              alt="Logo Kejaksaan RI"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="leading-tight">
            <p className="text-[9px] font-bold tracking-widest uppercase text-slate-600">
              KEJAKSAAN REPUBLIK INDONESIA · KEJAKSAAN TINGGI BALI
            </p>
            <h1 className="text-sm font-extrabold tracking-tight uppercase text-slate-950">
              KEJAKSAAN NEGERI TABANAN — SEKSI INTELIJEN
            </h1>
          </div>
        </div>

        <div className="text-right shrink-0 flex flex-col items-end gap-0.5">
          {kodeSlide && (
            <div className="inline-block bg-[#8DC21F] text-[#1B292F] font-mono font-extrabold text-[10px] px-2.5 py-0.5 rounded border border-[#6e9b14]">
              {kodeSlide}
            </div>
          )}
          <div className="text-[9px] font-mono text-slate-600">
            Format Slide A4 ({orientasi === 'landscape' ? 'Landscape' : 'Portrait'}) · {tanggalCetak}
          </div>
        </div>
      </div>

      {/* Judul Slide */}
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-1">
        <h2 className="text-xs font-extrabold uppercase tracking-wide text-slate-950">
          {judulDokumen}
        </h2>
        {subJudul && (
          <p className="text-[9.5px] text-slate-600 truncate max-w-xl">
            {subJudul}
          </p>
        )}
      </div>
    </div>
  );
};

export default PrintHeaderA4;
