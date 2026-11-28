import React, { useState } from 'react';
import { Edit3, Trash2, X } from 'lucide-react';
import type { FabricItem } from '../types/catalog';
import { formatIDR } from '../lib/imageUtils';
import { FabricSwatchVisual } from './ArchitecturalVisuals';

interface FabricDetailDrawerProps {
  fabric: FabricItem | null;
  isAdmin: boolean;
  onClose: () => void;
  onEdit: (fabric: FabricItem) => void;
  onDelete: (fabric: FabricItem) => void;
}

export const FabricDetailDrawer: React.FC<FabricDetailDrawerProps> = ({
  fabric,
  isAdmin,
  onClose,
  onEdit,
  onDelete,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!fabric) return null;

  const specRows: { label: string; value: string; mono?: boolean }[] = [
    { label: 'Kode Seri', value: fabric.code, mono: true },
    { label: 'Kategori Bahan', value: fabric.category },
    { label: 'Komposisi Material', value: fabric.specs.composition || '—' },
    { label: 'Ketebalan (Thickness)', value: fabric.specs.thickness || '—', mono: true },
    { label: 'Berat Kain (GSM)', value: fabric.specs.weight || '—', mono: true },
    { label: 'Tingkat Blokir Cahaya', value: fabric.specs.lightBlockage || '—', mono: true },
    { label: 'Openness Factor', value: fabric.specs.opennessFactor || '—', mono: true },
    { label: 'Lebar Maksimal Roll', value: fabric.specs.maxWidth || '—', mono: true },
    { label: 'Proteksi UV', value: fabric.specs.uvProtection || '—', mono: true },
    { label: 'Ketahanan Api', value: fabric.specs.fireRetardant || '—' },
    { label: 'Panduan Perawatan', value: fabric.specs.care || '—' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fabric-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white h-full overflow-y-auto border-l border-[#E4E6E3] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white border-b border-[#E4E6E3]">
          <div className="text-xs text-[#52585C]">
            <span>Lembar Spesifikasi Bahan</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span className="font-mono text-[#181A1B]">{fabric.code}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmDelete(false);
              onClose();
            }}
            className="p-2 text-[#52585C] hover:text-[#181A1B] rounded-md hover:bg-[#F3F4F2] transition-colors cursor-pointer"
            aria-label="Tutup spesifikasi bahan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <FabricSwatchVisual
          color={fabric.swatchColor}
          pattern={fabric.weavePattern}
          imageUrl={fabric.imageUrl}
          name={fabric.name}
          code={fabric.code}
          className="h-44 shrink-0"
        />

        <div className="p-6 space-y-6 flex-1">
          <div>
            <div className="text-xs text-[#52585C]">{fabric.category}</div>
            <h2 id="fabric-drawer-title" className="mt-1 font-display text-3xl font-semibold text-[#181A1B]">
              {fabric.name}
            </h2>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-medium text-[#1B3B36] tabular-nums">
                {formatIDR(fabric.pricePerSqm)}
              </span>
              <span className="text-xs text-[#52585C]">per {fabric.unit}</span>
            </div>
          </div>

          <p className="text-sm text-[#323638] leading-relaxed">{fabric.description}</p>

          <div>
            <h3 className="text-xs font-semibold text-[#181A1B] mb-3">
              Spesifikasi Teknis
            </h3>
            <dl className="divide-y divide-[#ECEEEB] border-y border-[#E4E6E3]">
              {specRows.map((row) => (
                <div key={row.label} className="py-2.5 grid grid-cols-12 gap-3 text-xs">
                  <dt className="col-span-5 text-[#52585C]">{row.label}</dt>
                  <dd
                    className={`col-span-7 text-[#181A1B] text-right ${
                      row.mono ? 'font-mono tabular-nums' : ''
                    }`}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {fabric.compatibleProducts.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-[#181A1B] mb-1.5">
                Kompatibel dengan Produk
              </h3>
              <p className="text-sm text-[#52585C]">{fabric.compatibleProducts.join(' · ')}</p>
            </div>
          )}

          {isAdmin && (
            <div className="pt-4 border-t border-[#E4E6E3] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onEdit(fabric)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#181A1B] border border-[#D4D7D2] bg-white hover:bg-[#F3F4F2] rounded-md transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                Edit Spesifikasi Fabric
              </button>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Hapus Fabric
                </button>
              ) : (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-red-50 border border-red-200">
                  <span className="text-xs text-red-800">Hapus bahan?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDelete(false);
                      onDelete(fabric);
                    }}
                    className="px-2 py-0.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded cursor-pointer"
                  >
                    Ya
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2 py-0.5 text-xs text-[#52585C] cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
