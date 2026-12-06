import { useState } from 'react';
import { Server } from 'lucide-react';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
}

export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackTitle,
}: ImageWithFallbackProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#151921] border border-white/10 text-slate-400 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Server className="w-8 h-8 text-emerald-500 mb-3" strokeWidth={1.5} />
        <span className="text-sm font-medium text-slate-200">{fallbackTitle}</span>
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
