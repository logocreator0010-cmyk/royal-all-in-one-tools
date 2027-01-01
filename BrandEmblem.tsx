import {useState} from 'react';

interface BrandEmblemProps {
  size?: number;
  className?: string;
}

export function BrandEmblem({size = 36, className = ''}: BrandEmblemProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        style={{width: size, height: size}}
        className={`flex shrink-0 items-center justify-center rounded-xl bg-[#121211] border border-[#D4AF37]/30 ${className}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 64 64" width={size * 0.72} height={size * 0.72}>
          <polygon
            points="32,6 54,19 54,45 32,58 10,45 10,19"
            fill="none"
            stroke="#D4AF37"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="22" r="5" fill="none" stroke="#D4AF37" strokeWidth="3" />
          <line x1="29.5" y1="27" x2="20" y2="47" stroke="#D4AF37" strokeWidth="3" strokeLinecap="round" />
          <line x1="34.5" y1="27" x2="44" y2="47" stroke="#D4AF37" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src="/src/assets/images/royal_app_emblem_1798798166792.jpg"
      alt="All-in-one Tools emblem"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      width={size}
      height={size}
      className={`shrink-0 rounded-xl object-cover ring-1 ring-[#D4AF37]/25 ${className}`}
      style={{width: size, height: size}}
    />
  );
}
