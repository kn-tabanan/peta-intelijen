/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Komponen Papan Resmi D.IN.7 dan D.IN.8 (Terpisah sesuai format Kejaksaan RI)
 * - D.IN.7: Data Pelaksanaan Kegiatan Penerangan Hukum dan Penyuluhan Hukum (2 papan 4 triwulan)
 * - D.IN.8: Data Foto Dokumentasi Kegiatan Penerangan Hukum dan Penyuluhan Hukum (2 papan header hijau 4 triwulan)
 */

import React from 'react';
import { Edit3, Eye, Plus, Trash2, Image as ImageIcon } from 'lucide-react';
import { PeneranganHukum } from '../types';
import { formatAngka, formatTanggalIndonesia, toRoman } from '../utils/formatters';
import { DokumentasiImage } from './DokumentasiImage';

const KEJAKSAAN_LOGO_URL = '/assets/aistudio/Kejaksaan_Agung_Republik_Indonesia_new_logo_0f5a8219.png';
const TRIWULAN_LIST: (1 | 2 | 3 | 4)[] = [1, 2, 3, 4];

interface BoardCommonProps {
  penkumList: PeneranganHukum[];
  selectedTriwulan?: number | 'SEMUA';
  canEdit?: boolean;
  printOnly?: boolean;
  onAdd?: (jenis: 'Penkum' | 'Luhkum', tw: 1 | 2 | 3 | 4) => void;
  onEdit?: (item: PeneranganHukum) => void;
  onDelete?: (id: string) => void;
}

interface Din8BoardProps extends BoardCommonProps {
  onViewPhoto?: (foto: { url: string; keterangan?: string }) => void;
}

const JENIS_SECTIONS: { jenis: 'Penkum' | 'Luhkum'; titleDin7: string; titleDin8: string }[] = [
  {
    jenis: 'Penkum',
    titleDin7: 'PELAKSANAAN KEGIATAN PENERANGAN HUKUM',
    titleDin8: 'FOTO DOKUMENTASI KEGIATAN PENERANGAN HUKUM'
  },
  {
    jenis: 'Luhkum',
    titleDin7: 'PELAKSANAAN KEGIATAN PENYULUHAN HUKUM',
    titleDin8: 'FOTO DOKUMENTASI KEGIATAN PENYULUHAN HUKUM'
  }
];

/**
 * PAPAN D.IN.7: Data Pelaksanaan Kegiatan Penerangan Hukum (Atas) & Penyuluhan Hukum (Bawah)
 */
export const PenkumDin7Board: React.FC<BoardCommonProps> = ({
  penkumList,
  selectedTriwulan = 'SEMUA',
  canEdit = false,
  printOnly = false,
  onAdd,
  onEdit,
  onDelete
}) => {
  const visibleTriwulan = TRIWULAN_LIST.filter(
    (tw) => selectedTriwulan === 'SEMUA' || selectedTriwulan === tw
  );

  return (
    <div className={printOnly ? 'space-y-3' : 'space-y-4 print:space-y-2.5'}>
      {/* Tajuk Resmi D.IN.7 di bagian atas papan */}
      <div
        className={`flex items-start justify-between border-b pb-1.5 ${
          printOnly
            ? 'border-slate-700 text-slate-900'
            : 'border-[#374853] print:border-slate-700 text-slate-100 print:text-slate-900'
        }`}
      >
        <div className="text-[11px] font-bold underline underline-offset-4 tracking-wide uppercase">
          KEJAKSAAN NEGERI TABANAN
        </div>
        <div className="flex-1 text-center px-4">
          <div className="text-xs font-extrabold uppercase tracking-wide leading-snug">
            DATA PELAKSANAAN KEGIATAN
          </div>
          <div className="text-xs font-extrabold uppercase tracking-wide leading-snug">
            PENERANGAN HUKUM DAN PENYULUHAN HUKUM
          </div>
        </div>
        <div className="text-xs font-mono font-extrabold px-2 py-0.5 rounded bg-[#8DC21F] text-[#1B292F]">
          D.IN.7
        </div>
      </div>

      {/* 2 Papan Terpisah: Atas = Penerangan Hukum, Bawah = Penyuluhan Hukum */}
      {JENIS_SECTIONS.map((sec) => {
        const itemsByJenis = penkumList.filter((p) => p.jenis === sec.jenis);

        return (
          <div
            key={sec.jenis}
            className={`border-2 overflow-hidden print-avoid-break ${
              printOnly
                ? 'border-slate-900 bg-white text-slate-900'
                : 'border-[#3E525E] bg-[#202D34] print:border-slate-900 print:bg-white print:text-slate-900 rounded-md shadow-md'
            }`}
          >
            {/* Header Papan dengan Logo Kejaksaan di Kiri & Judul di Tengah */}
            <div
              className={`flex items-center px-4 py-2 border-b-2 ${
                printOnly
                  ? 'bg-white border-slate-900 text-slate-900'
                  : 'bg-[#1A262D] border-[#3E525E] text-white print:bg-white print:border-slate-900 print:text-slate-900'
              }`}
            >
              <img
                src={KEJAKSAAN_LOGO_URL}
                alt="Lambang Kejaksaan RI"
                className="w-10 h-10 object-contain shrink-0"
              />
              <div className="flex-1 text-center pr-10">
                <div className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider">
                  {sec.titleDin7.split(' ').slice(0, 2).join(' ')}
                </div>
                <div className="text-xs sm:text-sm font-extrabold uppercase tracking-wider">
                  {sec.titleDin7.split(' ').slice(2).join(' ')}
                </div>
              </div>
            </div>

            {/* Tabel 4 Kolom Triwulan I - IV */}
            <div
              className={`grid ${
                visibleTriwulan.length === 1
                  ? 'grid-cols-1'
                  : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4 print:grid-cols-4'
              }`}
            >
              {visibleTriwulan.map((tw, colIdx) => {
                const twItems = itemsByJenis.filter((p) => p.triwulan === tw);
                const romanTw = toRoman(tw);
                const isLast = colIdx === visibleTriwulan.length - 1;

                return (
                  <div
                    key={tw}
                    className={`flex flex-col ${
                      !isLast
                        ? printOnly
                          ? 'border-r border-slate-800'
                          : 'border-b lg:border-b-0 lg:border-r print:border-b-0 print:border-r border-[#374853] print:border-slate-800'
                        : ''
                    }`}
                  >
                    {/* Header Kolom Hijau TRIWULAN I - IV */}
                    <div
                      className={`bg-[#8DC21F] text-[#1B292F] font-extrabold text-center py-1.5 px-2 text-[11px] uppercase tracking-wider border-b ${
                        printOnly ? 'border-slate-800' : 'border-[#3E525E] print:border-slate-800'
                      }`}
                    >
                      TRIWULAN {romanTw}
                    </div>

                    {/* Isi Daftar Kegiatan Bernomor */}
                    <div
                      className={`p-2.5 flex-1 space-y-2.5 text-[11px] ${
                        printOnly ? 'min-h-[42mm]' : 'min-h-[140px] print:min-h-[40mm]'
                      }`}
                    >
                      {twItems.length === 0 ? (
                        <div
                          className={`py-4 text-center italic text-[10px] ${
                            printOnly ? 'text-slate-400' : 'text-slate-500 print:text-slate-400'
                          }`}
                        >
                          - Nihil -
                        </div>
                      ) : (
                        twItems.map((item, idx) => (
                          <div
                            key={item.id}
                            className={`relative group rounded p-1.5 ${
                              printOnly
                                ? 'bg-slate-50/70 border border-slate-200'
                                : 'bg-[#2B3A42]/60 border border-[#3E525E] print:bg-transparent print:border-0 print:p-0'
                            }`}
                          >
                            {!printOnly && canEdit && (
                              <div className="absolute top-1 right-1 flex items-center gap-0.5 opacity-80 group-hover:opacity-100 print:hidden">
                                {onEdit && (
                                  <button
                                    type="button"
                                    onClick={() => onEdit(item)}
                                    className="p-1 text-slate-400 hover:text-[#8DC21F]"
                                    title="Ubah data"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </button>
                                )}
                                {onDelete && (
                                  <button
                                    type="button"
                                    onClick={() => onDelete(item.id)}
                                    className="p-1 text-slate-400 hover:text-rose-400"
                                    title="Hapus data"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            )}

                            <div className="space-y-0.5 leading-snug pr-10 print:pr-0">
                              <div className="font-bold">
                                {idx + 1}. Tema Kegiatan:{' '}
                                <span className="font-semibold">
                                  {(item.tema || []).join('; ')}
                                </span>
                              </div>
                              <div className="pl-3.5">
                                <span className="font-semibold">Waktu:</span>{' '}
                                <span className="font-mono text-[10px]">
                                  {formatTanggalIndonesia(item.tanggal)}
                                </span>
                              </div>
                              <div className="pl-3.5">
                                <span className="font-semibold">Tempat:</span>{' '}
                                <span>
                                  {item.tempat} (Kec. {item.kecamatan})
                                </span>
                              </div>
                              <div className="pl-3.5">
                                <span className="font-semibold">Jumlah Peserta:</span>{' '}
                                <span className="font-mono font-bold">
                                  {formatAngka(item.jumlah_peserta)} Orang
                                </span>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Tombol Tambah per Triwulan (Layar saja) */}
                    {!printOnly && canEdit && onAdd && (
                      <div className="px-2 py-1.5 bg-[#1A262D] border-t border-[#374853] print:hidden">
                        <button
                          type="button"
                          onClick={() => onAdd(sec.jenis, tw)}
                          className="w-full py-1 text-[10.5px] font-semibold text-[#8DC21F] hover:bg-[#2B3A42] rounded flex items-center justify-center gap-1 transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Tambah {sec.jenis} TW {romanTw}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/**
 * PAPAN D.IN.8: Data Foto Dokumentasi Kegiatan Penerangan Hukum (Atas) & Penyuluhan Hukum (Bawah)
 */
export const PenkumDin8Board: React.FC<Din8BoardProps> = ({
  penkumList,
  selectedTriwulan = 'SEMUA',
  canEdit = false,
  printOnly = false,
  onAdd,
  onEdit,
  onDelete,
  onViewPhoto
}) => {
  const visibleTriwulan = TRIWULAN_LIST.filter(
    (tw) => selectedTriwulan === 'SEMUA' || selectedTriwulan === tw
  );

  return (
    <div className={printOnly ? 'space-y-3' : 'space-y-4 print:space-y-2.5'}>
      {/* Tajuk Resmi D.IN.8 */}
      <div
        className={`flex items-start justify-between border-b pb-1.5 ${
          printOnly
            ? 'border-slate-700 text-slate-900'
            : 'border-[#374853] print:border-slate-700 text-slate-100 print:text-slate-900'
        }`}
      >
        <div className="text-[11px] font-bold underline underline-offset-4 tracking-wide uppercase">
          KEJAKSAAN NEGERI TABANAN
        </div>
        <div className="flex-1 text-center px-4">
          <div className="text-xs font-extrabold uppercase tracking-wide leading-snug">
            DATA FOTO DOKUMENTASI KEGIATAN
          </div>
          <div className="text-xs font-extrabold uppercase tracking-wide leading-snug">
            PENERANGAN HUKUM DAN PENYULUHAN HUKUM
          </div>
        </div>
        <div className="text-xs font-mono font-extrabold px-2 py-0.5 rounded bg-[#8DC21F] text-[#1B292F]">
          D.IN.8
        </div>
      </div>

      {/* 2 Papan Header Hijau: Atas = Penerangan Hukum, Bawah = Penyuluhan Hukum */}
      {JENIS_SECTIONS.map((sec) => {
        const itemsByJenis = penkumList.filter((p) => p.jenis === sec.jenis);

        return (
          <div
            key={sec.jenis}
            className={`border-2 overflow-hidden print-avoid-break ${
              printOnly
                ? 'border-slate-900 bg-white text-slate-900'
                : 'border-[#659426] bg-[#202D34] print:border-slate-900 print:bg-white print:text-slate-900 rounded-md shadow-md'
            }`}
          >
            {/* Banner Header Hijau Penuh + Logo Kejaksaan */}
            <div className="bg-[#76A832] text-[#1B292F] flex items-center px-4 py-2 border-b-2 border-[#1B292F]/30">
              <img
                src={KEJAKSAAN_LOGO_URL}
                alt="Lambang Kejaksaan RI"
                className="w-10 h-10 object-contain shrink-0"
              />
              <div className="flex-1 text-center pr-10">
                <div className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider">
                  FOTO DOKUMENTASI
                </div>
                <div className="text-xs sm:text-sm font-extrabold uppercase tracking-wider">
                  {sec.titleDin8.replace('FOTO DOKUMENTASI ', '')}
                </div>
              </div>
            </div>

            {/* Tabel 4 Kolom Triwulan I - IV */}
            <div
              className={`grid ${
                visibleTriwulan.length === 1
                  ? 'grid-cols-1'
                  : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4 print:grid-cols-4'
              }`}
            >
              {visibleTriwulan.map((tw, colIdx) => {
                const twItems = itemsByJenis.filter((p) => p.triwulan === tw);
                const romanTw = toRoman(tw);
                const isLast = colIdx === visibleTriwulan.length - 1;

                return (
                  <div
                    key={tw}
                    className={`flex flex-col ${
                      !isLast
                        ? printOnly
                          ? 'border-r border-slate-900'
                          : 'border-b lg:border-b-0 lg:border-r print:border-b-0 print:border-r border-[#374853] print:border-slate-900'
                        : ''
                    }`}
                  >
                    {/* Header Kolom Hijau Muda TRIWULAN I - IV */}
                    <div
                      className={`bg-[#9AC757] text-[#1B292F] font-extrabold text-center py-1.5 px-2 text-[11px] uppercase tracking-wider border-b-2 ${
                        printOnly ? 'border-slate-900' : 'border-[#3E525E] print:border-slate-900'
                      }`}
                    >
                      TRIWULAN {romanTw}
                    </div>

                    {/* Isi Kartu Kegiatan I, II, ... */}
                    <div
                      className={`p-2 flex-1 space-y-2.5 ${
                        printOnly ? 'min-h-[45mm]' : 'min-h-[160px] print:min-h-[42mm]'
                      }`}
                    >
                      {twItems.length === 0 ? (
                        <div
                          className={`py-4 text-center italic text-[10px] ${
                            printOnly ? 'text-slate-400' : 'text-slate-500 print:text-slate-400'
                          }`}
                        >
                          - Belum ada dokumentasi -
                        </div>
                      ) : (
                        twItems.map((item, idx) => {
                          const kegiatanNum = toRoman(idx + 1);
                          const fotos = item.foto_urls || [];
                          const keteranganText =
                            fotos
                              .map((f) => f.keterangan)
                              .filter(Boolean)
                              .join(' · ') ||
                            `${(item.tema || []).join('; ')} (${item.tempat}, ${formatTanggalIndonesia(item.tanggal)})`;

                          return (
                            <div
                              key={item.id}
                              className={`border overflow-hidden text-[10.5px] print-avoid-break ${
                                printOnly
                                  ? 'border-[#76A832] bg-white'
                                  : 'border-[#76A832] bg-[#2B3A42] print:bg-white'
                              }`}
                            >
                              {/* Kotak Atas: Kegiatan I / II */}
                              <div
                                className={`px-2 py-1 border-b border-[#76A832] font-bold text-center flex items-center justify-between ${
                                  printOnly
                                    ? 'bg-[#DCE9D0] text-[#1B292F]'
                                    : 'bg-[#1A262D] text-[#8DC21F] print:bg-[#DCE9D0] print:text-[#1B292F]'
                                }`}
                              >
                                <span className="flex-1 text-center">Kegiatan {kegiatanNum}</span>
                                {!printOnly && canEdit && (
                                  <div className="flex items-center gap-0.5 print:hidden">
                                    {onEdit && (
                                      <button
                                        type="button"
                                        onClick={() => onEdit(item)}
                                        className="p-0.5 text-slate-400 hover:text-[#8DC21F]"
                                        title="Ubah dokumentasi"
                                      >
                                        <Edit3 className="w-3 h-3" />
                                      </button>
                                    )}
                                    {onDelete && (
                                      <button
                                        type="button"
                                        onClick={() => onDelete(item.id)}
                                        className="p-0.5 text-slate-400 hover:text-rose-400"
                                        title="Hapus kegiatan"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Kotak Tengah: Foto/video kegiatan */}
                              <div className="p-1.5 border-b border-[#76A832]">
                                {fotos.length === 0 ? (
                                  <div
                                    className={`h-20 flex flex-col items-center justify-center gap-1 rounded border border-dashed ${
                                      printOnly
                                        ? 'border-slate-300 text-slate-400 bg-slate-50'
                                        : 'border-[#3E525E] text-slate-400 bg-[#1A262D] print:border-slate-300 print:bg-slate-50'
                                    }`}
                                  >
                                    <ImageIcon className="w-4 h-4 opacity-60" />
                                    <span className="text-[9px]">Foto/video kegiatan belum dilampirkan</span>
                                  </div>
                                ) : (
                                  <div
                                    className={`grid gap-1 ${
                                      fotos.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                                    }`}
                                  >
                                    {fotos.map((foto, fIdx) => (
                                      <div
                                        key={fIdx}
                                        onClick={() => onViewPhoto && onViewPhoto(foto)}
                                        className={`relative rounded overflow-hidden border ${
                                          printOnly
                                            ? 'h-20 border-slate-300'
                                            : 'h-24 print:h-20 border-[#3E525E] print:border-slate-300 cursor-pointer group/foto'
                                        }`}
                                      >
                                        <DokumentasiImage
                                          url={foto.url}
                                          alt={foto.keterangan || `Dokumentasi ${sec.jenis}`}
                                          lightFallback={printOnly}
                                          className="w-full h-full object-cover"
                                        />
                                        {!printOnly && onViewPhoto && (
                                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/foto:opacity-100 flex items-center justify-center transition-opacity print:hidden">
                                            <Eye className="w-4 h-4 text-white" />
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Kotak Bawah: Keterangan */}
                              <div
                                className={`px-2 py-1 text-[9.5px] leading-tight text-center ${
                                  printOnly
                                    ? 'text-slate-800 bg-white'
                                    : 'text-slate-200 print:text-slate-800'
                                }`}
                              >
                                <span className="font-bold">Keterangan: </span>
                                <span>{keteranganText}</span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Tombol Tambah Dokumentasi per Triwulan (Layar saja) */}
                    {!printOnly && canEdit && onAdd && (
                      <div className="px-2 py-1.5 bg-[#1A262D] border-t border-[#374853] print:hidden">
                        <button
                          type="button"
                          onClick={() => onAdd(sec.jenis, tw)}
                          className="w-full py-1 text-[10.5px] font-semibold text-[#8DC21F] hover:bg-[#2B3A42] rounded flex items-center justify-center gap-1 transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Tambah Foto {sec.jenis} TW {romanTw}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};
