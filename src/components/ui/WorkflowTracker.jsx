import React from 'react';
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';

export function WorkflowTracker({
  channel = 'call',
  status = '',
  appointmentGiven = false,
}) {
  const activeStepClass =
    'bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]';
  const pendingStepClass =
    'bg-white text-[#62777D] border-[#DCEDEC]';

  if (channel === 'call') {
    const step1Done =
      status === 'Incoming' ||
      status === 'Outgoing' ||
      status === 'Attended' ||
      status === 'Answered' ||
      appointmentGiven;
    const step2Done = Boolean(appointmentGiven);
    const step3Done = Boolean(appointmentGiven);

    return (
      <div className="rounded-xl border border-[#DCEDEC] bg-[#F1FAF9] p-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#075B5B] mb-2">
          Appointment Status Workflow
        </p>

        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium ${
              step1Done ? activeStepClass : pendingStepClass
            }`}
          >
            {step1Done ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#16865D] shrink-0" />
            ) : (
              <Circle className="h-3.5 w-3.5 text-[#62777D] shrink-0" />
            )}
            {status || 'Attended'}
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#62777D] shrink-0" />
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium ${
              step2Done ? activeStepClass : pendingStepClass
            }`}
          >
            {step2Done ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#16865D] shrink-0" />
            ) : (
              <Circle className="h-3.5 w-3.5 text-[#62777D] shrink-0" />
            )}
            Appointment Booked
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#62777D] shrink-0" />
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium ${
              step3Done ? activeStepClass : pendingStepClass
            }`}
          >
            {step3Done ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#16865D] shrink-0" />
            ) : (
              <Circle className="h-3.5 w-3.5 text-[#62777D] shrink-0" />
            )}
            Confirmed
          </span>
        </div>
      </div>
    );
  }

  const receivedDone = true;
  const repliedDone = ['Replied', 'Appointment Booked', 'Closed'].includes(status) || appointmentGiven;
  const bookedDone = status === 'Appointment Booked' || Boolean(appointmentGiven);

  return (
    <div className="rounded-xl border border-[#DCEDEC] bg-[#F1FAF9] p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#075B5B] mb-2">
        Appointment Status Workflow
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium ${
            receivedDone ? activeStepClass : pendingStepClass
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5 text-[#16865D] shrink-0" />
          Enquiry Received
        </span>
        <ArrowRight className="h-3.5 w-3.5 text-[#62777D] shrink-0" />
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium ${
            repliedDone ? activeStepClass : pendingStepClass
          }`}
        >
          {repliedDone ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-[#16865D] shrink-0" />
          ) : (
            <Circle className="h-3.5 w-3.5 text-[#62777D] shrink-0" />
          )}
          Replied
        </span>
        <ArrowRight className="h-3.5 w-3.5 text-[#62777D] shrink-0" />
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium ${
            bookedDone ? activeStepClass : pendingStepClass
          }`}
        >
          {bookedDone ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-[#16865D] shrink-0" />
          ) : (
            <Circle className="h-3.5 w-3.5 text-[#62777D] shrink-0" />
          )}
          Appointment Booked
        </span>
      </div>
    </div>
  );
}
