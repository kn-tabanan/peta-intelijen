/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Komponen gambar dokumentasi dengan dukungan fallback URL Google Drive & pratinjau aman.
 */

import React, { useState, useEffect } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { getImageUrlCandidates } from '../utils/formatters';

interface DokumentasiImageProps {
  url: string;
  alt: string;
  className?: string;
  lightFallback?: boolean;
}

export const DokumentasiImage: React.FC<DokumentasiImageProps> = ({
  url,
  alt,
  className = '',
  lightFallback = false
}) => {
  const candidates = getImageUrlCandidates(url);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setAttempt(0);
  }, [url]);

  if (candidates.length === 0 || attempt >= candidates.length) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center p-2 text-center gap-1 ${
          lightFallback
            ? 'bg-slate-100 text-slate-500'
            : 'bg-[#1A262D] text-slate-400 print:bg-slate-100 print:text-slate-600'
        }`}
      >
        <ImageIcon className="w-4 h-4 opacity-70" />
        <span className="text-[9px] leading-tight">
          Gagal memuat foto (pastikan link publik)
        </span>
      </div>
    );
  }

  return (
    <img
      src={candidates[attempt]}
      alt={alt}
      className={className}
      loading="eager"
      referrerPolicy="no-referrer"
      onError={() => setAttempt((prev) => prev + 1)}
    />
  );
};

export default DokumentasiImage;
