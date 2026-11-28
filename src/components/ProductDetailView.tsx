import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ImagePlus,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import type { FabricItem, PortfolioItem, ProductItem } from '../types/catalog';
import { formatIDR } from '../lib/imageUtils';
import { FabricSwatchVisual, SafeImage } from './ArchitecturalVisuals';

interface ProductDetailViewProps {
  product: ProductItem;
  portfolioItems: PortfolioItem[];
  compatibleFabrics: FabricItem[];
  isAdmin: boolean;
  onBack: () => void;
  onEditProduct: (product: ProductItem) => void;
  onDeleteProduct: (product: ProductItem) => void;
  onAddPortfolioPhoto: (productId: string) => void;
  onDeletePortfolioPhoto: (photo: PortfolioItem) => void;
  onSelectFabric: (fabric: FabricItem) => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  portfolioItems,
  compatibleFabrics,
  isAdmin,
  onBack,
  onEditProduct,
  onDeleteProduct,
  onAddPortfolioPhoto,
  onDeletePortfolioPhoto,
  onSelectFabric,
}) => {
  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [confirmDeleteProduct, setConfirmDeleteProduct] = useState(false);

  const gallerySlides: {
    id: string;
    imageUrl: string;
    title: string;
    subtitle: string;
  }[] = [
    ...(product.imageUrl
      ? [
          {
            id: `cover-${product.id}`,
            imageUrl: product.imageUrl,
            title: product.name,
            subtitle: `${product.category} · Foto Utama Produk`,
          },
        ]
      : []),
    ...portfolioItems.map((item) => ({
      id: item.id,
      imageUrl: item.imageUrl,
      title: item.title,
      subtitle: [item.clientName, item.location, item.year]
        .filter(Boolean)
        .join(' · '),
    })),
  ];

  const currentSlide = gallerySlides[activePhotoIndex] || gallerySlides[0] || null;
  const activeLightboxItem =
    lightboxIdx !== null && portfolioItems[lightboxIdx]
      ? portfolioItems[lightboxIdx]
      : null;

  return (
    <div className="bg-[#FAFAF9]">
      {/* Top breadcrumb & admin bar */}
      <div className="bg-white border-b border-[#E4E6E3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#52585C] hover:text-[#181A1B] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Katalog Produk
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onAddPortfolioPhoto(product.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1B3B36] hover:bg-[#244E47] rounded-md cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              Tambah Foto Portofolio
            </button>

            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => onEditProduct(product)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#181A1B] bg-white border border-[#D4D7D2] hover:bg-[#F3F4F2] rounded-md cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Produk
                </button>

                {confirmDeleteProduct ? (
                  <div className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 px-2.5 py-1.5 rounded-md">
                    <span className="text-xs text-red-700 font-medium">Hapus produk?</span>
                    <button
                      type="button"
                      onClick={() => onDeleteProduct(product)}
                      className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                    >
                      Ya
                    </button>
                    <span className="text-red-300">·</span>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteProduct(false)}
                      className="text-xs text-[#52585C] hover:underline cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteProduct(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-md cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Split Product Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Sticky Gallery */}
          <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
            <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-[#ECEEEB] border border-[#E4E6E3]">
              <SafeImage
                src={currentSlide?.imageUrl || product.imageUrl}
                alt={currentSlide?.title || product.name}
                fallbackVariant={product.visualVariant}
                className="w-full h-full object-cover"
              />
              {currentSlide && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-5 text-white">
                  <div className="text-xs text-white/80">{currentSlide.subtitle}</div>
                  <div className="text-sm font-medium mt-0.5">{currentSlide.title}</div>
                </div>
              )}
            </div>

            {gallerySlides.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
                {gallerySlides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    className={`relative aspect-[4/3] rounded-md overflow-hidden border-2 transition-colors cursor-pointer ${
                      activePhotoIndex === idx
                        ? 'border-[#1B3B36]'
                        : 'border-transparent hover:border-[#C7CCC8]'
                    }`}
                  >
                    <SafeImage
                      src={slide.imageUrl}
                      alt={slide.title}
                      fallbackVariant={product.visualVariant}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Product Specifications */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3 pb-6 border-b border-[#E4E6E3]">
              <div className="text-xs text-[#52585C]">
                <span>{product.category}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>{portfolioItems.length} Foto Portofolio</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#181A1B] tracking-tight">
                {product.name}
              </h1>

              <p className="text-sm text-[#52585C] leading-relaxed">
                {product.shortDescription}
              </p>

              <div className="pt-2 flex items-baseline justify-between gap-4">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#7A8185]">
                    Harga Mulai
                  </div>
                  <div className="font-mono text-2xl font-semibold text-[#181A1B] tabular-nums">
                    {formatIDR(product.priceFrom)}
                    <span className="text-xs font-normal text-[#52585C] ml-1">
                      / {product.unit}
                    </span>
                  </div>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs text-[#52585C]">
                  <Clock className="w-4 h-4 text-[#1B3B36]" />
                  <span>{product.leadTime}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#52585C]">
                Deskripsi &amp; Aplikasi Ruang Kerja
              </h2>
              <p className="text-sm text-[#303537] leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>

            {product.highlights.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-[#E4E6E3]">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#52585C]">
                  Keunggulan Produk
                </h2>
                <ul className="space-y-2">
                  {product.highlights.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-[#303537]"
                    >
                      <Check className="w-4 h-4 text-[#1B3B36] mt-0.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {product.compatibleFabricTypes.length > 0 && (
              <div className="space-y-2 pt-4 border-t border-[#E4E6E3]">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#52585C]">
                  Tipe Bahan Kompatibel
                </h2>
                <p className="text-sm text-[#181A1B] font-medium">
                  {product.compatibleFabricTypes.join(' · ')}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Product-Specific Portfolio Gallery */}
      <section className="border-t border-[#E4E6E3] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#52585C]">
                Galeri Pemasangan
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#181A1B] mt-1">
                Portofolio {product.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onAddPortfolioPhoto(product.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B3B36] hover:bg-[#244E47] rounded-md self-start sm:self-auto cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              Tambah Foto Pemasangan
            </button>
          </div>

          {portfolioItems.length === 0 ? (
            <div className="p-10 rounded-lg border border-dashed border-[#D4D7D2] bg-[#FAFAF9] text-center space-y-3">
              <p className="text-sm text-[#52585C]">
                Belum ada foto portofolio khusus untuk {product.name}.
              </p>
              <button
                type="button"
                onClick={() => onAddPortfolioPhoto(product.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B3B36] hover:bg-[#244E47] rounded-md cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                Unggah Foto Pertama
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {portfolioItems.map((photo, idx) => (
                <article
                  key={photo.id}
                  className="group rounded-lg border border-[#E4E6E3] bg-[#FAFAF9] overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-[#ECEEEB] cursor-pointer text-left"
                  >
                    <SafeImage
                      src={photo.imageUrl}
                      alt={photo.title}
                      fallbackVariant={product.visualVariant}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </button>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-xs text-[#52585C]">
                        {[photo.clientName, photo.location, photo.year]
                          .filter(Boolean)
                          .join(' · ') || 'Dokumentasi Proyek'}
                      </div>
                      <h3 className="font-display text-lg font-medium text-[#181A1B] mt-1">
                        {photo.title}
                      </h3>
                      {photo.fabricUsed && (
                        <p className="text-xs font-mono text-[#1B3B36] mt-1">
                          Bahan: {photo.fabricUsed}
                        </p>
                      )}
                      {photo.caption && (
                        <p className="text-xs text-[#52585C] leading-relaxed mt-2 line-clamp-3">
                          {photo.caption}
                        </p>
                      )}
                    </div>

                    {isAdmin && (
                      <div className="pt-2 border-t border-[#E4E6E3] flex justify-end">
                        <button
                          type="button"
                          onClick={() => onDeletePortfolioPhoto(photo)}
                          className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus Foto
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Compatible Fabrics Section */}
      {compatibleFabrics.length > 0 && (
        <section className="border-t border-[#E4E6E3] bg-[#FAFAF9]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="mb-8">
              <p className="text-xs uppercase tracking-wider text-[#52585C]">
                Pilihan Material &amp; Kain
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#181A1B] mt-1">
                Bahan / Fabric Kompatibel untuk {product.name}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {compatibleFabrics.map((fabric) => (
                <button
                  key={fabric.id}
                  type="button"
                  onClick={() => onSelectFabric(fabric)}
                  className="text-left rounded-lg border border-[#E4E6E3] bg-white overflow-hidden hover:border-[#1B3B36] transition-colors cursor-pointer flex flex-col"
                >
                  <FabricSwatchVisual
                    color={fabric.swatchColor}
                    pattern={fabric.weavePattern}
                    imageUrl={fabric.imageUrl}
                    name={fabric.name}
                    code={fabric.code}
                    className="h-32"
                  />
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-mono text-[#52585C]">
                        {fabric.code} · {fabric.category}
                      </div>
                      <h3 className="font-display text-base font-semibold text-[#181A1B] mt-1">
                        {fabric.name}
                      </h3>
                      <p className="text-xs text-[#52585C] mt-1.5 line-clamp-2">
                        {fabric.specs.lightBlockage} · {fabric.specs.thickness} ·{' '}
                        {fabric.specs.uvProtection}
                      </p>
                    </div>
                    <div className="pt-2 border-t border-[#F0F1EE] font-mono text-sm font-semibold text-[#181A1B] tabular-nums">
                      {formatIDR(fabric.pricePerSqm)}
                      <span className="text-xs font-normal text-[#52585C]">
                        {' '}
                        / {fabric.unit}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Lightbox Modal for Product Portfolio */}
      {activeLightboxItem && lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-4xl bg-[#14171A] rounded-lg overflow-hidden border border-white/10">
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-md bg-black/60 text-white hover:bg-black/80 cursor-pointer"
              aria-label="Tutup pratinjau"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative aspect-[16/10] bg-black">
              <SafeImage
                src={activeLightboxItem.imageUrl}
                alt={activeLightboxItem.title}
                fallbackVariant={product.visualVariant}
                className="w-full h-full object-contain"
              />
              {portfolioItems.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx(
                        (lightboxIdx - 1 + portfolioItems.length) %
                          portfolioItems.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-md bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                    aria-label="Foto sebelumnya"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx((lightboxIdx + 1) % portfolioItems.length)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-md bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                    aria-label="Foto berikutnya"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="p-5 text-white">
              <div className="flex items-center justify-between gap-2 text-xs text-white/70">
                <span>
                  {[
                    activeLightboxItem.clientName,
                    activeLightboxItem.location,
                    activeLightboxItem.year,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                <span className="font-mono tabular-nums">
                  {lightboxIdx + 1} / {portfolioItems.length}
                </span>
              </div>
              <h3 className="font-display text-xl font-medium mt-1">
                {activeLightboxItem.title}
              </h3>
              {activeLightboxItem.fabricUsed && (
                <p className="text-xs font-mono text-[#C4A882] mt-1">
                  Bahan: {activeLightboxItem.fabricUsed}
                </p>
              )}
              {activeLightboxItem.caption && (
                <p className="text-sm text-white/80 mt-2 leading-relaxed">
                  {activeLightboxItem.caption}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
