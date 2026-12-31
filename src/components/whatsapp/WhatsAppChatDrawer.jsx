import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Send,
  CalendarPlus,
  Clock,
  Check,
  CheckCheck,
  AlertCircle,
  Image as ImageIcon,
  FileText,
  ExternalLink,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { getInitials } from '../../utils/formatters';
import {
  fetchWhatsAppMediaObjectUrl,
  last10DigitsFs,
  sendWhatsAppApi,
} from '../../firebase/crmActions';

const WINDOW_MS_24H = 24 * 60 * 60 * 1000;

function parseMessageTimestampMs(msg) {
  if (!msg) return 0;
  if (msg.receivedAt) {
    const parsed = Date.parse(msg.receivedAt);
    if (Number.isFinite(parsed)) return parsed;
  }
  const datePart = String(msg.date || '').trim();
  const timePart = String(msg.time || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    const [y, m, d] = datePart.split('-').map(Number);
    const tMatch = timePart.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
    if (tMatch) {
      let hh = Number(tMatch[1]);
      const mm = Number(tMatch[2]);
      const mer = (tMatch[3] || '').toUpperCase();
      if (mer === 'PM' && hh < 12) hh += 12;
      if (mer === 'AM' && hh === 12) hh = 0;
      const dt = new Date(y, m - 1, d, hh, mm, 0);
      if (Number.isFinite(dt.getTime())) return dt.getTime();
    }
    const dt = new Date(y, m - 1, d, 0, 0, 0);
    if (Number.isFinite(dt.getTime())) return dt.getTime();
  }
  return 0;
}

function MediaAttachmentBubble({ msg }) {
  const [loading, setLoading] = useState(false);
  const [mediaUrl, setMediaUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (mediaUrl) URL.revokeObjectURL(mediaUrl);
    };
  }, [mediaUrl]);

  const handleLoadMedia = async () => {
    if (!msg.mediaId || loading) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetchWhatsAppMediaObjectUrl(msg.mediaId);
      if (!res.ok) {
        setError(res.error || 'Could not load attachment.');
        return;
      }
      setMediaUrl(res.url);
    } finally {
      setLoading(false);
    }
  };

  if (!msg.mediaId) return null;

  const isImage = msg.mediaType === 'image';

  if (mediaUrl && isImage) {
    return (
      <div className="mb-2 space-y-1">
        <a href={mediaUrl} target="_blank" rel="noreferrer" className="block">
          <img
            src={mediaUrl}
            alt="Patient WhatsApp attachment"
            className="max-h-56 w-auto rounded-lg border border-[#DCEDEC] object-cover hover:opacity-95 transition-opacity"
          />
        </a>
        <a
          href={mediaUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#075B5B] hover:underline"
        >
          <ExternalLink className="h-3 w-3" />
          Open full photo
        </a>
      </div>
    );
  }

  if (mediaUrl && !isImage) {
    return (
      <div className="mb-2">
        <a
          href={mediaUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-[#BCE3E1] text-xs font-semibold text-[#075B5B] hover:bg-[#E8F6F5] transition-colors"
        >
          <FileText className="h-4 w-4 text-[#159A9A]" />
          <span>{msg.mediaFilename || 'Open Document / PDF'}</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div className="mb-2 space-y-1">
      <button
        type="button"
        onClick={handleLoadMedia}
        disabled={loading}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#BCE3E1] hover:border-[#159A9A] text-xs font-semibold text-[#075B5B] transition-colors cursor-pointer disabled:opacity-60"
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#159A9A]" />
        ) : isImage ? (
          <ImageIcon className="h-3.5 w-3.5 text-[#159A9A]" />
        ) : (
          <FileText className="h-3.5 w-3.5 text-[#159A9A]" />
        )}
        <span>
          {loading
            ? 'Loading attachment...'
            : isImage
              ? 'Preview Patient Photo'
              : `Open ${msg.mediaFilename || 'Attachment'}`}
        </span>
      </button>
      {error && <p className="text-[11px] text-[#A83838]">{error}</p>}
    </div>
  );
}

function DeliveryStatusTick({ status, error }) {
  if (status === 'failed') {
    return (
      <span
        title={error || 'Message failed to deliver'}
        className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#FFD0D0]"
      >
        <AlertCircle className="h-3 w-3" />
        Failed
      </span>
    );
  }
  if (status === 'read') {
    return (
      <span
        title="Read by patient"
        className="inline-flex items-center gap-0.5 text-[10px] text-[#00F5D4]"
      >
        <CheckCheck className="h-3.5 w-3.5" />
      </span>
    );
  }
  if (status === 'delivered') {
    return (
      <span
        title="Delivered to patient"
        className="inline-flex items-center gap-0.5 text-[10px] text-white/85"
      >
        <CheckCheck className="h-3.5 w-3.5" />
      </span>
    );
  }
  return (
    <span
      title="Sent to WhatsApp"
      className="inline-flex items-center gap-0.5 text-[10px] text-white/75"
    >
      <Check className="h-3.5 w-3.5" />
    </span>
  );
}

export function WhatsAppChatDrawer({
  open,
  activeMessage,
  allMessages,
  clinicSettings,
  onClose,
  onBookAppointment,
}) {
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [nowTs, setNowTs] = useState(() => Date.now());
  const bottomRef = useRef(null);

  const phoneLast10 = useMemo(
    () => (activeMessage ? last10DigitsFs(activeMessage.phone) : ''),
    [activeMessage]
  );

  const threadMessages = useMemo(() => {
    if (!phoneLast10) return [];
    return (allMessages || [])
      .filter((m) => last10DigitsFs(m.phone) === phoneLast10)
      .sort((a, b) => {
        const diff = parseMessageTimestampMs(a) - parseMessageTimestampMs(b);
        if (diff !== 0) return diff;
        return String(a.id || '').localeCompare(String(b.id || ''));
      });
  }, [allMessages, phoneLast10]);

  useEffect(() => {
    setReplyText('');
    setSendError('');
  }, [open, phoneLast10]);

  useEffect(() => {
    if (!open) return undefined;
    setNowTs(Date.now());
    const timer = setInterval(() => setNowTs(Date.now()), 60000);
    return () => clearInterval(timer);
  }, [open]);

  const windowInfo = useMemo(() => {
    let latestIncomingMs = 0;
    for (const m of threadMessages) {
      if (m.type === 'Outgoing') continue;
      const ts = parseMessageTimestampMs(m);
      if (Number.isFinite(ts) && ts > latestIncomingMs) {
        latestIncomingMs = ts;
      }
    }
    if (!latestIncomingMs) {
      return { isOpen: false, hoursLeft: 0 };
    }
    const remainingMs = WINDOW_MS_24H - (nowTs - latestIncomingMs);
    return {
      isOpen: remainingMs > 0,
      hoursLeft: Math.max(0, Math.ceil(remainingMs / (60 * 60 * 1000))),
    };
  }, [threadMessages, nowTs]);

  const quickReplies = useMemo(() => {
    const clinicName =
      clinicSettings?.hospitalName || "Dr. Babu's Chest & Skin Clinic";
    const hours =
      clinicSettings?.outpatientHours ||
      clinicSettings?.workingHours ||
      '09:00 AM – 05:00 PM (Mon – Sat)';
    const address =
      clinicSettings?.clinicAddress || 'MG Road, Ernakulam, Kochi, Kerala';
    const fee = clinicSettings?.consultationFee || 500;

    return [
      {
        label: 'Clinic Timings & Location',
        text: `Hello ${activeMessage?.patientName || ''}, ${clinicName} is open ${hours}. Location: ${address}. Would you like to book a consultation slot?`,
      },
      {
        label: 'Ask Preferred Slot',
        text: `Thank you for contacting ${clinicName}. Please share the patient's full name, age, and your preferred date & time slot (Morning / Afternoon) so we can confirm your appointment with Dr. Babu.`,
      },
      {
        label: 'Fee & Visit Instructions',
        text: `Consultation fee is Rs. ${fee} (UPI / Cash accepted at reception). Please bring any previous prescriptions, allergy test reports, or medication list and arrive 10 minutes before your slot.`,
      },
    ];
  }, [clinicSettings, activeMessage]);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, threadMessages.length]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || !activeMessage) return null;

  const handleSendReply = async (e) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setSendError('');
    try {
      const res = await sendWhatsAppApi({
        action: 'reply',
        phone: activeMessage.phone,
        patientId: activeMessage.patientId || null,
        patientCode: activeMessage.patientCode || '',
        patientName: activeMessage.patientName || '',
        appointmentNumber: activeMessage.appointmentNumber || null,
        message: trimmed,
      });
      if (!res.ok) {
        setSendError(res.error || 'Failed to send WhatsApp reply.');
        return;
      }
      setReplyText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#17343D]/40 backdrop-blur-[1px]"
      />

      {/* Slide-over Drawer */}
      <aside className="relative z-10 w-full max-w-lg bg-white h-full shadow-2xl border-l border-[#DCEDEC] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-[#E8F6F5] border-b border-[#DCEDEC] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-full bg-[#159A9A] text-white text-xs font-bold flex items-center justify-center shrink-0">
              {getInitials(activeMessage.patientName)}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#17343D] truncate">
                {activeMessage.patientName || 'WhatsApp Patient'}
              </h3>
              <p className="text-xs text-[#62777D] tabular-nums truncate">
                {activeMessage.phone}
                {activeMessage.patientCode ? ` • ${activeMessage.patientCode}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeMessage.appointmentBooked && activeMessage.appointmentNumber ? (
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#E5F5EE] border border-[#C2E6D6] text-[11px] font-mono font-semibold text-[#116445]">
                {activeMessage.appointmentNumber}
              </span>
            ) : !activeMessage.appointmentBooked && onBookAppointment ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBookAppointment(activeMessage);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#159A9A] hover:bg-[#075B5B] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                Book
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat drawer"
              className="p-1.5 rounded-lg text-[#075B5B] hover:bg-[#DDF3F2] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 24-Hour Free Reply Window Status Bar */}
        <div
          className={`px-5 py-2 text-xs font-medium border-b flex items-center justify-between gap-2 ${
            windowInfo.isOpen
              ? 'bg-[#E5F5EE] border-[#C2E6D6] text-[#116445]'
              : 'bg-[#FDF4E3] border-[#F2D9AA] text-[#9A6B16]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            {windowInfo.isOpen
              ? `24-hour free reply window open (~${windowInfo.hoursLeft}h remaining)`
              : '24-hour free reply window expired — wait for patient reply or send a Utility Template from Appointments'}
          </span>
        </div>

        {/* Conversation Timeline */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-[#F1FAF9]">
          {threadMessages.length === 0 ? (
            <p className="text-xs text-[#62777D] text-center py-8">
              No messages in this conversation yet.
            </p>
          ) : (
            threadMessages.map((msg) => {
              const isOutgoing = msg.type === 'Outgoing';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isOutgoing ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                      isOutgoing
                        ? 'bg-[#075B5B] text-white rounded-br-sm'
                        : 'bg-white border border-[#DCEDEC] text-[#17343D] rounded-bl-sm'
                    }`}
                  >
                    {!isOutgoing && <MediaAttachmentBubble msg={msg} />}

                    <p className="whitespace-pre-wrap break-words">{msg.message}</p>

                    <div
                      className={`mt-1.5 flex items-center justify-end gap-1.5 text-[10px] tabular-nums ${
                        isOutgoing ? 'text-white/75' : 'text-[#62777D]'
                      }`}
                    >
                      {isOutgoing && msg.sentBy && (
                        <span className="opacity-90">{msg.sentBy} •</span>
                      )}
                      <span>
                        {msg.date} {msg.time}
                      </span>
                      {isOutgoing && (
                        <DeliveryStatusTick
                          status={msg.deliveryStatus || 'sent'}
                          error={msg.deliveryError}
                        />
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* 1-Click English Quick Reply Chips */}
        <div className="px-4 py-2.5 bg-white border-t border-[#DCEDEC] space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#62777D]">
            <Sparkles className="h-3 w-3 text-[#159A9A]" />
            <span>Quick Replies</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {quickReplies.map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={!windowInfo.isOpen}
                onClick={() => {
                  setSendError('');
                  setReplyText(preset.text);
                }}
                className="px-2.5 py-1 rounded-full bg-[#E8F6F5] hover:bg-[#DDF3F2] border border-[#BCE3E1] text-[11px] font-medium text-[#075B5B] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Reply Input Box */}
        <form
          onSubmit={handleSendReply}
          className="p-4 bg-white border-t border-[#DCEDEC] space-y-2"
        >
          {sendError && (
            <p className="text-xs text-[#A83838] bg-[#FDECEC] border border-[#F6C8C8] px-3 py-2 rounded-xl">
              {sendError}
            </p>
          )}
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              value={replyText}
              disabled={!windowInfo.isOpen || sending}
              onChange={(e) => setReplyText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendReply(e);
                }
              }}
              placeholder={
                windowInfo.isOpen
                  ? 'Type your WhatsApp reply... (Enter to send)'
                  : '24-hour window closed'
              }
              className="flex-1 px-3.5 py-2 text-sm bg-[#F1FAF9] border border-[#DCEDEC] rounded-xl text-[#17343D] placeholder:text-[#62777D] focus:outline-none focus:bg-white focus:border-[#159A9A] resize-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!windowInfo.isOpen || !replyText.trim() || sending}
              className="h-11 px-4 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>Send</span>
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
