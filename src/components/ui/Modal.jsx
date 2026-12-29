import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export function Modal({ open = false, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) {
  useEffect(() => {
    if (!open || !onClose) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Dialog'}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#17343D]/40 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90dvh] flex flex-col bg-white rounded-2xl border border-[#DCEDEC] shadow-xl overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#DCEDEC] shrink-0">
          <div>
            <h3 className="text-base font-semibold text-[#17343D]">{title}</h3>
            {subtitle && <p className="text-xs text-[#62777D] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#62777D] hover:text-[#075B5B] hover:bg-[#E8F6F5] transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6 flex-1 min-h-0 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
