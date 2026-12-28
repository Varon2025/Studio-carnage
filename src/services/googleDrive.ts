import { DrawingOriginKey, GameModeType, ReferenceImageItem } from '../types';

export const GAME_ORIGIN_LABELS: Record<DrawingOriginKey, string> = {
  classic: 'Concours Classique',
  rotating_sheet: 'Feuille Tournante',
  word_clash: 'Mots Express & Mashup',
  comic_3_panels: 'BD en 3 Cases',
  free_drawing: 'Dessin libre',
};

export interface DriveDrawingFile {
  id: string;
  name: string;
  mimeType: string;
  createdTime?: string;
  webViewLink?: string;
  thumbnailLink?: string;
  description?: string;
  childFolderName?: string;
  appProperties?: {
    artistName?: string;
    title?: string;
    entryType?: string;
    gameMode?: string;
    gameModeLabel?: string;
    roundId?: string;
    missionId?: string;
    linkedRefIds?: string;
    dateIso?: string;
    note?: string;
  };
}

export interface DriveChildFolder {
  id: string;
  name: string;
  webViewLink: string;
}

export class DriveAuthError extends Error {
  constructor(message = 'Session Google Drive expirée. Veuillez vous reconnecter.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

const DRIVE_FOLDER_NAME = 'dessins';

function sanitizeReadableName(raw: string, fallback = 'dessin', maxLength = 60): string {
  const cleaned = raw
    .replace(/\.[^/.]+$/, '') // strip extension if any
    .replace(/[\\/:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
    .trim();
  return cleaned || fallback;
}

function sanitizeFolderName(raw: string): string {
  const cleaned = raw
    .replace(/[\\/:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 48)
    .trim();
  return cleaned || 'Famille';
}

function escapeDriveQueryValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

/**
 * Formats every saved drawing file as: "AAAA-MM-JJ - nom-du-fichier.jpg"
 */
export function buildDatedDrawingFilename(
  rawName: string,
  dateIso?: string,
  extension = 'jpg'
): string {
  const dateObj = dateIso ? new Date(dateIso) : new Date();
  const safeDate = Number.isNaN(dateObj.getTime()) ? new Date() : dateObj;
  const yyyy = safeDate.getFullYear();
  const mm = String(safeDate.getMonth() + 1).padStart(2, '0');
  const dd = String(safeDate.getDate()).padStart(2, '0');
  const dateStamp = `${yyyy}-${mm}-${dd}`;
  const cleanName = sanitizeReadableName(rawName, 'dessin');
  return `${dateStamp} - ${cleanName}.${extension}`;
}

export function resolveDrawingOriginKey(
  entryType?: string,
  gameMode?: string
): DrawingOriginKey {
  if (entryType === 'free_drawing' || gameMode === 'free_drawing') {
    return 'free_drawing';
  }
  if (
    gameMode === 'classic' ||
    gameMode === 'rotating_sheet' ||
    gameMode === 'word_clash' ||
    gameMode === 'comic_3_panels'
  ) {
    return gameMode;
  }
  return 'classic';
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [meta, base64] = dataUrl.split(',');
  const mimeMatch = meta.match(/data:([^;]+);base64/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

async function handleDriveResponse(res: Response): Promise<unknown> {
  if (res.status === 401) {
    throw new DriveAuthError();
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(errText || `Erreur Google Drive (${res.status})`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export async function findOrCreateDessinsFolder(
  accessToken: string
): Promise<{ id: string; webViewLink: string }> {
  const query = encodeURIComponent(
    `name='${escapeDriveQueryValue(DRIVE_FOLDER_NAME)}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
  );
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,webViewLink)&spaces=drive`;

  const searchRes = await fetch(searchUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const searchData = (await handleDriveResponse(searchRes)) as {
    files?: { id: string; name: string; webViewLink?: string }[];
  };

  if (searchData.files && searchData.files.length > 0) {
    const existing = searchData.files[0];
    return {
      id: existing.id,
      webViewLink:
        existing.webViewLink || `https://drive.google.com/drive/folders/${existing.id}`,
    };
  }

  const createRes = await fetch(
    'https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: DRIVE_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    }
  );
  const created = (await handleDriveResponse(createRes)) as {
    id: string;
    webViewLink?: string;
  };
  return {
    id: created.id,
    webViewLink: created.webViewLink || `https://drive.google.com/drive/folders/${created.id}`,
  };
}

/**
 * Finds or creates a dedicated child folder inside "dessins/<PrénomEnfant>"
 */
export async function findOrCreateChildFolder(
  accessToken: string,
  rootFolderId: string,
  artistName: string
): Promise<DriveChildFolder> {
  const folderName = sanitizeFolderName(artistName);
  const query = encodeURIComponent(
    `'${rootFolderId}' in parents and name='${escapeDriveQueryValue(folderName)}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
  );
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,webViewLink)&spaces=drive`;

  const searchRes = await fetch(searchUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const searchData = (await handleDriveResponse(searchRes)) as {
    files?: { id: string; name: string; webViewLink?: string }[];
  };

  if (searchData.files && searchData.files.length > 0) {
    const existing = searchData.files[0];
    return {
      id: existing.id,
      name: existing.name,
      webViewLink:
        existing.webViewLink || `https://drive.google.com/drive/folders/${existing.id}`,
    };
  }

  const createRes = await fetch(
    'https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: folderName,
        mimeType: 'application/vnd.google-apps.folder',
        parents: [rootFolderId],
      }),
    }
  );
  const created = (await handleDriveResponse(createRes)) as {
    id: string;
    name: string;
    webViewLink?: string;
  };
  return {
    id: created.id,
    name: created.name || folderName,
    webViewLink: created.webViewLink || `https://drive.google.com/drive/folders/${created.id}`,
  };
}

export async function uploadDrawingToDrive(
  accessToken: string,
  params: {
    dataUrl: string;
    title: string;
    originalFileName?: string;
    artistName: string;
    entryType: 'contest' | 'free_drawing';
    gameType?: GameModeType;
    roundId?: string;
    missionId?: string;
    dateIso?: string;
    note?: string;
    folderId?: string;
  }
): Promise<DriveDrawingFile> {
  const rootFolderId = params.folderId ?? (await findOrCreateDessinsFolder(accessToken)).id;
  const childFolder = await findOrCreateChildFolder(accessToken, rootFolderId, params.artistName);

  const originKey: DrawingOriginKey =
    params.entryType === 'free_drawing' ? 'free_drawing' : params.gameType ?? 'classic';
  const originLabel = GAME_ORIGIN_LABELS[originKey];
  const dateIso = params.dateIso ?? new Date().toISOString();

  // Prefer explicit title, else original filename, else "dessin"
  const rawBaseName =
    params.title && params.title.trim() && params.title.trim().toLowerCase() !== 'dessin libre'
      ? params.title.trim()
      : params.originalFileName?.trim() || params.title || 'dessin';

  const fileName = buildDatedDrawingFilename(rawBaseName, dateIso, 'jpg');

  const descriptionParts = [
    `${childFolder.name} — ${params.title || rawBaseName}`,
    `Origine : ${originLabel}`,
    params.note ? `Note : ${params.note}` : '',
  ].filter(Boolean);

  const appProperties: Record<string, string> = {
    artistName: childFolder.name.slice(0, 80),
    title: (params.title || rawBaseName).slice(0, 90),
    entryType: params.entryType,
    gameMode: originKey,
    gameModeLabel: originLabel,
    roundId: (params.roundId || '').slice(0, 60),
    dateIso: dateIso.slice(0, 30),
    note: (params.note || '').slice(0, 90),
  };
  if (params.missionId) {
    appProperties.missionId = params.missionId.slice(0, 64);
  }

  const metadata = {
    name: fileName,
    parents: [childFolder.id],
    description: descriptionParts.join(' · '),
    appProperties,
  };

  const imageBlob = dataUrlToBlob(params.dataUrl);
  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', imageBlob, fileName);

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,createdTime,webViewLink,thumbnailLink,description,appProperties',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    }
  );

  const uploaded = (await handleDriveResponse(uploadRes)) as DriveDrawingFile;
  return {
    ...uploaded,
    childFolderName: childFolder.name,
  };
}

export async function listDriveDrawings(
  accessToken: string
): Promise<{
  folderId: string;
  folderUrl: string;
  childFolders: DriveChildFolder[];
  files: DriveDrawingFile[];
}> {
  const rootFolder = await findOrCreateDessinsFolder(accessToken);

  // 1. Find all child subfolders inside "dessins"
  const foldersQuery = encodeURIComponent(
    `'${rootFolder.id}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`
  );
  const foldersUrl = `https://www.googleapis.com/drive/v3/files?q=${foldersQuery}&orderBy=name&pageSize=50&fields=files(id,name,webViewLink)`;
  const foldersRes = await fetch(foldersUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const foldersData = (await handleDriveResponse(foldersRes)) as {
    files?: { id: string; name: string; webViewLink?: string }[];
  };

  const childFolders: DriveChildFolder[] = (foldersData.files ?? []).map((f) => ({
    id: f.id,
    name: f.name,
    webViewLink: f.webViewLink || `https://drive.google.com/drive/folders/${f.id}`,
  }));

  // Helper to list image files inside a specific folder
  const listImagesInFolder = async (
    folderId: string,
    childFolderName?: string
  ): Promise<DriveDrawingFile[]> => {
    const query = encodeURIComponent(
      `'${folderId}' in parents and mimeType contains 'image/' and trashed=false`
    );
    const url = `https://www.googleapis.com/drive/v3/files?q=${query}&orderBy=createdTime%20desc&pageSize=60&fields=files(id,name,mimeType,createdTime,webViewLink,thumbnailLink,description,appProperties)`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = (await handleDriveResponse(res)) as { files?: DriveDrawingFile[] };
    return (data.files ?? []).map((file) => ({
      ...file,
      childFolderName: childFolderName || file.appProperties?.artistName || undefined,
    }));
  };

  // Exclude root-level "réf" / "ref" folders from finished drawings so they are loaded as references instead
  const artistFolders = childFolders.filter((f) => !isReferenceFolderName(f.name));

  // 2. Fetch root "dessins/" images (backward compatibility) + all artist subfolder images in parallel
  const allBatches = await Promise.all([
    listImagesInFolder(rootFolder.id, undefined),
    ...artistFolders.map((folder) => listImagesInFolder(folder.id, folder.name)),
  ]);

  const merged = allBatches.flat().sort((a, b) => {
    const ta = a.createdTime ? new Date(a.createdTime).getTime() : 0;
    const tb = b.createdTime ? new Date(b.createdTime).getTime() : 0;
    return tb - ta;
  });

  return {
    folderId: rootFolder.id,
    folderUrl: rootFolder.webViewLink,
    childFolders,
    files: merged,
  };
}

export async function fetchDriveImageBlobUrl(
  accessToken: string,
  fileId: string
): Promise<string> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (res.status === 401) {
    throw new DriveAuthError();
  }
  if (!res.ok) {
    throw new Error('Impossible de charger l’aperçu depuis Google Drive.');
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export async function deleteDriveDrawing(accessToken: string, fileId: string): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  await handleDriveResponse(res);
}

/**
 * Updates appProperties on an existing Google Drive drawing (artist assignment, missionId, linkedRefIds)
 * so manual associations made in Mon Book also persist on Google Drive.
 */
export async function updateDriveDrawingMetadata(
  accessToken: string,
  fileId: string,
  patch: {
    artistName?: string;
    missionId?: string;
    linkedRefIds?: string[];
  }
): Promise<void> {
  const appProperties: Record<string, string> = {};
  if (patch.artistName !== undefined) {
    appProperties.artistName = patch.artistName.trim().slice(0, 80);
  }
  if (patch.missionId !== undefined) {
    appProperties.missionId = patch.missionId.trim().slice(0, 64);
  }
  if (patch.linkedRefIds !== undefined) {
    // Drive appProperties value limit is ~124 bytes per key+value; store compact comma-separated list (up to 2 IDs reliably in Drive, full list lives in Firestore bookLinks)
    const compact = patch.linkedRefIds
      .map((id) => id.trim())
      .filter(Boolean)
      .join(',')
      .slice(0, 100);
    appProperties.linkedRefIds = compact;
  }
  if (Object.keys(appProperties).length === 0) return;

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,appProperties`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ appProperties }),
    }
  );
  await handleDriveResponse(res);
}

function escapeHtmlText(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeSafeHttpUrl(raw: string): string {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    return '';
  } catch {
    return '';
  }
}

async function uploadBlobToDriveFolder(
  accessToken: string,
  params: {
    folderId: string;
    fileName: string;
    blob: Blob;
    description?: string;
    appProperties?: Record<string, string>;
  }
): Promise<DriveDrawingFile> {
  const metadata = {
    name: params.fileName,
    parents: [params.folderId],
    description: params.description || '',
    appProperties: params.appProperties || {},
  };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', params.blob, params.fileName);

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,createdTime,webViewLink,thumbnailLink,description,appProperties',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    }
  );
  return (await handleDriveResponse(uploadRes)) as DriveDrawingFile;
}

/**
 * Archives a mission's reference images & Pinterest/web links inside
 * Google Drive folder: "dessins/<PrénomEnfant>/réf/"
 */
export async function uploadMissionReferencesToDrive(
  accessToken: string,
  params: {
    artistName: string;
    missionTitle: string;
    missionId?: string;
    dateIso?: string;
    expectedSummary?: string;
    references: ReferenceImageItem[];
    folderId?: string;
  }
): Promise<{
  refFolderId: string;
  refFolderUrl: string;
  artistFolderName: string;
  uploadedFilesCount: number;
}> {
  const refs = (params.references ?? []).filter((r) => Boolean(r.dataUrl || r.url));
  const rootFolderId = params.folderId ?? (await findOrCreateDessinsFolder(accessToken)).id;
  const childFolder = await findOrCreateChildFolder(accessToken, rootFolderId, params.artistName);
  const refFolder = await findOrCreateChildFolder(accessToken, childFolder.id, 'réf');

  if (refs.length === 0) {
    return {
      refFolderId: refFolder.id,
      refFolderUrl: refFolder.webViewLink,
      artistFolderName: childFolder.name,
      uploadedFilesCount: 0,
    };
  }

  const dateIso = params.dateIso ?? new Date().toISOString();
  const safeMissionTitle = sanitizeReadableName(params.missionTitle || 'mission', 'mission', 44);
  let uploadedFilesCount = 0;

  // 1. Upload each embedded image (or CORS-accessible direct image URL) into dessins/<Prénom>/réf/
  for (let i = 0; i < refs.length; i++) {
    const ref = refs[i];
    const safeLabel = sanitizeReadableName(ref.label || `ref-${i + 1}`, `ref-${i + 1}`, 28);
    let imageBlob: Blob | null = null;

    if (ref.dataUrl && ref.dataUrl.startsWith('data:image/')) {
      try {
        imageBlob = dataUrlToBlob(ref.dataUrl);
      } catch {
        imageBlob = null;
      }
    } else if (ref.url && ref.kind === 'url') {
      const safeUrl = sanitizeSafeHttpUrl(ref.url);
      if (safeUrl) {
        try {
          const resp = await fetch(safeUrl, { mode: 'cors' });
          if (resp.ok) {
            const contentType = resp.headers.get('content-type') || '';
            if (contentType.startsWith('image/')) {
              const candidate = await resp.blob();
              if (candidate.size > 0 && candidate.size <= 8 * 1024 * 1024) {
                imageBlob = candidate;
              }
            }
          }
        } catch {
          // CORS-blocked external links (e.g. Pinterest) are still cleanly saved in the HTML sheet below
        }
      }
    }

    if (imageBlob) {
      const ext = imageBlob.type.includes('png') ? 'png' : 'jpg';
      const fileName = buildDatedDrawingFilename(
        `${safeMissionTitle} - ref ${i + 1} ${safeLabel}`,
        dateIso,
        ext
      );
      await uploadBlobToDriveFolder(accessToken, {
        folderId: refFolder.id,
        fileName,
        blob: imageBlob,
        description: `Référence #${i + 1} (${ref.label}) pour le dessin « ${params.missionTitle} » (${childFolder.name})`,
        appProperties: {
          artistName: childFolder.name.slice(0, 80),
          title: params.missionTitle.slice(0, 90),
          entryType: 'mission_reference',
          ...(params.missionId ? { missionId: params.missionId.slice(0, 64) } : {}),
          dateIso: dateIso.slice(0, 30),
        },
      });
      uploadedFilesCount += 1;
    }
  }

  // 2. Always upload a clean clickable HTML index sheet with all Pinterest/web links & embedded previews
  const itemsHtml = refs
    .map((ref, idx) => {
      const safeUrl = ref.url ? sanitizeSafeHttpUrl(ref.url) : '';
      const safeLabel = escapeHtmlText(ref.label || `Référence ${idx + 1}`);
      const kindBadge =
        ref.kind === 'pinterest' ? 'Pinterest' : ref.kind === 'image' ? 'Image' : 'Lien web';
      const imgBlock =
        ref.dataUrl && ref.dataUrl.startsWith('data:image/')
          ? `<img src="${ref.dataUrl}" alt="${safeLabel}" style="max-width:100%;max-height:320px;border-radius:10px;display:block;margin-top:8px;" />`
          : '';
      const linkBlock = safeUrl
        ? `<p style="margin:6px 0 0;"><a href="${escapeHtmlText(safeUrl)}" target="_blank" rel="noopener noreferrer" style="color:#1d4ed8;word-break:break-all;">${escapeHtmlText(safeUrl)}</a></p>`
        : '';
      return `<article style="background:#fff;border:1px solid #e4e4e7;border-radius:14px;padding:14px;margin-bottom:14px;">
        <div style="font-size:12px;color:#52525b;font-weight:700;">#${idx + 1} · ${kindBadge}</div>
        <h2 style="margin:4px 0 0;font-size:17px;color:#09090b;">${safeLabel}</h2>
        ${linkBlock}
        ${imgBlock}
      </article>`;
    })
    .join('\n');

  const summaryBlock = params.expectedSummary
    ? `<p style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:12px;font-size:14px;color:#1e3a8a;">${escapeHtmlText(params.expectedSummary)}</p>`
    : '';

  const htmlDoc = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>Références — ${escapeHtmlText(params.missionTitle)}</title>
</head>
<body style="font-family:system-ui,-apple-system,sans-serif;background:#fafafa;color:#18181b;max-width:820px;margin:0 auto;padding:24px;">
  <h1 style="margin:0 0 6px;font-size:24px;">Références · ${escapeHtmlText(params.missionTitle)}</h1>
  <p style="margin:0 0 16px;font-size:13px;color:#52525b;">Artiste : ${escapeHtmlText(childFolder.name)} · Date : ${escapeHtmlText(dateIso.slice(0, 10))}</p>
  ${summaryBlock}
  ${itemsHtml}
</body>
</html>`;

  const indexFileName = buildDatedDrawingFilename(
    `${safeMissionTitle} - liens-references`,
    dateIso,
    'html'
  );
  await uploadBlobToDriveFolder(accessToken, {
    folderId: refFolder.id,
    fileName: indexFileName,
    blob: new Blob([htmlDoc], { type: 'text/html;charset=utf-8' }),
    description: `Fiche de références (${refs.length}) pour « ${params.missionTitle} »`,
    appProperties: {
      artistName: childFolder.name.slice(0, 80),
      title: params.missionTitle.slice(0, 90),
      entryType: 'mission_reference_index',
      ...(params.missionId ? { missionId: params.missionId.slice(0, 64) } : {}),
      dateIso: dateIso.slice(0, 30),
    },
  });
  uploadedFilesCount += 1;

  return {
    refFolderId: refFolder.id,
    refFolderUrl: refFolder.webViewLink,
    artistFolderName: childFolder.name,
    uploadedFilesCount,
  };
}

/**
 * Immediately saves a single fetched/imported reference image into
 * Google Drive folder: "dessins/<Prénom>/réf/"
 */
export async function uploadSingleReferenceImageToDrive(
  accessToken: string,
  params: {
    artistName: string;
    missionTitle?: string;
    missionId?: string;
    label: string;
    dataUrl: string;
    sourceUrl?: string;
    dateIso?: string;
    folderId?: string;
  }
): Promise<{
  fileId: string;
  fileName: string;
  refFolderId: string;
  refFolderUrl: string;
  artistFolderName: string;
}> {
  if (!params.dataUrl || !params.dataUrl.startsWith('data:image/')) {
    throw new Error('Image de référence invalide.');
  }

  const rootFolderId = params.folderId ?? (await findOrCreateDessinsFolder(accessToken)).id;
  const childFolder = await findOrCreateChildFolder(accessToken, rootFolderId, params.artistName);
  const refFolder = await findOrCreateChildFolder(accessToken, childFolder.id, 'réf');

  const dateIso = params.dateIso ?? new Date().toISOString();
  const safeMission = sanitizeReadableName(params.missionTitle || '', '', 34);
  const safeLabel = sanitizeReadableName(params.label || 'reference', 'reference', 32);
  const baseName = safeMission ? `${safeMission} - ref ${safeLabel}` : `ref ${safeLabel}`;

  const imageBlob = dataUrlToBlob(params.dataUrl);
  const mime = imageBlob.type.toLowerCase();
  const ext = mime.includes('png')
    ? 'png'
    : mime.includes('webp')
      ? 'webp'
      : mime.includes('gif')
        ? 'gif'
        : 'jpg';
  const fileName = buildDatedDrawingFilename(baseName, dateIso, ext);

  const descriptionParts = [
    `Référence « ${params.label} » (${childFolder.name})`,
    params.missionTitle ? `Dessin : ${params.missionTitle}` : '',
    params.sourceUrl ? `Source : ${sanitizeSafeHttpUrl(params.sourceUrl)}` : '',
  ].filter(Boolean);

  const uploaded = await uploadBlobToDriveFolder(accessToken, {
    folderId: refFolder.id,
    fileName,
    blob: imageBlob,
    description: descriptionParts.join(' · '),
    appProperties: {
      artistName: childFolder.name.slice(0, 80),
      title: (params.missionTitle || params.label).slice(0, 90),
      entryType: 'mission_reference',
      ...(params.missionId ? { missionId: params.missionId.slice(0, 64) } : {}),
      dateIso: dateIso.slice(0, 30),
    },
  });

  return {
    fileId: uploaded.id,
    fileName: uploaded.name || fileName,
    refFolderId: refFolder.id,
    refFolderUrl: refFolder.webViewLink,
    artistFolderName: childFolder.name,
  };
}

function isReferenceFolderName(name: string): boolean {
  const clean = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
  return /^(ref|refs|reference|references|modeles?)$/.test(clean);
}

/**
 * Lists image files stored inside each artist's "dessins/<Prénom>/réf/" (or ref / Réf / réfs) folder
 * as well as any root "dessins/réf/" folder so Mon Book can arrange reference photos around matching drawings.
 */
export async function listDriveReferenceFiles(
  accessToken: string,
  childFolders: DriveChildFolder[]
): Promise<DriveDrawingFile[]> {
  if (!childFolders || childFolders.length === 0) return [];

  const listImagesFromRefFolder = async (
    refFolderId: string,
    ownerArtistName?: string
  ): Promise<DriveDrawingFile[]> => {
    const imgsQuery = encodeURIComponent(
      `'${refFolderId}' in parents and mimeType contains 'image/' and trashed=false`
    );
    const imgsRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${imgsQuery}&orderBy=createdTime%20desc&pageSize=60&fields=files(id,name,mimeType,createdTime,webViewLink,thumbnailLink,description,appProperties)`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const imgsData = (await handleDriveResponse(imgsRes)) as {
      files?: DriveDrawingFile[];
    };
    return (imgsData.files ?? []).map((file) => ({
      ...file,
      childFolderName: ownerArtistName || file.appProperties?.artistName || undefined,
    }));
  };

  const fetchRefsForChild = async (child: DriveChildFolder): Promise<DriveDrawingFile[]> => {
    try {
      // If this child folder itself is a root-level "dessins/réf" folder, read its images directly
      if (isReferenceFolderName(child.name)) {
        return await listImagesFromRefFolder(child.id, undefined);
      }

      const subFoldersQuery = encodeURIComponent(
        `'${child.id}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`
      );
      const subFoldersRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${subFoldersQuery}&pageSize=20&fields=files(id,name)`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const subFoldersData = (await handleDriveResponse(subFoldersRes)) as {
        files?: { id: string; name: string }[];
      };
      const matchingRefFolders = (subFoldersData.files ?? []).filter((f) =>
        isReferenceFolderName(f.name)
      );
      if (matchingRefFolders.length === 0) return [];

      const nested = await Promise.all(
        matchingRefFolders.map((rf) => listImagesFromRefFolder(rf.id, child.name))
      );
      return nested.flat();
    } catch (err) {
      if (err instanceof DriveAuthError) {
        throw err;
      }
      return [];
    }
  };

  const batches = await Promise.all(childFolders.map(fetchRefsForChild));
  return batches.flat();
}


