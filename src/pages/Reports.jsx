import React, { useState, useMemo } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  XCircle,
  BadgeCheck,
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
  MessageSquare,
  FileSpreadsheet,
  FileText,
  Calendar,
  TrendingUp,
  X,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { StatCard } from '../components/ui/StatCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useCrm } from '../firebase/useCrm';
import { formatDateYmd, formatTime12h, getTodayYmd } from '../utils/formatters';

function getStartYmdForRange(rangeKey) {
  if (rangeKey === 'all') return null;
  if (rangeKey === 'today') return getTodayYmd();
  const days = rangeKey === '30d' ? 30 : 7;
  const start = new Date();
  start.setDate(start.getDate() - (days - 1));
  const y = start.getFullYear();
  const m = String(start.getMonth() + 1).padStart(2, '0');
  const d = String(start.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getRangeLabel(rangeKey) {
  if (rangeKey === 'today') return 'Today';
  if (rangeKey === '7d') return 'Last 7 Days';
  if (rangeKey === '30d') return 'Last 30 Days';
  return 'All Dates';
}

const REPORT_TABS = [
  { id: 'appointments', label: 'Appointments', icon: CalendarCheck2 },
  { id: 'calls', label: 'Calls', icon: PhoneCall },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageSquare },
];

export function Reports() {
  const { appointments, calls, whatsappMessages, clinicSettings } = useCrm();
  const [reportTab, setReportTab] = useState('appointments');
  const [dateRange, setDateRange] = useState('all');
  const [exportMessage, setExportMessage] = useState(null);

  const hospitalName =
    clinicSettings?.hospitalName &&
    clinicSettings.hospitalName !== 'MediCore General Hospital'
      ? clinicSettings.subtitle &&
        !clinicSettings.hospitalName.includes(clinicSettings.subtitle)
        ? `${clinicSettings.hospitalName} — ${clinicSettings.subtitle}`
        : clinicSettings.hospitalName
      : "Dr. Babu's Chest & Skin — Allergy Specialty Clinic";

  const todayYmd = getTodayYmd();

  const inRange = useMemo(() => {
    const startYmd = getStartYmdForRange(dateRange);
    return (ymd) => {
      if (!startYmd) return true;
      if (!ymd) return false;
      return ymd >= startYmd && ymd <= todayYmd;
    };
  }, [dateRange, todayYmd]);

  const filteredAppointments = useMemo(
    () => (appointments || []).filter((a) => inRange(a.appointmentDate || '')),
    [appointments, inRange]
  );

  const filteredCalls = useMemo(
    () => (calls || []).filter((c) => inRange(formatDateYmd(c.callDateTime))),
    [calls, inRange]
  );

  const filteredWhatsApp = useMemo(
    () =>
      (whatsappMessages || []).filter(
        (m) => m.type !== 'Outgoing' && inRange(m.date || '')
      ),
    [whatsappMessages, inRange]
  );

  // Summary counts for the active tab
  const appointmentStats = useMemo(() => {
    const total = filteredAppointments.length;
    const confirmed = filteredAppointments.filter((a) => a.status === 'Confirmed').length;
    const completed = filteredAppointments.filter((a) => a.status === 'Completed').length;
    const cancelled = filteredAppointments.filter((a) => a.status === 'Cancelled').length;
    const paid = filteredAppointments.filter((a) => a.paymentStatus === 'Paid').length;
    return { total, confirmed, completed, cancelled, paid };
  }, [filteredAppointments]);

  const callStats = useMemo(() => {
    const total = filteredCalls.length;
    const incoming = filteredCalls.filter((c) => c.callType !== 'Outgoing').length;
    const outgoing = filteredCalls.filter((c) => c.callType === 'Outgoing').length;
    const booked = filteredCalls.filter((c) => Boolean(c.appointmentGiven)).length;
    return { total, incoming, outgoing, booked };
  }, [filteredCalls]);

  const whatsappStats = useMemo(() => {
    const total = filteredWhatsApp.length;
    const booked = filteredWhatsApp.filter((m) => Boolean(m.appointmentBooked)).length;
    const notBooked = total - booked;
    const rate = total > 0 ? Math.round((booked / total) * 100) : 0;
    return { total, booked, notBooked, rate };
  }, [filteredWhatsApp]);

  const buildExportDataset = () => {
    if (reportTab === 'appointments') {
      const headers = [
        'Appointment No',
        'Patient',
        'Phone',
        'Appointment Date',
        'Time',
        'Source',
        'Status',
        'Payment',
      ];
      const rows = filteredAppointments.map((a) => [
        a.appointmentNumber || '',
        a.patientId?.name || '',
        a.patientId?.phone || '',
        a.appointmentDate || '',
        formatTime12h(a.timeSlot),
        !a.source || a.source === 'Reception' ? 'Walk-in' : a.source,
        a.status || '',
        a.paymentStatus === 'Paid'
          ? `Paid (${a.paymentMethod === 'Cash' ? 'Cash' : 'UPI'})`
          : 'Unpaid',
      ]);
      return {
        title: 'Appointments Report',
        sheetName: 'Appointments',
        summaryText: `Total: ${appointmentStats.total}   |   Confirmed: ${appointmentStats.confirmed}   |   Completed: ${appointmentStats.completed}   |   Cancelled: ${appointmentStats.cancelled}   |   Paid: ${appointmentStats.paid}`,
        headers,
        rows,
      };
    }

    if (reportTab === 'calls') {
      const headers = [
        'Patient Name',
        'Phone Number',
        'Status',
        'Date',
        'Time',
        'Appointment Booked',
        'Appointment ID',
      ];
      const rows = filteredCalls.map((c) => [
        c.callerName || '',
        c.callerPhone || '',
        c.callType === 'Outgoing' ? 'Outgoing' : 'Incoming',
        formatDateYmd(c.callDateTime),
        formatTime12h(c.callDateTime),
        c.appointmentGiven ? 'Booked' : 'Not Booked',
        c.appointmentNumber || '—',
      ]);
      return {
        title: 'Calls Report',
        sheetName: 'Calls',
        summaryText: `Total: ${callStats.total}   |   Incoming: ${callStats.incoming}   |   Outgoing: ${callStats.outgoing}   |   Appointments Booked: ${callStats.booked}`,
        headers,
        rows,
      };
    }

    const headers = [
      'Message ID',
      'Patient Name',
      'Phone Number',
      'Message',
      'Date',
      'Time',
      'Status',
    ];
    const rows = filteredWhatsApp.map((m) => [
      m.id || '',
      m.patientName || '',
      m.phone || '',
      m.message || '',
      m.date || '',
      m.time || '',
      m.appointmentBooked ? 'Booked' : 'Not Booked',
    ]);
    return {
      title: 'WhatsApp Report',
      sheetName: 'WhatsApp',
      summaryText: `Total: ${whatsappStats.total}   |   Booked: ${whatsappStats.booked}   |   Not Booked: ${whatsappStats.notBooked}   |   Conversion: ${whatsappStats.rate}%`,
      headers,
      rows,
    };
  };

  const handleExportExcel = () => {
    const { title, sheetName, headers, rows } = buildExportDataset();
    if (rows.length === 0) {
      setExportMessage({
        tone: 'warning',
        text: `No ${reportTab} records found for ${getRangeLabel(dateRange).toLowerCase()}.`,
      });
      return;
    }

    const generatedAt = `${todayYmd} ${formatTime12h(new Date().toISOString())}`;
    const aoa = [
      [`${hospitalName} — ${title}`],
      [`Range: ${getRangeLabel(dateRange)}  |  Generated: ${generatedAt}  |  Records: ${rows.length}`],
      [],
      headers,
      ...rows,
    ];

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = headers.map((header, colIdx) => {
      const maxLen = Math.max(
        String(header).length,
        ...rows.map((r) => String(r[colIdx] ?? '').length)
      );
      return { wch: Math.min(Math.max(maxLen + 3, 12), 42) };
    });

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);

    const fileName = `dr-babu-clinic-${reportTab}-report-${todayYmd}.xlsx`;
    XLSX.writeFile(wb, fileName);
    setExportMessage({
      tone: 'success',
      text: `Downloaded ${fileName} (${rows.length} ${rows.length === 1 ? 'record' : 'records'}).`,
    });
  };

  const handleExportPdf = () => {
    const { title, summaryText, headers, rows } = buildExportDataset();
    if (rows.length === 0) {
      setExportMessage({
        tone: 'warning',
        text: `No ${reportTab} records found for ${getRangeLabel(dateRange).toLowerCase()}.`,
      });
      return;
    }

    const sanitizePdfText = (val) =>
      String(val ?? '')
        .replace(/[\u2013\u2014]/g, '-')
        .replace(/[\u2022]/g, '|')
        .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '')
        .replace(/\s+/g, ' ')
        .trim() || '-';

    const safeHeaders = headers.map(sanitizePdfText);
    const safeRows = rows.map((row) => row.map(sanitizePdfText));

    const generatedAt = `${todayYmd} at ${formatTime12h(new Date().toISOString())}`;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFillColor(7, 91, 91);
    doc.rect(0, 0, pageWidth, 64, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(sanitizePdfText(`${hospitalName} - ${title}`), 32, 28);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(221, 243, 242);
    doc.text(
      sanitizePdfText(
        `Date Range: ${getRangeLabel(dateRange)}   |   Records: ${rows.length}   |   Generated: ${generatedAt}`
      ),
      32,
      47
    );

    doc.setFillColor(241, 250, 249);
    doc.setDrawColor(220, 237, 236);
    doc.roundedRect(32, 78, pageWidth - 64, 28, 6, 6, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(23, 52, 61);
    doc.text(sanitizePdfText(summaryText), 44, 96);

    autoTable(doc, {
      startY: 118,
      head: [safeHeaders],
      body: safeRows,
      margin: { left: 32, right: 32, bottom: 34 },
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        cellPadding: 5,
        textColor: [23, 52, 61],
        lineColor: [220, 237, 236],
        lineWidth: 0.6,
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [21, 154, 154],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.5,
      },
      alternateRowStyles: {
        fillColor: [241, 250, 249],
      },
    });

    const totalPages = doc.internal.getNumberOfPages();
    const pageHeight = doc.internal.pageSize.getHeight();
    for (let i = 1; i <= totalPages; i += 1) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(98, 119, 125);
      doc.text(sanitizePdfText(`${hospitalName} | Clinic CRM`), 32, pageHeight - 14);
      doc.text(`Page ${i} of ${totalPages}`, pageWidth - 32, pageHeight - 14, {
        align: 'right',
      });
    }

    const fileName = `dr-babu-clinic-${reportTab}-report-${todayYmd}.pdf`;
    doc.save(fileName);
    setExportMessage({
      tone: 'success',
      text: `Downloaded ${fileName} (${rows.length} ${rows.length === 1 ? 'record' : 'records'}).`,
    });
  };

  const activeCount =
    reportTab === 'appointments'
      ? filteredAppointments.length
      : reportTab === 'calls'
        ? filteredCalls.length
        : filteredWhatsApp.length;

  return (
    <div className="space-y-6">
      {/* Clean Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-2xl font-bold tracking-[-0.02em] text-[#17343D]">
            Reports
          </h1>
          <p className="text-sm text-[#62777D] mt-0.5">
            View summary records and export to Excel or PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 bg-white border border-[#DCEDEC] rounded-xl px-3 py-2">
            <Calendar className="h-4 w-4 text-[#075B5B]" />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="text-sm bg-transparent text-[#17343D] font-medium focus:outline-none"
              aria-label="Select date range"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#16865D] hover:bg-[#116445] text-white text-sm font-semibold shadow-[0_2px_6px_rgba(22,134,93,0.24)] transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#159A9A] hover:bg-[#075B5B] text-white text-sm font-semibold shadow-[0_2px_6px_rgba(21,154,154,0.26)] transition-colors cursor-pointer"
          >
            <FileText className="h-4 w-4" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Simple Report Type Tabs */}
      <div className="inline-flex items-center p-1 bg-white border border-[#DCEDEC] rounded-xl shadow-[0_1px_2px_rgba(23,52,61,0.03)]">
        {REPORT_TABS.map(({ id, label, icon: Icon }) => {
          const active = reportTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setReportTab(id);
                setExportMessage(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#159A9A] text-white shadow-xs'
                  : 'text-[#62777D] hover:text-[#075B5B]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          );
        })}
      </div>

      {exportMessage && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
            exportMessage.tone === 'warning'
              ? 'bg-[#FDF4E3] border-[#F2D9AA] text-[#9A6B16]'
              : 'bg-[#E8F6F5] border-[#BCE3E1] text-[#075B5B]'
          }`}
        >
          <span>{exportMessage.text}</span>
          <button
            type="button"
            onClick={() => setExportMessage(null)}
            aria-label="Dismiss message"
            className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 4 Clean Summary Cards for Active Report */}
      {reportTab === 'appointments' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            label="Total Appointments"
            value={appointmentStats.total}
            subtitle={getRangeLabel(dateRange)}
            icon={CalendarCheck2}
            accent="teal"
          />
          <StatCard
            label="Confirmed"
            value={appointmentStats.confirmed}
            subtitle="Scheduled visits"
            icon={CheckCircle2}
            accent="green"
          />
          <StatCard
            label="Completed"
            value={appointmentStats.completed}
            subtitle="Consultations done"
            icon={BadgeCheck}
            accent="blue"
          />
          <StatCard
            label="Cancelled"
            value={appointmentStats.cancelled}
            subtitle="Cancelled slots"
            icon={XCircle}
            accent="red"
          />
        </div>
      )}

      {reportTab === 'calls' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            label="Total Calls"
            value={callStats.total}
            subtitle={getRangeLabel(dateRange)}
            icon={PhoneCall}
            accent="teal"
          />
          <StatCard
            label="Incoming"
            value={callStats.incoming}
            subtitle="Patient calls received"
            icon={PhoneIncoming}
            accent="green"
          />
          <StatCard
            label="Outgoing"
            value={callStats.outgoing}
            subtitle="Callbacks & reminders"
            icon={PhoneOutgoing}
            accent="blue"
          />
          <StatCard
            label="Booked"
            value={callStats.booked}
            subtitle="Appointments created"
            icon={CalendarCheck2}
            accent="teal"
          />
        </div>
      )}

      {reportTab === 'whatsapp' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            label="Total Messages"
            value={whatsappStats.total}
            subtitle={getRangeLabel(dateRange)}
            icon={MessageSquare}
            accent="teal"
          />
          <StatCard
            label="Booked"
            value={whatsappStats.booked}
            subtitle="Converted to appointments"
            icon={CheckCircle2}
            accent="green"
          />
          <StatCard
            label="Not Booked"
            value={whatsappStats.notBooked}
            subtitle="Pending follow-up"
            icon={XCircle}
            accent="orange"
          />
          <StatCard
            label="Conversion Rate"
            value={`${whatsappStats.rate}%`}
            subtitle="Booked vs total enquiries"
            icon={TrendingUp}
            accent="blue"
          />
        </div>
      )}

      {/* Single Clean Report Table */}
      <div className="hospital-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#DCEDEC]">
          <h2 className="text-[15px] font-semibold text-[#17343D]">
            {reportTab === 'appointments'
              ? 'Appointments Report'
              : reportTab === 'calls'
                ? 'Calls Report'
                : 'WhatsApp Report'}
          </h2>
          <span className="text-xs font-medium text-[#075B5B] bg-[#E8F6F5] border border-[#BCE3E1] px-2.5 py-1 rounded-full">
            {activeCount} {activeCount === 1 ? 'record' : 'records'}
          </span>
        </div>

        <div className="overflow-x-auto -mx-5 px-5">
          {reportTab === 'appointments' && (
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-y border-[#DCEDEC] bg-[#F1FAF9] text-[11px] font-semibold uppercase tracking-wider text-[#62777D]">
                  <th className="py-3 px-4">Appointment No</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCEDEC] text-sm">
                {filteredAppointments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-[#62777D]">
                      No appointments found for {getRangeLabel(dateRange).toLowerCase()}.
                    </td>
                  </tr>
                ) : (
                  filteredAppointments.map((apt) => (
                    <tr key={apt._id} className="hover:bg-[#F1FAF9]">
                      <td className="py-3 px-4 font-mono text-xs font-medium text-[#075B5B] whitespace-nowrap">
                        {apt.appointmentNumber}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#17343D]">{apt.patientId?.name || '—'}</p>
                        <p className="text-xs text-[#62777D] tabular-nums">
                          {apt.patientId?.phone || ''}
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap tabular-nums">
                        <p className="text-xs font-medium text-[#17343D]">
                          {apt.appointmentDate}
                        </p>
                        <p className="text-xs text-[#62777D]">{formatTime12h(apt.timeSlot)}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#17343D] whitespace-nowrap">
                        {!apt.source || apt.source === 'Reception' ? 'Walk-in' : apt.source}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge status={apt.status} variant="appointment" />
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                            apt.paymentStatus === 'Paid'
                              ? 'bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]'
                              : 'bg-[#FDF4E3] text-[#9A6B16] border-[#F2D9AA]'
                          }`}
                        >
                          {apt.paymentStatus === 'Paid'
                            ? `Paid (${apt.paymentMethod === 'Cash' ? 'Cash' : 'UPI'})`
                            : 'Unpaid'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {reportTab === 'calls' && (
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-y border-[#DCEDEC] bg-[#F1FAF9] text-[11px] font-semibold uppercase tracking-wider text-[#62777D]">
                  <th className="py-3 px-4">Patient Name</th>
                  <th className="py-3 px-4">Phone Number</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Appointment Booked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCEDEC] text-sm">
                {filteredCalls.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-xs text-[#62777D]">
                      No calls found for {getRangeLabel(dateRange).toLowerCase()}.
                    </td>
                  </tr>
                ) : (
                  filteredCalls.map((call) => {
                    const direction = call.callType === 'Outgoing' ? 'Outgoing' : 'Incoming';
                    return (
                      <tr key={call._id} className="hover:bg-[#F1FAF9]">
                        <td className="py-3 px-4 font-medium text-[#17343D]">
                          {call.callerName || 'Unknown Caller'}
                        </td>
                        <td className="py-3 px-4 text-[#17343D] whitespace-nowrap tabular-nums">
                          {call.callerPhone}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                              direction === 'Outgoing'
                                ? 'bg-[#DDF3F2] text-[#075B5B] border-[#BCE3E1]'
                                : 'bg-[#E5F5EE] text-[#116445] border-[#C2E6D6]'
                            }`}
                          >
                            {direction}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap tabular-nums">
                          <p className="text-xs font-medium text-[#17343D]">
                            {formatDateYmd(call.callDateTime)}
                          </p>
                          <p className="text-xs text-[#62777D]">
                            {formatTime12h(call.callDateTime)}
                          </p>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusBadge
                            status={call.appointmentGiven ? 'Booked' : 'Not Booked'}
                            variant="appointment"
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}

          {reportTab === 'whatsapp' && (
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-y border-[#DCEDEC] bg-[#F1FAF9] text-[11px] font-semibold uppercase tracking-wider text-[#62777D]">
                  <th className="py-3 px-4">Message ID</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Message</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCEDEC] text-sm">
                {filteredWhatsApp.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-xs text-[#62777D]">
                      No WhatsApp messages found for {getRangeLabel(dateRange).toLowerCase()}.
                    </td>
                  </tr>
                ) : (
                  filteredWhatsApp.map((msg) => (
                    <tr key={msg.id} className="hover:bg-[#F1FAF9]">
                      <td className="py-3 px-4 font-mono text-xs font-medium text-[#075B5B] whitespace-nowrap">
                        {msg.id}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-medium text-[#17343D]">{msg.patientName}</p>
                        <p className="text-xs text-[#62777D] tabular-nums">{msg.phone}</p>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#17343D] max-w-md truncate">
                        {msg.message}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap tabular-nums">
                        <p className="text-xs font-medium text-[#17343D]">{msg.date}</p>
                        <p className="text-xs text-[#62777D]">{msg.time}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <StatusBadge
                          status={msg.appointmentBooked ? 'Booked' : 'Not Booked'}
                          variant="appointment"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
