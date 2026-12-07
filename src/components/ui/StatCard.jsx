import React from 'react';

export function StatCard({ label, value, subtitle, icon: Icon, accent = 'teal' }) {
  const accentStyles = {
    teal: 'bg-[#DDF3F2] text-[#075B5B] border-[#C5E5E4]',
    green: 'bg-[#E5F5EE] text-[#16865D] border-[#C2E6D6]',
    red: 'bg-[#FDECEC] text-[#D95C5C] border-[#F6C8C8]',
    blue: 'bg-[#E8F6F5] text-[#159A9A] border-[#C5E5E4]',
    orange: 'bg-[#FDF4E3] text-[#D99A32] border-[#F2D9AA]',
    slate: 'bg-[#EFF4F4] text-[#62777D] border-[#DCEDEC]',
  };

  return (
    <div className="hospital-card p-5 h-full flex items-start justify-between gap-4">
      <div className="min-w-0 flex flex-col justify-between h-full">
        <p className="text-xs font-semibold uppercase tracking-[0.04em] text-[#62777D]">
          {label}
        </p>
        <p className="mt-2.5 text-[28px] leading-none font-bold tracking-tight text-[#17343D] tabular-nums">
          {value}
        </p>
        {subtitle && (
          <p className="mt-2 text-xs text-[#62777D] truncate">{subtitle}</p>
        )}
      </div>
      {Icon && (
        <div
          className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${
            accentStyles[accent] || accentStyles.teal
          }`}
        >
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </div>
      )}
    </div>
  );
}
