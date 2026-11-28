import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'toolbar' | 'footer';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'toolbar' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  const buttonClasses =
    variant === 'toolbar'
      ? 'inline-flex items-center gap-2 px-3.5 py-2 rounded-md border border-[#D4D9DF] bg-white text-xs font-medium text-[#14171A] hover:border-[#1B4332] hover:text-[#1B4332] transition-colors whitespace-nowrap shrink-0'
      : 'inline-flex items-center gap-2 text-sm font-medium text-[#1B4332] hover:underline whitespace-nowrap shrink-0';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClasses}>
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{isIOS ? 'Pasang di iOS' : 'Pasang Aplikasi'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-lg bg-white border border-[#E5E7EB] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#14171A]">
                  Pasang Aplikasi Harmony Interior
                </h3>
                <p className="mt-1 text-xs text-[#525B66]">
                  Akses cepat katalog produk dan bahan langsung dari layar utama perangkat Anda.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-md text-[#525B66] hover:bg-[#F1F3F5] hover:text-[#14171A]"
                aria-label="Tutup panduan instalasi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-[#3F4750]">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#1B4332] mt-0.5">01.</span>
                  <span>
                    Ketuk tombol <strong className="inline-flex items-center gap-1"><Share className="w-3.5 h-3.5 inline" /> Bagikan (Share)</strong> pada bilah Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#1B4332] mt-0.5">02.</span>
                  <span>
                    Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#1B4332] mt-0.5">03.</span>
                  <span>Ketuk <strong>Tambah</strong> untuk memasang aplikasi Harmony Interior.</span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-[#3F4750]">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#1B4332] mt-0.5">01.</span>
                  <span>
                    Buka menu browser (ikon titik tiga di kanan atas Chrome/Edge) atau ikon <strong>Install</strong> di bilah alamat.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#1B4332] mt-0.5">02.</span>
                  <span>
                    Pilih <strong>Pasang Aplikasi / Install Harmony Interior</strong> agar katalog dapat dibuka layar penuh dan mendukung akses offline.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full py-2.5 px-4 rounded-md bg-[#1B4332] text-white text-sm font-medium hover:bg-[#133124] transition-colors"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};
