import React, { useEffect, useState } from 'react';
import { Lock, Upload, X } from 'lucide-react';
import { SCHEMA_LIMITS, type ProductItem } from '../types/catalog';
import { compressImageFileToDataUrl, sanitizeString } from '../lib/imageUtils';
import { SafeImage } from './ArchitecturalVisuals';

export interface PortfolioFormValues {
  productId: string;
  title: string;
  clientName: string;
  location: string;
  caption: string;
  fabricUsed: string;
  year: string;
  imageUrl: string;
  published: boolean;
}

interface PortfolioPhotoModalProps {
  isOpen: boolean;
  products: ProductItem[];
  defaultProductId?: string;
  isAdmin: boolean;
  onSignInAdmin: () => Promise<void>;
  onClose: () => void;
  onSubmit: (values: PortfolioFormValues) => Promise<void>;
}

export const PortfolioPhotoModal: React.FC<PortfolioPhotoModalProps> = ({
  isOpen,
  products,
  defaultProductId,
  isAdmin,
  onSignInAdmin,
  onClose,
  onSubmit,
}) => {
  const [productId, setProductId] = useState('');
  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [location, setLocation] = useState('');
  const [fabricUsed, setFabricUsed] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [published, setPublished] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setProductId(defaultProductId || products[0]?.id || '');
    setTitle('');
    setClientName('');
    setLocation('');
    setFabricUsed('');
    setYear(String(new Date().getFullYear()));
    setCaption('');
    setImageUrl('');
    setPublished(true);
  }, [isOpen, defaultProductId, products]);

  if (!isOpen) return null;

  const selectedProduct = products.find((p) => p.id === productId);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setImageUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses foto portofolio.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isAdmin) {
      setError('Silakan masuk dengan akun Admin terlebih dahulu untuk mengunggah portofolio.');
      return;
    }

    const cleanTitle = sanitizeString(title, SCHEMA_LIMITS.portfolio.titleMax);
    if (!productId) {
      setError('Pilih produk terkait untuk foto portofolio ini.');
      return;
    }
    if (!cleanTitle) {
      setError('Judul proyek / ruangan wajib diisi.');
      return;
    }
    if (!imageUrl.trim()) {
      setError('Unggah foto pemasangan atau masukkan URL gambar terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        productId,
        title: cleanTitle,
        clientName: sanitizeString(clientName, SCHEMA_LIMITS.portfolio.clientNameMax),
        location: sanitizeString(location, SCHEMA_LIMITS.portfolio.locationMax),
        caption: sanitizeString(caption, SCHEMA_LIMITS.portfolio.captionMax),
        fabricUsed: sanitizeString(fabricUsed, SCHEMA_LIMITS.portfolio.fabricUsedMax),
        year: sanitizeString(
          year || String(new Date().getFullYear()),
          SCHEMA_LIMITS.portfolio.yearMax
        ),
        imageUrl: imageUrl.trim(),
        published,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan foto portofolio.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portfolio-modal-title"
    >
      <div className="relative w-full max-w-xl bg-white rounded-lg border border-[#E4E6E3] shadow-2xl my-8 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E6E3]">
          <div>
            <h2
              id="portfolio-modal-title"
              className="font-display text-xl font-semibold text-[#181A1B]"
            >
              Tambah Foto Portofolio Proyek
            </h2>
            <p className="text-xs text-[#52585C] mt-0.5">
              Dokumentasikan hasil pemasangan untuk ditampilkan di galeri produk &amp; portofolio.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#52585C] hover:text-[#181A1B] hover:bg-[#F3F4F2] rounded-md cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
          {!isAdmin && (
            <div className="p-4 rounded-md bg-[#F3F5F4] border border-[#D4D7D2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-[#1B3B36] mt-0.5 shrink-0" />
                <p className="text-xs text-[#303537] leading-relaxed">
                  Masuk sebagai Admin untuk menambahkan dokumentasi foto proyek baru.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void onSignInAdmin()}
                className="px-3.5 py-2 text-xs font-medium text-white bg-[#1B3B36] hover:bg-[#244E47] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Masuk Admin
              </button>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
              Produk Terkait *
            </label>
            <select
              required
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#D4D7D2] rounded-md bg-white focus:outline-none focus:border-[#1B3B36]"
            >
              {products.map((prod) => (
                <option key={prod.id} value={prod.id}>
                  {prod.name} ({prod.category})
                </option>
              ))}
            </select>
          </div>

          <div className="p-4 rounded-md border border-[#E4E6E3] bg-[#FAFAF9] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-[#181A1B]">
                Foto Pemasangan *
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1B3B36] bg-white border border-[#D4D7D2] hover:bg-[#F3F4F2] rounded-md cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Memproses...' : 'Unggah Foto'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
            </div>

            {imageUrl ? (
              <div className="aspect-[16/10] rounded-md overflow-hidden border border-[#E4E6E3] bg-white">
                <SafeImage
                  src={imageUrl}
                  alt={title || 'Pratinjau foto portofolio'}
                  fallbackVariant={selectedProduct?.visualVariant || 'custom'}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="h-32 rounded-md border border-dashed border-[#C7CCC8] bg-white flex flex-col items-center justify-center text-xs text-[#52585C]">
                <span>Pilih foto hasil instalasi (JPG, PNG, WebP)</span>
                <span className="text-[11px] text-[#7A8185] mt-0.5">
                  Otomatis dikompresi agar ringan &amp; cepat dimuat di PWA
                </span>
              </div>
            )}

            <input
              type="text"
              value={imageUrl.startsWith('data:') ? '' : imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Atau tempel URL foto langsung"
              className="w-full px-3 py-1.5 text-xs border border-[#D4D7D2] rounded-md bg-white focus:outline-none focus:border-[#1B3B36]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
              Judul Proyek / Ruangan *
            </label>
            <input
              type="text"
              required
              maxLength={SCHEMA_LIMITS.portfolio.titleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Ruang Direksi Lt. 18 — Motorized Roller Blinds"
              className="w-full px-3 py-2 text-sm border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
                Nama Klien / Gedung
              </label>
              <input
                type="text"
                maxLength={SCHEMA_LIMITS.portfolio.clientNameMax}
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="PT / Menara Perkantoran"
                className="w-full px-3 py-2 text-sm border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
                Lokasi Pemasangan
              </label>
              <input
                type="text"
                maxLength={SCHEMA_LIMITS.portfolio.locationMax}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="SCBD, Jakarta Selatan"
                className="w-full px-3 py-2 text-sm border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
                Bahan / Fabric yang Digunakan
              </label>
              <input
                type="text"
                maxLength={SCHEMA_LIMITS.portfolio.fabricUsedMax}
                value={fabricUsed}
                onChange={(e) => setFabricUsed(e.target.value)}
                placeholder="Contoh: Solar Screen 3% Stone Grey"
                className="w-full px-3 py-2 text-sm border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
                Tahun
              </label>
              <input
                type="text"
                maxLength={SCHEMA_LIMITS.portfolio.yearMax}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="2026"
                className="w-full px-3 py-2 text-sm font-mono border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
              Catatan Teknis / Keterangan Instalasi
            </label>
            <textarea
              rows={3}
              maxLength={SCHEMA_LIMITS.portfolio.captionMax}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Detail ukuran bentang jendela, jenis sistem operasi, atau hasil pencahayaan..."
              className="w-full px-3 py-2 text-sm border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#303537] cursor-pointer">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="rounded border-[#D4D7D2] text-[#1B3B36] focus:ring-[#1B3B36]"
            />
            Tampilkan foto ini di galeri portofolio publik
          </label>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E4E6E3]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#52585C] bg-white border border-[#D4D7D2] hover:bg-[#F3F4F2] rounded-md cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || !isAdmin}
              className="px-5 py-2 text-xs font-medium text-white bg-[#1B3B36] hover:bg-[#244E47] disabled:opacity-50 rounded-md cursor-pointer"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Foto Portofolio'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
