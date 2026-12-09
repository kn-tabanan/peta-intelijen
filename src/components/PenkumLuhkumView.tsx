/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Penerangan dan Penyuluhan Hukum (Dipisah antara Slide D.IN.7 dan D.IN.8)
 * - D.IN.7: Data Pelaksanaan Kegiatan Penerangan Hukum & Penyuluhan Hukum (2 papan × 4 triwulan)
 * - D.IN.8: Data Foto Dokumentasi Kegiatan Penerangan Hukum & Penyuluhan Hukum (2 papan header hijau × 4 triwulan)
 * - Form Tambah/Ubah Kegiatan Penkum & Luhkum
 */

import React, { useState } from 'react';
import { Plus, X, FileText, Camera, Trash2 } from 'lucide-react';
import { PeneranganHukum, UserProfile } from '../types';
import { KECAMATAN_TABANAN, KecamatanTabanan } from '../config/symbols.config';
import { normalizeImageUrl, toRoman } from '../utils/formatters';
import { DokumentasiImage } from './DokumentasiImage';
import { PenkumDin7Board, PenkumDin8Board } from './PenkumBoards';

export type PenkumSlideMode = 'D.IN.7' | 'D.IN.8';

interface PenkumLuhkumViewProps {
  penkumList: PeneranganHukum[];
  currentUser: UserProfile;
  activeSlide?: PenkumSlideMode;
  onSlideChange?: (slide: PenkumSlideMode) => void;
  onSavePenkum: (data: Omit<PeneranganHukum, 'id' | 'created_at'> & { id?: string }) => void;
  onDeletePenkum: (id: string) => void;
}

export const PenkumLuhkumView: React.FC<PenkumLuhkumViewProps> = ({
  penkumList,
  currentUser,
  activeSlide,
  onSlideChange,
  onSavePenkum,
  onDeletePenkum
}) => {
  const [internalSlide, setInternalSlide] = useState<PenkumSlideMode>('D.IN.7');
  const currentSlide = activeSlide ?? internalSlide;

  const handleSelectSlide = (slide: PenkumSlideMode) => {
    setInternalSlide(slide);
    if (onSlideChange) onSlideChange(slide);
  };

  const [selectedTriwulan, setSelectedTriwulan] = useState<number | 'SEMUA'>('SEMUA');
  const [showModal, setShowModal] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<PeneranganHukum | null>(null);
  const [viewingPhoto, setViewingPhoto] = useState<{ url: string; keterangan?: string } | null>(null);
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<PeneranganHukum | null>(null);

  // Form states
  const [jenis, setJenis] = useState<'Penkum' | 'Luhkum'>('Penkum');
  const [triwulan, setTriwulan] = useState<1 | 2 | 3 | 4>(1);
  const [tahun, setTahun] = useState<number>(2025);
  const [temaInput, setTemaInput] = useState<string>('');
  const [tanggal, setTanggal] = useState<string>(new Date().toISOString().split('T')[0]);
  const [tempat, setTempat] = useState<string>('');
  const [kecamatan, setKecamatan] = useState<KecamatanTabanan>('Tabanan');
  const [jumlahPeserta, setJumlahPeserta] = useState<number>(50);
  const [target, setTarget] = useState<number>(1);
  const [fotoUrlInput, setFotoUrlInput] = useState<string>('');
  const [fotoKetInput, setFotoKetInput] = useState<string>('');
  const [fotoList, setFotoList] = useState<{ url: string; keterangan?: string }[]>([]);

  const canEdit = currentUser.role === 'admin' || currentUser.role === 'penginput';

  const openAddModal = (preJenis: 'Penkum' | 'Luhkum' = 'Penkum', tw: 1 | 2 | 3 | 4 = 1) => {
    setEditingItem(null);
    setJenis(preJenis);
    setTriwulan(tw);
    setTahun(2025);
    setTemaInput('');
    setTanggal(new Date().toISOString().split('T')[0]);
    setTempat('');
    setKecamatan('Tabanan');
    setJumlahPeserta(50);
    setTarget(1);
    setFotoUrlInput('');
    setFotoKetInput('');
    setFotoList([]);
    setShowModal(true);
  };

  const openEditModal = (item: PeneranganHukum) => {
    setEditingItem(item);
    setJenis(item.jenis);
    setTriwulan(item.triwulan);
    setTahun(item.tahun);
    setTemaInput((item.tema || []).join('; '));
    setTanggal(item.tanggal);
    setTempat(item.tempat);
    setKecamatan(item.kecamatan);
    setJumlahPeserta(item.jumlah_peserta);
    setTarget(item.target);
    setFotoUrlInput('');
    setFotoKetInput('');
    setFotoList(item.foto_urls || []);
    setShowModal(true);
  };

  const handleAddFoto = () => {
    if (fotoUrlInput.trim()) {
      const normalized = normalizeImageUrl(fotoUrlInput.trim());
      setFotoList([...fotoList, { url: normalized, keterangan: fotoKetInput.trim() || undefined }]);
      setFotoUrlInput('');
      setFotoKetInput('');
    }
  };

  const handleRemoveFoto = (index: number) => {
    setFotoList(fotoList.filter((_, i) => i !== index));
  };

  const handleRequestDelete = (id: string) => {
    const found = penkumList.find((p) => p.id === id) || null;
    setDeleteConfirmItem(found);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempat || !temaInput) return;

    const temaArray = temaInput.split(';').map((t) => t.trim()).filter(Boolean);
    const finalFotoList = fotoUrlInput.trim()
      ? [...fotoList, { url: normalizeImageUrl(fotoUrlInput.trim()), keterangan: fotoKetInput.trim() || undefined }]
      : fotoList;

    onSavePenkum({
      id: editingItem?.id,
      jenis,
      triwulan,
      tahun,
      tema: temaArray.length > 0 ? temaArray : [temaInput],
      tanggal,
      tempat,
      kecamatan,
      jumlah_peserta: Number(jumlahPeserta) || 0,
      target: Number(target) || 1,
      foto_urls: finalFotoList
    });

    setFotoUrlInput('');
    setFotoKetInput('');
    setShowModal(false);
  };

  return (
    <div className="space-y-5 print:space-y-2">
      {/* Title & Toolbar */}
      <div className="bg-[#202D34] p-4 rounded-lg border border-[#374853] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm print:hidden">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="bg-[#8DC21F] text-[#1B292F] text-xs font-mono font-extrabold px-2 py-0.5 rounded">
              SLIDE {currentSlide}
            </span>
            <h2 className="text-base sm:text-lg font-extrabold text-[#8DC21F] uppercase">
              {currentSlide === 'D.IN.7'
                ? 'DATA PELAKSANAAN KEGIATAN PENKUM & LUHKUM'
                : 'DATA FOTO DOKUMENTASI KEGIATAN PENKUM & LUHKUM'}
            </h2>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            {currentSlide === 'D.IN.7'
              ? 'Papan rekapitulasi pelaksanaan Penerangan Hukum dan Penyuluhan Hukum per Triwulan (I–IV).'
              : 'Papan galeri foto/video dokumentasi kegiatan Penerangan Hukum dan Penyuluhan Hukum per Triwulan (I–IV).'}
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={() => openAddModal('Penkum', 1)}
            className="flex items-center gap-2 px-4 py-2 bg-[#8DC21F] hover:bg-[#9dd824] text-[#1B292F] font-bold text-xs rounded-md shadow-sm transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Data Penkum/Luhkum</span>
          </button>
        )}
      </div>

      {/* Pemisah Output: Tab D.IN.7 vs D.IN.8 & Filter Triwulan (Layar saja) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 print:hidden">
        {/* Segmented Output Switcher D.IN.7 vs D.IN.8 */}
        <div className="inline-flex flex-wrap items-center gap-1.5 bg-[#1A262D] p-1.5 rounded-lg border border-[#374853]">
          <button
            type="button"
            onClick={() => handleSelectSlide('D.IN.7')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-bold transition-colors ${
              currentSlide === 'D.IN.7'
                ? 'bg-[#8DC21F] text-[#1B292F] shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-[#202D34]'
            }`}
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>D.IN.7 · Data Pelaksanaan Kegiatan</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelectSlide('D.IN.8')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-bold transition-colors ${
              currentSlide === 'D.IN.8'
                ? 'bg-[#8DC21F] text-[#1B292F] shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-[#202D34]'
            }`}
          >
            <Camera className="w-3.5 h-3.5 shrink-0" />
            <span>D.IN.8 · Foto Dokumentasi Kegiatan</span>
          </button>
        </div>

        {/* Filter Triwulan */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setSelectedTriwulan('SEMUA')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
              selectedTriwulan === 'SEMUA'
                ? 'bg-[#8DC21F] text-[#1B292F] shadow-sm'
                : 'bg-[#202D34] text-slate-300 hover:text-white border border-[#374853]'
            }`}
          >
            Semua (TW I–IV)
          </button>
          {([1, 2, 3, 4] as const).map((tw) => (
            <button
              key={tw}
              type="button"
              onClick={() => setSelectedTriwulan(tw)}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
                selectedTriwulan === tw
                  ? 'bg-[#8DC21F] text-[#1B292F] shadow-sm'
                  : 'bg-[#202D34] text-slate-300 hover:text-white border border-[#374853]'
              }`}
            >
              TW {toRoman(tw)}
            </button>
          ))}
        </div>
      </div>

      {/* Konten Output Terpisah */}
      {currentSlide === 'D.IN.7' ? (
        <PenkumDin7Board
          penkumList={penkumList}
          selectedTriwulan={selectedTriwulan}
          canEdit={canEdit}
          onAdd={openAddModal}
          onEdit={openEditModal}
          onDelete={handleRequestDelete}
        />
      ) : (
        <PenkumDin8Board
          penkumList={penkumList}
          selectedTriwulan={selectedTriwulan}
          canEdit={canEdit}
          onAdd={openAddModal}
          onEdit={openEditModal}
          onDelete={handleRequestDelete}
          onViewPhoto={(foto) => setViewingPhoto(foto)}
        />
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteConfirmItem && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 print:hidden"
          onClick={() => setDeleteConfirmItem(null)}
        >
          <div
            className="bg-[#202D34] border border-[#3E525E] rounded-xl max-w-md w-full p-5 shadow-2xl space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 text-rose-400 font-bold text-sm">
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>Konfirmasi Hapus Data {deleteConfirmItem.jenis}</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Hapus kegiatan{' '}
              <strong className="text-white">{(deleteConfirmItem.tema || []).join('; ')}</strong>{' '}
              pada Triwulan {toRoman(deleteConfirmItem.triwulan)}?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#2B3A42]">
              <button
                type="button"
                onClick={() => setDeleteConfirmItem(null)}
                className="px-3.5 py-1.5 rounded bg-[#2B3A42] text-slate-200 font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeletePenkum(deleteConfirmItem.id);
                  setDeleteConfirmItem(null);
                }}
                className="px-4 py-1.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Lightbox Foto Dokumentasi */}
      {viewingPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 print:hidden"
          onClick={() => setViewingPhoto(null)}
        >
          <div
            className="max-w-3xl w-full bg-[#202D34] rounded-lg border border-[#374853] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[#2B3A42] flex items-center justify-between">
              <span className="text-xs font-bold text-white">Dokumentasi Kegiatan Intelijen (D.IN.8)</span>
              <button
                type="button"
                onClick={() => setViewingPhoto(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[70vh] flex items-center justify-center bg-black/60 p-2">
              <DokumentasiImage
                url={viewingPhoto.url}
                alt={viewingPhoto.keterangan || 'Foto Dokumentasi'}
                className="max-h-[65vh] max-w-full object-contain"
              />
            </div>
            {viewingPhoto.keterangan && (
              <div className="p-3 bg-[#1A262D] text-xs text-slate-200">
                <span className="font-semibold text-[#8DC21F]">Keterangan:</span> {viewingPhoto.keterangan}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Input/Edit Penkum Luhkum */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto print:hidden">
          <div className="bg-[#202D34] border border-[#3E525E] rounded-xl w-full max-w-2xl my-8 overflow-hidden shadow-2xl">
            <div className="bg-[#1A262D] px-6 py-4 border-b border-[#2B3A42] flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {editingItem ? 'Ubah Data Penerangan/Penyuluhan Hukum' : 'Tambah Kegiatan Penkum / Luhkum'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs text-slate-200">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Jenis Kegiatan</label>
                  <select
                    value={jenis}
                    onChange={(e) => setJenis(e.target.value as 'Penkum' | 'Luhkum')}
                    className="w-full bg-[#2B3A42] border border-[#3E525E] p-2 rounded text-slate-100"
                  >
                    <option value="Penkum">Penkum (Penerangan Hukum)</option>
                    <option value="Luhkum">Luhkum (Penyuluhan Hukum)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Triwulan Pelaksanaan</label>
                  <select
                    value={triwulan}
                    onChange={(e) => setTriwulan(Number(e.target.value) as 1 | 2 | 3 | 4)}
                    className="w-full bg-[#2B3A42] border border-[#3E525E] p-2 rounded text-slate-100"
                  >
                    <option value={1}>Triwulan I</option>
                    <option value={2}>Triwulan II</option>
                    <option value={3}>Triwulan III</option>
                    <option value={4}>Triwulan IV</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Tema / Materi Hukum</label>
                <textarea
                  rows={2}
                  placeholder="Contoh: Pencegahan Korupsi Dana Desa; Penguatan BUMDes"
                  value={temaInput}
                  onChange={(e) => setTemaInput(e.target.value)}
                  className="w-full bg-[#2B3A42] border border-[#3E525E] p-2 rounded text-slate-100"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Tanggal Kegiatan</label>
                  <input
                    type="date"
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                    className="w-full bg-[#2B3A42] border border-[#3E525E] p-2 rounded text-slate-100"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Kecamatan</label>
                  <select
                    value={kecamatan}
                    onChange={(e) => setKecamatan(e.target.value as KecamatanTabanan)}
                    className="w-full bg-[#2B3A42] border border-[#3E525E] p-2 rounded text-slate-100"
                  >
                    {KECAMATAN_TABANAN.map((k) => (
                      <option key={k} value={k}>
                        Kecamatan {k}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Tempat / Lokasi</label>
                  <input
                    type="text"
                    placeholder="Contoh: Aula Kantor Camat Penebel"
                    value={tempat}
                    onChange={(e) => setTempat(e.target.value)}
                    className="w-full bg-[#2B3A42] border border-[#3E525E] p-2 rounded text-slate-100"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Jumlah Peserta Hadir (Orang)</label>
                  <input
                    type="number"
                    min={0}
                    value={jumlahPeserta}
                    onChange={(e) => setJumlahPeserta(parseInt(e.target.value, 10) || 0)}
                    className="w-full bg-[#2B3A42] border border-[#3E525E] p-2 rounded text-slate-100 font-mono"
                    required
                  />
                </div>
              </div>

              {/* Foto Dokumentasi Upload / URL (Untuk D.IN.8) */}
              <div className="space-y-2 pt-2 border-t border-[#2B3A42]">
                <label className="block font-semibold">Foto Dokumentasi Kegiatan (D.IN.8)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="URL foto atau link Google Drive (https://drive.google.com/file/d/...)"
                    value={fotoUrlInput}
                    onChange={(e) => setFotoUrlInput(e.target.value)}
                    className="flex-1 bg-[#2B3A42] border border-[#3E525E] p-2 rounded text-slate-100 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Keterangan foto..."
                    value={fotoKetInput}
                    onChange={(e) => setFotoKetInput(e.target.value)}
                    className="w-48 bg-[#2B3A42] border border-[#3E525E] p-2 rounded text-slate-100 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddFoto}
                    className="px-3 py-2 bg-[#8DC21F] text-[#1B292F] font-bold rounded"
                  >
                    Tambah
                  </button>
                </div>
                <p className="text-[10.5px] text-slate-400">
                  Mendukung URL gambar langsung maupun link Google Drive (pastikan akses share disetel ke &ldquo;Siapa saja yang memiliki link&rdquo;).
                </p>

                {fotoList.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    {fotoList.map((f, i) => (
                      <div key={i} className="relative rounded border border-[#3E525E] p-1 bg-[#1A262D]">
                        <div className="h-16 w-full rounded overflow-hidden">
                          <DokumentasiImage url={f.url} alt="Pratinjau" className="h-16 w-full object-cover" />
                        </div>
                        <p className="text-[10px] text-slate-300 truncate mt-1">{f.keterangan || 'Foto'}</p>
                        <button
                          type="button"
                          onClick={() => handleRemoveFoto(i)}
                          className="absolute top-1 right-1 bg-rose-600 text-white rounded-full p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#2B3A42] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-[#2B3A42] text-slate-300 rounded font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#8DC21F] text-[#1B292F] font-bold rounded shadow-md"
                >
                  Simpan Data
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PenkumLuhkumView;
