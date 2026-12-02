import { exportBackupData } from '../storage/storage';

const CLOUD_SYNC_STORAGE_KEY = 'gymscience_cloud_sync_v1';

export interface CloudSyncConfig {
  enabled: boolean;
  webhookUrl: string;
  secret: string;
  lastSyncedAt?: string;
  lastStatus?: 'ok' | 'error';
  lastError?: string;
}

export interface CloudSyncResult {
  ok: boolean;
  opaque?: boolean;
  syncedAt?: string;
  error?: string;
}

export const GOOGLE_APPS_SCRIPT_TEMPLATE = `// Pegá esto en script.google.com -> Nuevo proyecto
// Cambiá MI_CLAVE_SECRETA por la misma clave que pongas en GymScience
const SECRET = 'MI_CLAVE_SECRETA';
const FOLDER_NAME = 'GymScience';
const FILE_NAME = 'gymscience_latest.json';

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const payload = JSON.parse(raw);

    if (!payload.secret || payload.secret !== SECRET) {
      return ContentService
        .createTextOutput(JSON.stringify({ ok: false, error: 'Clave secreta incorrecta' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const folders = DriveApp.getFoldersByName(FOLDER_NAME);
    const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder(FOLDER_NAME);

    const content = JSON.stringify(payload.backup || payload, null, 2);
    const files = folder.getFilesByName(FILE_NAME);
    if (files.hasNext()) {
      files.next().setContent(content);
    } else {
      folder.createFile(FILE_NAME, content, MimeType.PLAIN_TEXT);
    }

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, fileName: FILE_NAME, updatedAt: new Date().toISOString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;

export function getCloudSyncConfig(): CloudSyncConfig {
  try {
    const raw = localStorage.getItem(CLOUD_SYNC_STORAGE_KEY);
    if (!raw) {
      return { enabled: false, webhookUrl: '', secret: '' };
    }
    const parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed.enabled),
      webhookUrl: typeof parsed.webhookUrl === 'string' ? parsed.webhookUrl.trim() : '',
      secret: typeof parsed.secret === 'string' ? parsed.secret.trim() : '',
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : undefined,
      lastStatus: parsed.lastStatus === 'ok' || parsed.lastStatus === 'error' ? parsed.lastStatus : undefined,
      lastError: typeof parsed.lastError === 'string' ? parsed.lastError : undefined,
    };
  } catch {
    return { enabled: false, webhookUrl: '', secret: '' };
  }
}

export function saveCloudSyncConfig(config: CloudSyncConfig): CloudSyncConfig {
  const sanitized: CloudSyncConfig = {
    enabled: Boolean(config.enabled),
    webhookUrl: (config.webhookUrl || '').trim(),
    secret: (config.secret || '').trim(),
    lastSyncedAt: config.lastSyncedAt,
    lastStatus: config.lastStatus,
    lastError: config.lastError,
  };
  try {
    localStorage.setItem(CLOUD_SYNC_STORAGE_KEY, JSON.stringify(sanitized));
  } catch (e) {
    console.warn('No se pudo guardar la configuración de Cloud Sync:', e);
  }
  return sanitized;
}

export function isCloudSyncReady(config: CloudSyncConfig = getCloudSyncConfig()): boolean {
  return Boolean(config.enabled && config.webhookUrl && config.secret);
}

/**
 * Sube el backup JSON completo de GymScience a Google Drive mediante el Web App de Google Apps Script.
 * Usa Content-Type text/plain para evitar preflight CORS con Apps Script.
 */
export async function syncBackupToGoogleDrive(
  trigger: 'workout_completed' | 'manual_test' = 'workout_completed',
  configOverride?: CloudSyncConfig
): Promise<CloudSyncResult> {
  const cfg = configOverride || getCloudSyncConfig();

  if (!cfg.webhookUrl || !cfg.secret) {
    return { ok: false, error: 'Falta configurar la URL del Apps Script o la clave secreta.' };
  }

  if (trigger === 'workout_completed' && !cfg.enabled) {
    return { ok: false, error: 'Auto-sync desactivado.' };
  }

  const syncedAt = new Date().toISOString();
  let backupObject: unknown;
  try {
    backupObject = JSON.parse(exportBackupData());
  } catch (err) {
    return { ok: false, error: `Error serializando backup local: ${String(err)}` };
  }

  const body = JSON.stringify({
    secret: cfg.secret,
    trigger,
    syncedAt,
    backup: backupObject,
  });

  try {
    const res = await fetch(cfg.webhookUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body,
    });

    const text = await res.text();
    let parsed: { ok?: boolean; error?: string } | null = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }

    if (parsed && parsed.ok === false) {
      const errMsg = parsed.error || 'Google Apps Script rechazó la sincronización.';
      saveCloudSyncConfig({ ...cfg, lastStatus: 'error', lastError: errMsg });
      return { ok: false, error: errMsg };
    }

    if (!res.ok) {
      const errMsg = `HTTP ${res.status} al sincronizar con Google Drive.`;
      saveCloudSyncConfig({ ...cfg, lastStatus: 'error', lastError: errMsg });
      return { ok: false, error: errMsg };
    }

    saveCloudSyncConfig({ ...cfg, lastSyncedAt: syncedAt, lastStatus: 'ok', lastError: undefined });
    return { ok: true, syncedAt };
  } catch {
    // Fallback sin lectura de respuesta (no-cors) para WebViews estrictos con redirecciones de Apps Script
    try {
      await fetch(cfg.webhookUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body,
      });
      saveCloudSyncConfig({ ...cfg, lastSyncedAt: syncedAt, lastStatus: 'ok', lastError: undefined });
      return { ok: true, opaque: true, syncedAt };
    } catch (fallbackErr) {
      const errMsg = `Sin conexión o URL inválida (${String(fallbackErr)})`;
      saveCloudSyncConfig({ ...cfg, lastStatus: 'error', lastError: errMsg });
      return { ok: false, error: errMsg };
    }
  }
}
