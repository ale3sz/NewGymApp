import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  Award,
  Dumbbell,
  AlertTriangle,
  Sparkles,
  Calendar,
  Layers,
  ChevronRight,
  CheckCircle2,
  BarChart3,
  Activity,
  Calculator,
  ArrowRight,
  LayoutGrid,
  Microscope,
  Dna,
  Info,
  Target,
  Camera
} from 'lucide-react';
import { useMuscleStats } from '../hooks/useMuscleStats';
import {
  getAllWorkoutLogs,
  getCompletedDaysLogs,
  getRoutines,
  getAthleteProfile,
  saveAthleteProfile,
  setPendingWizardWeakPoints,
} from '../storage/storage';
import { computeSymmetryGlobalReport, RANK_TIER_SPECS } from '../engine/symmetryRankEngine';
import { InteractiveBodyMap } from '../components/InteractiveBodyMap';
import { EXERCISE_CATALOG } from '../data/exerciseCatalog';
import { analyzeExerciseStagnation } from '../engine/stagnationEngine';
import { inferBiomechanicalProfile } from '../engine/biomechanicsEngine';
import { estimateAutoregulated1RM } from '../utils/formulas';
import { formatLocalDateKey } from '../utils/dates';
import {
  predictWeightFromReferenceLift,
  inferWeightFromUserHistory,
} from '../engine/strengthTransferEngine';
import { getSecondaryMuscles } from '../engine/trainerEngine';
import {
  ANATOMICAL_SUB_MUSCLES,
  getAnatomicalActivation,
  evaluateRegionalMuscleBalance,
} from '../engine/anatomicalEngine';
import { AppTab, MuscleGroup, AnatomicalSubMuscle, MuscleDetailMode, AthleteBodyProfile } from '../types';

interface ProgressPageProps {
  onNavigate: (tab: AppTab) => void;
}

const MUSCLE_LIST: { id: MuscleGroup; label: string; emoji: string }[] = [
  { id: 'pecho', label: 'Pecho', emoji: '🛡️' },
  { id: 'espalda', label: 'Espalda', emoji: '🦅' },
  { id: 'cuadriceps', label: 'Cuádriceps', emoji: '🦵' },
  { id: 'gluteos', label: 'Glúteos', emoji: '🍑' },
  { id: 'femorales', label: 'Femorales', emoji: '⚡' },
  { id: 'hombros', label: 'Hombros', emoji: '🥥' },
  { id: 'biceps', label: 'Bíceps', emoji: '💪' },
  { id: 'triceps', label: 'Tríceps', emoji: '🔱' },
  { id: 'pantorrillas', label: 'Pantorrillas', emoji: '🦶' },
  { id: 'antebrazos', label: 'Antebrazos', emoji: '✊' },
  { id: 'aductores', label: 'Aductores', emoji: '🧲' },
  { id: 'abdomen', label: 'Abdomen', emoji: '🔥' },
];

interface ChartDataPoint {
  label: string;
  sublabel?: string;
  value: number;
  secondaryText?: string;
}

/**
 * Componente SVG nativo de alta precisión para graficar curvas de evolución (General y por Músculo)
 */
const InteractiveTrendChart: React.FC<{
  data: ChartDataPoint[];
  unit: string;
  accentColor?: 'red' | 'emerald' | 'amber';
  emptyMessage: string;
  isSignedPercent?: boolean;
}> = ({ data, unit, accentColor = 'red', emptyMessage, isSignedPercent = false }) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="py-10 px-4 text-center rounded-2xl bg-zinc-950/60 border border-zinc-800/80 text-xs text-zinc-400">
        {emptyMessage}
      </div>
    );
  }

  const strokeHex =
    accentColor === 'emerald' ? '#10b981' : accentColor === 'amber' ? '#f59e0b' : '#ef4444';
  const gradientId = `chartGrad_${accentColor}`;

  const values = data.map((d) => d.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const padding = maxVal === minVal ? Math.max(5, Math.abs(maxVal) * 0.15) : (maxVal - minVal) * 0.2;
  const yMin = isSignedPercent ? Math.min(0, minVal - padding) : Math.max(0, minVal - padding);
  const yMax = isSignedPercent ? Math.max(5, maxVal + padding) : maxVal + padding;

  const width = 640;
  const height = 210;
  const padLeft = 46;
  const padRight = 20;
  const padTop = 22;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const points = data.map((d, i) => {
    const x =
      data.length === 1
        ? padLeft + plotW / 2
        : padLeft + (i / (data.length - 1)) * plotW;
    const normY = yMax === yMin ? 0.5 : (d.value - yMin) / (yMax - yMin);
    const y = padTop + plotH - normY * plotH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const selectedPoint =
    activeIdx !== null && points[activeIdx] ? points[activeIdx] : points[points.length - 1];

  const firstVal = data[0].value;
  const lastVal = data[data.length - 1].value;
  const deltaPercent = isSignedPercent
    ? Math.round((lastVal - firstVal) * 10) / 10
    : firstVal > 0
    ? Math.round(((lastVal - firstVal) / firstVal) * 1000) / 10
    : 0;

  const formattedSelectedVal = isSignedPercent
    ? `${selectedPoint.value >= 0 ? '+' : ''}${Math.round(selectedPoint.value * 10) / 10}%`
    : `${Math.round(selectedPoint.value * 10) / 10} ${unit}`;

  return (
    <div className="space-y-3">
      {/* Selected Point Readout Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-zinc-950/90 border border-zinc-800">
        <div className="flex items-center space-x-2.5">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: strokeHex }}
          />
          <span className="text-xs font-mono text-zinc-400">{selectedPoint.label}</span>
          {selectedPoint.secondaryText && (
            <span className="text-[11px] text-zinc-300 font-semibold">
              • {selectedPoint.secondaryText}
            </span>
          )}
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-sm font-black font-mono text-white">
            {formattedSelectedVal}
          </span>
          {data.length >= 2 && (
            <span
              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                deltaPercent >= 0
                  ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                  : 'text-rose-400 bg-rose-500/10 border-rose-500/30'
              }`}
            >
              {deltaPercent >= 0 ? `+${deltaPercent}%` : `${deltaPercent}%`} {isSignedPercent ? 'vs base' : 'total'}
            </span>
          )}
        </div>
      </div>

      {/* SVG Responsive Canvas */}
      <div className="w-full overflow-hidden rounded-2xl bg-zinc-950/70 border border-zinc-800/90 p-2 sm:p-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-48 sm:h-56 select-none">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeHex} stopOpacity="0.32" />
              <stop offset="100%" stopColor={strokeHex} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines */}
          {[0, 0.5, 1].map((t, idx) => {
            const gy = padTop + plotH - t * plotH;
            const gVal = Math.round(yMin + t * (yMax - yMin));
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={gy}
                  x2={width - padRight}
                  y2={gy}
                  stroke="#27272a"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={gy + 4}
                  textAnchor="end"
                  fill="#71717a"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {gVal}
                </text>
              </g>
            );
          })}

          {/* Area Fill */}
          {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

          {/* Trend Line */}
          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke={strokeHex}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Data Nodes & Touch Targets */}
          {points.map((p, idx) => {
            const isSelected =
              activeIdx === idx || (activeIdx === null && idx === points.length - 1);
            const showDateLabel =
              points.length <= 7 ||
              idx === 0 ||
              idx === points.length - 1 ||
              idx === Math.floor(points.length / 2);

            return (
              <g
                key={idx}
                onClick={() => setActiveIdx(idx)}
                onMouseEnter={() => setActiveIdx(idx)}
                className="cursor-pointer"
              >
                <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                {isSelected && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="8"
                    fill={strokeHex}
                    fillOpacity="0.22"
                  />
                )}
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSelected ? 5 : 3.5}
                  fill={isSelected ? '#ffffff' : strokeHex}
                  stroke={strokeHex}
                  strokeWidth="2"
                />
                {showDateLabel && (
                  <text
                    x={p.x}
                    y={height - 10}
                    textAnchor="middle"
                    fill="#a1a1aa"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {p.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export const ProgressPage: React.FC<ProgressPageProps> = ({ onNavigate }) => {
  const completedDays = useMemo(() => getCompletedDaysLogs(), []);
  const rawLogs = useMemo(() => getAllWorkoutLogs(), []);
  const allRoutines = useMemo(() => getRoutines(), []);
  const [athleteProfile, setAthleteProfile] = useState<AthleteBodyProfile>(() => getAthleteProfile());
  const symmetryReport = useMemo(
    () => computeSymmetryGlobalReport(rawLogs, athleteProfile),
    [rawLogs, athleteProfile]
  );
  const {
    parentStats: muscleOverviewStats,
    subMuscleStats: subMuscleOverviewStats,
    weeklyDeficits,
    weekRangeLabel,
    hasDeloadSetsThisWeek,
  } = useMuscleStats(rawLogs, allRoutines);

  const resolveExerciseInfo = (exerciseId: string) => {
    const cat = EXERCISE_CATALOG.find((c) => c.id === exerciseId);
    if (cat) return cat;

    for (const r of allRoutines) {
      for (const d of r.days || []) {
        const found = d.exercises.find((e) => e.id === exerciseId);
        if (found) {
          return {
            id: found.id,
            name: found.name,
            primaryMuscle: found.primaryMuscle,
            category: found.category,
            baseMovement: found.name,
          };
        }
      }
    }
    return null;
  };

  // Unique exercises with logged sessions
  const uniqueExerciseIds = Array.from(new Set(rawLogs.map((l) => l.exerciseId)));

  const [selectedExerciseId, setSelectedExerciseId] = useState<string>(
    uniqueExerciseIds[0] || 'press_plano_barra'
  );

  // View & Chart states
  const [activeSection, setActiveSection] = useState<'overview' | 'muscles' | 'stagnation' | 'predictor'>('overview');
  const [globalMetric, setGlobalMetric] = useState<'progress' | 'sets'>('progress');
  const [exerciseMetric, setExerciseMetric] = useState<'overload' | 'weight' | 'reps'>('overload');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup>('pecho');
  const [detailMode, setDetailMode] = useState<MuscleDetailMode>(() => {
    try {
      return (localStorage.getItem('gym_muscle_detail_mode') as MuscleDetailMode) || 'general';
    } catch {
      return 'general';
    }
  });

  const handleToggleDetailMode = (mode: MuscleDetailMode) => {
    setDetailMode(mode);
    try {
      localStorage.setItem('gym_muscle_detail_mode', mode);
    } catch (e) {
      console.warn(e);
    }
  };

  // Strength Transfer Simulator State
  const defaultAnchorEx = useMemo(() => {
    if (rawLogs.length > 0) {
      const last = rawLogs[rawLogs.length - 1];
      const cat = resolveExerciseInfo(last.exerciseId);
      const workingSets = (last.sets || []).filter((s) => !s.isWarmup && s.weightKg > 0);
      if (cat && workingSets.length > 0) {
        const bestSet = workingSets.reduce((best, cur) =>
          cur.weightKg > best.weightKg ? cur : best
        );
        return {
          exId: cat.id,
          weight: bestSet.weightKg.toString(),
          reps: bestSet.repsCompleted.toString(),
          rir: bestSet.rirLogged.toString(),
          targetMuscle: cat.primaryMuscle,
        };
      }
    }
    return {
      exId: 'press_plano_barra',
      weight: '100',
      reps: '1',
      rir: '0',
      targetMuscle: 'pecho' as MuscleGroup,
    };
  }, [rawLogs.length]);

  const [simSourceExId, setSimSourceExId] = useState<string>(defaultAnchorEx.exId);
  const [simWeight, setSimWeight] = useState<string>(defaultAnchorEx.weight);
  const [simReps, setSimReps] = useState<string>(defaultAnchorEx.reps);
  const [simRir, setSimRir] = useState<string>(defaultAnchorEx.rir);
  const [simTargetMuscle, setSimTargetMuscle] = useState<MuscleGroup>(defaultAnchorEx.targetMuscle);

  // Global stats (filtering out warm-up sets)
  const totalWorkouts = completedDays.length;
  const totalSets = rawLogs.reduce(
    (sum, s) => sum + (s.sets || []).filter((st) => !st.isWarmup).length,
    0
  );
  const totalTonnageKg = rawLogs.reduce((sum, s) => {
    return (
      sum +
      (s.sets || [])
        .filter((st) => !st.isWarmup)
        .reduce((acc, set) => acc + set.weightKg * set.repsCompleted, 0)
    );
  }, 0);

  // ==================== 1. DATOS PARA EL GRÁFICO GENERAL (PROGRESO RELATIVO REAL) ====================
  const globalTimelineData = useMemo(() => {
    // Ordenar cronológicamente por fecha local para fijar la línea base (0%) de cada ejercicio en su primera sesión
    const sortedLogs = [...rawLogs].sort((a, b) => {
      const da = a.dateKey || formatLocalDateKey(a.date);
      const db = b.dateKey || formatLocalDateKey(b.date);
      return da.localeCompare(db);
    });

    const baselineByExercise = new Map<string, number>();
    const byDate = new Map<
      string,
      { deltas: number[]; progressedCount: number; setsCount: number; exercisesCount: number }
    >();

    for (const log of sortedLogs) {
      if (log.isDeload) continue;
      const dateKey = log.dateKey || formatLocalDateKey(log.date) || 'Sesión';
      const workingSets = (log.sets || []).filter((s) => !s.isWarmup && !s.isDeload && s.repsCompleted > 0);
      if (workingSets.length === 0) continue;

      let bestScore = 0;
      for (const s of workingSets) {
        const score =
          s.weightKg > 0
            ? estimateAutoregulated1RM(s.weightKg, s.repsCompleted, s.rirLogged ?? 1).e1rm
            : s.repsCompleted;
        if (score > bestScore) bestScore = score;
      }
      if (bestScore <= 0) continue;

      let deltaPct = 0;
      if (!baselineByExercise.has(log.exerciseId)) {
        baselineByExercise.set(log.exerciseId, bestScore);
        deltaPct = 0;
      } else {
        const base = baselineByExercise.get(log.exerciseId)!;
        deltaPct = base > 0 ? ((bestScore - base) / base) * 100 : 0;
      }

      const entry = byDate.get(dateKey) || {
        deltas: [],
        progressedCount: 0,
        setsCount: 0,
        exercisesCount: 0,
      };
      entry.deltas.push(deltaPct);
      if (deltaPct > 0.5) entry.progressedCount += 1;
      entry.setsCount += workingSets.length;
      entry.exercisesCount += 1;
      byDate.set(dateKey, entry);
    }

    return Array.from(byDate.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([dateKey, stats]) => {
        const shortDate = dateKey.length >= 10 ? dateKey.slice(5) : dateKey; // MM-DD
        const avgDelta =
          stats.deltas.length > 0
            ? Math.round((stats.deltas.reduce((s, v) => s + v, 0) / stats.deltas.length) * 10) / 10
            : 0;
        return {
          label: shortDate,
          progressPoint: {
            label: shortDate,
            value: avgDelta,
            secondaryText: `${stats.exercisesCount} ej. (${stats.progressedCount} superaron base)`,
          },
          setsPoint: {
            label: shortDate,
            value: stats.setsCount,
            secondaryText: `${stats.exercisesCount} ejercicios completados`,
          },
        };
      });
  }, [rawLogs]);

  // Diagnóstico regional y sub-volúmenes para el músculo seleccionado
  const selectedMuscleSubVolumes = useMemo(() => {
    const relevantSubs = ANATOMICAL_SUB_MUSCLES.filter((s) => s.parentGroup === selectedMuscle);
    const subMap: Record<AnatomicalSubMuscle, number> = {} as any;
    relevantSubs.forEach((s) => {
      subMap[s.id] = subMuscleOverviewStats[s.id]?.sets || 0;
    });
    const diagnostic = evaluateRegionalMuscleBalance(selectedMuscle, subMap);
    const totalSubSets = Object.values(subMap).reduce((a, b) => a + b, 0);
    return {
      relevantSubs,
      subMap,
      diagnostic,
      totalSubSets,
    };
  }, [selectedMuscle, subMuscleOverviewStats]);

  // ==================== 2. DATOS INDIVIDUALES POR MÚSCULO (PROGRESO RELATIVO) ====================
  const selectedMuscleData = useMemo(() => {
    const sortedLogs = [...rawLogs].sort((a, b) => {
      const da = a.dateKey || formatLocalDateKey(a.date);
      const db = b.dateKey || formatLocalDateKey(b.date);
      return da.localeCompare(db);
    });

    const baselineByExercise = new Map<string, number>();
    const byDate = new Map<
      string,
      { deltas: number[]; bestHighlight: string; bestDelta: number; sets: number }
    >();
    const loggedExercisesMap = new Map<
      string,
      {
        id: string;
        name: string;
        peak1RM: number;
        lastWeight: number;
        lastReps: number;
        sessions: number;
        isSecondary: boolean;
      }
    >();

    for (const log of sortedLogs) {
      if (log.isDeload) continue;
      const cat = resolveExerciseInfo(log.exerciseId);
      if (!cat) continue;

      const isPrimary = cat.primaryMuscle === selectedMuscle;
      const secondaries = getSecondaryMuscles(cat.name, cat.primaryMuscle, cat.category);
      const isSecondary = !isPrimary && secondaries.includes(selectedMuscle);

      if (!isPrimary && !isSecondary) continue;

      const workingSets = (log.sets || []).filter((s) => !s.isWarmup && !s.isDeload && s.repsCompleted > 0);
      if (workingSets.length === 0) continue;

      const dateKey = log.dateKey || formatLocalDateKey(log.date) || 'Sesión';
      const setFactor = isSecondary ? 0.5 : 1;

      // Encontrar la Mejor Serie Real (Top Set) de este ejercicio en esta sesión
      let topSet = workingSets[0];
      let topScore =
        topSet.weightKg > 0
          ? estimateAutoregulated1RM(topSet.weightKg, topSet.repsCompleted, topSet.rirLogged ?? 1).e1rm
          : topSet.repsCompleted;

      for (let i = 1; i < workingSets.length; i++) {
        const s = workingSets[i];
        const score =
          s.weightKg > 0
            ? estimateAutoregulated1RM(s.weightKg, s.repsCompleted, s.rirLogged ?? 1).e1rm
            : s.repsCompleted;
        if (score > topScore) {
          topScore = score;
          topSet = s;
        }
      }

      if (topScore <= 0) continue;

      let deltaPct = 0;
      if (!baselineByExercise.has(cat.id)) {
        baselineByExercise.set(cat.id, topScore);
        deltaPct = 0;
      } else {
        const base = baselineByExercise.get(cat.id)!;
        deltaPct = base > 0 ? ((topScore - base) / base) * 100 : 0;
      }

      const topLabel = `${cat.name}: ${topSet.weightKg}kg × ${topSet.repsCompleted}`;
      const dayEntry = byDate.get(dateKey) || {
        deltas: [],
        bestHighlight: topLabel,
        bestDelta: -999,
        sets: 0,
      };
      dayEntry.sets += workingSets.length * setFactor;
      dayEntry.deltas.push(deltaPct);
      if (deltaPct >= dayEntry.bestDelta) {
        dayEntry.bestDelta = deltaPct;
        dayEntry.bestHighlight = topLabel;
      }
      byDate.set(dateKey, dayEntry);

      const exInfo = loggedExercisesMap.get(cat.id) || {
        id: cat.id,
        name: isSecondary ? `${cat.name} (Sinergista)` : cat.name,
        peak1RM: 0,
        lastWeight: 0,
        lastReps: 0,
        sessions: 0,
        isSecondary,
      };
      exInfo.sessions += 1;
      exInfo.lastWeight = topSet.weightKg;
      exInfo.lastReps = topSet.repsCompleted;
      if (topScore > exInfo.peak1RM) exInfo.peak1RM = topScore;
      loggedExercisesMap.set(cat.id, exInfo);
    }

    const chartPoints: ChartDataPoint[] = Array.from(byDate.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([d, info]) => {
        const avgDelta =
          info.deltas.length > 0
            ? Math.round((info.deltas.reduce((s, v) => s + v, 0) / info.deltas.length) * 10) / 10
            : 0;
        return {
          label: d.length >= 10 ? d.slice(5) : d,
          value: avgDelta,
          secondaryText: `${info.bestHighlight} (${info.sets % 1 === 0 ? info.sets : info.sets.toFixed(1)} series)`,
        };
      });

    // Cargas deducidas por IA para variantes de este músculo que el usuario aún NO probó
    const unloggedMuscleCatalog = EXERCISE_CATALOG.filter(
      (c) =>
        (c.primaryMuscle === selectedMuscle ||
          getSecondaryMuscles(c.name, c.primaryMuscle, c.category).includes(selectedMuscle)) &&
        !loggedExercisesMap.has(c.id) &&
        c.category !== 'corporal' &&
        c.category !== 'banda'
    ).slice(0, 6);

    const inferredUnlogged = unloggedMuscleCatalog
      .map((c) =>
        inferWeightFromUserHistory(
          {
            ...c,
            targetRepsMin: c.category === 'barra' ? 8 : 10,
            targetRepsMax: c.category === 'barra' ? 10 : 12,
            targetRIR: 1,
          },
          rawLogs
        )
      )
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return {
      chartPoints,
      loggedExercises: Array.from(loggedExercisesMap.values()),
      inferredUnlogged,
    };
  }, [rawLogs, selectedMuscle]);

  // ==================== 3. PREDICTOR INTERACTIVO DE CARGAS EQUIVALENTES ====================
  const simulatorPredictions = useMemo(() => {
    const sourceEx =
      EXERCISE_CATALOG.find((c) => c.id === simSourceExId) || EXERCISE_CATALOG[0];
    const w = parseFloat(simWeight);
    const r = parseInt(simReps, 10);
    const rir = parseFloat(simRir);

    if (isNaN(w) || w <= 0 || isNaN(r) || r <= 0 || isNaN(rir) || rir < 0) {
      return { source1RM: 0, list: [] };
    }

    const source1RM = estimateAutoregulated1RM(w, r, rir).e1rm;
    const targetExercises = EXERCISE_CATALOG.filter(
      (c) =>
        c.primaryMuscle === simTargetMuscle &&
        c.id !== sourceEx.id &&
        c.category !== 'corporal' &&
        c.category !== 'banda'
    );

    // Seleccionar 1 representante limpio por patrón/categoría para evitar duplicados redundantes
    const seenKeys = new Set<string>();
    const curated = targetExercises.filter((ex) => {
      const key = `${ex.baseMovement || ex.name}_${ex.category}`;
      if (seenKeys.has(key)) return false;
      seenKeys.add(key);
      return true;
    }).slice(0, 8);

    const list = curated.map((tEx) => {
      const isCompound =
        tEx.name.toLowerCase().includes('press') ||
        tEx.name.toLowerCase().includes('sentadilla') ||
        tEx.name.toLowerCase().includes('prensa') ||
        tEx.name.toLowerCase().includes('remo') ||
        tEx.name.toLowerCase().includes('jal') ||
        tEx.name.toLowerCase().includes('peso muerto') ||
        tEx.name.toLowerCase().includes('hip thrust');

      return predictWeightFromReferenceLift(
        sourceEx,
        w,
        r,
        rir,
        tEx,
        isCompound ? 8 : 10,
        isCompound ? 10 : 12,
        isCompound ? 2 : 1
      );
    });

    return { source1RM, list };
  }, [simSourceExId, simWeight, simReps, simRir, simTargetMuscle]);

  // Stagnation evaluations
  const stagnationReports = uniqueExerciseIds.map((exId) => {
    const catItem = EXERCISE_CATALOG.find((c) => c.id === exId);
    const exName = catItem?.name || exId.replace(/_/g, ' ');
    return analyzeExerciseStagnation(exId, exName, rawLogs);
  });

  const [radarFilter, setRadarFilter] = useState<'critical' | 'all' | 'progressing'>('critical');

  const criticalCount = stagnationReports.filter(
    (r) => r.status === 'STAGNATED' || r.status === 'FATIGUE_REGRESSION'
  ).length;
  const progressingCount = stagnationReports.filter((r) => r.status === 'PROGRESSING').length;

  const filteredReports = stagnationReports.filter((r) => {
    if (radarFilter === 'critical') {
      return r.status === 'STAGNATED' || r.status === 'FATIGUE_REGRESSION';
    }
    if (radarFilter === 'progressing') {
      return r.status === 'PROGRESSING';
    }
    return true;
  });

  const selectedCatalogItem = EXERCISE_CATALOG.find((c) => c.id === selectedExerciseId);
  const selectedExName = selectedCatalogItem?.name || selectedExerciseId.replace(/_/g, ' ');
  const selectedAnalysis = analyzeExerciseStagnation(selectedExerciseId, selectedExName, rawLogs);
  const exerciseHistory = selectedAnalysis.historySnapshots;

  // Comparación detallada sesión a sesión basada en la Mejor Serie Real (Top Set)
  const progressiveOverloadDiffs = useMemo(() => {
    const baseScore =
      exerciseHistory.length > 0
        ? exerciseHistory[0].estimated1RM > 0
          ? exerciseHistory[0].estimated1RM
          : exerciseHistory[0].topSetReps ?? exerciseHistory[0].avgReps
        : 0;

    return exerciseHistory.map((snap, idx) => {
      const topW = snap.topSetWeightKg ?? snap.weightKg;
      const topR = snap.topSetReps ?? snap.avgReps;
      const curScore = snap.estimated1RM > 0 ? snap.estimated1RM : topR;
      const overloadPct =
        baseScore > 0 ? Math.round(((curScore - baseScore) / baseScore) * 1000) / 10 : 0;

      if (idx === 0) {
        return {
          ...snap,
          topW,
          topR,
          overloadPct: 0,
          status: 'BASE' as const,
          label: 'Línea Base',
          deltaWeight: 0,
          deltaReps: 0,
          color: 'sky' as const,
        };
      }
      const prev = exerciseHistory[idx - 1];
      const prevW = prev.topSetWeightKg ?? prev.weightKg;
      const prevR = prev.topSetReps ?? prev.avgReps;
      const dWeight = Math.round((topW - prevW) * 10) / 10;
      const dReps = Math.round((topR - prevR) * 10) / 10;

      if (dWeight > 0) {
        return {
          ...snap,
          topW,
          topR,
          overloadPct,
          status: 'WEIGHT_UP' as const,
          label: dReps > 0 ? `+${dWeight} kg y +${dReps} reps` : `+${dWeight} kg (Subiste Carga)`,
          deltaWeight: dWeight,
          deltaReps: dReps,
          color: 'emerald' as const,
        };
      }
      if (dWeight === 0 && dReps > 0) {
        return {
          ...snap,
          topW,
          topR,
          overloadPct,
          status: 'REPS_UP' as const,
          label: `+${dReps} reps (Subiste Reps)`,
          deltaWeight: 0,
          deltaReps: dReps,
          color: 'emerald' as const,
        };
      }
      if (dWeight === 0 && dReps === 0) {
        return {
          ...snap,
          topW,
          topR,
          overloadPct,
          status: 'MAINTAINED' as const,
          label: 'Misma Marca (Consolidando)',
          deltaWeight: 0,
          deltaReps: 0,
          color: 'amber' as const,
        };
      }
      return {
        ...snap,
        topW,
        topR,
        overloadPct,
        status: 'DROP' as const,
        label: dWeight < 0 ? `${dWeight} kg` : `${dReps} reps`,
        deltaWeight: dWeight,
        deltaReps: dReps,
        color: 'rose' as const,
      };
    });
  }, [exerciseHistory]);

  const maxSetsAcrossMuscles = Math.max(
    1,
    ...Object.values(muscleOverviewStats).map((m) => m.sets)
  );

  const maxSetsAcrossSubMuscles = Math.max(
    1,
    ...Object.values(subMuscleOverviewStats).map((s: any) => s.sets)
  );

  return (
    <div className="space-y-4 sm:space-y-6 pb-20">
      {/* Header & Compact 3-Column KPIs (también en móvil) */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Simetría, Rangos & Progreso
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5 hidden sm:block">
              Mapa anatómico de rangos de fuerza relativa, balance muscular, radar de mesetas y predictor biomecánico IA.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('physique')}
            className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-red-600/20 to-rose-600/20 hover:from-red-600/30 hover:to-rose-600/30 border border-red-500/40 text-red-200 text-xs font-black transition self-start sm:self-auto shrink-0"
          >
            <Camera className="w-4 h-4 text-red-400" />
            <span>AI Body Scan, Peso & Fotos</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <div className="p-2.5 sm:p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:space-x-3">
            <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500 mb-1.5 sm:mb-0 shrink-0">
              <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-lg sm:text-2xl font-black text-white font-mono leading-none">{totalWorkouts}</div>
              <div className="text-[10px] sm:text-xs text-zinc-400 font-medium mt-0.5 truncate">Sesiones</div>
            </div>
          </div>

          <div className="p-2.5 sm:p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:space-x-3">
            <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-1.5 sm:mb-0 shrink-0">
              <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-lg sm:text-2xl font-black text-white font-mono leading-none">{totalSets}</div>
              <div className="text-[10px] sm:text-xs text-zinc-400 font-medium mt-0.5 truncate">Series ef.</div>
            </div>
          </div>

          <div className="p-2.5 sm:p-4 rounded-2xl bg-zinc-950/60 border border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:space-x-3">
            <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-1.5 sm:mb-0 shrink-0">
              <Award className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-base sm:text-2xl font-black text-white font-mono leading-none truncate">
                {totalTonnageKg >= 10000
                  ? `${(totalTonnageKg / 1000).toFixed(1)}t`
                  : `${Math.round(totalTonnageKg).toLocaleString()} kg`}
              </div>
              <div className="text-[10px] sm:text-xs text-zinc-400 font-medium mt-0.5 truncate">Tonelaje</div>
            </div>
          </div>
        </div>

        {/* Segmented Navigation Tabs (elimina el scroll infinito) */}
        <div className="grid grid-cols-4 gap-1 bg-zinc-950 p-1 rounded-2xl border border-zinc-800">
          {[
            { id: 'overview' as const, label: 'Resumen', shortLabel: 'Resumen' },
            { id: 'muscles' as const, label: 'Músculos', shortLabel: 'Músculos' },
            { id: 'stagnation' as const, label: 'Mesetas', shortLabel: 'Mesetas' },
            { id: 'predictor' as const, label: 'Predictor IA', shortLabel: 'Predictor' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className={`py-2 px-1 sm:px-3 rounded-xl text-[11px] sm:text-xs font-extrabold transition-all whitespace-nowrap ${
                activeSection === tab.id
                  ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
              }`}
            >
              <span className="sm:hidden">{tab.shortLabel}</span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ==================== TAB 1: RESUMEN (MAPA CORPORAL + RANGOS + DÉFICITS + GRÁFICO GENERAL) ==================== */}
      {activeSection === 'overview' && (
        <>
          <InteractiveBodyMap
            report={symmetryReport}
            profile={athleteProfile}
            selectedMuscle={selectedMuscle}
            onSelectMuscle={(muscle) => {
              setSelectedMuscle(muscle);
            }}
            onUpdateProfile={(updates) => {
              const saved = saveAthleteProfile(updates);
              setAthleteProfile(saved);
            }}
            onNavigateToWizardWithWeakPoints={(weakMuscles) => {
              setPendingWizardWeakPoints({
                sex: athleteProfile.sex,
                weakMuscles,
              });
              onNavigate('ai-wizard');
            }}
          />
      {/* ==================== NUEVO: OBJETIVO SEMANAL & DÉFICITS ACCIONABLES ==================== */}
      {weeklyDeficits && weeklyDeficits.length > 0 && (
        <div className="bg-gradient-to-br from-red-950/40 via-zinc-900 to-zinc-900 border border-red-500/30 rounded-3xl p-5 sm:p-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-red-500/20 border border-red-500/40 text-red-400 flex items-center justify-center shrink-0">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">Objetivo Semanal & Déficits Accionables</h3>
                <p className="text-xs text-zinc-300">
                  Volumen pendiente para alcanzar la máxima respuesta hipertrófica (MEV - MAV) · <span className="text-zinc-200 font-semibold">{weekRangeLabel}</span>
                </p>
                {hasDeloadSetsThisWeek && (
                  <p className="text-[11px] text-sky-300/90 mt-0.5">
                    Incluye sesiones registradas en descarga (contadas 1:1 como series reales completadas).
                  </p>
                )}
              </div>
            </div>
            <span className="text-[11px] font-mono font-bold text-red-400 bg-red-500/10 px-2.5 py-1 rounded-full border border-red-500/20 shrink-0 self-start sm:self-auto">
              {weeklyDeficits.length} {weeklyDeficits.length === 1 ? 'grupo con series pendientes' : 'grupos con series pendientes'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {weeklyDeficits.slice(0, 6).map((item) => (
              <div
                key={item.muscleGroup}
                className="p-3.5 rounded-2xl bg-zinc-950/70 border border-zinc-800 hover:border-red-500/40 transition flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-bold text-white">{item.label}</div>
                  <div className="text-xs text-zinc-300 mt-0.5">
                    Completadas: <span className="text-white font-bold">{item.currentSets}</span> / {item.targetSets} series
                  </div>
                  {item.indirectSets > 0 && (
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      {item.directSets} directas + {item.indirectSets} sinergista
                    </div>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-black ${
                    item.urgency === 'HIGH'
                      ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}>
                    {item.deficitSets === 1 ? 'Falta 1 serie' : `Faltan ${item.deficitSets} series`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== SECCIÓN 1: GRÁFICO GENERAL DE EVOLUCIÓN ==================== */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2.5">
            <BarChart3 className="w-5 h-5 text-red-500 shrink-0" />
            <div>
              <h2 className="text-lg font-bold text-white">Gráfico General de Progreso</h2>
              <p className="text-xs text-zinc-400">
                Cada ejercicio se compara solo contra tu propia marca inicial (0%), sin sesgos por cambiar de día o músculo.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 bg-zinc-950 p-1 rounded-2xl border border-zinc-800 self-start sm:self-auto text-xs font-bold">
            <button
              type="button"
              onClick={() => setGlobalMetric('progress')}
              className={`px-3 py-1.5 rounded-xl transition ${
                globalMetric === 'progress'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Progreso Real (%)
            </button>
            <button
              type="button"
              onClick={() => setGlobalMetric('sets')}
              className={`px-3 py-1.5 rounded-xl transition ${
                globalMetric === 'sets'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Series por Sesión
            </button>
          </div>
        </div>

        <InteractiveTrendChart
          data={
            globalMetric === 'progress'
              ? globalTimelineData.map((d) => d.progressPoint)
              : globalTimelineData.map((d) => d.setsPoint)
          }
          unit={globalMetric === 'progress' ? '%' : 'series'}
          isSignedPercent={globalMetric === 'progress'}
          accentColor={globalMetric === 'progress' ? 'emerald' : 'amber'}
          emptyMessage="Registra tu primera sesión de entrenamiento para visualizar tu progreso real sesión a sesión."
        />

        {/* Selector de Nivel de Análisis: General vs Anatómico Avanzado */}
        <div className="pt-3 border-t border-zinc-800/80 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <Dna className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-zinc-100 uppercase tracking-wider">
                  {detailMode === 'general'
                    ? 'Balance General entre Grupos Musculares'
                    : 'Mapa Anatómico Avanzado por Cabezas Miofibrilares'}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                {detailMode === 'general'
                  ? 'Visión global estándar (series efectivas directas y sinergistas ponderadas).'
                  : 'Electromiografía regional (26 porciones con co-activación indirecta en segundo plano).'}
              </p>
            </div>

            {/* Toggle Switch */}
            <div className="flex items-center space-x-1 p-1 bg-zinc-950 border border-zinc-800 rounded-2xl self-start sm:self-auto shrink-0 shadow-inner">
              <button
                type="button"
                onClick={() => handleToggleDetailMode('general')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
                  detailMode === 'general'
                    ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-950/40'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>General</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleDetailMode('anatomical')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
                  detailMode === 'anatomical'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-950/40'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Microscope className="w-3.5 h-3.5" />
                <span>Anatómico (Avanzado)</span>
              </button>
            </div>
          </div>

          {detailMode === 'general' ? (
            /* Vista General: 10 grupos macro */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {MUSCLE_LIST.map((m) => {
                const st = muscleOverviewStats[m.id];
                const pct = st.sets > 0 ? Math.max(8, (st.sets / maxSetsAcrossMuscles) * 100) : 0;
                const isFocused = selectedMuscle === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMuscle(m.id)}
                    className={`p-3 rounded-2xl border text-left transition ${
                      isFocused
                        ? 'bg-zinc-950 border-emerald-500/60 ring-1 ring-emerald-500/30'
                        : 'bg-zinc-950/50 border-zinc-800/80 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-bold text-zinc-100 flex items-center space-x-1.5">
                        <span>{m.emoji}</span>
                        <span>{m.label}</span>
                      </span>
                      <span className="font-mono text-zinc-400 text-[11px]">
                        <strong className="text-white">
                          {st.sets % 1 === 0 ? st.sets : st.sets.toFixed(1)}
                        </strong>{' '}
                        series
                        {st.secondarySets > 0 && (
                          <span className="text-[10px] text-zinc-500 ml-1">
                            ({st.directSets}d + {st.secondarySets}s)
                          </span>
                        )}
                        {st.peak1RM > 0 && (
                          <span className="text-emerald-400 ml-1.5 font-bold">
                            • Pico {Math.round(st.peak1RM)}kg
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            /* Vista Anatómica Avanzada: 26 sub-cabezas miofibrilares con activación en segundo plano */
            <div className="space-y-4">
              <div className="p-3 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 text-xs text-emerald-200 flex items-start space-x-2.5">
                <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  <strong>Modelo Biomecánico Co-activado:</strong> Cada serie computa la tensión en sus sub-porciones reales. Por ejemplo, el <em>press de banca</em> activa el pectoral medio (1.0), pectoral inferior (0.75), pectoral superior (0.55), deltoides anterior (0.7) y tríceps (0.5) sin requerir ejercicios aislados obligatorios.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {ANATOMICAL_SUB_MUSCLES.map((sub) => {
                  const subSt = subMuscleOverviewStats[sub.id];
                  const sets = subSt?.sets || 0;
                  const pct = sets > 0 ? Math.max(6, (sets / maxSetsAcrossSubMuscles) * 100) : 0;
                  const isParentSelected = selectedMuscle === sub.parentGroup;

                  return (
                    <div
                      key={sub.id}
                      onClick={() => setSelectedMuscle(sub.parentGroup)}
                      className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                        isParentSelected
                          ? 'bg-zinc-950 border-emerald-500/50 ring-1 ring-emerald-500/20'
                          : 'bg-zinc-950/40 border-zinc-800/80 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5 mb-1.5">
                        <div className="space-y-0.5">
                          <div className="text-xs font-bold text-white flex items-center space-x-1.5">
                            <span>{sub.emoji}</span>
                            <span className="truncate">{sub.name}</span>
                          </div>
                          <div className="text-[10px] text-zinc-500 line-clamp-1">
                            {sub.functionDescription}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-xs font-mono font-bold text-emerald-400">
                            {sets.toFixed(1)}
                          </span>
                          <span className="text-[10px] text-zinc-500 block font-mono">series</span>
                        </div>
                      </div>

                      <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden mt-2">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-zinc-400">
                        <span className="truncate max-w-[140px] text-zinc-400">
                          {subSt?.bestExerciseName || 'Sin registrar aún'}
                        </span>
                        {subSt?.peak1RM > 0 && (
                          <span className="text-emerald-300 font-bold ml-1">
                            Pico {Math.round(subSt.peak1RM)}kg
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
        </>
      )}

      {/* ==================== SECCIÓN 2: ANÁLISIS INDIVIDUAL MÚSCULO POR MÚSCULO ==================== */}
      {activeSection === 'muscles' && (
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 sm:p-6 shadow-xl space-y-5">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <Activity className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-white">
              Progreso Individual Músculo por Músculo
            </h2>
          </div>
          <p className="text-xs text-zinc-400">
            Selecciona cualquier grupo muscular para ver su curva específica de fuerza (e1RM), tus marcas actuales y las cargas que la IA deduce para otros ejercicios de ese músculo.
          </p>
        </div>

        {/* Selector de los Músculos */}
        <div className="flex flex-wrap gap-2">
          {MUSCLE_LIST.map((m) => {
            const active = selectedMuscle === m.id;
            const count = muscleOverviewStats[m.id]?.sets || 0;
            const displayCount = count % 1 === 0 ? count : count.toFixed(1);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMuscle(m.id)}
                className={`px-3.5 py-2 rounded-2xl border text-xs font-bold transition flex items-center space-x-1.5 ${
                  active
                    ? 'bg-emerald-500 text-black border-emerald-400 shadow-lg shadow-emerald-500/20 font-black'
                    : 'bg-zinc-950/60 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <span>{m.emoji}</span>
                <span>{m.label}</span>
                {count > 0 && (
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                      active ? 'bg-black/20 text-black' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {displayCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Gráfico SVG del Músculo Seleccionado */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
              Progreso Real (% vs base) — {MUSCLE_LIST.find((m) => m.id === selectedMuscle)?.label}
            </span>
            <span className="text-[11px] font-mono text-zinc-400">
              {selectedMuscleData.loggedExercises.length} ejercicios registrados
            </span>
          </div>

          <InteractiveTrendChart
            data={selectedMuscleData.chartPoints}
            unit="%"
            isSignedPercent={true}
            accentColor="emerald"
            emptyMessage={`Todavía no tienes series registradas en ${MUSCLE_LIST.find((m) => m.id === selectedMuscle)?.label}. Registra un ejercicio de este grupo para desbloquear su curva individual.`}
          />
        </div>

        {/* Desglose Anatómico por Cabezas y Porciones Regionales del Músculo Seleccionado */}
        {selectedMuscleSubVolumes.relevantSubs.length > 0 && (
          <div className="space-y-3.5 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-200 uppercase tracking-wider flex items-center space-x-1.5">
                <Dna className="w-3.5 h-3.5 text-emerald-400" />
                <span>Arquitectura Regional: {MUSCLE_LIST.find((m) => m.id === selectedMuscle)?.label}</span>
              </span>
              <span className="text-[10px] font-mono text-zinc-500">
                {selectedMuscleSubVolumes.totalSubSets > 0
                  ? `${selectedMuscleSubVolumes.totalSubSets.toFixed(1)} series estimuladas`
                  : 'Sin estímulo aún'}
              </span>
            </div>

            {/* Diagnóstico Regional del Dr. Marcus Vance */}
            {selectedMuscleSubVolumes.diagnostic && (
              <div
                className={`p-3.5 rounded-2xl border flex items-start space-x-3 text-xs ${
                  selectedMuscleSubVolumes.diagnostic.status === 'LAGGING_SUB_MUSCLE'
                    ? 'bg-amber-950/20 border-amber-500/30 text-amber-200'
                    : 'bg-emerald-950/20 border-emerald-500/30 text-emerald-200'
                }`}
              >
                <AlertTriangle
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    selectedMuscleSubVolumes.diagnostic.status === 'LAGGING_SUB_MUSCLE'
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                />
                <div className="space-y-1">
                  <div className="font-bold text-white flex items-center justify-between">
                    <span>{selectedMuscleSubVolumes.diagnostic.title}</span>
                    <span className="text-[10px] font-mono opacity-80">
                      {selectedMuscleSubVolumes.diagnostic.ratioSummary}
                    </span>
                  </div>
                  <p className="text-[11px] opacity-90 leading-relaxed">
                    {selectedMuscleSubVolumes.diagnostic.advice}
                  </p>
                </div>
              </div>
            )}

            {/* Tarjetas de las Cabezas del Músculo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {selectedMuscleSubVolumes.relevantSubs.map((sub) => {
                const subSt = subMuscleOverviewStats[sub.id];
                const sets = subSt?.sets || 0;
                const totalInMuscle = selectedMuscleSubVolumes.totalSubSets || 1;
                const pctOfMuscle = totalInMuscle > 0 ? Math.round((sets / totalInMuscle) * 100) : 0;

                return (
                  <div
                    key={sub.id}
                    className="p-3.5 rounded-2xl bg-zinc-950/80 border border-zinc-800 space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-xs font-bold text-white flex items-center space-x-1.5">
                          <span>{sub.emoji}</span>
                          <span>{sub.shortName}</span>
                        </div>
                        <div className="text-[10px] text-zinc-400 mt-0.5 leading-snug">
                          {sub.functionDescription}
                        </div>
                      </div>
                      <div className="text-right shrink-0 ml-2">
                        <span className="text-sm font-mono font-black text-emerald-400">
                          {sets.toFixed(1)}
                        </span>
                        <span className="text-[9px] text-zinc-500 block font-mono">
                          {pctOfMuscle}% del total
                        </span>
                      </div>
                    </div>

                    <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full"
                        style={{ width: `${Math.min(100, Math.max(5, pctOfMuscle))}%` }}
                      />
                    </div>

                    <div className="text-[10px] font-mono text-zinc-400 pt-1 border-t border-zinc-900 flex items-center justify-between">
                      <span className="truncate text-zinc-400">
                        Top: {subSt?.bestExerciseName || 'Sin registrar'}
                      </span>
                      {subSt?.peak1RM > 0 && (
                        <span className="text-emerald-300 font-bold ml-1">
                          Pico {Math.round(subSt.peak1RM)}kg
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Ejercicios registrados de este músculo */}
        {selectedMuscleData.loggedExercises.length > 0 && (
          <div className="space-y-2.5">
            <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
              Ejercicios Registrados en {MUSCLE_LIST.find((m) => m.id === selectedMuscle)?.label}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {selectedMuscleData.loggedExercises.map((ex) => {
                const exRank = symmetryReport.exerciseRanks[ex.id];
                const rankSpec = exRank ? RANK_TIER_SPECS[exRank.tier] : null;
                return (
                <div
                  key={ex.id}
                  onClick={() => setSelectedExerciseId(ex.id)}
                  className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 hover:border-emerald-500/40 cursor-pointer transition flex items-center justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-white">{ex.name}</span>
                      {exRank && rankSpec && exRank.tier !== 'unranked' && (
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded font-black border ${rankSpec.bgClass} ${rankSpec.textClass} ${rankSpec.borderClass}`}
                        >
                          {exRank.fullLabel}
                        </span>
                      )}
                      {ex.isSecondary && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 font-semibold">
                          Sinergista
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-zinc-400 font-mono mt-0.5">
                      Último: {ex.lastWeight} kg × {ex.lastReps} reps • {ex.sessions} {ex.sessions === 1 ? 'sesión' : 'sesiones'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black font-mono text-emerald-400">
                      {Math.round(ex.peak1RM * 10) / 10} kg
                    </div>
                    <div className="text-[10px] text-zinc-500 font-mono">1RM Pico</div>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Cargas Deducidas por IA desde tu Historial Real para variantes no probadas */}
        {selectedMuscleData.inferredUnlogged.length > 0 && (
          <div className="p-4 rounded-2xl bg-sky-950/20 border border-sky-500/30 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-xs font-bold text-sky-300">
                <Sparkles className="w-4 h-4 text-sky-400" />
                <span>
                  Cargas Deducidas por IA para otros ejercicios de{' '}
                  {MUSCLE_LIST.find((m) => m.id === selectedMuscle)?.label} (según tu historial)
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {selectedMuscleData.inferredUnlogged.map((inf) => (
                <div
                  key={inf.targetExerciseId}
                  className="p-3 rounded-xl bg-zinc-950/90 border border-zinc-800 flex flex-col justify-between space-y-1.5"
                >
                  <div className="text-xs font-bold text-zinc-100">{inf.targetExerciseName}</div>
                  <div className="flex items-baseline space-x-1.5">
                    <span className="text-lg font-black font-mono text-sky-400">
                      ~{inf.recommendedWorkingWeightKg} kg
                    </span>
                    <span className="text-[10px] text-zinc-400">{inf.unitLabel}</span>
                  </div>
                  <div className="text-[10px] text-zinc-500 font-mono">
                    Para {inf.targetRepsMin}–{inf.targetRepsMax} reps @ RIR {inf.targetRIR} (desde {inf.sourceExerciseName})
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      )}

      {/* ==================== SECCIÓN 3: PREDICTOR IA DE CARGAS EQUIVALENTES ==================== */}
      {activeSection === 'predictor' && (
      <div className="bg-zinc-900 border border-sky-500/30 rounded-3xl p-4 sm:p-6 shadow-xl space-y-5">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <Calculator className="w-5 h-5 text-sky-400" />
            <h2 className="text-lg font-bold text-white">
              Predictor Biomecánico IA: ¿Cuánto peso puedo levantar en otro ejercicio?
            </h2>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Calcula cuánto peso deberías usar en cualquier variante (ej. <strong>Aperturas con mancuernas, Cruces en polea, Pec Deck, Press inclinado, Extensión de cuádriceps</strong>) a partir de lo que levantas en un ejercicio conocido. Además, durante el entrenamiento en vivo la app rellena estos pesos automáticamente cuando haces un ejercicio por primera vez.
          </p>
        </div>

        {/* Controles del Ejercicio de Referencia */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 rounded-2xl bg-zinc-950/80 border border-zinc-800">
          <div className="md:col-span-5 space-y-1">
            <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Si en este ejercicio levanto:
            </label>
            <select
              value={simSourceExId}
              onChange={(e) => {
                const newId = e.target.value;
                setSimSourceExId(newId);
                const found = EXERCISE_CATALOG.find((c) => c.id === newId);
                if (found) setSimTargetMuscle(found.primaryMuscle);
              }}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2.5 text-xs font-bold text-white focus:outline-none focus:border-sky-500"
            >
              {EXERCISE_CATALOG.filter((c) => c.category !== 'corporal' && c.category !== 'banda').map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.primaryMuscle})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 space-y-1">
            <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Peso (kg)
            </label>
            <input
              type="number"
              value={simWeight}
              onChange={(e) => setSimWeight(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm font-mono font-bold text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="md:col-span-2 space-y-1">
            <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Reps
            </label>
            <input
              type="number"
              value={simReps}
              onChange={(e) => setSimReps(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm font-mono font-bold text-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="md:col-span-3 space-y-1">
            <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Deducir cargas para:
            </label>
            <select
              value={simTargetMuscle}
              onChange={(e) => setSimTargetMuscle(e.target.value as MuscleGroup)}
              className="w-full bg-zinc-900 border border-sky-500/40 rounded-xl px-3 py-2.5 text-xs font-bold text-sky-300 focus:outline-none focus:border-sky-500"
            >
              {MUSCLE_LIST.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.emoji} Ejercicios de {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Resultados de Transferencia Biomecánica */}
        {simulatorPredictions.source1RM > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-zinc-300">
                1RM Estimado de referencia:{' '}
                <strong className="font-mono text-sky-400">
                  {Math.round(simulatorPredictions.source1RM * 10) / 10} kg
                </strong>
              </span>
              <span className="text-[11px] font-mono text-zinc-500">
                Ajustado por brazo de palanca articular y estabilización unilateral
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {simulatorPredictions.list.map((pred) => (
                <div
                  key={pred.targetExerciseId}
                  className="p-4 rounded-2xl bg-zinc-950/90 border border-zinc-800 hover:border-sky-500/40 transition space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-white">{pred.targetExerciseName}</div>
                      <div className="text-[11px] text-zinc-400">{pred.unitLabel}</div>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-300 border border-sky-500/30 shrink-0">
                      Confianza {pred.confidencePercent}%
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between pt-1">
                    <div className="flex items-baseline space-x-2">
                      <span className="text-2xl font-black font-mono text-sky-400">
                        {pred.recommendedWorkingWeightKg} kg
                      </span>
                      <span className="text-xs font-mono text-zinc-300">
                        × {pred.targetRepsMin}–{pred.targetRepsMax} reps @ RIR {pred.targetRIR}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-zinc-500">
                      (1RM ~{pred.inferred1RMKg} kg)
                    </span>
                  </div>

                  <div className="text-[11px] text-zinc-400 leading-relaxed pt-1 border-t border-zinc-800/80">
                    Rango práctico sugerido: <strong className="text-zinc-200">{pred.weightRangeMinKg} a {pred.weightRangeMaxKg} kg</strong> ({pred.unitLabel}).
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      )}

      {/* ==================== SECCIÓN 4 & 5: RADAR DE ESTANCAMIENTO + HISTORIAL POR EJERCICIO ==================== */}
      {activeSection === 'stagnation' && (
        <>
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 sm:p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="text-lg font-bold text-white">Radar de Estancamiento & Mesetas</h2>
          </div>

          {stagnationReports.length > 0 && (
            <div className="flex items-center space-x-1.5 bg-zinc-950 p-1 rounded-2xl border border-zinc-800 self-start sm:self-auto text-xs font-bold">
              <button
                type="button"
                onClick={() => setRadarFilter('critical')}
                className={`px-3 py-1.5 rounded-xl transition ${
                  radarFilter === 'critical'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Atención ({criticalCount})
              </button>
              <button
                type="button"
                onClick={() => setRadarFilter('progressing')}
                className={`px-3 py-1.5 rounded-xl transition ${
                  radarFilter === 'progressing'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Progresando ({progressingCount})
              </button>
              <button
                type="button"
                onClick={() => setRadarFilter('all')}
                className={`px-3 py-1.5 rounded-xl transition ${
                  radarFilter === 'all'
                    ? 'bg-zinc-800 text-white border border-zinc-700'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Todos ({stagnationReports.length})
              </button>
            </div>
          )}
        </div>

        {stagnationReports.length === 0 ? (
          <div className="text-center py-8 px-4 rounded-2xl bg-zinc-950/40 border border-zinc-800/60 max-w-md mx-auto space-y-3">
            <h3 className="text-sm font-bold text-white">Sin datos de estancamiento todavía</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Completa tu primera sesión de entrenamiento para monitorear mesetas y sobrecarga progresiva.
            </p>
            <button
              onClick={() => onNavigate('active-workout')}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs transition"
            >
              <Dumbbell className="w-3.5 h-3.5" />
              <span>Ir a Entrenar</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="text-center py-6 px-4 rounded-2xl bg-zinc-950/40 border border-zinc-800/60 space-y-1.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 mx-auto" />
            <h3 className="text-sm font-bold text-white">
              {radarFilter === 'critical'
                ? '¡Excelente! Ningún ejercicio presenta estancamiento crítico actualmente'
                : 'No hay ejercicios bajo este filtro'}
            </h3>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredReports.map((report) => (
              <div
                key={report.exerciseId}
                onClick={() => setSelectedExerciseId(report.exerciseId)}
                className={`p-4 rounded-2xl border cursor-pointer transition ${
                  selectedExerciseId === report.exerciseId
                    ? 'bg-zinc-950/90 border-red-500 shadow-lg ring-1 ring-red-500/30'
                    : 'bg-zinc-950/40 border-zinc-800/80 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-white truncate max-w-[200px]">
                    {report.exerciseName}
                  </span>
                  <span
                    className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor: `${report.statusColor}20`,
                      color: report.statusColor,
                      border: `1px solid ${report.statusColor}40`,
                    }}
                  >
                    {report.statusBadgeText}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                  {report.analysisNote}
                </p>
                {report.recommendedInterventions.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-zinc-800 flex items-center justify-between text-xs font-semibold text-red-400">
                    <span>{report.recommendedInterventions[0].title}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ==================== SECCIÓN 5: HISTORIAL DETALLADO POR EJERCICIO ==================== */}
      {selectedAnalysis && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-red-500 uppercase tracking-wider">
                  Historial de Ejercicio
                </span>
                <span
                  className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                  style={{
                    backgroundColor: `${selectedAnalysis.statusColor}20`,
                    color: selectedAnalysis.statusColor,
                    border: `1px solid ${selectedAnalysis.statusColor}40`,
                  }}
                >
                  {selectedAnalysis.statusBadgeText}
                </span>
              </div>
              <h2 className="text-xl font-extrabold text-white mt-1">{selectedExName}</h2>
              {selectedCatalogItem &&
                (() => {
                  const bio = inferBiomechanicalProfile(selectedCatalogItem);
                  return (
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-red-950/80 border border-red-800 text-red-300 uppercase">
                        Patrón: {bio.movementPattern.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-950/80 border border-emerald-800 text-emerald-300">
                        Perfil:{' '}
                        {bio.resistanceProfile === 'lengthened'
                          ? 'Estiramiento'
                          : bio.resistanceProfile === 'shortened'
                          ? 'Acortamiento'
                          : 'Uniforme'}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-purple-950/80 border border-purple-800 text-purple-300">
                        SFR Tier {bio.sfrTier}
                      </span>
                    </div>
                  );
                })()}
            </div>

            {uniqueExerciseIds.length > 1 && (
              <select
                value={selectedExerciseId}
                onChange={(e) => setSelectedExerciseId(e.target.value)}
                className="bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-zinc-200 focus:outline-none focus:border-red-500"
              >
                {uniqueExerciseIds.map((id) => {
                  const item = EXERCISE_CATALOG.find((c) => c.id === id);
                  return (
                    <option key={id} value={id}>
                      {item?.name || id}
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          {exerciseHistory.length > 0 ? (
            <div className="space-y-4">
              {/* Selector de Métrica: Sobrecarga Combinada (Peso + Reps) vs Peso vs Reps */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-1 bg-zinc-950 rounded-2xl border border-zinc-800 text-xs font-bold">
                <span className="px-3 text-zinc-400">Ver evolución en:</span>
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setExerciseMetric('overload')}
                    className={`px-3 py-1.5 rounded-xl transition ${
                      exerciseMetric === 'overload'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Sobrecarga (Peso + Reps)
                  </button>
                  <button
                    type="button"
                    onClick={() => setExerciseMetric('weight')}
                    className={`px-3 py-1.5 rounded-xl transition ${
                      exerciseMetric === 'weight'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Peso Top Set (kg)
                  </button>
                  <button
                    type="button"
                    onClick={() => setExerciseMetric('reps')}
                    className={`px-3 py-1.5 rounded-xl transition ${
                      exerciseMetric === 'reps'
                        ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Reps Top Set
                  </button>
                </div>
              </div>

              <InteractiveTrendChart
                data={progressiveOverloadDiffs.map((diff) => ({
                  label: diff.dateKey.slice(5),
                  value:
                    exerciseMetric === 'overload'
                      ? diff.overloadPct
                      : exerciseMetric === 'weight'
                      ? diff.topW
                      : diff.topR,
                  secondaryText: `Mejor serie: ${diff.topW} kg × ${diff.topR} reps`,
                }))}
                unit={
                  exerciseMetric === 'overload'
                    ? '%'
                    : exerciseMetric === 'weight'
                    ? 'kg'
                    : 'reps'
                }
                isSignedPercent={exerciseMetric === 'overload'}
                accentColor={
                  exerciseMetric === 'overload'
                    ? 'emerald'
                    : exerciseMetric === 'weight'
                    ? 'amber'
                    : 'red'
                }
                emptyMessage="Sin registros en este ejercicio."
              />

              {/* Registro Sesión a Sesión de Sobrecarga Progresiva Real (Top Set Real) */}
              <div className="space-y-2 pt-2 border-t border-zinc-800">
                <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider block">
                  Mejor Serie Real por Sesión (Peso × Reps)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {progressiveOverloadDiffs.map((diff, dIdx) => (
                    <div
                      key={dIdx}
                      className="p-3 rounded-2xl bg-zinc-950/80 border border-zinc-800/80 flex flex-col justify-between space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-zinc-400">{diff.dateKey}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            diff.color === 'emerald'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : diff.color === 'amber'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : diff.color === 'rose'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                          }`}
                        >
                          {diff.label}
                        </span>
                      </div>
                      <div className="flex items-baseline space-x-2">
                        <span className="text-lg font-black font-mono text-white">
                          {diff.topW} kg
                        </span>
                        <span className="text-sm font-bold text-zinc-300">
                          × {diff.topR} reps
                        </span>
                        {diff.topSetRir !== undefined && (
                          <span className="text-[10px] font-mono text-zinc-500">
                            (RIR {diff.topSetRir})
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-mono text-zinc-500">
                        {diff.workingSetsCount || 1} series • {diff.overloadPct >= 0 ? `+${diff.overloadPct}%` : `${diff.overloadPct}%`} vs inicio
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {selectedAnalysis.recommendedInterventions.length > 0 && (
                <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 space-y-2">
                  <div className="flex items-center space-x-2 text-red-400 text-xs font-bold uppercase tracking-wider">
                    <Sparkles className="w-4 h-4" />
                    <span>Intervención Científica Sugerida</span>
                  </div>
                  {selectedAnalysis.recommendedInterventions.map((interv, iIdx) => (
                    <div key={iIdx} className="text-xs space-y-1">
                      <h4 className="font-bold text-zinc-200">{interv.title}</h4>
                      <p className="text-zinc-300 leading-relaxed">{interv.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8 px-4 rounded-2xl bg-zinc-950/40 border border-zinc-800/60 max-w-md mx-auto space-y-2">
              <TrendingUp className="w-6 h-6 text-red-500 mx-auto" />
              <h3 className="text-sm font-bold text-white">Sin series registradas en este ejercicio</h3>
            </div>
          )}
        </div>
      )}
        </>
      )}
    </div>
  );
};
