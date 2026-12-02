import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  getCloudSyncConfig,
  saveCloudSyncConfig,
  isCloudSyncReady,
  syncBackupToGoogleDrive,
} from '../../utils/cloudSync';

describe('Google Drive Auto-Sync (Apps Script)', () => {
  beforeEach(() => {
    const store: Record<string, string> = {};
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => (k in store ? store[k] : null),
      setItem: (k: string, v: string) => {
        store[k] = String(v);
      },
      removeItem: (k: string) => {
        delete store[k];
      },
      clear: () => {
        Object.keys(store).forEach((k) => delete store[k]);
      },
    });
    vi.restoreAllMocks();
  });

  it('debe arrancar desactivado y no enviar nada cuando no está configurado', async () => {
    expect(isCloudSyncReady()).toBe(false);
    const res = await syncBackupToGoogleDrive('workout_completed');
    expect(res.ok).toBe(false);
  });

  it('debe guardar configuración y enviar payload JSON válido por text/plain al completar sesión', async () => {
    saveCloudSyncConfig({
      enabled: true,
      webhookUrl: 'https://script.google.com/macros/s/test-id/exec',
      secret: 'mi-clave-123',
    });

    expect(isCloudSyncReady()).toBe(true);

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true, fileName: 'gymscience_latest.json' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const res = await syncBackupToGoogleDrive('workout_completed');
    expect(res.ok).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const [calledUrl, calledInit] = fetchSpy.mock.calls[0];
    expect(calledUrl).toBe('https://script.google.com/macros/s/test-id/exec');
    expect(calledInit?.method).toBe('POST');
    const parsedBody = JSON.parse(String(calledInit?.body));
    expect(parsedBody.secret).toBe('mi-clave-123');
    expect(parsedBody.trigger).toBe('workout_completed');
    expect(parsedBody.backup).toBeDefined();

    const updatedCfg = getCloudSyncConfig();
    expect(updatedCfg.lastStatus).toBe('ok');
    expect(updatedCfg.lastSyncedAt).toBeDefined();
  });
});
