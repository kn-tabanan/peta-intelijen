/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Komponen 1 Halaman / Slide Peta per Kegiatan (A4 Landscape)
 * Jika kegiatan tidak muat dalam 1 halaman, gambar peta Kabupaten Tabanan diulang
 * untuk masing-masing kegiatan beserta garis penunjuk ke kecamatannya dan detail SIADIBIBAM.
 */

import React from 'react';
import { KegiatanPeta } from '../types';
import { SEKTOREN_CONFIG, KecamatanTabanan, getMapSlideMeta } from '../config/symbols.config';
import { formatTanggalIndonesia } from '../utils/formatters';
import { PrintHeaderA4 } from './PrintHeaderA4';

const KECAMATAN_MAP_HOTSPOTS: Record<KecamatanTabanan, { x: number; y: number }> = {
  Pupuan: { x: 33, y: 25 },
  Baturiti: { x: 80, y: 25 },
  Penebel: { x: 67, y: 45 },
  Marga: { x: 77, y: 57 },
  'Selemadeg Barat': { x: 23, y: 58 },
  Selemadeg: { x: 42, y: 56 },
  'Selemadeg Timur': { x: 48, y: 62 },
  Kerambitan: { x: 53, y: 74 },
  Tabanan: { x: 67.5, y: 74 },
  Kediri: { x: 65, y: 83 }
};

interface TabananSingleSlidePrintProps {
  kegiatan: KegiatanPeta;
  index: number;
  total: number;
  includeHeader?: boolean;
  pageBreakBefore?: boolean;
  orientation?: 'portrait' | 'landscape';
}

export const TabananSingleSlidePrint: React.FC<TabananSingleSlidePrintProps> = ({
  kegiatan,
  index,
  total,
  includeHeader = true,
  pageBreakBefore = false,
  orientation = 'landscape'
}) => {
  const spot = KECAMATAN_MAP_HOTSPOTS[kegiatan.kecamatan] || KECAMATAN_MAP_HOTSPOTS['Tabanan'];
  const sCfg = SEKTOREN_CONFIG[kegiatan.keterangan_sektor];
  const mapMeta = getMapSlideMeta(kegiatan.bidang);

  return (
    <div className={`${pageBreakBefore ? 'print-page-break' : ''} print-avoid-break bg-white text-slate-900`}>
      {includeHeader && (
        <PrintHeaderA4
          judulDokumen={`${mapMeta.judulPeta} — KEGIATAN ${index + 1} DARI ${total}`}
          kodeSlide={`SLIDE ${mapMeta.kodePeta} (${index + 1}/${total})`}
          subJudul={`Kecamatan ${kegiatan.kecamatan} · Bidang ${kegiatan.bidang}`}
          orientasi={orientation}
        />
      )}

      {/* Layout 1 Halaman Slide (Peta Kiri + Detail Kegiatan Kanan) */}
      <div className="grid grid-cols-12 gap-4 items-stretch border border-slate-300 rounded-lg p-3 bg-white">
        {/* Kiri: Gambar Peta Resmi Tabanan + Titik Fokus + Garis Penunjuk */}
        <div className="col-span-5 flex flex-col justify-between bg-slate-50 border border-slate-300 rounded-lg p-2">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-800 pb-1.5 mb-1.5 border-b border-slate-300">
            <span className="uppercase tracking-wider">Peta Wilayah Kab. Tabanan</span>
            <span className="bg-[#8DC21F] text-[#1B292F] font-mono px-2 py-0.5 rounded">
              Kec. {kegiatan.kecamatan}
            </span>
          </div>

          <div className="relative w-full mx-auto">
            <img
              src="/peta_tabanan_resmi.png"
              alt={`Peta Wilayah Kecamatan ${kegiatan.kecamatan}`}
              loading="eager"
              decoding="sync"
              className="w-full h-auto max-h-[130mm] object-contain block mx-auto"
            />

            {/* SVG Garis Penunjuk Kontinu dari Titik Kecamatan ke Sisi Kanan Kartu */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              <line
                x1={spot.x}
                y1={spot.y}
                x2={100}
                y2={35}
                stroke="#8DC21F"
                strokeWidth="1.4"
              />
              <circle
                cx={spot.x}
                cy={spot.y}
                r="3.2"
                fill="#8DC21F"
                stroke="#1B292F"
                strokeWidth="1"
              />
            </svg>
          </div>

          <div className="text-[9px] font-mono text-slate-600 text-center pt-1.5 border-t border-slate-200 mt-1.5">
            Titik Fokus: Kecamatan {kegiatan.kecamatan} · {formatTanggalIndonesia(kegiatan.tanggal)}
          </div>
        </div>

        {/* Kanan: Kartu Lengkap 1 Kegiatan SIADIBIBAM + Simbol Sektor */}
        <div className="col-span-7 flex flex-col justify-between border-2 border-[#8DC21F] rounded-lg p-3.5 bg-white space-y-2.5">
          {/* Header Kartu */}
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-300">
            <div className="flex items-center gap-2">
              <span className="bg-[#8DC21F] text-[#1B292F] font-mono font-extrabold text-[10px] px-2 py-0.5 rounded">
                KEGIATAN #{index + 1}
              </span>
              <span className="font-bold text-xs uppercase text-slate-900">
                {kegiatan.keterangan_sektor}
              </span>
            </div>
            <span className="font-mono text-[10px] font-bold text-slate-700">
              {formatTanggalIndonesia(kegiatan.tanggal)}
            </span>
          </div>

          {/* Simbol Sektor + Metadata Lokasi */}
          <div className="flex items-start gap-3.5 bg-[#DCE9D0]/55 border border-[#8DC21F]/60 rounded-lg p-2.5">
            {sCfg && (
              <div
                className="w-28 h-20 rounded-md border-2 flex items-center justify-center p-1.5 shrink-0"
                style={{
                  borderColor: sCfg.warnaBorder,
                  backgroundColor: sCfg.bgHex
                }}
              >
                <img
                  src={`/symbols/${sCfg.fileName}`}
                  alt={kegiatan.keterangan_sektor}
                  loading="eager"
                  decoding="sync"
                  className="w-full h-full object-contain"
                />
              </div>
            )}

            <div className="text-[10.5px] space-y-1 flex-1 min-w-0">
              <div>
                <span className="font-bold text-slate-600 uppercase text-[9px] block">Bidang Intelijen</span>
                <span className="font-bold text-slate-950">{kegiatan.bidang}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span className="font-bold text-slate-600 uppercase text-[9px] block">Wilayah / Tempat</span>
                  <span className="font-semibold text-slate-900">
                    Kec. {kegiatan.kecamatan} — {kegiatan.tempat}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-slate-600 uppercase text-[9px] block">Waktu Pelaksanaan</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {kegiatan.waktu}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Narasi Lengkap SIADIBIBAM 5W+1H */}
          <div className="flex-1 space-y-2">
            <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-700">
              Uraian Peristiwa Intelijen (SIADIBIBAM / 5W+1H):
            </div>
            <p className="font-serif text-[11px] leading-relaxed text-justify text-slate-950 bg-slate-50 p-2.5 rounded border border-slate-200">
              {kegiatan.uraian}
            </p>

            {kegiatan.poin_tambahan && kegiatan.poin_tambahan.length > 0 && (
              <div className="pt-1.5 space-y-1 text-[10px] text-slate-900">
                <div className="font-bold uppercase text-[9px] text-slate-700">
                  Poin Tambahan / Tindak Lanjut:
                </div>
                {kegiatan.poin_tambahan.map((pt, pIdx) => (
                  <div key={pIdx} className="flex items-start gap-1.5">
                    <span className="font-mono font-bold shrink-0">{pIdx + 1}.</span>
                    <span className="text-justify">{pt}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer Slide Kecil */}
          <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between text-[9px] font-mono text-slate-500">
            <span>Seksi Intelijen Kejaksaan Negeri Tabanan</span>
            <span>
              Sandi: {sCfg?.kodeHuruf || 'INT'} · Halaman {index + 1} / {total}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TabananSingleSlidePrint;
