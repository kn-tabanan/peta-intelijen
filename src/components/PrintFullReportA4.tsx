/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Laporan Lengkap Multi-Halaman A4 (Ringkasan, Semua Tabel SIADIBIBAM, Penkum/Luhkum, Summary Perkara)
 * Hanya terlihat pada mode cetak (@media print) saat pengguna memilih Cetak Laporan Lengkap A4.
 */

import React from 'react';
import { KegiatanPeta, PeneranganHukum, PerkaraStatTahun } from '../types';
import {
  BIDANG_CONFIG,
  BidangIntelijen,
  KECAMATAN_TABANAN,
  KecamatanTabanan,
  PETA_BIDANG_LIST,
  SEKTOREN_CONFIG
} from '../config/symbols.config';
import { formatTanggalIndonesia, formatAngka, getTriwulan } from '../utils/formatters';
import { PrintHeaderA4 } from './PrintHeaderA4';
import { FullReportSections, PrintOrientation } from './PrintA4Modal';
import TabananSingleSlidePrint from './TabananSingleSlidePrint';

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

interface PrintFullReportA4Props {
  kegiatanList: KegiatanPeta[];
  penkumList: PeneranganHukum[];
  perkaraList: PerkaraStatTahun[];
  orientation: PrintOrientation;
  includeKop: boolean;
  sections: FullReportSections;
}

export const PrintFullReportA4: React.FC<PrintFullReportA4Props> = ({
  kegiatanList,
  penkumList,
  perkaraList,
  orientation,
  includeKop,
  sections
}) => {
  const allBidang = Object.keys(BIDANG_CONFIG) as BidangIntelijen[];
  const selectedBidangList = allBidang.filter((b) => sections.bidangList.includes(b));

  let hasPrintedFirstBlock = false;
  const nextPageBreakClass = () => {
    if (!hasPrintedFirstBlock) {
      hasPrintedFirstBlock = true;
      return '';
    }
    return 'print-page-break';
  };

  return (
    <div id="a4-full-report" className="hidden print:block bg-white text-slate-900 text-[11px] leading-snug">
      {/* 1. RINGKASAN EKSEKUTIF */}
      {sections.ringkasan && (
        <section className={nextPageBreakClass()}>
          {includeKop && (
            <PrintHeaderA4
              judulDokumen="LAPORAN PAPAN DATA PETA INTELIJEN KEJAKSAAN NEGERI TABANAN"
              kodeSlide="D.IN.1 – D.IN.11"
              subJudul="Rekapitulasi Eksekutif Pemetaan Kerawanan Wilayah, Penerangan Hukum, dan Statistik Perkara"
              orientasi={orientation}
            />
          )}

          {/* Ringkasan per Bidang */}
          <div className="mb-2.5 print-avoid-break">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-l-4 border-[#8DC21F] pl-2 mb-1.5">
              A. Rekapitulasi Peristiwa SIADIBIBAM per Bidang Intelijen
            </h3>
            <table className="w-full border-collapse border border-slate-400 text-[10px]">
              <thead>
                <tr className="bg-[#8DC21F] text-[#1B292F] font-bold">
                  <th className="border border-slate-500 px-2 py-1 text-center w-12">KODE</th>
                  <th className="border border-slate-500 px-2.5 py-1 text-left">BIDANG INTELIJEN</th>
                  <th className="border border-slate-500 px-2.5 py-1 text-center w-24">SEKTOR</th>
                  <th className="border border-slate-500 px-2.5 py-1 text-center w-28">JUMLAH DATA</th>
                </tr>
              </thead>
              <tbody>
                {allBidang.map((b, idx) => {
                  const meta = BIDANG_CONFIG[b];
                  const count = kegiatanList.filter((k) => k.bidang === b).length;
                  return (
                    <tr key={b} className={idx % 2 === 0 ? 'bg-[#DCE9D0]' : 'bg-white'}>
                      <td className="border border-slate-400 px-2 py-1 text-center font-mono font-bold">
                        {meta.kodeSlide}
                      </td>
                      <td className="border border-slate-400 px-2.5 py-1 font-semibold">
                        {meta.judulPapan}
                      </td>
                      <td className="border border-slate-400 px-2.5 py-1 text-center font-mono">
                        {meta.sektorList.length} Sektor
                      </td>
                      <td className="border border-slate-400 px-2.5 py-1 text-center font-mono font-bold">
                        {count} Peristiwa
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-slate-100 font-bold">
                  <td colSpan={3} className="border border-slate-400 px-2.5 py-1 text-right uppercase">
                    Total Keseluruhan Register SIADIBIBAM
                  </td>
                  <td className="border border-slate-400 px-2.5 py-1 text-center font-mono">
                    {kegiatanList.length} Peristiwa
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Ringkasan per Triwulan & Kecamatan */}
          <div className="grid grid-cols-2 gap-4 print-avoid-break">
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-l-4 border-[#8DC21F] pl-2 mb-2">
                B. Rekapitulasi per Triwulan
              </h3>
              <table className="w-full border-collapse border border-slate-400 text-[10.5px]">
                <thead>
                  <tr className="bg-[#8DC21F] text-[#1B292F] font-bold">
                    <th className="border border-slate-500 px-2 py-1 text-left">TRIWULAN</th>
                    <th className="border border-slate-500 px-2 py-1 text-center">SIADIBIBAM</th>
                    <th className="border border-slate-500 px-2 py-1 text-center">PENKUM/LUHKUM</th>
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3, 4].map((tw, idx) => (
                    <tr key={tw} className={idx % 2 === 0 ? 'bg-[#DCE9D0]' : 'bg-white'}>
                      <td className="border border-slate-400 px-2 py-1 font-semibold">Triwulan {tw}</td>
                      <td className="border border-slate-400 px-2 py-1 text-center font-mono font-bold">
                        {kegiatanList.filter((k) => getTriwulan(k.tanggal) === tw).length}
                      </td>
                      <td className="border border-slate-400 px-2 py-1 text-center font-mono font-bold">
                        {penkumList.filter((p) => p.triwulan === tw).length}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 border-l-4 border-[#8DC21F] pl-2 mb-2">
                C. Sebaran Wilayah (10 Kecamatan)
              </h3>
              <table className="w-full border-collapse border border-slate-400 text-[10px]">
                <thead>
                  <tr className="bg-[#8DC21F] text-[#1B292F] font-bold">
                    <th className="border border-slate-500 px-2 py-1 text-left">KECAMATAN</th>
                    <th className="border border-slate-500 px-2 py-1 text-center w-24">PERISTIWA</th>
                  </tr>
                </thead>
                <tbody>
                  {KECAMATAN_TABANAN.map((kec, idx) => (
                    <tr key={kec} className={idx % 2 === 0 ? 'bg-[#DCE9D0]' : 'bg-white'}>
                      <td className="border border-slate-400 px-2 py-0.5 font-medium">Kec. {kec}</td>
                      <td className="border border-slate-400 px-2 py-0.5 text-center font-mono font-bold">
                        {kegiatanList.filter((k) => k.kecamatan === kec).length}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* 1B. PETA SEBARAN WILAYAH & SEKTOR D.IN.2 s.d. D.IN.6 + PER KEGIATAN */}
      {sections.peta && (
        <>
          {PETA_BIDANG_LIST.map((petaMeta) => {
            const bidangKegiatan = kegiatanList.filter((k) => k.bidang === petaMeta.bidang);
            const bMeta = BIDANG_CONFIG[petaMeta.bidang];

            return (
              <section key={`peta-overview-${petaMeta.kodePeta}`} className={nextPageBreakClass()}>
                {includeKop && (
                  <PrintHeaderA4
                    judulDokumen={petaMeta.judulPeta}
                    kodeSlide={`SLIDE ${petaMeta.kodePeta}`}
                    subJudul={bMeta.deskripsi}
                    orientasi={orientation}
                  />
                )}

                <div className="grid grid-cols-12 gap-4 items-start print-avoid-break">
                  <div className="col-span-5 border border-slate-400 rounded-lg p-2 bg-slate-50">
                    <div className="relative w-full">
                      <img
                        src="/peta_tabanan_resmi.png"
                        alt={petaMeta.judulPeta}
                        loading="eager"
                        decoding="sync"
                        className="w-full h-auto max-h-[125mm] object-contain block mx-auto"
                      />
                      {Object.entries(KECAMATAN_MAP_HOTSPOTS).map(([kecName, spot]) => {
                        const count = bidangKegiatan.filter((k) => k.kecamatan === kecName).length;
                        return (
                          <div
                            key={kecName}
                            style={{
                              left: `${spot.x}%`,
                              top: `${spot.y}%`,
                              transform: 'translate(-50%, -50%)'
                            }}
                            className={`absolute w-5 h-5 rounded-full flex items-center justify-center border font-mono text-[8.5px] font-bold ${
                              count > 0
                                ? 'bg-[#8DC21F] text-[#1B292F] border-slate-900'
                                : 'bg-slate-800 text-white border-white'
                            }`}
                          >
                            {count}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="col-span-7 space-y-2.5">
                    {/* Daftar Simbol Sektor pada Peta ini */}
                    <div className="border border-slate-400 rounded-lg p-2 bg-[#DCE9D0]/50">
                      <div className="text-[10px] font-extrabold uppercase text-slate-900 mb-1.5">
                        Simbol Sektor ({petaMeta.kodePeta} — {petaMeta.labelSingkat}):
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {bMeta.sektorList.map((sek) => {
                          const sCfg = SEKTOREN_CONFIG[sek];
                          const cnt = bidangKegiatan.filter((k) => k.keterangan_sektor === sek).length;
                          return (
                            <div
                              key={sek}
                              className="flex items-center gap-1.5 bg-white border border-slate-400 rounded px-2 py-1 text-[9.5px]"
                            >
                              {sCfg && (
                                <img
                                  src={`/symbols/${sCfg.fileName}`}
                                  alt={sek}
                                  className="w-6 h-5 object-contain shrink-0"
                                />
                              )}
                              <span className="font-bold text-slate-900">
                                {sCfg?.labelPendek || sek} ({cnt})
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <table className="w-full border-collapse border border-slate-400 text-[9.5px]">
                      <thead>
                        <tr className="bg-[#8DC21F] text-[#1B292F] font-bold">
                          <th className="border border-slate-500 px-2 py-1 text-left">KECAMATAN</th>
                          <th className="border border-slate-500 px-2 py-1 text-center w-14">JML</th>
                          <th className="border border-slate-500 px-2 py-1 text-left">STATUS / LOKASI KEGIATAN</th>
                        </tr>
                      </thead>
                      <tbody>
                        {KECAMATAN_TABANAN.map((kec, idx) => {
                          const items = bidangKegiatan.filter((k) => k.kecamatan === kec);
                          return (
                            <tr key={kec} className={idx % 2 === 0 ? 'bg-[#DCE9D0]' : 'bg-white'}>
                              <td className="border border-slate-400 px-2 py-0.5 font-semibold">
                                Kec. {kec}
                              </td>
                              <td className="border border-slate-400 px-2 py-0.5 text-center font-mono font-bold">
                                {items.length}
                              </td>
                              <td className="border border-slate-400 px-2 py-0.5">
                                {items.length > 0
                                  ? `${items[0].keterangan_sektor} — ${items[0].tempat}`
                                  : 'Kondusif (Nihil)'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            );
          })}

          {/* Gambar Peta Berulang untuk Masing-Masing Kegiatan (1 Halaman = 1 Kegiatan) */}
          {kegiatanList.map((kegiatan, idx) => (
            <section key={`map-slide-${kegiatan.id}`} className="print-page-break">
              <TabananSingleSlidePrint
                kegiatan={kegiatan}
                index={idx}
                total={kegiatanList.length}
                includeHeader={includeKop}
                pageBreakBefore={false}
                orientation={orientation}
              />
            </section>
          ))}
        </>
      )}

      {/* 2. TABEL SIADIBIBAM PER BIDANG */}
      {selectedBidangList.map((bidang) => {
        const meta = BIDANG_CONFIG[bidang];
        const rows = kegiatanList.filter((k) => k.bidang === bidang);

        return (
          <section key={bidang} className={nextPageBreakClass()}>
            {includeKop && (
              <PrintHeaderA4
                judulDokumen={meta.judulPapan}
                kodeSlide={`SLIDE ${meta.kodeSlide}`}
                subJudul={meta.deskripsi}
                orientasi={orientation}
              />
            )}

            {!includeKop && (
              <div className="mb-2 pb-1 border-b-2 border-slate-800 flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase">
                  {meta.kodeSlide} — {meta.judulPapan}
                </h3>
                <span className="font-mono text-[10px]">{rows.length} Baris</span>
              </div>
            )}

            <table className="w-full border-collapse border border-slate-500 text-[10.5px]">
              <thead>
                <tr className="bg-[#8DC21F] text-[#1B292F] font-extrabold">
                  <th className="border border-slate-600 px-2 py-2 text-center w-9">NO</th>
                  <th className="border border-slate-600 px-2.5 py-2 text-left w-36">SIMBOL SEKTOR</th>
                  <th className="border border-slate-600 px-3 py-2 text-left">
                    SIADIBIBAM / 5W+1H (URAIAN PERISTIWA INTELIJEN)
                  </th>
                  <th className="border border-slate-600 px-2.5 py-2 text-left w-44">KETERANGAN & WAKTU</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="border border-slate-400 py-6 text-center text-slate-500 italic">
                      Belum ada catatan peristiwa untuk bidang {bidang}.
                    </td>
                  </tr>
                ) : (
                  rows.map((item, idx) => {
                    const sCfg = SEKTOREN_CONFIG[item.keterangan_sektor];
                    const rowBg = idx % 2 === 0 ? 'bg-[#DCE9D0]' : 'bg-white';

                    return (
                      <tr key={item.id} className={`${rowBg} print-avoid-break`}>
                        <td className="border border-slate-400 px-2 py-2 text-center font-mono font-bold align-top">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-400 px-2 py-2 align-top">
                          <div className="flex flex-col items-start gap-1">
                            {sCfg && (
                              <div
                                className="w-24 h-14 rounded border flex items-center justify-center p-1 overflow-hidden"
                                style={{
                                  borderColor: sCfg.warnaBorder,
                                  backgroundColor: sCfg.bgHex
                                }}
                              >
                                <img
                                  src={`/symbols/${sCfg.fileName}`}
                                  alt={item.keterangan_sektor}
                                  className="w-full h-full object-contain"
                                />
                              </div>
                            )}
                            <span className="font-bold text-[10px] leading-tight text-slate-900">
                              {item.keterangan_sektor}
                            </span>
                            <span className="font-mono text-[9px] text-slate-600">
                              [{sCfg?.kodeHuruf || 'INT'}]
                            </span>
                          </div>
                        </td>
                        <td className="border border-slate-400 px-3 py-2 align-top text-justify font-serif leading-relaxed">
                          <p className="text-slate-900">{item.uraian}</p>
                          {item.poin_tambahan && item.poin_tambahan.length > 0 && (
                            <div className="mt-1.5 pt-1.5 border-t border-slate-400/60 font-sans text-[10px] space-y-0.5 text-slate-800">
                              {item.poin_tambahan.map((pt, pIdx) => (
                                <div key={pIdx} className="flex items-start gap-1">
                                  <span className="font-mono font-bold shrink-0">{pIdx + 1}.</span>
                                  <span>{pt}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="border border-slate-400 px-2.5 py-2 align-top space-y-1 text-[10px]">
                          <div className="font-bold text-slate-900">Kec. {item.kecamatan}</div>
                          <div className="text-slate-700 leading-snug">{item.tempat}</div>
                          <div className="pt-1 border-t border-slate-300 font-mono text-slate-800">
                            {formatTanggalIndonesia(item.tanggal)}
                          </div>
                          <div className="font-mono text-slate-700">{item.waktu}</div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </section>
        );
      })}

      {/* 3. PENERANGAN DAN PENYULUHAN HUKUM */}
      {sections.penkum && (
        <section className={nextPageBreakClass()}>
          {includeKop && (
            <PrintHeaderA4
              judulDokumen="REKAPITULASI PENERANGAN DAN PENYULUHAN HUKUM (PENKUM / LUHKUM)"
              kodeSlide="SLIDE D.IN.7 – D.IN.8"
              subJudul="Program Pembinaan Masyarakat Taat Hukum, Jaksa Masuk Sekolah (JMS), dan Jaksa Menyapa se-Kabupaten Tabanan"
              orientasi={orientation}
            />
          )}

          <table className="w-full border-collapse border border-slate-500 text-[10.5px]">
            <thead>
              <tr className="bg-[#8DC21F] text-[#1B292F] font-extrabold">
                <th className="border border-slate-600 px-2 py-2 text-center w-9">NO</th>
                <th className="border border-slate-600 px-2 py-2 text-center w-16">TW</th>
                <th className="border border-slate-600 px-2 py-2 text-center w-24">JENIS</th>
                <th className="border border-slate-600 px-2.5 py-2 text-left">TEMA / MATERI HUKUM</th>
                <th className="border border-slate-600 px-2.5 py-2 text-left w-44">LOKASI & TANGGAL</th>
                <th className="border border-slate-600 px-2 py-2 text-center w-20">PESERTA</th>
              </tr>
            </thead>
            <tbody>
              {penkumList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="border border-slate-400 py-6 text-center text-slate-500 italic">
                    Belum ada data Penerangan dan Penyuluhan Hukum.
                  </td>
                </tr>
              ) : (
                [...penkumList]
                  .sort((a, b) => a.triwulan - b.triwulan)
                  .map((item, idx) => (
                    <tr
                      key={item.id}
                      className={`${idx % 2 === 0 ? 'bg-[#DCE9D0]' : 'bg-white'} print-avoid-break`}
                    >
                      <td className="border border-slate-400 px-2 py-1.5 text-center font-mono font-bold align-top">
                        {idx + 1}
                      </td>
                      <td className="border border-slate-400 px-2 py-1.5 text-center font-mono font-bold align-top">
                        TW {item.triwulan}
                      </td>
                      <td className="border border-slate-400 px-2 py-1.5 text-center font-bold align-top">
                        {item.jenis === 'Penkum' ? 'Penkum' : 'Luhkum'}
                      </td>
                      <td className="border border-slate-400 px-2.5 py-1.5 align-top">
                        {(item.tema || []).map((t, tIdx) => (
                          <p key={tIdx} className="font-medium text-slate-900">
                            {item.tema.length > 1 ? `• ${t}` : t}
                          </p>
                        ))}
                      </td>
                      <td className="border border-slate-400 px-2.5 py-1.5 align-top text-[10px]">
                        <div className="font-semibold text-slate-900">{item.tempat}</div>
                        <div className="text-slate-700">Kec. {item.kecamatan}</div>
                        <div className="font-mono text-slate-700 mt-0.5">
                          {formatTanggalIndonesia(item.tanggal)}
                        </div>
                      </td>
                      <td className="border border-slate-400 px-2 py-1.5 text-center font-mono font-bold align-top">
                        {formatAngka(item.jumlah_peserta)} Org
                      </td>
                    </tr>
                  ))
              )}
              {penkumList.length > 0 && (
                <tr className="bg-slate-100 font-bold">
                  <td colSpan={5} className="border border-slate-400 px-2.5 py-1.5 text-right uppercase">
                    Total Peserta Terjangkau ({penkumList.length} Kegiatan)
                  </td>
                  <td className="border border-slate-400 px-2 py-1.5 text-center font-mono">
                    {formatAngka(penkumList.reduce((sum, p) => sum + p.jumlah_peserta, 0))} Org
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      )}

      {/* 4. STATISTIK SUMMARY PERKARA 5 TAHUN */}
      {sections.perkara && (
        <section className={nextPageBreakClass()}>
          {includeKop && (
            <PrintHeaderA4
              judulDokumen="REKAPITULASI SUMMARY PENANGANAN PERKARA 5 TAHUN TERAKHIR"
              kodeSlide="SLIDE D.IN.11"
              subJudul="Kejaksaan Negeri Tabanan (Satker 22.08.00) · Tipikor, Narkotika, Terorisme & Perkara Menarik Perhatian Masyarakat"
              orientasi={orientation}
            />
          )}

          <table className="w-full border-collapse border border-slate-500 text-[10px]">
            <thead>
              <tr className="bg-[#8DC21F] text-[#1B292F] font-extrabold">
                <th rowSpan={2} className="border border-slate-600 px-2 py-1.5 text-center w-14">TAHUN</th>
                <th colSpan={4} className="border border-slate-600 px-2 py-1 text-center">TIPIKOR</th>
                <th colSpan={4} className="border border-slate-600 px-2 py-1 text-center">NARKOTIKA</th>
                <th colSpan={4} className="border border-slate-600 px-2 py-1 text-center">TERORISME</th>
                <th colSpan={4} className="border border-slate-600 px-2 py-1 text-center">PERHATIAN MASYARAKAT</th>
              </tr>
              <tr className="bg-[#DCE9D0] text-[#1B292F] font-bold text-[9px]">
                <th className="border border-slate-500 px-1 py-1 text-center">Lid</th>
                <th className="border border-slate-500 px-1 py-1 text-center">Dik J</th>
                <th className="border border-slate-500 px-1 py-1 text-center">Dik P</th>
                <th className="border border-slate-500 px-1 py-1 text-center">Tut</th>

                <th className="border border-slate-500 px-1 py-1 text-center">SPDP</th>
                <th className="border border-slate-500 px-1 py-1 text-center">Thp I</th>
                <th className="border border-slate-500 px-1 py-1 text-center">Thp II</th>
                <th className="border border-slate-500 px-1 py-1 text-center">Tut</th>

                <th className="border border-slate-500 px-1 py-1 text-center">SPDP</th>
                <th className="border border-slate-500 px-1 py-1 text-center">Thp I</th>
                <th className="border border-slate-500 px-1 py-1 text-center">Thp II</th>
                <th className="border border-slate-500 px-1 py-1 text-center">Tut</th>

                <th className="border border-slate-500 px-1 py-1 text-center">SPDP</th>
                <th className="border border-slate-500 px-1 py-1 text-center">Thp I</th>
                <th className="border border-slate-500 px-1 py-1 text-center">Thp II</th>
                <th className="border border-slate-500 px-1 py-1 text-center">Tut</th>
              </tr>
            </thead>
            <tbody>
              {perkaraList.length === 0 ? (
                <tr>
                  <td colSpan={17} className="border border-slate-400 py-6 text-center text-slate-500 italic">
                    Data summary perkara tidak tersedia.
                  </td>
                </tr>
              ) : (
                perkaraList.map((row, idx) => (
                  <tr
                    key={row.tahun}
                    className={`${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'} font-mono text-center print-avoid-break`}
                  >
                    <td className="border border-slate-400 px-2 py-1.5 font-bold bg-[#DCE9D0]/60">
                      {row.tahun}
                    </td>
                    <td className="border border-slate-400 px-1 py-1.5">{row.korupsi.lid}</td>
                    <td className="border border-slate-400 px-1 py-1.5">{row.korupsi.dikKejaksaan}</td>
                    <td className="border border-slate-400 px-1 py-1.5">{row.korupsi.dikKepolisian}</td>
                    <td className="border border-slate-400 px-1 py-1.5 font-bold">{row.korupsi.tut}</td>

                    <td className="border border-slate-400 px-1 py-1.5">{row.narkotika.spdp}</td>
                    <td className="border border-slate-400 px-1 py-1.5">{row.narkotika.tahap1}</td>
                    <td className="border border-slate-400 px-1 py-1.5">{row.narkotika.tahap2}</td>
                    <td className="border border-slate-400 px-1 py-1.5 font-bold">{row.narkotika.tut}</td>

                    <td className="border border-slate-400 px-1 py-1.5">{row.terorisme.spdp}</td>
                    <td className="border border-slate-400 px-1 py-1.5">{row.terorisme.tahap1}</td>
                    <td className="border border-slate-400 px-1 py-1.5">{row.terorisme.tahap2}</td>
                    <td className="border border-slate-400 px-1 py-1.5 font-bold">{row.terorisme.tut}</td>

                    <td className="border border-slate-400 px-1 py-1.5">{row.perhatianMasyarakat.spdp}</td>
                    <td className="border border-slate-400 px-1 py-1.5">{row.perhatianMasyarakat.tahap1}</td>
                    <td className="border border-slate-400 px-1 py-1.5">{row.perhatianMasyarakat.tahap2}</td>
                    <td className="border border-slate-400 px-1 py-1.5 font-bold">{row.perhatianMasyarakat.tut}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <p className="mt-2 text-[9.5px] text-slate-600">
            Keterangan: Dik J = Penyidikan Kejaksaan; Dik P = Penyidikan Kepolisian; Tut = Penuntutan; Thp = Tahap.
          </p>
        </section>
      )}
    </div>
  );
};

export default PrintFullReportA4;
