import React from 'react';

export function BrandLogo({
  variant = 'default',
  subtitle = 'Allergy Specialty Clinic',
  size = 'md',
}) {
  const isLight = variant === 'light';
  const boxSize = size === 'lg' ? 'h-12 w-12 rounded-xl' : 'h-10 w-10 rounded-xl';
  const topSize = size === 'lg' ? 'text-[12px]' : 'text-[11px]';
  const titleSize = size === 'lg' ? 'text-[17px]' : 'text-[15px]';

  return (
    <div className="flex items-center gap-2.5 text-left min-w-0">
      <div
        className={`${boxSize} flex items-center justify-center shrink-0 overflow-hidden p-1 transition-transform duration-200 ${
          isLight
            ? 'bg-white/15 border border-white/25 shadow-[0_4px_14px_rgba(0,0,0,0.12)]'
            : 'bg-[#075B5B] shadow-[0_2px_6px_rgba(7,91,91,0.22)]'
        }`}
      >
        <img
          src="/logo.png?v=2"
          alt="Dr. Babu's Chest & Skin logo"
          className="h-full w-full object-contain"
        />
      </div>
      <div className="min-w-0 leading-none">
        <span
          className={`block ${topSize} font-bold italic tracking-[-0.01em] leading-tight ${
            isLight ? 'text-[#00F5D4]' : 'text-[#159A9A]'
          }`}
        >
          Dr. Babu&apos;s
        </span>
        <span
          className={`block ${titleSize} font-extrabold tracking-[-0.025em] leading-[1.1] ${
            isLight ? 'text-white' : 'text-[#17343D]'
          }`}
        >
          Chest &amp; Skin
        </span>
        <span
          className={`block text-[10px] font-medium tracking-[0.01em] leading-tight mt-0.5 truncate ${
            isLight ? 'text-[#BCE3E1]' : 'text-[#075B5B]/80'
          }`}
        >
          {subtitle}
        </span>
      </div>
    </div>
  );
}
