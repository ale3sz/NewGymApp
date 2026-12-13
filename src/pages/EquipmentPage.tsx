import React, { useState } from 'react';
import {
  Sliders,
  Dumbbell,
  Disc,
  Check,
  Plus,
  Trash2,
  Cpu
} from 'lucide-react';
import { GymEquipmentProfile } from '../types';
import { getEquipmentProfile, saveEquipmentProfile } from '../storage/storage';
import { COMMON_DISC_OPTIONS } from '../constants/equipment';

export const EquipmentPage: React.FC = () => {
  const [profile, setProfile] = useState<GymEquipmentProfile>(getEquipmentProfile());
  const [newDumbbellWeight, setNewDumbbellWeight] = useState<string>('');
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  // Auto-guardado instantáneo en cada cambio para evitar volver arriba a apretar Guardar
  const updateProfile = (updater: (prev: GymEquipmentProfile) => GymEquipmentProfile) => {
    setProfile((prev) => {
      const next = updater(prev);
      saveEquipmentProfile(next);
      return next;
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const handleAddDumbbell = () => {
    const val = parseFloat(newDumbbellWeight);
    if (isNaN(val) || val <= 0) {
      alert('Ingresa un peso válido en kg.');
      return;
    }

    if (profile.availableDumbbellsKg.includes(val)) {
      alert('Ese peso ya existe en tu lista de mancuernas.');
      return;
    }

    const updated = [...profile.availableDumbbellsKg, val].sort((a, b) => a - b);
    updateProfile((prev) => ({ ...prev, availableDumbbellsKg: updated }));
    setNewDumbbellWeight('');
  };

  const handleRemoveDumbbell = (w: number) => {
    if (profile.availableDumbbellsKg.length <= 1) {
      alert('Debes conservar al menos una mancuerna en la lista.');
      return;
    }
    const updated = profile.availableDumbbellsKg.filter(val => val !== w);
    updateProfile((prev) => ({ ...prev, availableDumbbellsKg: updated }));
  };

  return (
    <div className="space-y-4 sm:space-y-5 pb-32 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center space-x-2 text-red-500 text-xs font-bold uppercase tracking-wider">
            <Sliders className="w-4 h-4" />
            <span>Configuración Biomecánica</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white mt-0.5">Equipamiento de tu Gimnasio</h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Los saltos de carga se adaptan automáticamente a tus mancuernas y discos reales.
          </p>
        </div>

        <div
          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all self-start sm:self-auto shrink-0 ${
            savedSuccess
              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
              : 'bg-zinc-950 border-zinc-800 text-zinc-400'
          }`}
        >
          <Check className={`w-3.5 h-3.5 ${savedSuccess ? 'text-emerald-400' : 'text-zinc-500'}`} />
          <span>{savedSuccess ? 'Cambios guardados' : 'Auto-guardado activo'}</span>
        </div>
      </div>

      {/* Available Dumbbells */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2 min-w-0">
            <Dumbbell className="w-5 h-5 text-red-500 shrink-0" />
            <h2 className="text-base font-bold text-white truncate">Mancuernas Disponibles (kg)</h2>
          </div>
          <span className="text-xs font-mono text-zinc-400 whitespace-nowrap shrink-0">
            {profile.availableDumbbellsKg.length} pesos
          </span>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-2">
          {profile.availableDumbbellsKg.map((w) => (
            <div
              key={w}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono font-bold text-zinc-200"
            >
              <span>{w} kg</span>
              <button
                onClick={() => handleRemoveDumbbell(w)}
                className="text-zinc-500 hover:text-rose-400 p-0.5 transition"
                title="Eliminar este peso"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        {/* Add Dumbbell Input */}
        <div className="pt-3 border-t border-zinc-800 flex items-center space-x-2">
          <input
            type="number"
            step="0.5"
            placeholder="Peso en kg (ej. 34)"
            value={newDumbbellWeight}
            onChange={(e) => setNewDumbbellWeight(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddDumbbell();
            }}
            className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-white placeholder-zinc-500 focus:outline-none focus:border-red-500 flex-1 max-w-[220px]"
          />
          <button
            onClick={handleAddDumbbell}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 transition shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-red-500" />
            <span>Añadir</span>
          </button>
        </div>
      </div>

      {/* Smallest Disc Option */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex items-center space-x-2">
          <Disc className="w-5 h-5 text-emerald-400" />
          <h2 className="text-base font-bold text-white">Disco Más Pequeño Disponible (Barras)</h2>
        </div>
        <p className="text-xs text-zinc-400">
          Determina la unidad mínima de sobrecarga en barra olímpica (incremento total = disco × 2).
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {COMMON_DISC_OPTIONS.map((disc) => (
            <button
              key={disc}
              onClick={() => updateProfile(prev => ({ ...prev, smallestDiscKg: disc }))}
              className={`p-4 rounded-2xl border text-center transition ${
                profile.smallestDiscKg === disc
                  ? 'bg-emerald-500/10 border-emerald-500/50 text-white font-bold ring-1 ring-emerald-500/30'
                  : 'bg-zinc-950/40 border-zinc-800 text-zinc-400 hover:border-zinc-700'
              }`}
            >
              <div className="text-base font-black font-mono text-zinc-200">{disc} kg</div>
              <div className="text-[10px] text-zinc-500 mt-1 whitespace-nowrap">Salto +{disc * 2} kg</div>
            </button>
          ))}
        </div>
      </div>

      {/* Machines Toggles */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex items-center space-x-2">
          <Cpu className="w-5 h-5 text-purple-400" />
          <h2 className="text-base font-bold text-white">Máquinas Especiales Disponibles</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            onClick={() => updateProfile(prev => ({ ...prev, hasCableMachine: !prev.hasCableMachine }))}
            className={`p-4 rounded-2xl border cursor-pointer flex items-center justify-between transition ${
              profile.hasCableMachine
                ? 'bg-purple-500/10 border-purple-500/40 text-white'
                : 'bg-zinc-950/40 border-zinc-800 text-zinc-500'
            }`}
          >
            <div>
              <div className="text-sm font-bold">Torre de Poleas Regulable</div>
              <div className="text-xs text-zinc-400 mt-0.5">Cruces, jalones y extensiones</div>
            </div>
            <div className={`w-6 h-6 rounded-lg flex items-center justify-center transition ${
              profile.hasCableMachine ? 'bg-purple-500 text-zinc-950' : 'bg-zinc-800 text-zinc-500'
            }`}>
              <Check className="w-4 h-4" />
            </div>
          </div>

          <div
            onClick={() => updateProfile(prev => ({ ...prev, hasSmithMachine: !prev.hasSmithMachine }))}
            className={`p-4 rounded-2xl border cursor-pointer flex items-center justify-between transition ${
              profile.hasSmithMachine
                ? 'bg-purple-500/10 border-purple-500/40 text-white'
                : 'bg-zinc-950/40 border-zinc-800 text-zinc-500'
            }`}
          >
            <div>
              <div className="text-sm font-bold">Máquina Smith (Multipower)</div>
              <div className="text-xs text-zinc-400 mt-0.5">Sentadillas y presses guiados</div>
            </div>
            <div className={`w-6 h-6 rounded-lg flex items-center justify-center transition ${
              profile.hasSmithMachine ? 'bg-purple-500 text-zinc-950' : 'bg-zinc-800 text-zinc-500'
            }`}>
              <Check className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
