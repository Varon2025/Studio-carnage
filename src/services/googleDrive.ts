export interface DriveDrawingFile {
  id: string;
  name: string;
  mimeType: string;
  createdTime?: string;
  webViewLink?: string;
  thumbnailLink?: string;
  description?: string;
  appProperties?: {
    artistName?: string;
    title?: string;
    entryType?: string;
    note?: string;
  };
}

export class DriveAuthError extends Error {
  constructor(message = 'Session Google Drive expirée. Veuillez vous reconnecter.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

const DRIVE_FOLDER_NAME = 'dessins';

function sanitizeFileSegment(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 42);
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
    `name='${DRIVE_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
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

  // Create the "dessins" folder in Google Drive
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

export async function uploadDrawingToDrive(
  accessToken: string,
  params: {
    dataUrl: string;
    title: string;
    artistName: string;
    entryType: 'contest' | 'free_drawing';
    note?: string;
    folderId?: string;
  }
): Promise<DriveDrawingFile> {
  const folderId = params.folderId ?? (await findOrCreateDessinsFolder(accessToken)).id;

  const dateStamp = new Date().toISOString().slice(0, 10);
  const safeArtist = sanitizeFileSegment(params.artistName || 'artiste');
  const safeTitle = sanitizeFileSegment(params.title || 'dessin-libre');
  const fileName = `${dateStamp}_${safeArtist}_${safeTitle}.jpg`;

  const metadata = {
    name: fileName,
    parents: [folderId],
    description: params.note
      ? `${params.artistName} — ${params.title} (${params.note})`
      : `${params.artistName} — ${params.title}`,
    appProperties: {
      artistName: params.artistName.slice(0, 80),
      title: params.title.slice(0, 90),
      entryType: params.entryType,
      note: (params.note || '').slice(0, 90),
    },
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

  return (await handleDriveResponse(uploadRes)) as DriveDrawingFile;
}

export async function listDriveDrawings(
  accessToken: string
): Promise<{ folderId: string; folderUrl: string; files: DriveDrawingFile[] }> {
  const folder = await findOrCreateDessinsFolder(accessToken);
  const query = encodeURIComponent(
    `'${folder.id}' in parents and mimeType contains 'image/' and trashed=false`
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&orderBy=createdTime%20desc&pageSize=60&fields=files(id,name,mimeType,createdTime,webViewLink,thumbnailLink,description,appProperties)`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = (await handleDriveResponse(res)) as { files?: DriveDrawingFile[] };

  return {
    folderId: folder.id,
    folderUrl: folder.webViewLink,
    files: data.files ?? [],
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
