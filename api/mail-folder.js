// Vercel serverless proxy for public Mail.ru Cloud folders/files.
// It keeps the Mail.ru public link in the app and requests short-lived CDN
// links only when the gallery needs them.

const MAIL_API = 'https://cloud.mail.ru/api/v2';

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.end(JSON.stringify(body));
}

function parsePublicLink(value) {
  const parsed = new URL(value);
  if (parsed.hostname !== 'cloud.mail.ru') throw new Error('Only cloud.mail.ru public links are supported');
  const parts = parsed.pathname.split('/').filter(Boolean);
  if (parts[0] !== 'public' || parts.length < 3) throw new Error('Invalid Mail.ru public link');
  return parts.slice(1).join('/');
}

async function getDispatcherUrl() {
  const response = await fetch(`${MAIL_API}/dispatcher?api=2&email=mail%40mail.ru&_=86400`);
  if (!response.ok) throw new Error(`Mail.ru dispatcher returned ${response.status}`);
  const data = await response.json();
  const url = data?.body?.weblink_get?.[0]?.url;
  if (!url) throw new Error('Mail.ru did not return a download node');
  return url.replace(/\/$/, '');
}

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.end();
  }
  try {
    const input = req.query?.url;
    if (!input) return sendJson(res, 400, { error: 'Missing url' });
    const publicId = parsePublicLink(input);
    const mode = req.query?.mode || 'folder';

    if (mode === 'image') {
      const dispatcher = await getDispatcherUrl();
      res.statusCode = 302;
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.setHeader('Location', `${dispatcher}/${publicId}`);
      return res.end();
    }

    const response = await fetch(`${MAIL_API}/folder?weblink=${encodeURIComponent(publicId)}`);
    if (!response.ok) throw new Error(`Mail.ru folder returned ${response.status}`);
    const data = await response.json();
    const files = (data?.body?.list || []).filter(item => item.type === 'file');
    const origin = `${req.headers['x-forwarded-proto'] || 'https'}://${req.headers.host}`;
    return sendJson(res, 200, {
      name: data?.body?.name || '',
      count: files.length,
      items: files.map(item => ({
        name: item.name,
        publicUrl: `https://cloud.mail.ru/public/${item.weblink}`,
        src: `${origin}/api/mail-folder?mode=image&url=${encodeURIComponent(`https://cloud.mail.ru/public/${item.weblink}`)}`
      }))
    });
  } catch (error) {
    return sendJson(res, 400, { error: error.message || 'Mail.ru proxy error' });
  }
};
