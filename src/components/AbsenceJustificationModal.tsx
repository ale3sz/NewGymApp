import React, { useState, useEffect } from 'react';
import {
  X,
  Stethoscope,
  Lock,
  Moon,
  FileText,
  AlertOctagon,
  Trash2,
  Check,
} from 'lucide-react';
import { AbsenceJustification, AbsenceReason } from '../types';
import { ABSENCE_REASON_META, WeeklyDayStatus } from '../engine/sessionFusionEngine';

interface AbsenceJustificationModalProps {
  day: WeeklyDayStatus | null;
  onClose: () => void;
  onSave: (dateKey: string, reason: AbsenceReason, note?: string) => void;
  onRemove: (dateKey: string) => void;
}

const REASON_OPTIONS: {
  id: AbsenceReason;
  icon: React.FC<{ className?: string }>;
  activeClasses: string;
  badgeClasses: string;
}[] = [
  {
    id: 'enfermedad',
    icon: Stethoscope,
    activeClasses: 'border-sky-400 bg-sky-500/15 text-sky-200',
    badgeClasses: 'bg-sky-500/20 text-sky-300',
  },
  {
    id: 'gim_cerrado',
    icon: Lock,
    activeClasses: 'border-violet-400 bg-violet-500/15 text-violet-200',
    badgeClasses: 'bg-violet-500/20 text-violet-300',
  },
  {
    id: 'descanso_plan',
    icon: Moon,
    activeClasses: 'border-teal-400 bg-teal-500/15 text-teal-200',
    badgeClasses: 'bg-teal-500/20 text-teal-300',
  },
  {
    id: 'otro',
    icon: FileText,
    activeClasses: 'border-zinc-400 bg-zinc-700/40 text-zinc-100',
    badgeClasses: 'bg-zinc-700 text-zinc-200',
  },
  {
    id: 'ausencia_real',
    icon: AlertOctagon,
    activeClasses: 'border-rose-500 bg-rose-500/15 text-rose-200',
    badgeClasses: 'bg-rose-500/20 text-rose-300',
  },
];

export const AbsenceJustificationModal: React.FC<AbsenceJustificationModalProps> = ({
  day,
  onClose,
  onSave,
  onRemove,
}) => {
  const existing: AbsenceJustification | undefined = day?.justification;
  const [selectedReason, setSelectedReason] = useState<AbsenceReason>(
    existing?.reason || 'enfermedad'
  );
  const [note, setNote] = useState<string>(existing?.note || '');

  useEffect(() => {
    if (day) {
      setSelectedReason(day.justification?.reason || 'enfermedad');
      setNote(day.justification?.note || '');
    }
  }, [day]);

  if (!day) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-zinc-950 border border-zinc-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-zinc-800/80 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
              {day.dayName} {day.dayNumber} · {day.dateKey}
            </span>
            <h3 className="text-base font-black text-white">Justificar falta</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800/80 transition"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          <div className="space-y-2">
            {REASON_OPTIONS.map((opt) => {
              const meta = ABSENCE_REASON_META[opt.id];
              const Icon = opt.icon;
              const isSelected = selectedReason === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedReason(opt.id)}
                  className={`w-full text-left p-3 rounded-2xl border transition flex items-center gap-3 ${
                    isSelected
                      ? opt.activeClasses
                      : 'border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${opt.badgeClasses}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold leading-tight">{meta.label}</div>
                    <div className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                      {meta.description}
                    </div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-400 mb-1.5">
              Nota opcional
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={80}
              placeholder="Ej: Gripe, feriado, parcial, viaje..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-red-500/60"
            />
          </div>
        </div>

        <div className="px-5 py-4 border-t border-zinc-800/80 flex items-center justify-between gap-2 bg-zinc-950/90">
          {existing ? (
            <button
              type="button"
              onClick={() => {
                onRemove(day.dateKey);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-bold transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Quitar</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2.5 rounded-xl text-zinc-400 hover:text-white text-xs font-bold transition"
            >
              Cancelar
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onSave(day.dateKey, selectedReason, note);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-black shadow-lg shadow-red-600/20 transition active:scale-95"
          >
            <Check className="w-4 h-4" />
            <span>Guardar motivo</span>
          </button>
        </div>
      </div>
    </div>
  );
};
