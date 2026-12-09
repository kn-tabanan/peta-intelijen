/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Aplikasi Papan Peta Intelijen Kejaksaan Negeri Tabanan (D.IN.1 s.d. D.IN.11)
 * 
 * Fitur:
 * - Autentikasi Berbasis Peran (Admin, Penginput, Pembaca)
 * - Papan Tabel SIADIBIBAM (5W+1H) per Bidang Intelijen
 * - Peta Interaktif Leaflet Kabupaten Tabanan dengan Simbol Sektor Intelijen
 * - Form Validasi Zod dengan Generator Draf Otomatis "Bahwa pada hari..."
 * - Penerangan & Penyuluhan Hukum 4 Kolom Triwulan & Galeri Dokumentasi
 * - Grafik Target vs Realisasi Penkum/Luhkum (D.IN.9)
 * - Grafik Rekapitulasi Perkara 4 Kategori & Sebaran Kecamatan (D.IN.11)
 * - Ekspor Slide Presentasi PPTX Resmi
 */

import React, { useState, useEffect } from 'react';
import HeaderPapan from './components/HeaderPapan';
import DashboardOverview from './components/DashboardOverview';
import TabelSiadibibam from './components/TabelSiadibibam';
import PetaTabanan from './components/PetaTabanan';
import PenkumLuhkumView, { PenkumSlideMode } from './components/PenkumLuhkumView';
import GrafikPenkum from './components/GrafikPenkum';
import GrafikPerkara from './components/GrafikPerkara';
import FormKegiatan from './components/FormKegiatan';
import LoginPage from './components/LoginPage';
import { PrintHeaderA4 } from './components/PrintHeaderA4';
import PrintA4Modal, { PrintA4Options, PrintOrientation } from './components/PrintA4Modal';
import PrintFullReportA4 from './components/PrintFullReportA4';

import { dataService } from './services/dataService';
import { exportToPptx } from './services/pptxExportService';
import { getPerkaraProvider } from './services/perkaraProvider';
import { KegiatanPeta, PeneranganHukum, PerkaraStatTahun, UserProfile, UserRole } from './types';
import { BIDANG_CONFIG, BidangIntelijen, getMapSlideMeta } from './config/symbols.config';
import { CheckCircle2, Printer, SlidersHorizontal, Presentation } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    return dataService.getStoredSessionUser();
  });

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedBidang, setSelectedBidang] = useState<BidangIntelijen>(
    'Ideologi, Politik, Pertahanan dan Keamanan'
  );
  const [petaBidangFilter, setPetaBidangFilter] = useState<string>('SEMUA');
  const [penkumSlide, setPenkumSlide] = useState<PenkumSlideMode>('D.IN.7');

  const [kegiatanList, setKegiatanList] = useState<KegiatanPeta[]>([]);
  const [penkumList, setPenkumList] = useState<PeneranganHukum[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Form modal states
  const [showFormModal, setShowFormModal] = useState<boolean>(false);
  const [editingKegiatan, setEditingKegiatan] = useState<KegiatanPeta | null>(null);

  // Peta focus state
  const [highlightedKegiatan, setHighlightedKegiatan] = useState<KegiatanPeta | null>(null);

  // PPTX export state
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' } | null>(null);

  // A4 Print states (Default format Slide PPT Landscape tanpa TTD)
  const allBidangKeys = Object.keys(BIDANG_CONFIG) as BidangIntelijen[];
  const getRecommendedOrientation = (_tab: string): PrintOrientation => {
    return 'landscape';
  };

  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);
  const [isPrintingFull, setIsPrintingFull] = useState<boolean>(false);
  const [perkaraForPrint, setPerkaraForPrint] = useState<PerkaraStatTahun[]>([]);
  const [printOptions, setPrintOptions] = useState<PrintA4Options>({
    scope: 'active',
    orientation: 'landscape',
    includeKop: true,
    sections: {
      ringkasan: true,
      peta: true,
      bidangList: allBidangKeys,
      din7: true,
      din8: true,
      perkara: true
    }
  });

  // Terapkan aturan @page ukuran A4 (Portrait / Landscape) secara dinamis
  useEffect(() => {
    const styleId = 'dynamic-a4-page-style';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    const marginVal = printOptions.orientation === 'landscape' ? '10mm 11mm' : '12mm 13mm';
    styleEl.textContent = `@media print { @page { size: A4 ${printOptions.orientation}; margin: ${marginVal}; } }`;
  }, [printOptions.orientation]);

  // Sinkronkan orientasi bawaan saat tab berubah agar Ctrl+P langsung optimal
  useEffect(() => {
    setPrintOptions((prev) => ({
      ...prev,
      orientation: getRecommendedOrientation(activeTab)
    }));
  }, [activeTab]);

  // Kembalikan state setelah dialog cetak ditutup
  useEffect(() => {
    const handleAfterPrint = () => {
      document.body.classList.remove('is-printing-full');
      setIsPrintingFull(false);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
      document.body.classList.remove('is-printing-full');
    };
  }, []);

  const showToast = (text: string, type: 'success' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Eksekusi cetak ke A4 (Halaman Aktif atau Laporan Lengkap)
  const triggerPrintA4 = async (opts: PrintA4Options) => {
    setPrintOptions(opts);
    setShowPrintModal(false);

    if (opts.scope === 'full') {
      try {
        const provider = getPerkaraProvider();
        const currentYear = new Date().getFullYear();
        const res = await provider.getPerkara(currentYear - 4, currentYear);
        setPerkaraForPrint(res.data || []);
      } catch {
        setPerkaraForPrint([]);
      }
      document.body.classList.add('is-printing-full');
      setIsPrintingFull(true);
    } else {
      document.body.classList.remove('is-printing-full');
      setIsPrintingFull(false);
    }

    // Tunggu seluruh gambar (termasuk Peta Tabanan & Simbol Sektor) selesai dimuat sebelum mencetak
    const waitForImages = async () => {
      const targetId = opts.scope === 'full' ? 'a4-full-report' : 'a4-active-view';
      const container = document.getElementById(targetId);
      if (!container) return;
      const imgs = Array.from(container.querySelectorAll('img'));
      await Promise.all(
        imgs.map(
          (img) =>
            new Promise<void>((resolve) => {
              if (img.complete && img.naturalWidth > 0) {
                resolve();
                return;
              }
              const done = () => resolve();
              img.addEventListener('load', done, { once: true });
              img.addEventListener('error', done, { once: true });
              setTimeout(done, 1500);
            })
        )
      );
    };

    requestAnimationFrame(() => {
      setTimeout(async () => {
        await waitForImages();
        window.print();
      }, 180);
    });
  };

  const handleQuickPrintActive = () => {
    const recommended = getRecommendedOrientation(activeTab);
    triggerPrintA4({
      ...printOptions,
      scope: 'active',
      orientation: recommended
    });
  };

  const getActivePrintMeta = (): { judul: string; kode: string; subJudul: string } => {
    switch (activeTab) {
      case 'dashboard':
        return {
          judul: 'RINGKASAN PAPAN DATA PETA INTELIJEN',
          kode: 'D.IN.1 – D.IN.11',
          subJudul: 'Rekapitulasi Kegiatan Intelijen per Bidang, Triwulan, dan 10 Kecamatan Kabupaten Tabanan'
        };
      case 'tabel-bidang': {
        const meta = BIDANG_CONFIG[selectedBidang];
        return {
          judul: meta.judulPapan,
          kode: `SLIDE ${meta.kodeSlide}`,
          subJudul: meta.deskripsi
        };
      }
      case 'peta': {
        if (petaBidangFilter !== 'SEMUA') {
          const mapMeta = getMapSlideMeta(petaBidangFilter);
          const bMeta = BIDANG_CONFIG[petaBidangFilter as BidangIntelijen];
          return {
            judul: mapMeta.judulPeta,
            kode: `SLIDE ${mapMeta.kodePeta}`,
            subJudul: bMeta?.deskripsi || 'Pemetaan 10 Kecamatan Wilayah Hukum Kejaksaan Negeri Tabanan'
          };
        }
        return {
          judul: 'PETA SEBARAN POTENSI INTELIJEN WILAYAH KABUPATEN TABANAN',
          kode: 'SLIDE D.IN.2',
          subJudul: 'Pemetaan 10 Kecamatan Wilayah Hukum Kejaksaan Negeri Tabanan'
        };
      }
      case 'penkum':
        if (penkumSlide === 'D.IN.8') {
          return {
            judul: 'DATA FOTO DOKUMENTASI KEGIATAN PENERANGAN HUKUM DAN PENYULUHAN HUKUM',
            kode: 'SLIDE D.IN.8',
            subJudul: 'Dokumentasi Foto/Video Kegiatan Penerangan Hukum dan Penyuluhan Hukum per Triwulan (I–IV)'
          };
        }
        return {
          judul: 'DATA PELAKSANAAN KEGIATAN PENERANGAN HUKUM DAN PENYULUHAN HUKUM',
          kode: 'SLIDE D.IN.7',
          subJudul: 'Rekapitulasi Tema, Waktu, Tempat, dan Jumlah Peserta per Triwulan (I–IV)'
        };
      case 'grafik-penkum':
        return {
          judul: 'GRAFIK TARGET VS REALISASI PENERANGAN & PENYULUHAN HUKUM',
          kode: 'SLIDE D.IN.9',
          subJudul: 'Capaian Pelaksanaan Kegiatan Intelijen Yustisial Bidang Hukum per Triwulan'
        };
      case 'grafik-perkara':
        return {
          judul: 'GRAFIK SUMMARY PENANGANAN PERKARA KEJAKSAAN NEGERI TABANAN',
          kode: 'SLIDE D.IN.11',
          subJudul: 'Statistik 5 Tahun Terakhir (Tipikor, Narkotika, Terorisme & Perhatian Masyarakat)'
        };
      default:
        return {
          judul: 'PAPAN DATA PETA INTELIJEN KEJAKSAAN NEGERI TABANAN',
          kode: 'D.IN',
          subJudul: ''
        };
    }
  };

  // Muat data kegiatan dan penkum
  const refreshData = async () => {
    try {
      const [kList, pList] = await Promise.all([
        dataService.getKegiatanList(),
        dataService.getPeneranganHukumList()
      ]);
      setKegiatanList(kList);
      setPenkumList(pList);
    } catch (err) {
      console.error('Gagal memuat data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  // Handler CRUD Kegiatan Peta
  const handleSaveKegiatan = async (data: Omit<KegiatanPeta, 'id' | 'created_at' | 'updated_at'> & { id?: string }) => {
    try {
      await dataService.saveKegiatan(data);
      setShowFormModal(false);
      setEditingKegiatan(null);
      await refreshData();
      showToast(data.id ? 'Perubahan kegiatan berhasil disimpan' : 'Kegiatan baru berhasil dicatat dalam papan');
    } catch (err: any) {
      alert('Gagal menyimpan kegiatan: ' + err.message);
    }
  };

  const handleDeleteKegiatan = async (id: string) => {
    try {
      await dataService.deleteKegiatan(id);
      await refreshData();
      showToast('Data kegiatan intelijen berhasil dihapus', 'info');
    } catch (err: any) {
      alert('Gagal menghapus kegiatan: ' + err.message);
    }
  };

  // Handler CRUD Penkum
  const handleSavePenkum = async (data: Omit<PeneranganHukum, 'id' | 'created_at'> & { id?: string }) => {
    try {
      await dataService.savePeneranganHukum(data);
      await refreshData();
      showToast('Data Penerangan/Penyuluhan Hukum berhasil disimpan');
    } catch (err: any) {
      alert('Gagal menyimpan penkum: ' + err.message);
    }
  };

  const handleDeletePenkum = async (id: string) => {
    try {
      await dataService.deletePeneranganHukum(id);
      await refreshData();
      showToast('Data Penkum/Luhkum dihapus', 'info');
    } catch (err: any) {
      alert('Gagal menghapus penkum: ' + err.message);
    }
  };

  // Handler Ekspor PPTX
  const handleExportPptx = async () => {
    try {
      setIsExporting(true);
      const provider = getPerkaraProvider();
      const currentYear = new Date().getFullYear();
      const perkaraRes = await provider.getPerkara(currentYear - 4, currentYear);
      const perkaraList = Array.isArray(perkaraRes) ? perkaraRes : perkaraRes.data;

      const fileName = await exportToPptx({
        kegiatanList,
        penkumList,
        perkaraList,
        tahun: currentYear
      });

      showToast(`Slide PPTX berhasil diunduh: ${fileName}`);
    } catch (err: any) {
      console.error('Gagal mengekspor PPTX:', err);
      showToast('Gagal mengekspor PPTX: ' + err.message, 'info');
    } finally {
      setIsExporting(false);
    }
  };

  // Handler navigasi dari tabel ke peta
  const handleViewOnMap = (kegiatan: KegiatanPeta) => {
    setHighlightedKegiatan(kegiatan);
    setPetaBidangFilter(kegiatan.bidang);
    setActiveTab('peta');
  };

  // Handler ganti peran
  const handleRoleSwitch = (newRole: UserRole) => {
    const updated = dataService.setCurrentUser(newRole);
    setCurrentUser(updated);
    showToast(`Peran dialihkan ke: ${newRole.toUpperCase()}`);
  };

  const handleLogout = () => {
    dataService.clearSessionUser();
    setCurrentUser(null);
  };

  // Jika belum login, tampilkan halaman Login
  if (!currentUser) {
    return (
      <LoginPage
        onLoginSuccess={(user) => {
          dataService.saveSessionUser(user);
          setCurrentUser(user);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#2B3A42] text-slate-100 flex flex-col font-sans overflow-x-hidden w-full max-w-full">
      
      {/* 1. Header Papan Tiga Zona */}
      <HeaderPapan
        currentUser={currentUser}
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onRoleSwitch={handleRoleSwitch}
        onLogout={handleLogout}
      />

      {/* 2. Main Content Viewport (Overflow-x Hidden) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 overflow-x-hidden">
        
        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-[#1A262D] border border-[#8DC21F] text-slate-100 px-4 py-3 rounded-lg shadow-2xl flex items-center gap-3 text-xs animate-in slide-in-from-bottom-3 duration-200 print:hidden">
            <CheckCircle2 className="w-4 h-4 text-[#8DC21F] shrink-0" />
            <span className="font-medium">{toastMessage.text}</span>
          </div>
        )}

        {/* Compact Slide PPT & Print A4 Action Bar (Tidak memenuhi Navbar atas) */}
        <div className="mb-4 bg-[#202D34] border border-[#374853] rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs shadow-sm print:hidden">
          <div className="flex items-center gap-2 text-slate-300">
            <Presentation className="w-4 h-4 text-[#8DC21F] shrink-0" />
            <span>
              Format Slide <strong className="text-white font-mono">PPT / A4 Landscape</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isExporting}
              onClick={handleExportPptx}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#8DC21F] hover:bg-[#9dd824] text-[#1B292F] font-bold transition-colors shadow-sm disabled:opacity-60"
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>{isExporting ? 'Membuat PPT...' : 'Unduh Format PPT (.pptx)'}</span>
            </button>
            <button
              type="button"
              onClick={handleQuickPrintActive}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2B3A42] hover:bg-[#344650] text-slate-100 border border-[#3E525E] font-semibold transition-colors"
            >
              <Printer className="w-3.5 h-3.5 text-[#8DC21F]" />
              <span>Cetak Slide Ini (A4)</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPrintModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2B3A42] hover:bg-[#344650] text-slate-100 border border-[#3E525E] font-semibold transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#8DC21F]" />
              <span>Atur & Cetak Semua Slide</span>
            </button>
          </div>
        </div>

        {/* Active View Wrapper untuk Cetak Halaman Aktif */}
        <div id="a4-active-view">
          {printOptions.includeKop && (() => {
            const meta = getActivePrintMeta();
            return (
              <PrintHeaderA4
                judulDokumen={meta.judul}
                kodeSlide={meta.kode}
                subJudul={meta.subJudul}
                orientasi={printOptions.orientation}
              />
            );
          })()}

          {/* Dynamic Tab Views */}
          {activeTab === 'dashboard' && (
            <DashboardOverview
              kegiatanList={kegiatanList}
              penkumList={penkumList}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onSelectBidang={(b) => setSelectedBidang(b)}
            />
          )}

          {activeTab === 'tabel-bidang' && (
            <TabelSiadibibam
              kegiatanList={kegiatanList}
              currentUser={currentUser}
              selectedBidang={selectedBidang}
              onSelectBidang={setSelectedBidang}
              onTambah={() => {
                setEditingKegiatan(null);
                setShowFormModal(true);
              }}
              onUbah={(k) => {
                setEditingKegiatan(k);
                setShowFormModal(true);
              }}
              onHapus={handleDeleteKegiatan}
              onViewOnMap={handleViewOnMap}
            />
          )}

          {activeTab === 'peta' && (
            <PetaTabanan
              kegiatanList={kegiatanList}
              selectedKegiatan={highlightedKegiatan}
              onSelectKegiatan={(k) => setHighlightedKegiatan(k)}
              filterBidang={petaBidangFilter}
              onFilterBidangChange={setPetaBidangFilter}
            />
          )}

          {activeTab === 'penkum' && (
            <PenkumLuhkumView
              penkumList={penkumList}
              currentUser={currentUser}
              activeSlide={penkumSlide}
              onSlideChange={setPenkumSlide}
              onSavePenkum={handleSavePenkum}
              onDeletePenkum={handleDeletePenkum}
            />
          )}

          {activeTab === 'grafik-penkum' && (
            <GrafikPenkum penkumList={penkumList} />
          )}

          {activeTab === 'grafik-perkara' && (
            <GrafikPerkara penkumList={penkumList} userRole={currentUser.role} />
          )}
        </div>

        {/* Laporan Lengkap Multi-Slide A4 (Hanya saat mencetak Semua Slide) */}
        {isPrintingFull && (
          <PrintFullReportA4
            kegiatanList={kegiatanList}
            penkumList={penkumList}
            perkaraList={perkaraForPrint}
            orientation={printOptions.orientation}
            includeKop={printOptions.includeKop}
            sections={printOptions.sections}
          />
        )}
      </main>

      {/* Modal Pengaturan Cetak A4 & Ekspor PPT */}
      <PrintA4Modal
        isOpen={showPrintModal}
        activeTab={activeTab}
        selectedBidang={selectedBidang}
        penkumSlide={penkumSlide}
        defaultOrientation={getRecommendedOrientation(activeTab)}
        isExportingPptx={isExporting}
        onClose={() => setShowPrintModal(false)}
        onConfirmPrint={triggerPrintA4}
        onExportPptx={handleExportPptx}
      />

      {/* 3. Modal Form Tambah/Ubah Kegiatan SIADIBIBAM */}
      {showFormModal && (
        <FormKegiatan
          initialData={editingKegiatan}
          defaultBidang={selectedBidang}
          onSave={handleSaveKegiatan}
          onClose={() => {
            setShowFormModal(false);
            setEditingKegiatan(null);
          }}
        />
      )}

      {/* 4. Footer Resmi Kejaksaan */}
      <footer className="bg-[#1F2B32] border-t border-[#374853] py-4 text-center text-xs text-slate-400 mt-auto print:hidden">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-300">KEJAKSAAN NEGERI TABANAN</span>
            <span>·</span>
            <span>Seksi Intelijen</span>
          </div>
          <div className="text-[11px] text-slate-400">
            Papan Data Peta Intelijen (D.IN.1 s.d. D.IN.11) · Hak Cipta Terpelihara © {new Date().getFullYear()}
          </div>
        </div>
      </footer>

    </div>
  );
}
