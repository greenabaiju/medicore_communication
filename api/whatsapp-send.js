import {
  applyCors,
  findActivePatientByPhone,
  formatE164Digits,
  formatPhoneDisplay,
  last10Digits,
  normalizePhoneDigits,
  readRequestJson,
  sendJson,
  verifyActiveStaff,
} from './_firebaseAdmin.js';

const WINDOW_MS_24H = 24 * 60 * 60 * 1000;

function formatNowIST() {
  const now = new Date();
  const date = now
    .toLocaleString('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
    .slice(0, 10);
  const time = now.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return { date, time, receivedAt: now.toISOString() };
}

function formatTime12hServer(slot = '') {
  if (!slot) return '';
  const match = String(slot).match(/^(\d{1,2}):(\d{2})/);
  if (!match) return slot;
  const h = Number(match[1]);
  const m = match[2];
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${String(h12).padStart(2, '0')}:${m} ${suffix}`;
}

async function isWithin24hWindow(db, phoneLast10) {
  if (!phoneLast10) return false;
  const snap = await db
    .collection('whatsappMessages')
    .where('phoneLast10', '==', phoneLast10)
    .get();

  let latestIncomingMs = 0;
  for (const d of snap.docs) {
    const data = d.data();
    if (data.type === 'Outgoing') continue;
    const ts = data.receivedAt ? Date.parse(data.receivedAt) : 0;
    if (Number.isFinite(ts) && ts > latestIncomingMs) {
      latestIncomingMs = ts;
    }
  }
  return latestIncomingMs > 0 && Date.now() - latestIncomingMs < WINDOW_MS_24H;
}

function getActiveProvider() {
  const explicit = String(process.env.WHATSAPP_PROVIDER || '').trim().toLowerCase();
  if (explicit === 'meta') return 'meta';
  if (explicit === 'twilio') return 'twilio';
  if (
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_WHATSAPP_FROM
  ) {
    return 'twilio';
  }
  return 'meta';
}

function formatTwilioAddress(raw = '') {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return '';
  if (/^whatsapp:/i.test(cleaned)) return cleaned;
  const digits = formatE164Digits(cleaned);
  return digits ? `whatsapp:+${digits}` : '';
}

async function fetchOrCreateTwilioTextContentSid(authHeader) {
  // 1. Check if we already created our session text template on this Twilio account
  const listResp = await fetch('https://content.twilio.com/v1/Content?PageSize=25', {
    method: 'GET',
    headers: { Authorization: `Basic ${authHeader}` },
  });
  const listData = listResp.ok ? await listResp.json().catch(() => ({})) : {};
  const existingContents = Array.isArray(listData?.contents) ? listData.contents : [];

  const reusable = existingContents.find(
    (c) => c?.friendly_name === 'crm_freeform_reply' && c?.sid
  );
  if (reusable?.sid) {
    return { sid: reusable.sid, existingContents };
  }

  // 2. Create a lightweight twilio/text template for 24h session replies
  const createResp = await fetch('https://content.twilio.com/v1/Content', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      friendly_name: 'crm_freeform_reply',
      language: 'en',
      variables: { 1: 'Hello from Dr. Babu Clinic' },
      types: {
        'twilio/text': {
          body: '{{1}}',
        },
      },
    }),
  });
  const created = await createResp.json().catch(() => ({}));
  if (createResp.ok && created?.sid) {
    return { sid: created.sid, existingContents };
  }

  return { sid: '', existingContents };
}

async function sendTwilioForm(endpoint, authHeader, paramsObj) {
  const form = new URLSearchParams(paramsObj);
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });
  const data = await resp.json().catch(() => ({}));
  return { ok: resp.ok, status: resp.status, data };
}

async function postToTwilioWhatsApp({ toDigits, bodyText }) {
  const accountSid = String(process.env.TWILIO_ACCOUNT_SID || '').trim();
  const authToken = String(process.env.TWILIO_AUTH_TOKEN || '').trim();
  const fromAddr = formatTwilioAddress(process.env.TWILIO_WHATSAPP_FROM || '');

  if (!accountSid || !authToken || !fromAddr) {
    const err = new Error(
      'Twilio WhatsApp is not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_WHATSAPP_FROM in Vercel Environment Variables.'
    );
    err.status = 503;
    err.code = 'TWILIO_NOT_CONFIGURED';
    throw err;
  }

  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json`;
  const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
  const toAddr = `whatsapp:+${toDigits}`;

  // 1. Try direct Body send first (standard for upgraded/sandbox accounts)
  const direct = await sendTwilioForm(endpoint, authHeader, {
    From: fromAddr,
    To: toAddr,
    Body: bodyText,
  });

  if (direct.ok) {
    return {
      metaMessageId: direct.data?.sid || `tw_${Date.now()}`,
      raw: direct.data,
    };
  }

  // 2. Twilio Free Trial accounts require ContentSid (HX...) instead of raw Body
  if (direct.data?.code === 63016) {
    const err = new Error(
      'The 24-hour WhatsApp reply window has expired for this patient.'
    );
    err.status = 400;
    err.code = 'WINDOW_CLOSED';
    throw err;
  }

  const msgLower = String(direct.data?.message || '').toLowerCase();
  const needsContentSid =
    msgLower.includes('contentsid') ||
    direct.data?.code === 21654 ||
    direct.data?.code === 92005;

  if (needsContentSid) {
    const cleanSingleLine = String(bodyText || '')
      .replace(/\s*\r?\n+\s*/g, ' | ')
      .trim()
      .slice(0, 900);

    const explicitSid = String(process.env.TWILIO_CONTENT_SID || '').trim();
    const { sid: autoSid } = explicitSid
      ? { sid: explicitSid }
      : await fetchOrCreateTwilioTextContentSid(authHeader);

    let lastFallbackErr = '';
    if (autoSid) {
      const varPayloads = [
        { ContentVariables: JSON.stringify({ 1: cleanSingleLine }) },
        {
          ContentVariables: JSON.stringify({
            1: cleanSingleLine.slice(0, 120),
            2: "Dr. Babu's Clinic",
          }),
        },
      ];
      for (const extra of varPayloads) {
        const contentAttempt = await sendTwilioForm(endpoint, authHeader, {
          From: fromAddr,
          To: toAddr,
          ContentSid: autoSid,
          ...extra,
        });
        if (contentAttempt.ok) {
          return {
            metaMessageId: contentAttempt.data?.sid || `tw_${Date.now()}`,
            raw: contentAttempt.data,
          };
        }
        lastFallbackErr = contentAttempt.data?.message || lastFallbackErr;
      }
    }

    if (lastFallbackErr) {
      const err = new Error(lastFallbackErr);
      err.status = 400;
      err.code = 'TWILIO_CONTENT_ERROR';
      throw err;
    }
  }

  const err = new Error(
    direct.data?.message || `Twilio WhatsApp API error (${direct.status}).`
  );
  err.status = direct.status >= 400 && direct.status < 500 ? direct.status : 502;
  err.code = direct.data?.code ? `TWILIO_${direct.data.code}` : 'TWILIO_API_ERROR';
  throw err;
}

async function postToMetaGraph(payload) {
  const token = process.env.META_ACCESS_TOKEN || '';
  const phoneNumberId = process.env.META_PHONE_NUMBER_ID || '';
  const version = process.env.META_GRAPH_VERSION || 'v22.0';

  if (!token || !phoneNumberId) {
    const err = new Error(
      'WhatsApp sending is not configured yet. Add META_ACCESS_TOKEN and META_PHONE_NUMBER_ID in Vercel Environment Variables.'
    );
    err.status = 503;
    err.code = 'META_NOT_CONFIGURED';
    throw err;
  }

  const endpoint = `https://graph.facebook.com/${version}/${phoneNumberId}/messages`;
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const metaErr = data?.error || {};
    const err = new Error(
      metaErr.error_user_msg ||
        metaErr.message ||
        `Meta WhatsApp API error (${resp.status}).`
    );
    err.status = resp.status >= 400 && resp.status < 500 ? resp.status : 502;
    err.code = metaErr.code ? `META_${metaErr.code}` : 'META_API_ERROR';
    throw err;
  }

  const metaMessageId = data?.messages?.[0]?.id || `out_${Date.now()}`;
  return { metaMessageId, raw: data };
}

async function saveOutgoingRecord(db, {
  metaMessageId,
  phone,
  phoneLast10,
  patientId,
  patientCode,
  patientName,
  message,
  sentBy,
  deliveryMode,
  appointmentNumber,
}) {
  const docId = String(metaMessageId).replace(/[^a-zA-Z0-9_-]/g, '_');
  const { date, time, receivedAt } = formatNowIST();
  const record = {
    id: docId,
    metaMessageId,
    patientId: patientId || null,
    patientCode: patientCode || '',
    patientName: patientName || formatPhoneDisplay(phone),
    phone: formatPhoneDisplay(phone),
    phoneLast10,
    message,
    type: 'Outgoing',
    date,
    time,
    receivedAt,
    status: 'Sent',
    deliveryStatus: 'sent',
    deliveryMode: deliveryMode || 'text',
    sentBy: sentBy || 'Clinic Staff',
    appointmentBooked: Boolean(appointmentNumber),
    appointmentNumber: appointmentNumber || null,
    source: 'CRM WhatsApp',
  };
  await db.collection('whatsappMessages').doc(docId).set(record);
  return record;
}

function formatDateToIST(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  const valid = Number.isFinite(d.getTime()) ? d : new Date();
  const date = valid
    .toLocaleString('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
    .slice(0, 10);
  const time = valid.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return { date, time, receivedAt: valid.toISOString() };
}

function mapTwilioStatus(raw = '') {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'read') return 'read';
  if (s === 'delivered') return 'delivered';
  if (s === 'failed' || s === 'undelivered') return 'failed';
  if (s === 'sent' || s === 'queued' || s === 'sending') return 'sent';
  return '';
}

const DELIVERY_RANK = { sent: 1, delivered: 2, read: 3, failed: 4 };

function shouldAdvanceDeliveryStatus(cur, next) {
  if (!next) return false;
  const c = DELIVERY_RANK[String(cur || '').toLowerCase()] || 0;
  const n = DELIVERY_RANK[String(next || '').toLowerCase()] || 0;
  if (c === DELIVERY_RANK.failed) return false;
  return n > c;
}

async function fetchTwilioMediaMeta(accountSid, sid, docId, authHeader) {
  try {
    const resp = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages/${encodeURIComponent(sid)}/Media.json`,
      { headers: { Authorization: `Basic ${authHeader}` } }
    );
    if (!resp.ok) return {};
    const data = await resp.json().catch(() => ({}));
    const first = Array.isArray(data?.media_list) ? data.media_list[0] : null;
    if (!first?.sid) return {};
    const mime = String(first.content_type || 'application/octet-stream');
    const isImage = mime.startsWith('image/');
    const isAudio = mime.startsWith('audio/');
    const isVideo = mime.startsWith('video/');
    return {
      mediaId: `twilio_${docId}`,
      mediaUrl: `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages/${sid}/Media/${first.sid}`,
      mediaType: isImage ? 'image' : isAudio ? 'audio' : isVideo ? 'video' : 'document',
      mediaMimeType: mime,
      mediaFilename: isImage ? '' : `attachment.${mime.split('/')[1] || 'file'}`,
    };
  } catch {
    return {};
  }
}

async function syncTwilioMessagesToFirestore(db) {
  const accountSid = String(process.env.TWILIO_ACCOUNT_SID || '').trim();
  const authToken = String(process.env.TWILIO_AUTH_TOKEN || '').trim();
  if (!accountSid || !authToken) {
    return { synced: 0, statusesUpdated: 0 };
  }

  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(accountSid)}/Messages.json?PageSize=25`;
  const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
  const resp = await fetch(endpoint, {
    method: 'GET',
    headers: { Authorization: `Basic ${authHeader}` },
  });
  if (!resp.ok) {
    const errData = await resp.json().catch(() => ({}));
    throw new Error(errData?.message || `Twilio sync error (${resp.status}).`);
  }
  const data = await resp.json().catch(() => ({}));
  const list = Array.isArray(data?.messages) ? data.messages : [];

  let synced = 0;
  let statusesUpdated = 0;

  for (const m of list) {
    const sid = String(m.sid || '').trim();
    if (!sid) continue;
    const fromStr = String(m.from || '');
    const toStr = String(m.to || '');
    const isWhatsApp =
      fromStr.toLowerCase().startsWith('whatsapp:') ||
      toStr.toLowerCase().startsWith('whatsapp:');
    if (!isWhatsApp) continue;

    const docId = sid.replace(/[^a-zA-Z0-9_-]/g, '_');
    const docRef = db.collection('whatsappMessages').doc(docId);

    // Inbound message from patient phone -> CRM
    if (m.direction === 'inbound') {
      const bodyText = String(m.body || '').trim();
      // Skip sandbox activation commands like "join twilio-trial"
      if (/^join\s+\S+/i.test(bodyText)) continue;

      const existing = await docRef.get();
      if (existing.exists) continue;

      const rawFrom = fromStr.replace(/^whatsapp:/i, '').trim();
      const fromDigits = normalizePhoneDigits(rawFrom);
      if (!fromDigits) continue;

      const matchedPatient = await findActivePatientByPhone(db, fromDigits);
      const { date, time, receivedAt } = formatDateToIST(
        m.date_sent || m.date_created
      );
      const mediaMeta =
        Number(m.num_media || 0) > 0
          ? await fetchTwilioMediaMeta(accountSid, sid, docId, authHeader)
          : {};

      await docRef.set({
        id: docId,
        metaMessageId: sid,
        provider: 'twilio',
        patientId: matchedPatient ? matchedPatient._id : null,
        patientCode: matchedPatient ? matchedPatient.patientCode || '' : '',
        patientName: matchedPatient?.name || formatPhoneDisplay(fromDigits),
        phone: matchedPatient?.phone || formatPhoneDisplay(fromDigits),
        phoneLast10: last10Digits(fromDigits),
        message:
          bodyText ||
          (mediaMeta.mediaType === 'image'
            ? '[Photo attached]'
            : mediaMeta.mediaId
              ? `[Attachment: ${mediaMeta.mediaFilename || 'file'}]`
              : '[WhatsApp message received]'),
        ...mediaMeta,
        type: 'Incoming',
        date,
        time,
        receivedAt,
        status: 'Received',
        appointmentBooked: false,
        appointmentNumber: null,
        source: 'Twilio WhatsApp',
      });
      synced += 1;
      continue;
    }

    // Outbound message status sync (sent / delivered / read / failed)
    const mapped = mapTwilioStatus(m.status);
    if (mapped) {
      const existing = await docRef.get();
      if (
        existing.exists &&
        shouldAdvanceDeliveryStatus(existing.data()?.deliveryStatus, mapped)
      ) {
        await docRef.set(
          {
            deliveryStatus: mapped,
            deliveryUpdatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
        statusesUpdated += 1;
      }
    }
  }

  return { synced, statusesUpdated };
}

export default async function handler(req, res) {
  if (applyCors(req, res, 'POST, OPTIONS')) return;

  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
  }

  let caller;
  try {
    caller = await verifyActiveStaff(req);
  } catch (err) {
    return sendJson(res, err.status || 401, {
      ok: false,
      error: err.message || 'Unauthorized.',
    });
  }

  let body;
  try {
    body = await readRequestJson(req);
  } catch {
    return sendJson(res, 400, { ok: false, error: 'Invalid JSON request body.' });
  }

  const { action } = body || {};
  const { db, staff } = caller;
  const isDoctorOrAdmin = staff.role === 'doctor' || staff.role === 'admin';

  try {
    // 0. Sync incoming WhatsApp messages & delivery ticks from Twilio (for Trial/Sandbox without webhook)
    if (action === 'sync-twilio') {
      if (getActiveProvider() !== 'twilio') {
        return sendJson(res, 200, {
          ok: true,
          skipped: true,
          provider: 'meta',
          synced: 0,
        });
      }
      const result = await syncTwilioMessagesToFirestore(db);
      return sendJson(res, 200, {
        ok: true,
        skipped: false,
        provider: 'twilio',
        ...result,
      });
    }

    // 1. Safe environment status check (Doctor/Admin only)
    if (action === 'status') {
      if (!isDoctorOrAdmin) {
        return sendJson(res, 403, {
          ok: false,
          error: 'Only Doctor / Admin can inspect WhatsApp API status.',
        });
      }
      const provider = getActiveProvider();
      return sendJson(res, 200, {
        ok: true,
        status: {
          provider,
          hasTwilioConfig: Boolean(
            process.env.TWILIO_ACCOUNT_SID &&
              process.env.TWILIO_AUTH_TOKEN &&
              process.env.TWILIO_WHATSAPP_FROM
          ),
          hasVerifyToken: Boolean(process.env.META_VERIFY_TOKEN),
          hasAppSecret: Boolean(process.env.META_APP_SECRET),
          hasAccessToken: Boolean(process.env.META_ACCESS_TOKEN),
          hasPhoneNumberId: Boolean(process.env.META_PHONE_NUMBER_ID),
          hasBookingTemplate: Boolean(process.env.META_TEMPLATE_BOOKING_CONFIRMED),
          hasRescheduleTemplate: Boolean(process.env.META_TEMPLATE_RESCHEDULED),
          graphVersion: process.env.META_GRAPH_VERSION || 'v22.0',
        },
      });
    }

    // 2. Test send from Settings (Doctor/Admin only)
    if (action === 'test') {
      if (!isDoctorOrAdmin) {
        return sendJson(res, 403, {
          ok: false,
          error: 'Only Doctor / Admin can send test WhatsApp messages.',
        });
      }
      const toDigits = formatE164Digits(body.phone || '');
      if (!toDigits || toDigits.length < 10) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Please enter a valid phone number (with country code or 10-digit mobile).',
        });
      }
      const provider = getActiveProvider();
      if (provider === 'twilio') {
        const textSummary =
          "Test message from Dr. Babu's Chest & Skin Clinic CRM: Your WhatsApp connection is live!";
        const twRes = await postToTwilioWhatsApp({
          toDigits,
          bodyText: textSummary,
        });
        return sendJson(res, 200, {
          ok: true,
          metaMessageId: twRes.metaMessageId,
          mode: 'twilio-sandbox',
          message: `Test WhatsApp message sent to +${toDigits} via Twilio.`,
        });
      }

      const p10 = last10Digits(toDigits);
      const open24h = await isWithin24hWindow(db, p10);
      let metaRes;
      let textSummary;

      if (open24h) {
        textSummary =
          "Test message from Dr. Babu's Chest & Skin Clinic CRM: Your Meta WhatsApp Cloud API connection is live!";
        metaRes = await postToMetaGraph({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: toDigits,
          type: 'text',
          text: { preview_url: false, body: textSummary },
        });
      } else {
        textSummary = '[Meta Template: hello_world] Test connection message';
        metaRes = await postToMetaGraph({
          messaging_product: 'whatsapp',
          to: toDigits,
          type: 'template',
          template: {
            name: 'hello_world',
            language: { code: 'en_US' },
          },
        });
      }

      return sendJson(res, 200, {
        ok: true,
        metaMessageId: metaRes.metaMessageId,
        mode: open24h ? 'free-text' : 'hello_world-template',
        message: `Test WhatsApp message sent to +${toDigits} (${open24h ? '24h free text' : 'hello_world template'}).`,
      });
    }

    // 3. Free-form reply inside 24h window (Doctor/Admin + Receptionists)
    if (action === 'reply') {
      const toDigits = formatE164Digits(body.phone || '');
      const text = String(body.message || '').trim();
      if (!toDigits || toDigits.length < 10) {
        return sendJson(res, 400, { ok: false, error: 'Valid recipient phone is required.' });
      }
      if (!text) {
        return sendJson(res, 400, { ok: false, error: 'Reply message cannot be empty.' });
      }

      const p10 = last10Digits(toDigits);
      const open24h = await isWithin24hWindow(db, p10);
      if (!open24h) {
        return sendJson(res, 400, {
          ok: false,
          code: 'WINDOW_CLOSED',
          error:
            'The 24-hour free reply window has expired for this patient. WhatsApp only allows free-form replies within 24 hours of the patient’s last message (or use an approved Utility Template from Appointments).',
        });
      }

      const provider = getActiveProvider();
      const sendRes =
        provider === 'twilio'
          ? await postToTwilioWhatsApp({ toDigits, bodyText: text })
          : await postToMetaGraph({
              messaging_product: 'whatsapp',
              recipient_type: 'individual',
              to: toDigits,
              type: 'text',
              text: { preview_url: false, body: text },
            });

      const record = await saveOutgoingRecord(db, {
        metaMessageId: sendRes.metaMessageId,
        phone: body.phone || `+${toDigits}`,
        phoneLast10: p10,
        patientId: body.patientId || null,
        patientCode: body.patientCode || '',
        patientName: body.patientName || '',
        message: text,
        sentBy: staff.name || staff.employeeId,
        deliveryMode: provider === 'twilio' ? 'twilio-24h' : 'free-24h',
        appointmentNumber: body.appointmentNumber || null,
      });

      return sendJson(res, 200, { ok: true, record });
    }

    // 4. Smart Dual Mode: Appointment Confirmation or Reschedule Confirmation
    if (
      action === 'confirm-appointment' ||
      action === 'reschedule-appointment'
    ) {
      const toDigits = formatE164Digits(body.phone || '');
      if (!toDigits || toDigits.length < 10) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Patient does not have a valid mobile number for WhatsApp.',
        });
      }

      const patientName = String(body.patientName || 'Patient').trim();
      const appointmentNumber = String(body.appointmentNumber || '').trim();
      const doctorName = String(body.doctorName || 'Dr. Babu').trim();
      const appointmentDate = String(body.appointmentDate || '').trim();
      const timeLabel = formatTime12hServer(body.timeSlot || '');
      const isReschedule = action === 'reschedule-appointment';

      const settingsSnap = await db.collection('settings').doc('clinic').get();
      const clinicName =
        settingsSnap.exists && settingsSnap.data()?.hospitalName
          ? settingsSnap.data().hospitalName
          : "Dr. Babu's Chest & Skin Clinic";

      const p10 = last10Digits(toDigits);
      const open24h = await isWithin24hWindow(db, p10);

      const formattedBody = isReschedule
        ? `Hello ${patientName}, your appointment (${appointmentNumber}) at ${clinicName} has been rescheduled.\n\nDoctor: ${doctorName}\nNew Date & Time: ${appointmentDate} at ${timeLabel}\n\nPlease reply if you need any further changes.`
        : `Hello ${patientName}, your appointment at ${clinicName} is confirmed.\n\nAppointment ID: ${appointmentNumber}\nDoctor: ${doctorName}\nDate & Time: ${appointmentDate} at ${timeLabel}\n\nPlease arrive 10 minutes early.`;

      let metaRes;
      let deliveryMode;
      const provider = getActiveProvider();

      if (provider === 'twilio') {
        deliveryMode = 'twilio-24h';
        metaRes = await postToTwilioWhatsApp({
          toDigits,
          bodyText: formattedBody,
        });
      } else if (open24h) {
        deliveryMode = 'free-24h';
        metaRes = await postToMetaGraph({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: toDigits,
          type: 'text',
          text: { preview_url: false, body: formattedBody },
        });
      } else {
        const templateName = isReschedule
          ? process.env.META_TEMPLATE_RESCHEDULED || ''
          : process.env.META_TEMPLATE_BOOKING_CONFIRMED || '';

        if (!templateName) {
          return sendJson(res, 400, {
            ok: false,
            code: 'WINDOW_CLOSED_NO_TEMPLATE',
            error:
              'Patient has not messaged on WhatsApp in the last 24 hours, and Meta Utility Templates are not configured yet. Once approved in Meta WhatsApp Manager, set META_TEMPLATE_BOOKING_CONFIRMED / META_TEMPLATE_RESCHEDULED in Vercel.',
          });
        }

        deliveryMode = 'utility-template';
        metaRes = await postToMetaGraph({
          messaging_product: 'whatsapp',
          to: toDigits,
          type: 'template',
          template: {
            name: templateName,
            language: { code: 'en' },
            components: [
              {
                type: 'body',
                parameters: [
                  { type: 'text', text: patientName },
                  { type: 'text', text: appointmentNumber || 'Confirmed' },
                  { type: 'text', text: doctorName },
                  { type: 'text', text: appointmentDate },
                  { type: 'text', text: timeLabel },
                ],
              },
            ],
          },
        });
      }

      const record = await saveOutgoingRecord(db, {
        metaMessageId: metaRes.metaMessageId,
        phone: body.phone || `+${toDigits}`,
        phoneLast10: p10,
        patientId: body.patientId || null,
        patientCode: body.patientCode || '',
        patientName,
        message: formattedBody,
        sentBy: staff.name || staff.employeeId,
        deliveryMode,
        appointmentNumber,
      });

      const cleanAptId = String(body.appointmentId || '').trim();
      if (cleanAptId && /^[a-zA-Z0-9_-]+$/.test(cleanAptId)) {
        const aptRef = db.collection('appointments').doc(cleanAptId);
        const aptSnap = await aptRef.get();
        if (aptSnap.exists) {
          await aptRef.update({
            lastWhatsappSentAt: new Date().toISOString(),
            lastWhatsappMode: deliveryMode,
            lastWhatsappMessageId: record.id,
          });
        }
      }

      return sendJson(res, 200, {
        ok: true,
        deliveryMode,
        record,
        message:
          deliveryMode === 'twilio-24h'
            ? `WhatsApp ${isReschedule ? 'reschedule' : 'booking'} confirmation sent to ${patientName} (Twilio WhatsApp).`
            : deliveryMode === 'free-24h'
              ? `WhatsApp ${isReschedule ? 'reschedule' : 'booking'} confirmation sent to ${patientName} (Free 24h window).`
              : `WhatsApp ${isReschedule ? 'reschedule' : 'booking'} confirmation sent to ${patientName} (Meta Utility Template).`,
      });
    }

    return sendJson(res, 400, {
      ok: false,
      error: `Unknown WhatsApp action "${action}".`,
    });
  } catch (err) {
    return sendJson(res, err?.status || 500, {
      ok: false,
      code: err?.code || 'WHATSAPP_SEND_ERROR',
      error: err?.message || 'Failed to send WhatsApp message.',
    });
  }
}
