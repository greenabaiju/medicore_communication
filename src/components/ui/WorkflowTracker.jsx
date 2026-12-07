import React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

export function WorkflowTracker({ channel = 'call' }) {
  return (
    <div className="rounded-xl border border-[#DCEDEC] bg-[#F1FAF9] p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#075B5B] mb-2">
        Appointment Status Workflow
      </p>

      {channel === 'call' ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#16865D] shrink-0" />
            Answered
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#62777D] shrink-0" />
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#16865D] shrink-0" />
            Appointment Booked
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#62777D] shrink-0" />
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#16865D] shrink-0" />
            Confirmed
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#16865D] shrink-0" />
            Unread
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#62777D] shrink-0" />
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#16865D] shrink-0" />
            Replied
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#62777D] shrink-0" />
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#16865D] shrink-0" />
            Appointment Booked
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#62777D] shrink-0" />
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#16865D] shrink-0" />
            Confirmed
          </span>
        </div>
      )}
    </div>
  );
}
