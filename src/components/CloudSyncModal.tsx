import React, { useState, useEffect } from 'react';
import { Cloud, CheckCircle2, AlertTriangle, Copy, Check, RefreshCw, X, Code2 } from 'lucide-react';
import {
  CloudSyncConfig,
  getCloudSyncConfig,
  saveCloudSyncConfig,
  syncBackupToGoogleDrive,
  GOOGLE_APPS_SCRIPT_TEMPLATE,
} from '../utils/cloudSync';

interface CloudSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CloudSyncModal: React.FC<CloudSyncModalProps> = ({ isOpen, onClose }) => {
  const [config, setConfig] = useState<CloudSyncConfig>(() => getCloudSyncConfig());
  const [syncing, setSyncing] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [showScript, setShowScript] = useState<boolean>(false);
  const [copiedScript, setCopiedScript] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setConfig(getCloudSyncConfig());
      setStatusMsg(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    const saved = saveCloudSyncConfig(config);
    setConfig(saved);
    setStatusMsg({
      type: 'ok',
      text: saved.enabled
        ? 'Configuración guardada. Al terminar cada entrenamiento se subirá solo a Google Drive.'
        : 'Configuración guardada (sincronización automática pausada).',
    });
  };

  const handleTestSync = async () => {
    const saved = saveCloudSyncConfig(config);
    setConfig(saved);
    if (!saved.webhookUrl || !saved.secret) {
      setStatusMsg({ type: 'error', text: 'Completá la URL del Apps Script y la clave secreta primero.' });
      return;
    }

    setSyncing(true);
    setStatusMsg(null);
    const res = await syncBackupToGoogleDrive('manual_test', saved);
    setSyncing(false);
    setConfig(getCloudSyncConfig());

    if (res.ok) {
      setStatusMsg({
        type: 'ok',
        text: res.opaque
          ? 'Envío completado. Verificá que apareció GymScience/gymscience_latest.json en tu Google Drive.'
          : '¡Sincronizado con éxito! Ya se actualizó GymScience/gymscience_latest.json en tu Google Drive.',
      });
    } else {
      setStatusMsg({ type: 'error', text: res.error || 'No se pudo sincronizar.' });
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_TEMPLATE);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      // Fallback silencioso
    }
  };

  const formattedLastSync = config.lastSyncedAt
    ? new Date(config.lastSyncedAt).toLocaleString('es-AR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-zinc-950 border border-zinc-800 rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between sticky top-0 bg-zinc-950/95 backdrop-blur-md z-10">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-2xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white leading-tight">Auto-Sync Google Drive</h3>
              <p className="text-[11px] text-zinc-400">Guarda gymscience_latest.json al cerrar sesión</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white transition"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Toggle principal */}
          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 cursor-pointer">
            <div>
              <div className="text-xs font-extrabold text-white">Sincronizar automáticamente</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">
                Al tocar «Finalizar Sesión», sube tu progreso en segundo plano.
              </div>
            </div>
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => setConfig((prev) => ({ ...prev, enabled: e.target.checked }))}
              className="w-5 h-5 accent-sky-500 rounded cursor-pointer shrink-0"
            />
          </label>

          {/* Inputs */}
          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                URL del Web App (Google Apps Script)
              </label>
              <input
                type="url"
                value={config.webhookUrl}
                onChange={(e) => setConfig((prev) => ({ ...prev, webhookUrl: e.target.value }))}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-sky-500 text-xs text-white placeholder-zinc-500 focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                Clave secreta personal
              </label>
              <input
                type="password"
                value={config.secret}
                onChange={(e) => setConfig((prev) => ({ ...prev, secret: e.target.value }))}
                placeholder="La misma clave que pusiste en el script"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-sky-500 text-xs text-white placeholder-zinc-500 focus:outline-none font-mono"
              />
              <p className="text-[10px] text-zinc-500 mt-1">
                Se guarda solo en este dispositivo (localStorage) y protege tu archivo de Drive.
              </p>
            </div>
          </div>

          {formattedLastSync && (
            <div className="flex items-center justify-between text-[11px] px-3 py-2 rounded-xl bg-zinc-900/60 border border-zinc-800/80">
              <span className="text-zinc-400">Última sincronización:</span>
              <span className={config.lastStatus === 'error' ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                {formattedLastSync} {config.lastStatus === 'ok' ? '• OK' : '• Error'}
              </span>
            </div>
          )}

          {statusMsg && (
            <div
              className={`p-3 rounded-2xl border text-xs flex items-start space-x-2 ${
                statusMsg.type === 'ok'
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
              }`}
            >
              {statusMsg.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <span>{statusMsg.text}</span>
            </div>
          )}

          {/* Botones de acción */}
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white text-xs font-extrabold transition"
            >
              Guardar configuración
            </button>
            <button
              type="button"
              onClick={handleTestSync}
              disabled={syncing}
              className="flex-1 py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-zinc-950 text-xs font-black transition flex items-center justify-center space-x-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Sincronizando...' : 'Sincronizar ahora'}</span>
            </button>
          </div>

          {/* Código del Apps Script desplegable */}
          <div className="pt-2 border-t border-zinc-800/80">
            <button
              type="button"
              onClick={() => setShowScript((prev) => !prev)}
              className="w-full flex items-center justify-between text-xs font-bold text-zinc-300 hover:text-white py-1.5"
            >
              <span className="flex items-center space-x-1.5">
                <Code2 className="w-4 h-4 text-sky-400" />
                <span>{showScript ? 'Ocultar código de Google Apps Script' : 'Ver código para Google Apps Script'}</span>
              </span>
              <span className="text-[10px] text-zinc-500">{showScript ? '▲' : '▼'}</span>
            </button>

            {showScript && (
              <div className="mt-2 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-zinc-400">
                    Pegalo en <strong className="text-zinc-200">script.google.com</strong> → Implementar → Aplicación web (Acceso: Cualquier persona).
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyScript}
                    className="flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-bold shrink-0 ml-2"
                  >
                    {copiedScript ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedScript ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-[10px] text-zinc-300 font-mono overflow-x-auto max-h-48">
                  {GOOGLE_APPS_SCRIPT_TEMPLATE}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
