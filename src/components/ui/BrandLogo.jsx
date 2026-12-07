import React from 'react';
import { HeartPulse } from 'lucide-react';

export function BrandLogo({
  variant = 'default',
  subtitle = 'Hospital CRM',
  size = 'md',
}) {
  const isLight = variant === 'light';
  const boxSize = size === 'lg' ? 'h-11 w-11 rounded-xl' : 'h-9 w-9 rounded-xl';
  const iconSize = size === 'lg' ? 'h-5 w-5' : 'h-[18px] w-[18px]';
  const titleSize = size === 'lg' ? 'text-[18px]' : 'text-[16px]';

  return (
    <div className="flex items-center gap-3 text-left">
      <div
        className={`${boxSize} flex items-center justify-center shrink-0 transition-transform duration-200 ${
          isLight
            ? 'bg-white/14 border border-white/20 text-white shadow-[0_4px_14px_rgba(0,0,0,0.12)]'
            : 'bg-[#075B5B] text-white shadow-[0_2px_6px_rgba(7,91,91,0.18)]'
        }`}
      >
        <HeartPulse className={iconSize} strokeWidth={2} />
      </div>
      <div>
        <span
          className={`block ${titleSize} font-bold tracking-[-0.02em] leading-tight ${
            isLight ? 'text-white' : 'text-[#17343D]'
          }`}
        >
          MediCore
        </span>
        <span
          className={`block text-[11px] font-medium tracking-[0.02em] mt-0.5 ${
            isLight ? 'text-[#DDF3F2]/85' : 'text-[#62777D]'
          }`}
        >
          {subtitle}
        </span>
      </div>
    </div>
  );
}
