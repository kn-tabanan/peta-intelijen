/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Kop Surat Resmi & Blok Pengesahan untuk Cetakan Kertas A4
 * Hanya tampil saat mode cetak (@media print / hidden print:block)
 */

import React from 'react';
import kejaksaanEmblem from '../assets/images/kejaksaan_emblem_1793884752383.jpg';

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
  orientasi = 'portrait'
}) => {
  const tanggalCetak = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  return (
    <div className="hidden print:block mb-4 text-slate-900">
      {/* Kop Surat Resmi Kejaksaan */}
      <div className="flex items-center justify-between gap-4 border-b-[3px] border-slate-900 pb-2.5 mb-1">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full border border-slate-400 overflow-hidden bg-white shrink-0 flex items-center justify-center">
            <img
              src={kejaksaanEmblem}
              alt="Logo Kejaksaan RI"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="leading-tight">
            <p className="text-[10px] font-bold tracking-widest uppercase text-slate-700">
              KEJAKSAAN REPUBLIK INDONESIA · KEJAKSAAN TINGGI BALI
            </p>
            <h1 className="text-base font-extrabold tracking-tight uppercase text-slate-950">
              KEJAKSAAN NEGERI TABANAN
            </h1>
            <p className="text-[10px] text-slate-700">
              Jl. Pahlawan No. 1 Tabanan, Bali 82113 · Seksi Intelijen (Satker 22.08.00)
            </p>
          </div>
        </div>

        <div className="text-right shrink-0 space-y-1">
          {kodeSlide && (
            <div className="inline-block bg-[#8DC21F] text-[#1B292F] font-mono font-extrabold text-[10px] px-2 py-0.5 rounded border border-[#6e9b14]">
              {kodeSlide}
            </div>
          )}
          <div className="text-[9.5px] font-mono text-slate-600">
            Dicetak: {tanggalCetak}
          </div>
          <div className="text-[9px] font-mono text-slate-500 uppercase">
            Format Kertas: A4 ({orientasi === 'landscape' ? 'Mendatar' : 'Tegak'})
          </div>
        </div>
      </div>

      {/* Garis tipis bawah kop (standar dinas) */}
      <div className="border-b border-slate-700 mb-3" />

      {/* Judul Dokumen Cetak */}
      <div className="text-center space-y-0.5 mb-2">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-950">
          {judulDokumen}
        </h2>
        {subJudul && (
          <p className="text-[10.5px] text-slate-700 max-w-4xl mx-auto">
            {subJudul}
          </p>
        )}
      </div>
    </div>
  );
};

interface PrintSignatureA4Props {
  printedBy?: string;
}

export const PrintSignatureA4: React.FC<PrintSignatureA4Props> = ({ printedBy }) => {
  const tanggalCetak = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  return (
    <div className="hidden print:flex justify-between items-end mt-6 pt-4 border-t border-slate-300 text-[10.5px] text-slate-900 print-avoid-break">
      <div className="text-[9.5px] text-slate-600 space-y-0.5">
        <p className="font-semibold text-slate-800">
          Dokumen Papan Data Peta Intelijen · Kejaksaan Negeri Tabanan
        </p>
        <p>Standar Administrasi Intelijen Kejaksaan RI (D.IN.1 s.d. D.IN.11)</p>
        {printedBy && <p>Operator Cetak: {printedBy}</p>}
      </div>

      <div className="text-center min-w-[220px]">
        <p>Tabanan, {tanggalCetak}</p>
        <p className="font-bold mt-0.5">Kepala Seksi Intelijen</p>
        <p className="font-bold">Kejaksaan Negeri Tabanan</p>
        <div className="h-14" />
        <p className="font-bold underline tracking-wide">
          ( ................................................ )
        </p>
        <p className="text-[9.5px] text-slate-600">NIP. ........................................</p>
      </div>
    </div>
  );
};

export default PrintHeaderA4;
