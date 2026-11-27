import React, { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { COVER_ASSETS } from '../data/themes';
import type { CoverAssetId } from '../types/lifeos';

interface CoverBannerProps {
  coverId: CoverAssetId;
  onCustomizeCover: () => void;
}

export function CoverBanner({ coverId, onCustomizeCover }: CoverBannerProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const asset = COVER_ASSETS[coverId] ?? COVER_ASSETS.minimal;

  useEffect(() => {
    setImgFailed(false);
  }, [coverId]);

  if (coverId === 'none') return null;

  return (
    <div
      className="group relative w-full h-40 sm:h-52 overflow-hidden border"
      style={{
        borderRadius: 'var(--los-radius)',
        borderColor: 'var(--los-border)',
        background: asset.fallbackGradient,
      }}
    >
      {asset.src && !imgFailed && (
        <img
          src={asset.src}
          alt={asset.alt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent pointer-events-none" />

      <button
        type="button"
        onClick={onCustomizeCover}
        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-black/55 hover:bg-black/75 backdrop-blur-sm transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 whitespace-nowrap cursor-pointer"
        style={{ borderRadius: 'var(--los-radius-sm)' }}
      >
        <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Change cover</span>
      </button>
    </div>
  );
}
