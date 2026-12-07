import React from 'react';
import { X } from 'lucide-react';

export function Modal({ open = false, title, subtitle, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#17343D]/40 backdrop-blur-[1px]">
      <div
        className={`w-full ${maxWidth} bg-white rounded-2xl border border-[#DCEDEC] shadow-xl overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#DCEDEC]">
          <div>
            <h3 className="text-base font-semibold text-[#17343D]">{title}</h3>
            {subtitle && <p className="text-xs text-[#62777D] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            className="p-1.5 rounded-lg text-[#62777D] hover:text-[#075B5B] hover:bg-[#E8F6F5] transition-colors"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
