import { applyCors, sendJson, verifyActiveStaff } from './_firebaseAdmin.js';

const MAX_MEDIA_BYTES = 4 * 1024 * 1024;
const SAFE_INLINE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'audio/ogg',
  'audio/mpeg',
  'audio/mp4',
  'audio/aac',
  'audio/amr',
  'video/mp4',
]);

function normalizeSafeMime(rawMime = '') {
  const base = String(rawMime || '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  if (SAFE_INLINE_MIMES.has(base)) {
    return { contentType: base, forceDownload: false };
  }
  return { contentType: 'application/octet-stream', forceDownload: true };
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function readBoundedBuffer(fileResp) {
  const cl = Number(fileResp.headers.get('content-length') || 0);
  if (Number.isFinite(cl) && cl > MAX_MEDIA_BYTES) {
    const err = new Error('Attachment exceeds maximum allowed size (4 MB).');
    err.status = 413;
    throw err;
  }
  const arrayBuffer = await fileResp.arrayBuffer();
  if (arrayBuffer.byteLength > MAX_MEDIA_BYTES) {
    const err = new Error('Attachment exceeds maximum allowed size (4 MB).');
    err.status = 413;
    throw err;
  }
  return Buffer.from(arrayBuffer);
}

function sendSafeMediaResponse(res, buffer, rawMime) {
  const { contentType, forceDownload } = normalizeSafeMime(rawMime);
  res.statusCode = 200;
  res.setHeader('Content-Type', contentType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', 'sandbox');
  res.setHeader('Cache-Control', 'private, max-age=300');
  if (forceDownload) {
    res.setHeader('Content-Disposition', 'attachment; filename="attachment"');
  }
  res.end(buffer);
}

export default async function handler(req, res) {
  if (applyCors(req, res, 'GET, OPTIONS')) return;

  if (req.method !== 'GET') {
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

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const mediaId = String(url.searchParams.get('mediaId') || '').trim();
  if (!mediaId || !/^[a-zA-Z0-9_-]{4,128}$/.test(mediaId)) {
    return sendJson(res, 400, { ok: false, error: 'Valid mediaId is required.' });
  }

  // Twilio Sandbox / Production media proxy (uses Basic Auth on validated MediaUrl)
  if (mediaId.startsWith('twilio_')) {
    const docId = mediaId.slice('twilio_'.length).trim();
    if (!docId || !/^[a-zA-Z0-9_-]+$/.test(docId)) {
      return sendJson(res, 400, { ok: false, error: 'Invalid Twilio mediaId.' });
    }
    const accountSid = String(process.env.TWILIO_ACCOUNT_SID || '').trim();
    const authToken = String(process.env.TWILIO_AUTH_TOKEN || '').trim();
    if (!accountSid || !authToken) {
      return sendJson(res, 503, {
        ok: false,
        error: 'Twilio credentials are not configured on the server.',
      });
    }
    try {
      const snap = await caller.db.collection('whatsappMessages').doc(docId).get();
      const mediaUrl = snap.exists ? String(snap.data()?.mediaUrl || '').trim() : '';
      const allowedTwilioMediaRegex = new RegExp(
        `^https://api\\.twilio\\.com/2010-04-01/Accounts/${escapeRegex(accountSid)}/Messages/[A-Za-z0-9]+/Media/[A-Za-z0-9]+$`
      );
      if (!mediaUrl || !allowedTwilioMediaRegex.test(mediaUrl)) {
        return sendJson(res, 404, {
          ok: false,
          error: 'Twilio media attachment was not found.',
        });
      }
      const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
      const fileResp = await fetch(mediaUrl, {
        headers: { Authorization: `Basic ${authHeader}` },
      });
      if (!fileResp.ok) {
        return sendJson(res, 502, {
          ok: false,
          error: 'Failed to download media stream from Twilio.',
        });
      }
      const buffer = await readBoundedBuffer(fileResp);
      const rawMime =
        fileResp.headers.get('content-type') ||
        snap.data()?.mediaMimeType ||
        'application/octet-stream';
      sendSafeMediaResponse(res, buffer, rawMime);
      return;
    } catch (err) {
      return sendJson(res, err?.status || 500, {
        ok: false,
        error: err?.message || 'Error proxying Twilio WhatsApp media.',
      });
    }
  }

  if (!/^\d{5,64}$/.test(mediaId)) {
    return sendJson(res, 400, { ok: false, error: 'Invalid Meta mediaId format.' });
  }

  const token = process.env.META_ACCESS_TOKEN || '';
  const version = process.env.META_GRAPH_VERSION || 'v22.0';
  if (!token) {
    return sendJson(res, 503, {
      ok: false,
      error: 'META_ACCESS_TOKEN is not configured on the server.',
    });
  }

  try {
    // 1. Exchange mediaId for temporary signed download URL from Meta Graph API
    const metaResp = await fetch(
      `https://graph.facebook.com/${version}/${mediaId}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    const metaInfo = await metaResp.json().catch(() => ({}));
    if (!metaResp.ok || !metaInfo?.url) {
      return sendJson(res, 404, {
        ok: false,
        error:
          metaInfo?.error?.message ||
          'Media attachment could not be loaded (it may have expired on Meta servers).',
      });
    }

    // 2. Fetch binary payload using the server-side Bearer token
    const fileResp = await fetch(metaInfo.url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!fileResp.ok) {
      return sendJson(res, 502, {
        ok: false,
        error: 'Failed to download media stream from Meta.',
      });
    }

    const buffer = await readBoundedBuffer(fileResp);
    const rawMime =
      metaInfo.mime_type ||
      fileResp.headers.get('content-type') ||
      'application/octet-stream';

    sendSafeMediaResponse(res, buffer, rawMime);
  } catch (err) {
    return sendJson(res, err?.status || 500, {
      ok: false,
      error: err?.message || 'Error proxying WhatsApp media.',
    });
  }
}
