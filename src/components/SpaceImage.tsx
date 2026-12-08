import { useState } from 'react';
import { Building2 } from 'lucide-react';

interface SpaceImageProps {
  src: string;
  alt: string;
  title: string;
  className?: string;
}

export function SpaceImage({ src, alt, title, className = '' }: SpaceImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EAE6DC] via-[#F3F1EC] to-[#DFDAD0] text-[#4A524F] p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Building2 className="w-7 h-7 text-[#1B4D3E] mb-2" strokeWidth={1.5} />
        <span className="font-display text-lg font-semibold text-[#141817] text-center">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
