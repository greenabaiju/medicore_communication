import React from 'react';

const CALL_STATUS_STYLES = {
  Answered: 'bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]',
  Missed: 'bg-[#FDECEC] text-[#A83838] border-[#F6C8C8]',
  Outgoing: 'bg-[#E8F6F5] text-[#075B5B] border-[#C5E5E4]',
  Busy: 'bg-[#FDF4E3] text-[#9A6B16] border-[#F2D9AA]',
  'Follow-up Required': 'bg-[#EDF3F5] text-[#2F4F59] border-[#CFE0E5]',
};

const APPOINTMENT_STATUS_STYLES = {
  Booked: 'bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]',
  Confirmed: 'bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]',
  Pending: 'bg-[#FDF4E3] text-[#9A6B16] border-[#F2D9AA]',
  'Not Booked': 'bg-[#EFF4F4] text-[#4C6268] border-[#D7E3E3]',
  Completed: 'bg-[#EFF4F4] text-[#4C6268] border-[#D7E3E3]',
  Cancelled: 'bg-[#FDECEC] text-[#A83838] border-[#F6C8C8]',
  Rescheduled: 'bg-[#E8F6F5] text-[#075B5B] border-[#C5E5E4]',
};

const ENQUIRY_STATUS_STYLES = {
  Unread: 'bg-[#DDF3F2] text-[#075B5B] border-[#BCE3E1]',
  Replied: 'bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]',
  'Pending Reply': 'bg-[#FDF4E3] text-[#9A6B16] border-[#F2D9AA]',
  Read: 'bg-[#EFF4F4] text-[#4C6268] border-[#D7E3E3]',
  'Appointment Booked': 'bg-[#E8F6F5] text-[#075B5B] border-[#C5E5E4]',
};

const DOT_COLORS = {
  Answered: 'bg-[#16865D]',
  Missed: 'bg-[#D95C5C]',
  Outgoing: 'bg-[#159A9A]',
  Busy: 'bg-[#D99A32]',
  'Follow-up Required': 'bg-[#075B5B]',
  Booked: 'bg-[#16865D]',
  Confirmed: 'bg-[#16865D]',
  Pending: 'bg-[#D99A32]',
  'Not Booked': 'bg-[#62777D]',
  Completed: 'bg-[#62777D]',
  Cancelled: 'bg-[#D95C5C]',
  Rescheduled: 'bg-[#159A9A]',
  Unread: 'bg-[#159A9A]',
  Replied: 'bg-[#16865D]',
  'Pending Reply': 'bg-[#D99A32]',
  Read: 'bg-[#62777D]',
  'Appointment Booked': 'bg-[#075B5B]',
};

export function StatusBadge({ status, variant = 'appointment', size = 'sm', showDot = true }) {
  const map =
    variant === 'call'
      ? CALL_STATUS_STYLES
      : variant === 'enquiry'
        ? ENQUIRY_STATUS_STYLES
        : APPOINTMENT_STATUS_STYLES;

  const classes = map[status] || 'bg-[#EFF4F4] text-[#4C6268] border-[#D7E3E3]';
  const dotColor = DOT_COLORS[status] || 'bg-[#62777D]';
  const sizeClass =
    size === 'xs'
      ? 'px-2 py-0.5 text-[11px]'
      : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${classes} ${sizeClass}`}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotColor}`} />}
      {status}
    </span>
  );
}
