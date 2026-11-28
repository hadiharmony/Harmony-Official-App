import React, { useState } from 'react';
import type { FabricWeavePattern, ProductVisualVariant } from '../types/catalog';

interface ProductFallbackVisualProps {
  variant: ProductVisualVariant;
  title: string;
  className?: string;
}

export const ProductFallbackVisual: React.FC<ProductFallbackVisualProps> = ({
  variant,
  title,
  className = '',
}) => {
  if (variant === 'magnetic-screen') {
    return (
      <div
        className={`relative w-full h-full bg-[#ECEEEB] flex items-center justify-center overflow-hidden ${className}`}
        aria-label={title}
      >
        <svg viewBox="0 0 400 300" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <pattern id="magneticMesh" width="8" height="8" patternUnits="userSpaceOnUse">
              <path d="M 8 0 L 0 0 0 8" fill="none" stroke="#36413E" strokeWidth="0.6" strokeOpacity="0.38" />
            </pattern>
            <linearGradient id="screenDaylight" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F5F7F4" />
              <stop offset="100%" stopColor="#DDE2DD" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#screenDaylight)" />
          <rect x="48" y="28" width="304" height="244" fill="#FFFFFF" stroke="#252B2A" strokeWidth="8" />
          <rect x="60" y="40" width="280" height="220" fill="url(#magneticMesh)" stroke="#1B3B36" strokeWidth="2.5" strokeDasharray="6 3" />
          <line x1="200" y1="28" x2="200" y2="272" stroke="#252B2A" strokeWidth="6" />
          <rect x="330" y="138" width="12" height="24" rx="2" fill="#1B3B36" />
          <text
            x="64"
            y="250"
            fill="#1B3B36"
            fontSize="10"
            fontFamily="IBM Plex Mono, monospace"
            letterSpacing="1.2"
          >
            MAGNETIC ALUMINIUM FRAME · FINE MESH
          </text>
        </svg>
      </div>
    );
  }

  if (variant === 'glass-film') {
    return (
      <div
        className={`relative w-full h-full bg-[#E9ECEB] flex items-center justify-center overflow-hidden ${className}`}
        aria-label={title}
      >
        <svg viewBox="0 0 400 300" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="glassTint" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EFF4F2" />
              <stop offset="50%" stopColor="#DCE6E3" />
              <stop offset="100%" stopColor="#EBF0EE" />
            </linearGradient>
            <linearGradient id="frostedBand" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#F1F4F3" stopOpacity="0.92" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#glassTint)" />
          <rect x="32" y="20" width="336" height="260" fill="none" stroke="#2D3332" strokeWidth="5" />
          <line x1="144" y1="20" x2="144" y2="280" stroke="#2D3332" strokeWidth="3" />
          <line x1="256" y1="20" x2="256" y2="280" stroke="#2D3332" strokeWidth="3" />
          <rect x="35" y="88" width="330" height="124" fill="url(#frostedBand)" />
          <line x1="35" y1="104" x2="365" y2="104" stroke="#B7C4C0" strokeWidth="2.5" />
          <line x1="35" y1="112" x2="365" y2="112" stroke="#C8D3CF" strokeWidth="1" />
          <line x1="35" y1="192" x2="365" y2="192" stroke="#C8D3CF" strokeWidth="1" />
          <line x1="35" y1="200" x2="365" y2="200" stroke="#B7C4C0" strokeWidth="2.5" />
          <path d="M 144 128 L 256 172" stroke="#1B3B36" strokeOpacity="0.22" strokeWidth="1.5" />
          <path d="M 256 128 L 144 172" stroke="#1B3B36" strokeOpacity="0.14" strokeWidth="1.5" />
          <text
            x="48"
            y="264"
            fill="#1B3B36"
            fontSize="10"
            fontFamily="IBM Plex Mono, monospace"
            letterSpacing="1.2"
          >
            SANDBLAST FROSTED FILM · 100 MICRON
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full bg-[#ECEEEB] flex items-center justify-center overflow-hidden ${className}`}
      aria-label={title}
    >
      <svg viewBox="0 0 400 300" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
        <rect width="400" height="300" fill="#F2F3F0" />
        <rect x="64" y="34" width="272" height="232" fill="#FFFFFF" stroke="#1B3B36" strokeWidth="2" />
        {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
          <line
            key={idx}
            x1="64"
            y1={64 + idx * 28}
            x2="336"
            y2={64 + idx * 28}
            stroke="#1B3B36"
            strokeOpacity={0.22 + idx * 0.06}
            strokeWidth={variant === 'wooden' ? 8 : 3}
          />
        ))}
        <text
          x="200"
          y="252"
          textAnchor="middle"
          fill="#1B3B36"
          fontSize="10"
          fontFamily="IBM Plex Mono, monospace"
          letterSpacing="1.4"
        >
          HARMONY INTERIOR · ARCHITECTURAL SPEC
        </text>
      </svg>
    </div>
  );
};

interface SafeImageProps {
  src: string;
  alt: string;
  fallbackVariant?: ProductVisualVariant;
  className?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  fallbackVariant = 'custom',
  className = 'w-full h-full object-cover',
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return <ProductFallbackVisual variant={fallbackVariant} title={alt} />;
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
      loading="lazy"
    />
  );
};

interface FabricSwatchVisualProps {
  color: string;
  pattern: FabricWeavePattern;
  imageUrl?: string;
  name: string;
  code: string;
  className?: string;
}

export const FabricSwatchVisual: React.FC<FabricSwatchVisualProps> = ({
  color,
  pattern,
  imageUrl,
  name,
  code,
  className = 'h-36',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const safeColor = /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#C8C6BF';

  if (imageUrl && !imgFailed) {
    return (
      <div className={`relative w-full overflow-hidden bg-[#ECEEEB] ${className}`}>
        <img
          src={imageUrl}
          alt={`Tekstur bahan ${name}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  const patternId = `weave-${code.replace(/[^a-zA-Z0-9]/g, '')}-${pattern}`;

  return (
    <div
      className={`relative w-full overflow-hidden border-b border-[#E4E6E3] ${className}`}
      style={{ backgroundColor: safeColor }}
      aria-label={`Swatch tekstur ${name}`}
    >
      <svg className="w-full h-full" preserveAspectRatio="none">
        <defs>
          {pattern === 'solar-screen' && (
            <pattern id={patternId} width="7" height="7" patternUnits="userSpaceOnUse">
              <rect width="7" height="7" fill="transparent" />
              <rect x="2.2" y="2.2" width="2.4" height="2.4" rx="0.4" fill="#FFFFFF" fillOpacity="0.48" />
              <path d="M0 1H7 M1 0V7" stroke="#000000" strokeOpacity="0.16" strokeWidth="1" />
            </pattern>
          )}
          {pattern === 'dimout' && (
            <pattern id={patternId} width="6" height="6" patternUnits="userSpaceOnUse">
              <path d="M0 3H6 M3 0V6" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="0.9" />
              <path d="M0 0L6 6" stroke="#000000" strokeOpacity="0.06" strokeWidth="0.7" />
            </pattern>
          )}
          {pattern === 'linen' && (
            <pattern id={patternId} width="10" height="10" patternUnits="userSpaceOnUse">
              <path d="M0 2H10 M0 7H10" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="0.9" />
              <path d="M3 0V10 M8 0V10" stroke="#000000" strokeOpacity="0.08" strokeWidth="0.8" />
            </pattern>
          )}
          {pattern === 'semi-blackout' && (
            <pattern id={patternId} width="8" height="8" patternUnits="userSpaceOnUse">
              <path d="M0 4H8 M4 0V8" stroke="#000000" strokeOpacity="0.11" strokeWidth="1.2" />
              <path d="M0 0H8" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="0.7" />
            </pattern>
          )}
          {pattern === 'blackout' && (
            <pattern id={patternId} width="12" height="12" patternUnits="userSpaceOnUse">
              <rect width="12" height="12" fill="transparent" />
              <path d="M0 6H12" stroke="#FFFFFF" strokeOpacity="0.06" strokeWidth="0.7" />
              <path d="M6 0V12" stroke="#000000" strokeOpacity="0.08" strokeWidth="0.7" />
            </pattern>
          )}
          {pattern === 'wood-grain' && (
            <pattern id={patternId} width="40" height="14" patternUnits="userSpaceOnUse">
              <path d="M0 4 Q20 2 40 5" fill="none" stroke="#000000" strokeOpacity="0.16" strokeWidth="1.2" />
              <path d="M0 10 Q20 12 40 9" fill="none" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="0.9" />
            </pattern>
          )}
          {pattern === 'mesh' && (
            <pattern id={patternId} width="6" height="6" patternUnits="userSpaceOnUse">
              <path d="M6 0L0 0 0 6" fill="none" stroke="#000000" strokeOpacity="0.22" strokeWidth="0.9" />
            </pattern>
          )}
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(125deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 48%, rgba(0,0,0,0.12) 100%)',
        }}
      />
    </div>
  );
};
