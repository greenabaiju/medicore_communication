import { applyCors, sendJson, verifyActiveStaff } from './_firebaseAdmin.js';

export default async function handler(req, res) {
  if (applyCors(req, res, 'GET, OPTIONS')) return;

  if (req.method !== 'GET') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
  }

  try {
    await verifyActiveStaff(req);
  } catch (err) {
    return sendJson(res, err.status || 401, {
      ok: false,
      error: err.message || 'Unauthorized.',
    });
  }

  const token = process.env.META_ACCESS_TOKEN || '';
  const version = process.env.META_GRAPH_VERSION || 'v22.0';
  if (!token) {
    return sendJson(res, 503, {
      ok: false,
      error: 'META_ACCESS_TOKEN is not configured on the server.',
    });
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const mediaId = String(url.searchParams.get('mediaId') || '').trim();
  if (!mediaId || !/^[a-zA-Z0-9_-]+$/.test(mediaId)) {
    return sendJson(res, 400, { ok: false, error: 'Valid mediaId is required.' });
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

    const arrayBuffer = await fileResp.arrayBuffer();
    const contentType =
      metaInfo.mime_type ||
      fileResp.headers.get('content-type') ||
      'application/octet-stream';

    res.statusCode = 200;
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.end(Buffer.from(arrayBuffer));
  } catch (err) {
    return sendJson(res, 500, {
      ok: false,
      error: err?.message || 'Error proxying WhatsApp media.',
    });
  }
}
