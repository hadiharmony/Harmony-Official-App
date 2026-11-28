import React, { useEffect, useState } from 'react';
import { ImagePlus, Lock, Plus, Trash2, Upload, X } from 'lucide-react';
import {
  FABRIC_CATEGORIES,
  PRODUCT_CATEGORIES,
  SCHEMA_LIMITS,
  type ProductItem,
  type ProductVisualVariant,
} from '../types/catalog';
import {
  compressImageFileToDataUrl,
  sanitizeString,
  sanitizeStringList,
} from '../lib/imageUtils';
import { SafeImage } from './ArchitecturalVisuals';

export interface ProductFormValues {
  name: string;
  category: string;
  shortDescription: string;
  description: string;
  priceFrom: number;
  unit: string;
  leadTime: string;
  highlights: string[];
  compatibleFabricTypes: string[];
  imageUrl: string;
  visualVariant: ProductVisualVariant;
  published: boolean;
  initialPortfolioTitle?: string;
  initialPortfolioClient?: string;
  initialPortfolioLocation?: string;
  initialPortfolioImageUrl?: string;
}

interface ProductFormModalProps {
  isOpen: boolean;
  editingProduct: ProductItem | null;
  isAdmin: boolean;
  onSignInAdmin: () => Promise<void>;
  onClose: () => void;
  onSubmit: (values: ProductFormValues) => Promise<void>;
}

const VISUAL_VARIANTS: { value: ProductVisualVariant; label: string }[] = [
  { value: 'roller', label: 'Roller Blinds' },
  { value: 'vertical', label: 'Vertical Blinds' },
  { value: 'horizontal', label: 'Horizontal Blinds' },
  { value: 'wooden', label: 'Wooden Blinds' },
  { value: 'magnetic-screen', label: 'Kasa Nyamuk Magnetic' },
  { value: 'wallpaper', label: 'Wallpaper' },
  { value: 'glass-film', label: 'Sticker Kaca' },
  { value: 'custom', label: 'Standar Arsitektural' },
];

const UNIT_OPTIONS = ['m²', 'm¹', 'roll', 'unit', 'set'];

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  editingProduct,
  isAdmin,
  onSignInAdmin,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(PRODUCT_CATEGORIES[0]);
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [priceFrom, setPriceFrom] = useState('250000');
  const [unit, setUnit] = useState('m²');
  const [leadTime, setLeadTime] = useState('3–5 Hari Kerja');
  const [visualVariant, setVisualVariant] = useState<ProductVisualVariant>('roller');
  const [imageUrl, setImageUrl] = useState('');
  const [highlights, setHighlights] = useState<string[]>(['']);
  const [compatibleFabricTypes, setCompatibleFabricTypes] = useState<string[]>([
    'Dim Out',
    'Blackout',
  ]);
  const [published, setPublished] = useState(true);

  const [initialPortfolioTitle, setInitialPortfolioTitle] = useState('');
  const [initialPortfolioClient, setInitialPortfolioClient] = useState('');
  const [initialPortfolioLocation, setInitialPortfolioLocation] = useState('');
  const [initialPortfolioImageUrl, setInitialPortfolioImageUrl] = useState('');

  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingPortfolio, setUploadingPortfolio] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingProduct) {
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setShortDescription(editingProduct.shortDescription);
      setDescription(editingProduct.description);
      setPriceFrom(String(editingProduct.priceFrom));
      setUnit(editingProduct.unit);
      setLeadTime(editingProduct.leadTime);
      setVisualVariant(editingProduct.visualVariant);
      setImageUrl(editingProduct.imageUrl);
      setHighlights(
        editingProduct.highlights.length > 0 ? editingProduct.highlights : ['']
      );
      setCompatibleFabricTypes(editingProduct.compatibleFabricTypes);
      setPublished(editingProduct.published);
      setInitialPortfolioTitle('');
      setInitialPortfolioClient('');
      setInitialPortfolioLocation('');
      setInitialPortfolioImageUrl('');
    } else {
      setName('');
      setCategory(PRODUCT_CATEGORIES[0]);
      setShortDescription('');
      setDescription('');
      setPriceFrom('250000');
      setUnit('m²');
      setLeadTime('3–5 Hari Kerja');
      setVisualVariant('roller');
      setImageUrl('');
      setHighlights(['', '']);
      setCompatibleFabricTypes(['Dim Out', 'Semi Blackout', 'Blackout', 'Solar Screen']);
      setPublished(true);
      setInitialPortfolioTitle('');
      setInitialPortfolioClient('');
      setInitialPortfolioLocation('');
      setInitialPortfolioImageUrl('');
    }
  }, [isOpen, editingProduct]);

  if (!isOpen) return null;

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setImageUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses foto produk.');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handlePortfolioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPortfolio(true);
    setError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setInitialPortfolioImageUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses foto portofolio.');
    } finally {
      setUploadingPortfolio(false);
      e.target.value = '';
    }
  };

  const toggleFabricType = (fabricCat: string) => {
    setCompatibleFabricTypes((prev) =>
      prev.includes(fabricCat)
        ? prev.filter((item) => item !== fabricCat)
        : prev.length < SCHEMA_LIMITS.product.maxCompatibleFabrics
          ? [...prev, fabricCat]
          : prev
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isAdmin) {
      setError('Silakan masuk dengan akun Admin terlebih dahulu untuk menyimpan perubahan.');
      return;
    }

    const cleanName = sanitizeString(name, SCHEMA_LIMITS.product.nameMax);
    const cleanShortDesc = sanitizeString(
      shortDescription,
      SCHEMA_LIMITS.product.shortDescriptionMax
    );
    const cleanDesc = sanitizeString(description, SCHEMA_LIMITS.product.descriptionMax);
    const parsedPrice = Number(priceFrom);

    if (!cleanName) {
      setError('Nama produk wajib diisi.');
      return;
    }
    if (!cleanShortDesc) {
      setError('Ringkasan singkat produk wajib diisi.');
      return;
    }
    if (!cleanDesc) {
      setError('Deskripsi lengkap produk wajib diisi.');
      return;
    }
    if (
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0 ||
      parsedPrice > SCHEMA_LIMITS.product.priceMax
    ) {
      setError('Harga mulai tidak valid.');
      return;
    }

    const cleanHighlights = sanitizeStringList(
      highlights,
      SCHEMA_LIMITS.product.maxHighlights,
      SCHEMA_LIMITS.product.listItemMax
    );

    setSubmitting(true);
    try {
      await onSubmit({
        name: cleanName,
        category: sanitizeString(category, SCHEMA_LIMITS.product.categoryMax),
        shortDescription: cleanShortDesc,
        description: cleanDesc,
        priceFrom: Math.round(parsedPrice),
        unit: sanitizeString(unit || 'm²', SCHEMA_LIMITS.product.unitMax),
        leadTime: sanitizeString(
          leadTime || '3–5 Hari Kerja',
          SCHEMA_LIMITS.product.leadTimeMax
        ),
        highlights: cleanHighlights,
        compatibleFabricTypes: sanitizeStringList(
          compatibleFabricTypes,
          SCHEMA_LIMITS.product.maxCompatibleFabrics,
          SCHEMA_LIMITS.product.listItemMax
        ),
        imageUrl: imageUrl.trim(),
        visualVariant,
        published,
        initialPortfolioTitle: !editingProduct
          ? sanitizeString(initialPortfolioTitle, SCHEMA_LIMITS.portfolio.titleMax)
          : undefined,
        initialPortfolioClient: !editingProduct
          ? sanitizeString(initialPortfolioClient, SCHEMA_LIMITS.portfolio.clientNameMax)
          : undefined,
        initialPortfolioLocation: !editingProduct
          ? sanitizeString(initialPortfolioLocation, SCHEMA_LIMITS.portfolio.locationMax)
          : undefined,
        initialPortfolioImageUrl: !editingProduct
          ? initialPortfolioImageUrl.trim()
          : undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan produk.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="relative w-full max-w-2xl bg-white rounded-lg border border-[#E4E6E3] shadow-2xl my-8 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E6E3]">
          <div>
            <h2
              id="product-modal-title"
              className="font-display text-xl font-semibold text-[#181A1B]"
            >
              {editingProduct ? 'Edit Produk Katalog' : 'Tambah Produk Baru'}
            </h2>
            <p className="text-xs text-[#52585C] mt-0.5">
              Lengkapi informasi produk, kisaran harga, keunggulan, dan foto utama.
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

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
          {!isAdmin && (
            <div className="p-4 rounded-md bg-[#F3F5F4] border border-[#D4D7D2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-[#1B3B36] mt-0.5 shrink-0" />
                <p className="text-xs text-[#303537] leading-relaxed">
                  Untuk menambahkan atau mengubah produk katalog di database Harmony Interior,
                  silakan masuk menggunakan akun Admin Google terdaftar.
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
                Nama Produk *
              </label>
              <input
                type="text"
                required
                maxLength={SCHEMA_LIMITS.product.nameMax}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Zebra Blinds Kantor"
                className="w-full px-3 py-2 text-sm border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
                Kategori Produk *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D4D7D2] rounded-md bg-white focus:outline-none focus:border-[#1B3B36]"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
              Ringkasan Singkat (Tampil di Kartu Katalog) *
            </label>
            <input
              type="text"
              required
              maxLength={SCHEMA_LIMITS.product.shortDescriptionMax}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Ringkasan 1–2 kalimat keunggulan utama produk untuk ruang kerja"
              className="w-full px-3 py-2 text-sm border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
              Deskripsi Lengkap Produk *
            </label>
            <textarea
              required
              rows={4}
              maxLength={SCHEMA_LIMITS.product.descriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan mekanisme operasional, rekomendasi ruang kantor, keunggulan material, dan opsi pemasangan..."
              className="w-full px-3 py-2 text-sm border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
                Harga Mulai (IDR) *
              </label>
              <input
                type="number"
                required
                min={0}
                max={SCHEMA_LIMITS.product.priceMax}
                step={1000}
                value={priceFrom}
                onChange={(e) => setPriceFrom(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
                Satuan Harga
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D4D7D2] rounded-md bg-white focus:outline-none focus:border-[#1B3B36]"
              >
                {UNIT_OPTIONS.map((u) => (
                  <option key={u} value={u}>
                    per {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
                Estimasi Pengerjaan
              </label>
              <input
                type="text"
                maxLength={SCHEMA_LIMITS.product.leadTimeMax}
                value={leadTime}
                onChange={(e) => setLeadTime(e.target.value)}
                placeholder="3–5 Hari Kerja"
                className="w-full px-3 py-2 text-sm border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
              />
            </div>
          </div>

          {/* Foto Utama Produk */}
          <div className="p-4 rounded-md border border-[#E4E6E3] bg-[#FAFAF9] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-[#181A1B]">
                Foto Utama Produk
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1B3B36] bg-white border border-[#D4D7D2] hover:bg-[#F3F4F2] rounded-md cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingCover ? 'Memproses...' : 'Unggah Foto'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="hidden"
                  disabled={uploadingCover}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <div className="sm:col-span-5 aspect-[4/3] rounded-md overflow-hidden border border-[#E4E6E3] bg-white">
                <SafeImage
                  src={imageUrl}
                  alt={name || 'Pratinjau produk'}
                  fallbackVariant={visualVariant}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:col-span-7 space-y-2.5">
                <input
                  type="text"
                  value={imageUrl.startsWith('data:') ? '' : imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Atau tempel URL foto (opsional)"
                  className="w-full px-3 py-2 text-xs border border-[#D4D7D2] rounded-md bg-white focus:outline-none focus:border-[#1B3B36]"
                />
                <div>
                  <label className="block text-[11px] text-[#52585C] mb-1">
                    Ilustrasi Cadangan (jika tanpa foto)
                  </label>
                  <select
                    value={visualVariant}
                    onChange={(e) =>
                      setVisualVariant(e.target.value as ProductVisualVariant)
                    }
                    className="w-full px-3 py-1.5 text-xs border border-[#D4D7D2] rounded-md bg-white focus:outline-none focus:border-[#1B3B36]"
                  >
                    {VISUAL_VARIANTS.map((v) => (
                      <option key={v.value} value={v.value}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    Hapus foto terpasang
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Keunggulan Produk */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[#181A1B]">
                Poin Keunggulan &amp; Spesifikasi Singkat
              </label>
              {highlights.length < SCHEMA_LIMITS.product.maxHighlights && (
                <button
                  type="button"
                  onClick={() => setHighlights((prev) => [...prev, ''])}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1B3B36] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Poin
                </button>
              )}
            </div>
            <div className="space-y-2">
              {highlights.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={SCHEMA_LIMITS.product.listItemMax}
                    value={item}
                    onChange={(e) => {
                      const next = [...highlights];
                      next[idx] = e.target.value;
                      setHighlights(next);
                    }}
                    placeholder={`Keunggulan #${idx + 1} (contoh: Opsi Chain & Motorized)`}
                    className="flex-1 px-3 py-1.5 text-sm border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
                  />
                  {highlights.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setHighlights((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1.5 text-[#52585C] hover:text-red-600 rounded cursor-pointer"
                      aria-label="Hapus poin"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Jenis Bahan Kompatibel */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#181A1B]">
              Jenis Bahan / Fabric yang Kompatibel
            </label>
            <div className="flex flex-wrap gap-2">
              {FABRIC_CATEGORIES.map((fabricCat) => {
                const active = compatibleFabricTypes.includes(fabricCat);
                return (
                  <button
                    key={fabricCat}
                    type="button"
                    onClick={() => toggleFabricType(fabricCat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1B3B36] text-white border-[#1B3B36]'
                        : 'bg-white text-[#52585C] border-[#D4D7D2] hover:border-[#1B3B36]'
                    }`}
                  >
                    {fabricCat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Foto Portofolio Awal (opsional saat tambah produk baru) */}
          {!editingProduct && (
            <div className="p-4 rounded-md border border-[#E4E6E3] bg-[#FAFAF9] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold text-[#181A1B] flex items-center gap-1.5">
                    <ImagePlus className="w-3.5 h-3.5 text-[#1B3B36]" />
                    Foto Portofolio Pertama (Opsional)
                  </h3>
                  <p className="text-[11px] text-[#52585C]">
                    Langsung tampil di galeri portofolio produk ini setelah disimpan.
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1B3B36] bg-white border border-[#D4D7D2] hover:bg-[#F3F4F2] rounded-md cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingPortfolio ? 'Memproses...' : 'Pilih Foto'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePortfolioUpload}
                    className="hidden"
                    disabled={uploadingPortfolio}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.portfolio.titleMax}
                  value={initialPortfolioTitle}
                  onChange={(e) => setInitialPortfolioTitle(e.target.value)}
                  placeholder="Judul proyek (mis. Ruang Meeting Lt. 8)"
                  className="px-3 py-1.5 text-xs border border-[#D4D7D2] rounded-md bg-white focus:outline-none focus:border-[#1B3B36]"
                />
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.portfolio.clientNameMax}
                  value={initialPortfolioClient}
                  onChange={(e) => setInitialPortfolioClient(e.target.value)}
                  placeholder="Nama klien / gedung"
                  className="px-3 py-1.5 text-xs border border-[#D4D7D2] rounded-md bg-white focus:outline-none focus:border-[#1B3B36]"
                />
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.portfolio.locationMax}
                  value={initialPortfolioLocation}
                  onChange={(e) => setInitialPortfolioLocation(e.target.value)}
                  placeholder="Lokasi (mis. Sudirman, Jakarta)"
                  className="px-3 py-1.5 text-xs border border-[#D4D7D2] rounded-md bg-white focus:outline-none focus:border-[#1B3B36]"
                />
              </div>

              {initialPortfolioImageUrl && (
                <div className="flex items-center gap-3 pt-1">
                  <img
                    src={initialPortfolioImageUrl}
                    alt="Pratinjau foto portofolio awal"
                    className="w-20 h-14 object-cover rounded border border-[#D4D7D2]"
                  />
                  <button
                    type="button"
                    onClick={() => setInitialPortfolioImageUrl('')}
                    className="text-xs text-red-600 hover:underline cursor-pointer"
                  >
                    Hapus foto portofolio
                  </button>
                </div>
              )}
            </div>
          )}

          <label className="inline-flex items-center gap-2 text-xs text-[#303537] cursor-pointer">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="rounded border-[#D4D7D2] text-[#1B3B36] focus:ring-[#1B3B36]"
            />
            Tampilkan produk ini secara publik di katalog Harmony Interior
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
              {submitting
                ? 'Menyimpan...'
                : editingProduct
                  ? 'Simpan Perubahan'
                  : 'Tambahkan Produk'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
