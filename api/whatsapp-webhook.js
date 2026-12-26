import crypto from 'node:crypto';

function verifyMetaSignature(rawBodyBuffer, signatureHeader, appSecret) {
  if (!appSecret) return true;
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) return false;
  const expected =
    'sha256=' +
    crypto
      .createHmac('sha256', appSecret)
      .update(rawBodyBuffer)
      .digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(signatureHeader, 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

function sendJsonQuick(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function extractMessageText(msg) {
  if (!msg) return '';
  if (msg.type === 'text') return msg.text?.body || '';
  if (msg.type === 'button') return msg.button?.text || '[Button reply]';
  if (msg.type === 'interactive') {
    return (
      msg.interactive?.button_reply?.title ||
      msg.interactive?.list_reply?.title ||
      '[Interactive reply]'
    );
  }
  if (msg.type === 'image') return msg.image?.caption || '[Photo attached]';
  if (msg.type === 'document') {
    return (
      msg.document?.caption ||
      `[Document: ${msg.document?.filename || 'file'}]`
    );
  }
  if (msg.type === 'audio') return '[Voice note received]';
  if (msg.type === 'video') return msg.video?.caption || '[Video received]';
  if (msg.type === 'location') return '[Location shared]';
  return `[${msg.type || 'Message'} received]`;
}

function extractMediaMeta(msg) {
  if (!msg) return {};
  if (msg.type === 'image' && msg.image?.id) {
    return {
      mediaId: String(msg.image.id),
      mediaType: 'image',
      mediaMimeType: String(msg.image.mime_type || 'image/jpeg'),
      mediaFilename: '',
    };
  }
  if (msg.type === 'document' && msg.document?.id) {
    return {
      mediaId: String(msg.document.id),
      mediaType: 'document',
      mediaMimeType: String(msg.document.mime_type || 'application/pdf'),
      mediaFilename: String(msg.document.filename || 'document'),
    };
  }
  if (msg.type === 'audio' && msg.audio?.id) {
    return {
      mediaId: String(msg.audio.id),
      mediaType: 'audio',
      mediaMimeType: String(msg.audio.mime_type || 'audio/ogg'),
      mediaFilename: '',
    };
  }
  if (msg.type === 'video' && msg.video?.id) {
    return {
      mediaId: String(msg.video.id),
      mediaType: 'video',
      mediaMimeType: String(msg.video.mime_type || 'video/mp4'),
      mediaFilename: '',
    };
  }
  return {};
}

function formatDateAndTimeIST(unixSeconds) {
  const dateObj = unixSeconds
    ? new Date(Number(unixSeconds) * 1000)
    : new Date();
  const istString = dateObj.toLocaleString('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const timeString = dateObj.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return {
    date: istString.slice(0, 10),
    time: timeString,
    receivedAt: dateObj.toISOString(),
  };
}

function sendTwimlOk(res) {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/xml; charset=utf-8');
  res.end('<?xml version="1.0" encoding="UTF-8"?><Response></Response>');
}

function parseFormBody(req, rawBodyBuffer) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  const text =
    typeof req.body === 'string'
      ? req.body
      : rawBodyBuffer
        ? rawBodyBuffer.toString('utf8')
        : '';
  const params = new URLSearchParams(text);
  const out = {};
  for (const [k, v] of params.entries()) {
    out[k] = v;
  }
  return out;
}

function mapTwilioStatus(raw = '') {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'read') return 'read';
  if (s === 'delivered') return 'delivered';
  if (s === 'failed' || s === 'undelivered') return 'failed';
  if (s === 'sent' || s === 'queued' || s === 'sending') return 'sent';
  return '';
}

function extractTwilioMediaMeta(form, docId) {
  const numMedia = Number(form.NumMedia || 0);
  if (!Number.isFinite(numMedia) || numMedia <= 0 || !form.MediaUrl0) {
    return {};
  }
  const mime = String(form.MediaContentType0 || 'application/octet-stream');
  const isImage = mime.startsWith('image/');
  const isAudio = mime.startsWith('audio/');
  const isVideo = mime.startsWith('video/');
  return {
    mediaId: `twilio_${docId}`,
    mediaUrl: String(form.MediaUrl0),
    mediaType: isImage ? 'image' : isAudio ? 'audio' : isVideo ? 'video' : 'document',
    mediaMimeType: mime,
    mediaFilename: isImage ? '' : `attachment.${mime.split('/')[1] || 'file'}`,
  };
}

export default async function handler(req, res) {
  // 1. Meta Webhook Verification Handshake (zero external dependencies)
  if (req.method === 'GET') {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const mode = url.searchParams.get('hub.mode');
    const token = url.searchParams.get('hub.verify_token');
    const challenge = url.searchParams.get('hub.challenge');

    const expectedToken = String(process.env.META_VERIFY_TOKEN || '').trim();
    if (mode === 'subscribe' && expectedToken && token === expectedToken) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(challenge || '');
      return;
    }
    return sendJsonQuick(res, 403, {
      ok: false,
      error: 'Webhook verification failed.',
    });
  }

  if (req.method !== 'POST') {
    return sendJsonQuick(res, 405, { ok: false, error: 'Method not allowed.' });
  }

  // Lazy-load Firebase Admin helper only for POST webhook payloads
  const {
    findActivePatientByPhone,
    formatPhoneDisplay,
    getAdminDb,
    last10Digits,
    normalizePhoneDigits,
    readRawBody,
    sendJson,
  } = await import('./_firebaseAdmin.js');

  const contentType = String(req.headers?.['content-type'] || '').toLowerCase();
  const isTwilioRequest =
    contentType.includes('application/x-www-form-urlencoded') ||
    Boolean(req.headers?.['x-twilio-signature']);

  // 2. Twilio WhatsApp Webhook (Sandbox / Production)
  if (isTwilioRequest) {
    let rawBody = Buffer.alloc(0);
    if (!req.body || typeof req.body !== 'object') {
      try {
        rawBody = await readRawBody(req);
      } catch {
        return sendJson(res, 400, { ok: false, error: 'Failed to read Twilio body.' });
      }
    }

    const form = parseFormBody(req, rawBody);
    const expectedAccountSid = String(process.env.TWILIO_ACCOUNT_SID || '').trim();
    if (
      expectedAccountSid &&
      form.AccountSid &&
      String(form.AccountSid).trim() !== expectedAccountSid
    ) {
      return sendJson(res, 401, { ok: false, error: 'Invalid Twilio AccountSid.' });
    }

    const db = getAdminDb();
    try {
      const sid = String(form.MessageSid || form.SmsMessageSid || '').trim();
      const rawFrom = String(form.From || '').replace(/^whatsapp:/i, '').trim();
      const bodyText = String(form.Body || '').trim();
      const rawStatus = String(form.MessageStatus || form.SmsStatus || '')
        .trim()
        .toLowerCase();
      const statusOnly =
        Boolean(rawStatus) &&
        rawStatus !== 'received' &&
        !bodyText &&
        Number(form.NumMedia || 0) === 0;

      // Delivery status callback
      if (statusOnly && sid) {
        const nextState = mapTwilioStatus(form.MessageStatus || form.SmsStatus);
        const docId = sid.replace(/[^a-zA-Z0-9_-]/g, '_');
        if (nextState) {
          const docRef = db.collection('whatsappMessages').doc(docId);
          const snap = await docRef.get();
          if (snap.exists) {
            await docRef.set(
              {
                deliveryStatus: nextState,
                deliveryUpdatedAt: new Date().toISOString(),
              },
              { merge: true }
            );
          }
        }
        return sendTwimlOk(res);
      }

      const fromDigits = normalizePhoneDigits(rawFrom);
      if (sid && fromDigits) {
        const docId = sid.replace(/[^a-zA-Z0-9_-]/g, '_');
        const docRef = db.collection('whatsappMessages').doc(docId);
        const existingSnap = await docRef.get();

        if (!existingSnap.exists) {
          const profileName = String(form.ProfileName || '').trim();
          const matchedPatient = await findActivePatientByPhone(db, fromDigits);
          const { date, time, receivedAt } = formatDateAndTimeIST();
          const mediaMeta = extractTwilioMediaMeta(form, docId);
          const messageBody =
            bodyText ||
            (mediaMeta.mediaType === 'image'
              ? '[Photo attached]'
              : mediaMeta.mediaId
                ? `[Attachment: ${mediaMeta.mediaFilename || 'file'}]`
                : '[WhatsApp message received]');

          await docRef.set({
            id: docId,
            metaMessageId: sid,
            provider: 'twilio',
            patientId: matchedPatient ? matchedPatient._id : null,
            patientCode: matchedPatient ? matchedPatient.patientCode || '' : '',
            patientName:
              matchedPatient?.name || profileName || formatPhoneDisplay(fromDigits),
            phone: matchedPatient?.phone || formatPhoneDisplay(fromDigits),
            phoneLast10: last10Digits(fromDigits),
            message: messageBody,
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
        }
      }

      return sendTwimlOk(res);
    } catch (err) {
      return sendJson(res, 500, {
        ok: false,
        error: err?.message || 'Failed to process Twilio WhatsApp webhook.',
      });
    }
  }

  // 3. Meta WhatsApp Cloud API Webhook (JSON + HMAC-SHA256)
  let rawBody;
  try {
    rawBody = await readRawBody(req);
  } catch {
    return sendJson(res, 400, { ok: false, error: 'Failed to read request body.' });
  }

  const appSecret = String(process.env.META_APP_SECRET || '').trim();
  const sigHeader = req.headers?.['x-hub-signature-256'] || '';
  if (appSecret && !verifyMetaSignature(rawBody, sigHeader, appSecret)) {
    return sendJson(res, 401, { ok: false, error: 'Invalid Meta signature.' });
  }

  let payload;
  try {
    payload = JSON.parse(rawBody.toString('utf8') || '{}');
  } catch {
    return sendJson(res, 400, { ok: false, error: 'Invalid JSON payload.' });
  }

  const db = getAdminDb();
  let savedCount = 0;
  let statusUpdatedCount = 0;

  try {
    const entries = Array.isArray(payload.entry) ? payload.entry : [];
    for (const entry of entries) {
      const changes = Array.isArray(entry.changes) ? entry.changes : [];
      for (const change of changes) {
        const value = change?.value || {};
        const messages = Array.isArray(value.messages) ? value.messages : [];
        const contacts = Array.isArray(value.contacts) ? value.contacts : [];
        const statuses = Array.isArray(value.statuses) ? value.statuses : [];

        // A. Incoming patient messages
        for (const msg of messages) {
          const metaId = String(msg.id || '').trim();
          const fromDigits = normalizePhoneDigits(msg.from || '');
          if (!metaId || !fromDigits) continue;

          const docId = metaId.replace(/[^a-zA-Z0-9_-]/g, '_');
          const docRef = db.collection('whatsappMessages').doc(docId);
          const existingSnap = await docRef.get();
          if (existingSnap.exists) {
            continue;
          }

          const contact = contacts.find(
            (c) => normalizePhoneDigits(c.wa_id) === fromDigits
          );
          const profileName = String(contact?.profile?.name || '').trim();
          const matchedPatient = await findActivePatientByPhone(db, fromDigits);
          const { date, time, receivedAt } = formatDateAndTimeIST(msg.timestamp);
          const messageBody = extractMessageText(msg);
          const mediaMeta = extractMediaMeta(msg);

          await docRef.set({
            id: docId,
            metaMessageId: metaId,
            patientId: matchedPatient ? matchedPatient._id : null,
            patientCode: matchedPatient ? matchedPatient.patientCode || '' : '',
            patientName:
              matchedPatient?.name || profileName || formatPhoneDisplay(fromDigits),
            phone: matchedPatient?.phone || formatPhoneDisplay(fromDigits),
            phoneLast10: last10Digits(fromDigits),
            message: messageBody,
            ...mediaMeta,
            type: 'Incoming',
            date,
            time,
            receivedAt,
            status: 'Received',
            appointmentBooked: false,
            appointmentNumber: null,
            source: 'Meta Cloud API',
          });
          savedCount += 1;
        }

        // B. Delivery status receipts for outgoing messages (sent / delivered / read / failed)
        for (const st of statuses) {
          const metaId = String(st.id || '').trim();
          const nextState = String(st.status || '').trim().toLowerCase();
          if (!metaId || !nextState) continue;

          const docId = metaId.replace(/[^a-zA-Z0-9_-]/g, '_');
          const docRef = db.collection('whatsappMessages').doc(docId);
          const snap = await docRef.get();
          if (!snap.exists) continue;

          const errInfo =
            Array.isArray(st.errors) && st.errors.length > 0
              ? st.errors[0]?.title || st.errors[0]?.message || 'Delivery failed'
              : '';

          await docRef.set(
            {
              deliveryStatus: nextState,
              deliveryUpdatedAt: st.timestamp
                ? new Date(Number(st.timestamp) * 1000).toISOString()
                : new Date().toISOString(),
              ...(errInfo ? { deliveryError: errInfo } : {}),
            },
            { merge: true }
          );
          statusUpdatedCount += 1;
        }
      }
    }

    return sendJson(res, 200, {
      ok: true,
      saved: savedCount,
      statusesUpdated: statusUpdatedCount,
    });
  } catch (err) {
    return sendJson(res, 500, {
      ok: false,
      error: err?.message || 'Failed to process WhatsApp webhook.',
    });
  }
}
