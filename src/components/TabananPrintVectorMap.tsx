/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Peta Vektor GeoJSON Resmi Kabupaten Tabanan khusus Cetakan Kertas A4
 * Digunakan saat mencetak Mode Peta Digital (mengatasi tile Leaflet GPU/cross-origin yang sering kosong saat print)
 */

import React from 'react';
import { KegiatanPeta } from '../types';
import {
  KECAMATAN_COORDINATES,
  SEKTOREN_CONFIG,
  KecamatanTabanan
} from '../config/symbols.config';
import { formatTanggalIndonesia } from '../utils/formatters';

// Koordinat poligon resmi dari /public/geo/tabanan.geojson (OBJECTID: 263)
const TABANAN_GEOJSON_POLYGON: Array<[number, number]> = [
  [115.099434676, -8.636180202],
  [115.059199809, -8.580464551],
  [115.00249066, -8.5395223],
  [114.9707958, -8.505672458],
  [114.915983647, -8.463688244],
  [114.926320034, -8.439958513],
  [114.929054417, -8.382680488],
  [114.935411528, -8.35676396],
  [114.950049919, -8.360546612],
  [114.967251053, -8.304407552],
  [114.981072269, -8.297502326],
  [115.019734672, -8.308442562],
  [115.02451742, -8.300694704],
  [115.070820669, -8.311752456],
  [115.124027158, -8.307815373],
  [115.135224017, -8.269836882],
  [115.18325881, -8.245342223],
  [115.184533987, -8.271044951],
  [115.200073876, -8.291312223],
  [115.211927609, -8.331859388],
  [115.19805994, -8.357839076],
  [115.208940063, -8.379010172],
  [115.217469781, -8.438272359],
  [115.17870716, -8.451662513],
  [115.18251076, -8.499379004],
  [115.150354888, -8.579650898],
  [115.155505178, -8.601152497],
  [115.119590399, -8.611201426],
  [115.099434676, -8.636180202]
];

const MIN_LNG = 114.89;
const MAX_LNG = 115.25;
const MIN_LAT = -8.655;
const MAX_LAT = -8.225;

const SVG_W = 540;
const SVG_H = 600;
const PAD = 28;

function projectPoint(lng: number, lat: number): { x: number; y: number } {
  const x = PAD + ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * (SVG_W - PAD * 2);
  const y = PAD + ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * (SVG_H - PAD * 2);
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
}

interface TabananPrintVectorMapProps {
  kegiatanList: KegiatanPeta[];
  activeKecamatan: KecamatanTabanan;
}

export const TabananPrintVectorMap: React.FC<TabananPrintVectorMapProps> = ({
  kegiatanList,
  activeKecamatan
}) => {
  const polygonPoints = TABANAN_GEOJSON_POLYGON.map(([lng, lat]) => {
    const p = projectPoint(lng, lat);
    return `${p.x},${p.y}`;
  }).join(' ');

  return (
    <div className="hidden print:block space-y-3 text-slate-900">
      <div className="flex items-center justify-between border-b border-slate-400 pb-1.5">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-950">
          Peta Digital Geospasial Batas Wilayah Resmi Kabupaten Tabanan (GeoJSON OBJECTID: 263)
        </h3>
        <span className="font-mono text-[10px] text-slate-700">
          {kegiatanList.length} Titik Kegiatan Terpetakan
        </span>
      </div>

      <div className="grid grid-cols-12 gap-4 items-start">
        {/* Kiri: Peta Vektor GeoJSON SVG */}
        <div className="col-span-7 border border-slate-400 rounded-lg bg-slate-50 p-2">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="w-full h-auto block"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Grid koordinat tipis */}
            <rect x="0" y="0" width={SVG_W} height={SVG_H} fill="#F8FAFC" rx="8" />
            {[120, 240, 360, 480].map((v) => (
              <g key={v}>
                <line x1={v} y1="10" x2={v} y2={SVG_H - 10} stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3,3" />
                <line x1="10" y1={v} x2={SVG_W - 10} y2={v} stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3,3" />
              </g>
            ))}

            {/* Poligon Batas Kabupaten Tabanan */}
            <polygon
              points={polygonPoints}
              fill="#DCE9D0"
              fillOpacity="0.55"
              stroke="#3F6212"
              strokeWidth="3"
              strokeLinejoin="round"
            />

            {/* Penanda 10 Kecamatan */}
            {Object.values(KECAMATAN_COORDINATES).map((kec) => {
              const pos = projectPoint(kec.lng, kec.lat);
              const count = kegiatanList.filter((k) => k.kecamatan === kec.nama).length;
              const isSelected = kec.nama === activeKecamatan;

              return (
                <g key={kec.nama}>
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={isSelected ? 10 : count > 0 ? 8 : 5}
                    fill={isSelected ? '#8DC21F' : count > 0 ? '#1B292F' : '#64748B'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  {count > 0 && (
                    <text
                      x={pos.x}
                      y={pos.y + 3}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="bold"
                      fontFamily="monospace"
                      fill={isSelected ? '#1B292F' : '#FFFFFF'}
                    >
                      {count}
                    </text>
                  )}
                  <rect
                    x={pos.x - 36}
                    y={pos.y + 11}
                    width="72"
                    height="13"
                    rx="2"
                    fill="#FFFFFF"
                    fillOpacity="0.92"
                    stroke="#94A3B8"
                    strokeWidth="0.6"
                  />
                  <text
                    x={pos.x}
                    y={pos.y + 20.5}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="bold"
                    fill="#0F172A"
                  >
                    {kec.nama}
                  </text>
                </g>
              );
            })}

            {/* Kompas / Arah Utara */}
            <g transform={`translate(${SVG_W - 42}, 36)`}>
              <circle cx="0" cy="0" r="16" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
              <polygon points="0,-12 4,3 0,0 -4,3" fill="#1B292F" />
              <text x="0" y="12" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#0F172A">
                U
              </text>
            </g>

            {/* Keterangan Skala & Sumber */}
            <text x="16" y={SVG_H - 12} fontSize="8.5" fontFamily="monospace" fill="#475569">
              Batas GeoJSON Resmi Kab. Tabanan (5102) · Seksi Intelijen
            </text>
          </svg>
        </div>

        {/* Kanan: Tabel Ringkas Titik & Peristiwa Wilayah */}
        <div className="col-span-5 space-y-2">
          <table className="w-full border-collapse border border-slate-400 text-[9.5px]">
            <thead>
              <tr className="bg-[#8DC21F] text-[#1B292F] font-bold">
                <th className="border border-slate-500 px-2 py-1 text-left">KECAMATAN</th>
                <th className="border border-slate-500 px-1.5 py-1 text-center w-14">JML</th>
                <th className="border border-slate-500 px-2 py-1 text-left">SEKTOR DOMINAN</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(KECAMATAN_COORDINATES).map((kec, idx) => {
                const items = kegiatanList.filter((k) => k.kecamatan === kec.nama);
                const firstSektor = items[0]?.keterangan_sektor;
                const sCfg = firstSektor ? SEKTOREN_CONFIG[firstSektor] : null;
                return (
                  <tr key={kec.nama} className={idx % 2 === 0 ? 'bg-[#DCE9D0]' : 'bg-white'}>
                    <td className="border border-slate-400 px-2 py-1 font-semibold">
                      {kec.nama}
                    </td>
                    <td className="border border-slate-400 px-1.5 py-1 text-center font-mono font-bold">
                      {items.length}
                    </td>
                    <td className="border border-slate-400 px-2 py-1">
                      {sCfg ? `${sCfg.kodeHuruf} · ${sCfg.labelPendek}` : 'Kondusif (Nihil)'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {kegiatanList.length > 0 && (
            <div className="border border-slate-300 rounded p-2 bg-slate-50 space-y-1 text-[9px]">
              <div className="font-bold uppercase text-slate-800">
                Daftar Singkat Peristiwa Terpetakan ({Math.min(kegiatanList.length, 6)} Terbaru):
              </div>
              {kegiatanList.slice(0, 6).map((item, i) => (
                <div key={item.id} className="border-t border-slate-200 pt-1">
                  <span className="font-bold">{i + 1}. Kec. {item.kecamatan}</span> ({item.keterangan_sektor}) —{' '}
                  <span className="font-mono">{formatTanggalIndonesia(item.tanggal)}</span>
                  <div className="text-slate-700">{item.tempat}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TabananPrintVectorMap;
