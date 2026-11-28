import React, { useEffect, useState } from 'react';
import { Lock, Upload, X } from 'lucide-react';
import {
  FABRIC_CATEGORIES,
  SCHEMA_LIMITS,
  type FabricItem,
  type FabricSpecs,
  type FabricWeavePattern,
} from '../types/catalog';
import {
  compressImageFileToDataUrl,
  sanitizeString,
  sanitizeStringList,
} from '../lib/imageUtils';
import { FabricSwatchVisual } from './ArchitecturalVisuals';

export interface FabricFormValues {
  name: string;
  code: string;
  category: string;
  description: string;
  pricePerSqm: number;
  unit: string;
  swatchColor: string;
  weavePattern: FabricWeavePattern;
  specs: FabricSpecs;
  compatibleProducts: string[];
  imageUrl: string;
  published: boolean;
}

interface FabricFormModalProps {
  isOpen: boolean;
  editingFabric: FabricItem | null;
  productNames: string[];
  isAdmin: boolean;
  onSignInAdmin: () => Promise<void>;
  onClose: () => void;
  onSubmit: (values: FabricFormValues) => Promise<void>;
}

const WEAVE_PATTERNS: { value: FabricWeavePattern; label: string }[] = [
  { value: 'dimout', label: 'Dim Out Tenun Halus' },
  { value: 'linen', label: 'Linen / Twill' },
  { value: 'semi-blackout', label: 'Semi Blackout Coated' },
  { value: 'blackout', label: 'Blackout Matte Solid' },
  { value: 'solar-screen', label: 'Solar Screen Perforated' },
  { value: 'wood-grain', label: 'Serat Kayu / Slat' },
  { value: 'mesh', label: 'Kasa / Mesh Halus' },
];

const SWATCH_PRESETS = [
  '#E8E4DC',
  '#DDD9D0',
  '#C5C3BC',
  '#A9ABA7',
  '#8A8E8B',
  '#69706E',
  '#4E5452',
  '#3B4240',
  '#1B3B36',
  '#7D5A44',
];

const DEFAULT_SPECS: FabricSpecs = {
  composition: '100% Polyester Acrylic Coated',
  thickness: '0.42 mm',
  weight: '280 gsm',
  lightBlockage: '80%',
  opennessFactor: '0% (Diffused)',
  maxWidth: '280 cm',
  uvProtection: '96% UV Block',
  fireRetardant: 'Standar Komersial (NFPA 701)',
  care: 'Lap kain mikrofiber lembap atau vacuum lembut',
};

export const FabricFormModal: React.FC<FabricFormModalProps> = ({
  isOpen,
  editingFabric,
  productNames,
  isAdmin,
  onSignInAdmin,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState<string>(FABRIC_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [pricePerSqm, setPricePerSqm] = useState('295000');
  const [unit, setUnit] = useState('m²');
  const [swatchColor, setSwatchColor] = useState('#C5C3BC');
  const [weavePattern, setWeavePattern] = useState<FabricWeavePattern>('dimout');
  const [imageUrl, setImageUrl] = useState('');
  const [specs, setSpecs] = useState<FabricSpecs>(DEFAULT_SPECS);
  const [compatibleProducts, setCompatibleProducts] = useState<string[]>([
    'Roller Blinds',
    'Vertical Blinds',
  ]);
  const [published, setPublished] = useState(true);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingFabric) {
      setName(editingFabric.name);
      setCode(editingFabric.code);
      setCategory(editingFabric.category);
      setDescription(editingFabric.description);
      setPricePerSqm(String(editingFabric.pricePerSqm));
      setUnit(editingFabric.unit);
      setSwatchColor(editingFabric.swatchColor);
      setWeavePattern(editingFabric.weavePattern);
      setImageUrl(editingFabric.imageUrl);
      setSpecs(editingFabric.specs);
      setCompatibleProducts(editingFabric.compatibleProducts);
      setPublished(editingFabric.published);
    } else {
      setName('');
      setCode('HI-FB-');
      setCategory(FABRIC_CATEGORIES[0]);
      setDescription('');
      setPricePerSqm('295000');
      setUnit('m²');
      setSwatchColor('#C5C3BC');
      setWeavePattern('dimout');
      setImageUrl('');
      setSpecs(DEFAULT_SPECS);
      setCompatibleProducts(
        productNames.slice(0, 2).length > 0
          ? productNames.slice(0, 2)
          : ['Roller Blinds', 'Vertical Blinds']
      );
      setPublished(true);
    }
  }, [isOpen, editingFabric, productNames]);

  if (!isOpen) return null;

  const updateSpec = (key: keyof FabricSpecs, value: string) => {
    setSpecs((prev) => ({ ...prev, [key]: value }));
  };

  const toggleProduct = (prodName: string) => {
    setCompatibleProducts((prev) =>
      prev.includes(prodName)
        ? prev.filter((item) => item !== prodName)
        : prev.length < SCHEMA_LIMITS.fabric.maxCompatibleProducts
          ? [...prev, prodName]
          : prev
    );
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file, 900, 0.8);
      setImageUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses foto sampel bahan.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isAdmin) {
      setError('Silakan masuk dengan akun Admin terlebih dahulu untuk menyimpan fabric.');
      return;
    }

    const cleanName = sanitizeString(name, SCHEMA_LIMITS.fabric.nameMax);
    const cleanCode = sanitizeString(code, SCHEMA_LIMITS.fabric.codeMax);
    const cleanDesc = sanitizeString(description, SCHEMA_LIMITS.fabric.descriptionMax);
    const parsedPrice = Number(pricePerSqm);
    const cleanHex = SCHEMA_LIMITS.hexColorPattern.test(swatchColor)
      ? swatchColor
      : '#C5C3BC';

    if (!cleanName || !cleanCode) {
      setError('Nama fabric dan kode seri wajib diisi.');
      return;
    }
    if (!cleanDesc) {
      setError('Deskripsi bahan wajib diisi.');
      return;
    }
    if (
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0 ||
      parsedPrice > SCHEMA_LIMITS.fabric.priceMax
    ) {
      setError('Harga per satuan tidak valid.');
      return;
    }

    const cleanSpecs: FabricSpecs = {
      composition: sanitizeString(
        specs.composition || '-',
        SCHEMA_LIMITS.fabric.specs.compositionMax
      ),
      thickness: sanitizeString(
        specs.thickness || '-',
        SCHEMA_LIMITS.fabric.specs.thicknessMax
      ),
      weight: sanitizeString(specs.weight || '-', SCHEMA_LIMITS.fabric.specs.weightMax),
      lightBlockage: sanitizeString(
        specs.lightBlockage || '-',
        SCHEMA_LIMITS.fabric.specs.lightBlockageMax
      ),
      opennessFactor: sanitizeString(
        specs.opennessFactor || '-',
        SCHEMA_LIMITS.fabric.specs.opennessFactorMax
      ),
      maxWidth: sanitizeString(
        specs.maxWidth || '-',
        SCHEMA_LIMITS.fabric.specs.maxWidthMax
      ),
      uvProtection: sanitizeString(
        specs.uvProtection || '-',
        SCHEMA_LIMITS.fabric.specs.uvProtectionMax
      ),
      fireRetardant: sanitizeString(
        specs.fireRetardant || '-',
        SCHEMA_LIMITS.fabric.specs.fireRetardantMax
      ),
      care: sanitizeString(specs.care || '-', SCHEMA_LIMITS.fabric.specs.careMax),
    };

    setSubmitting(true);
    try {
      await onSubmit({
        name: cleanName,
        code: cleanCode,
        category: sanitizeString(category, SCHEMA_LIMITS.fabric.categoryMax),
        description: cleanDesc,
        pricePerSqm: Math.round(parsedPrice),
        unit: sanitizeString(unit || 'm²', SCHEMA_LIMITS.fabric.unitMax),
        swatchColor: cleanHex,
        weavePattern,
        specs: cleanSpecs,
        compatibleProducts: sanitizeStringList(
          compatibleProducts,
          SCHEMA_LIMITS.fabric.maxCompatibleProducts,
          SCHEMA_LIMITS.fabric.listItemMax
        ),
        imageUrl: imageUrl.trim(),
        published,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data fabric.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectableProducts =
    productNames.length > 0
      ? productNames
      : [
          'Roller Blinds',
          'Vertical Blinds',
          'Horizontal Blinds',
          'Wooden Blinds',
          'Kasa Nyamuk Magnetic',
          'Wallpaper',
          'Sticker Kaca',
        ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fabric-modal-title"
    >
      <div className="relative w-full max-w-3xl bg-white rounded-lg border border-[#E4E6E3] shadow-2xl my-8 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E6E3]">
          <div>
            <h2
              id="fabric-modal-title"
              className="font-display text-xl font-semibold text-[#181A1B]"
            >
              {editingFabric ? 'Edit Bahan / Fabric' : 'Tambah Bahan / Fabric Baru'}
            </h2>
            <p className="text-xs text-[#52585C] mt-0.5">
              Input karakteristik kain, spesifikasi teknis, harga per m², dan pratinjau tekstur.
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
                  Masuk dengan akun Admin terdaftar untuk menambahkan atau mengubah data fabric
                  Harmony Interior.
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

          {/* Identitas Fabric */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-5">
              <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
                Nama Bahan / Seri Fabric *
              </label>
              <input
                type="text"
                required
                maxLength={SCHEMA_LIMITS.fabric.nameMax}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Solar Screen 1% Graphite"
                className="w-full px-3 py-2 text-sm border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
                Kode Seri *
              </label>
              <input
                type="text"
                required
                maxLength={SCHEMA_LIMITS.fabric.codeMax}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="HI-SS-501"
                className="w-full px-3 py-2 text-sm font-mono border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
                Jenis Bahan *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D4D7D2] rounded-md bg-white focus:outline-none focus:border-[#1B3B36]"
              >
                {FABRIC_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
                Harga Material (IDR) *
              </label>
              <input
                type="number"
                required
                min={0}
                max={SCHEMA_LIMITS.fabric.priceMax}
                step={1000}
                value={pricePerSqm}
                onChange={(e) => setPricePerSqm(e.target.value)}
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
                <option value="m²">per m²</option>
                <option value="m¹">per m¹</option>
                <option value="roll">per roll</option>
                <option value="set">per set</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181A1B] mb-1.5">
              Deskripsi &amp; Rekomendasi Penggunaan *
            </label>
            <textarea
              required
              rows={3}
              maxLength={SCHEMA_LIMITS.fabric.descriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan daya redam cahaya, kenyamanan visual layar komputer, insulasi panas, dan tipe ruang kantor yang sesuai..."
              className="w-full px-3 py-2 text-sm border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
            />
          </div>

          {/* Swatch & Foto Sampel */}
          <div className="p-4 rounded-md border border-[#E4E6E3] bg-[#FAFAF9] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#181A1B]">
                Tampilan Swatch &amp; Sampel Tekstur
              </span>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1B3B36] bg-white border border-[#D4D7D2] hover:bg-[#F3F4F2] rounded-md cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploadingImage ? 'Memproses...' : 'Unggah Foto Makro (Opsional)'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  disabled={uploadingImage}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-5 rounded-md overflow-hidden border border-[#E4E6E3]">
                <FabricSwatchVisual
                  color={swatchColor}
                  pattern={weavePattern}
                  imageUrl={imageUrl}
                  name={name || 'Pratinjau Swatch'}
                  code={code || 'PREVIEW'}
                  className="h-32"
                />
              </div>

              <div className="sm:col-span-7 space-y-3">
                <div>
                  <label className="block text-[11px] text-[#52585C] mb-1">
                    Warna Dasar Swatch
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {SWATCH_PRESETS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setSwatchColor(hex)}
                        className={`w-6 h-6 rounded border cursor-pointer ${
                          swatchColor.toLowerCase() === hex.toLowerCase()
                            ? 'ring-2 ring-[#1B3B36] ring-offset-1 border-[#181A1B]'
                            : 'border-[#D4D7D2]'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={`Pilih warna ${hex}`}
                      />
                    ))}
                    <input
                      type="color"
                      value={
                        SCHEMA_LIMITS.hexColorPattern.test(swatchColor)
                          ? swatchColor
                          : '#C5C3BC'
                      }
                      onChange={(e) => setSwatchColor(e.target.value)}
                      className="w-7 h-6 border border-[#D4D7D2] rounded cursor-pointer bg-white"
                      aria-label="Pilih warna kustom"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-[#52585C] mb-1">
                    Pola Anyaman / Permukaan
                  </label>
                  <select
                    value={weavePattern}
                    onChange={(e) =>
                      setWeavePattern(e.target.value as FabricWeavePattern)
                    }
                    className="w-full px-3 py-1.5 text-xs border border-[#D4D7D2] rounded-md bg-white focus:outline-none focus:border-[#1B3B36]"
                  >
                    {WEAVE_PATTERNS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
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
                    Hapus foto sampel (gunakan swatch warna)
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Spesifikasi Teknis */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#52585C]">
              Spesifikasi Teknis
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#52585C] mb-1">
                  Komposisi Material
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.fabric.specs.compositionMax}
                  value={specs.composition}
                  onChange={(e) => updateSpec('composition', e.target.value)}
                  placeholder="100% Polyester / 70% PVC"
                  className="w-full px-3 py-1.5 text-xs border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#52585C] mb-1">
                  Ketebalan (Thickness)
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.fabric.specs.thicknessMax}
                  value={specs.thickness}
                  onChange={(e) => updateSpec('thickness', e.target.value)}
                  placeholder="0.52 mm"
                  className="w-full px-3 py-1.5 text-xs font-mono border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#52585C] mb-1">
                  Gramasi / Berat
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.fabric.specs.weightMax}
                  value={specs.weight}
                  onChange={(e) => updateSpec('weight', e.target.value)}
                  placeholder="390 gsm"
                  className="w-full px-3 py-1.5 text-xs font-mono border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#52585C] mb-1">
                  Tingkat Blok Cahaya
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.fabric.specs.lightBlockageMax}
                  value={specs.lightBlockage}
                  onChange={(e) => updateSpec('lightBlockage', e.target.value)}
                  placeholder="100% Total Blockout"
                  className="w-full px-3 py-1.5 text-xs border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#52585C] mb-1">
                  Openness Factor
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.fabric.specs.opennessFactorMax}
                  value={specs.opennessFactor}
                  onChange={(e) => updateSpec('opennessFactor', e.target.value)}
                  placeholder="3% Openness / 0%"
                  className="w-full px-3 py-1.5 text-xs font-mono border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#52585C] mb-1">
                  Lebar Maksimum Roll
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.fabric.specs.maxWidthMax}
                  value={specs.maxWidth}
                  onChange={(e) => updateSpec('maxWidth', e.target.value)}
                  placeholder="300 cm"
                  className="w-full px-3 py-1.5 text-xs font-mono border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#52585C] mb-1">
                  Proteksi UV
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.fabric.specs.uvProtectionMax}
                  value={specs.uvProtection}
                  onChange={(e) => updateSpec('uvProtection', e.target.value)}
                  placeholder="97% UV Block"
                  className="w-full px-3 py-1.5 text-xs font-mono border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#52585C] mb-1">
                  Ketahanan Api (Fire Retardant)
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.fabric.specs.fireRetardantMax}
                  value={specs.fireRetardant}
                  onChange={(e) => updateSpec('fireRetardant', e.target.value)}
                  placeholder="NFPA 701 / Grade B1"
                  className="w-full px-3 py-1.5 text-xs border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#52585C] mb-1">
                  Perawatan
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.fabric.specs.careMax}
                  value={specs.care}
                  onChange={(e) => updateSpec('care', e.target.value)}
                  placeholder="Lap kain lembap / vacuum halus"
                  className="w-full px-3 py-1.5 text-xs border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
                />
              </div>
            </div>
          </div>

          {/* Kompatibilitas Produk */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#181A1B]">
              Kompatibel dengan Produk
            </label>
            <div className="flex flex-wrap gap-2">
              {selectableProducts.map((prodName) => {
                const active = compatibleProducts.includes(prodName);
                return (
                  <button
                    key={prodName}
                    type="button"
                    onClick={() => toggleProduct(prodName)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1B3B36] text-white border-[#1B3B36]'
                        : 'bg-white text-[#52585C] border-[#D4D7D2] hover:border-[#1B3B36]'
                    }`}
                  >
                    {prodName}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#303537] cursor-pointer">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              className="rounded border-[#D4D7D2] text-[#1B3B36] focus:ring-[#1B3B36]"
            />
            Tampilkan fabric ini secara publik di katalog spesifikasi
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
                : editingFabric
                  ? 'Simpan Perubahan'
                  : 'Tambahkan Fabric'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
