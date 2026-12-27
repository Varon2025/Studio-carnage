import dns from 'dns/promises';
import net from 'net';

export interface ResolvedReferenceImage {
  imageDataUrl: string;
  resolvedImageUrl: string;
  suggestedTitle: string;
  mimeType: string;
}

const MAX_URL_LENGTH = 1000;
const MAX_REDIRECTS = 4;
const FETCH_TIMEOUT_MS = 9000;
const MAX_HTML_BYTES = 1_500_000; // 1.5 MB
const MAX_IMAGE_BYTES = 6_000_000; // 6 MB

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

class ReferenceImageFetchError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

function isPrivateOrDisallowedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a === 127) return true; // Loopback 127.0.0.0/8
  if (a === 169 && b === 254) return true; // Link-local / Cloud metadata 169.254.0.0/16
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 192 && b === 0 && parts[2] === 0) return true;
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

function isPrivateOrDisallowedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase();
  const ipVersion = net.isIP(ip);
  if (ipVersion === 4) {
    return isPrivateOrDisallowedIpv4(ip);
  }
  if (ipVersion === 6) {
    if (ip === '::' || ip === '::1') return true;
    if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // Unique local fc00::/7
    if (ip.startsWith('fe8') || ip.startsWith('fe9') || ip.startsWith('fea') || ip.startsWith('feb')) {
      return true; // Link-local fe80::/10
    }
    if (ip.startsWith('ff')) return true; // Multicast
    if (ip.startsWith('::ffff:')) {
      const mapped = ip.slice('::ffff:'.length);
      if (net.isIP(mapped) === 4) {
        return isPrivateOrDisallowedIpv4(mapped);
      }
    }
    return false;
  }
  return true;
}

async function assertPublicHttpUrl(rawUrl: string): Promise<URL> {
  if (typeof rawUrl !== 'string' || rawUrl.trim().length === 0 || rawUrl.length > MAX_URL_LENGTH) {
    throw new ReferenceImageFetchError('URL invalide ou trop longue.', 400);
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new ReferenceImageFetchError('Adresse URL invalide.', 400);
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new ReferenceImageFetchError('Seuls les liens http:// ou https:// sont autorisés.', 400);
  }

  if (parsed.username || parsed.password) {
    throw new ReferenceImageFetchError('Les URLs contenant des identifiants ne sont pas autorisées.', 400);
  }

  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    throw new ReferenceImageFetchError('Port réseau non autorisé.', 400);
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    throw new ReferenceImageFetchError('Hôte non autorisé.', 400);
  }

  if (net.isIP(host) !== 0) {
    if (isPrivateOrDisallowedIp(host)) {
      throw new ReferenceImageFetchError('Adresse IP privée ou locale non autorisée.', 400);
    }
    return parsed;
  }

  let addresses: { address: string }[];
  try {
    addresses = await dns.lookup(host, { all: true, verbatim: true });
  } catch {
    throw new ReferenceImageFetchError('Impossible de résoudre ce nom de domaine.', 422);
  }

  if (!addresses || addresses.length === 0) {
    throw new ReferenceImageFetchError('Nom de domaine introuvable.', 422);
  }

  for (const entry of addresses) {
    if (isPrivateOrDisallowedIp(entry.address)) {
      throw new ReferenceImageFetchError('Destination réseau privée refusée.', 400);
    }
  }

  return parsed;
}

async function readResponseWithByteLimit(res: Response, maxBytes: number): Promise<Buffer> {
  const contentLength = Number(res.headers.get('content-length') || '0');
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new ReferenceImageFetchError('Fichier distant trop volumineux.', 413);
  }

  const reader = res.body?.getReader();
  if (!reader) {
    const ab = await res.arrayBuffer();
    if (ab.byteLength > maxBytes) {
      throw new ReferenceImageFetchError('Fichier distant trop volumineux.', 413);
    }
    return Buffer.from(ab);
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new ReferenceImageFetchError('Fichier distant trop volumineux.', 413);
      }
      chunks.push(value);
    }
  }
  return Buffer.concat(chunks);
}

async function safePublicFetch(
  initialUrl: string,
  acceptHeader: string
): Promise<{ res: Response; finalUrl: string }> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const validated = await assertPublicHttpUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    let res: Response;
    try {
      res = await fetch(validated.href, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: acceptHeader,
          'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
        },
      });
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof Error && err.name === 'AbortError') {
        throw new ReferenceImageFetchError('Le site distant a mis trop de temps à répondre.', 504);
      }
      throw new ReferenceImageFetchError('Impossible de contacter ce lien distant.', 502);
    }
    clearTimeout(timer);

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) {
        throw new ReferenceImageFetchError('Redirection invalide sur ce lien.', 502);
      }
      currentUrl = new URL(location, validated.href).href;
      continue;
    }

    if (!res.ok) {
      throw new ReferenceImageFetchError(`Le site a renvoyé une erreur (${res.status}).`, 422);
    }

    return { res, finalUrl: validated.href };
  }

  throw new ReferenceImageFetchError('Trop de redirections sur ce lien.', 422);
}

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
      String.fromCharCode(parseInt(hex, 16) || 32)
    )
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCharCode(parseInt(dec, 10) || 32));
}

function extractMetaContent(html: string, key: string): string {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const patternA = new RegExp(
    `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
    'i'
  );
  const patternB = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`,
    'i'
  );
  const match = html.match(patternA) || html.match(patternB);
  return match?.[1] ? decodeHtmlEntities(match[1].trim()) : '';
}

function extractCandidateImageUrlsFromHtml(html: string, pageUrl: string): string[] {
  const candidates: string[] = [];
  const pushUnique = (raw: string) => {
    if (!raw) return;
    try {
      const resolved = new URL(decodeHtmlEntities(raw.trim()), pageUrl).href;
      if (!candidates.includes(resolved)) {
        candidates.push(resolved);
      }
    } catch {
      // ignore invalid URL
    }
  };

  // 1. Pinterest high-resolution pinimg URLs embedded in page HTML/JSON
  const pinimgRegex = /https:\/\/i\.pinimg\.com\/(?:originals|1200x|736x|564x)\/[a-zA-Z0-9/_-]+\.(?:jpg|jpeg|png|webp)/gi;
  const pinMatches = html.match(pinimgRegex) ?? [];
  // Prefer originals -> 1200x -> 736x -> 564x
  const sortedPins = [...pinMatches].sort((a, b) => {
    const rank = (u: string) =>
      u.includes('/originals/') ? 0 : u.includes('/1200x/') ? 1 : u.includes('/736x/') ? 2 : 3;
    return rank(a) - rank(b);
  });
  for (const m of sortedPins.slice(0, 6)) {
    pushUnique(m);
  }

  // 2. OpenGraph & Twitter Card images
  const ogImg =
    extractMetaContent(html, 'og:image:secure_url') ||
    extractMetaContent(html, 'og:image') ||
    extractMetaContent(html, 'twitter:image:src') ||
    extractMetaContent(html, 'twitter:image');

  if (ogImg) {
    // Upgrade Pinterest thumbnail paths (e.g., 236x or 564x) to 736x first, keeping exact ogImg as fallback
    if (ogImg.includes('i.pinimg.com/')) {
      pushUnique(ogImg.replace(/\/(?:236x|474x|564x)\//i, '/736x/'));
    }
    pushUnique(ogImg);
  }

  // 3. Classic link rel="image_src"
  const linkImgMatch = html.match(/<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']/i);
  if (linkImgMatch?.[1]) {
    pushUnique(linkImgMatch[1]);
  }

  return candidates;
}

function extractCleanTitleFromHtml(html: string): string {
  const ogTitle = extractMetaContent(html, 'og:title');
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const raw = ogTitle || (titleMatch?.[1] ? decodeHtmlEntities(titleMatch[1]) : '');
  return raw
    .replace(/\s*\|\s*Pinterest.*$/i, '')
    .replace(/\s*-\s*Pinterest.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 70);
}

async function fetchImageAsDataUrl(imageUrl: string): Promise<{ dataUrl: string; mimeType: string; finalUrl: string }> {
  const { res, finalUrl } = await safePublicFetch(
    imageUrl,
    'image/avif,image/webp,image/jpeg,image/png,image/gif,*/*;q=0.8'
  );
  const rawMime = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.has(rawMime)) {
    throw new ReferenceImageFetchError('Le fichier récupéré n’est pas une image standard (JPG/PNG/WebP).', 422);
  }
  const buffer = await readResponseWithByteLimit(res, MAX_IMAGE_BYTES);
  if (buffer.byteLength === 0) {
    throw new ReferenceImageFetchError('Image vide.', 422);
  }
  const normalizedMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  return {
    dataUrl: `data:${normalizedMime};base64,${buffer.toString('base64')}`,
    mimeType: normalizedMime,
    finalUrl,
  };
}

export async function resolveReferenceImageFromUrl(rawUrl: string): Promise<ResolvedReferenceImage> {
  const { res, finalUrl } = await safePublicFetch(
    rawUrl,
    'text/html,application/xhtml+xml,image/avif,image/webp,image/jpeg,image/png,*/*;q=0.8'
  );

  const rawMime = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();

  // Case 1: Direct image URL (i.pinimg.com, unsplash, direct .jpg/.png/etc.)
  if (ALLOWED_IMAGE_MIMES.has(rawMime)) {
    const buffer = await readResponseWithByteLimit(res, MAX_IMAGE_BYTES);
    const normalizedMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
    return {
      imageDataUrl: `data:${normalizedMime};base64,${buffer.toString('base64')}`,
      resolvedImageUrl: finalUrl,
      suggestedTitle: '',
      mimeType: normalizedMime,
    };
  }

  // Case 2: Webpage (Pinterest pin, pin.it shortlink, article, etc.) -> extract real photo URL
  if (!rawMime.includes('html') && !rawMime.includes('xml') && rawMime !== '') {
    throw new ReferenceImageFetchError(
      'Ce lien ne pointe ni vers une image ni vers une page contenant une image.',
      422
    );
  }

  const htmlBuf = await readResponseWithByteLimit(res, MAX_HTML_BYTES);
  const html = htmlBuf.toString('utf8');
  const suggestedTitle = extractCleanTitleFromHtml(html);
  const candidates = extractCandidateImageUrlsFromHtml(html, finalUrl);

  for (const candidate of candidates) {
    try {
      const img = await fetchImageAsDataUrl(candidate);
      return {
        imageDataUrl: img.dataUrl,
        resolvedImageUrl: img.finalUrl,
        suggestedTitle,
        mimeType: img.mimeType,
      };
    } catch {
      // Try next candidate
    }
  }

  throw new ReferenceImageFetchError(
    'Impossible d’extraire automatiquement la photo depuis ce lien. Essayez un clic droit « Copier l’image » puis Ctrl+V ici !',
    422
  );
}
