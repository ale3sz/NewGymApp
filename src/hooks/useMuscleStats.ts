import { useMemo } from 'react';
import { SavedSession } from '../storage/storage';
import { MuscleGroup, AnatomicalSubMuscle, Routine } from '../types';
import { resolveCatalogExercise } from '../data/exerciseCatalog';
import { estimateAutoregulated1RM } from '../utils/formulas';
import {
  ANATOMICAL_SUB_MUSCLES,
  getAnatomicalActivation,
  getUnifiedMuscleVolume,
} from '../engine/anatomicalEngine';

export interface ParentMuscleStat {
  muscle: MuscleGroup;
  sets: number;
  directSets: number;
  secondarySets: number;
  tonnage: number;
  peak1RM: number;
  bestExerciseName: string;
  weeklyTarget: number;
  weeklyPendingSets: number;
}

export interface SubMuscleStat {
  id: AnatomicalSubMuscle;
  parentGroup: MuscleGroup;
  name: string;
  shortName: string;
  emoji: string;
  sets: number;
  tonnage: number;
  directSets: number;
  fractionSets: number;
  peak1RM: number;
  bestExerciseName: string;
}

export interface MuscleDeficitItem {
  muscleGroup: MuscleGroup;
  subMuscleId?: AnatomicalSubMuscle;
  label: string;
  currentSets: number;
  directSets: number;
  indirectSets: number;
  targetSets: number;
  deficitSets: number;
  urgency: 'HIGH' | 'MEDIUM' | 'OPTIMAL';
}

const WEEKLY_TARGETS: Record<MuscleGroup, number> = {
  pecho: 14,
  espalda: 16,
  cuadriceps: 14,
  femorales: 12,
  gluteos: 12,
  hombros: 14,
  biceps: 10,
  triceps: 10,
  pantorrillas: 8,
  abdomen: 6,
  antebrazos: 6,
  aductores: 6,
  cuerpo_completo: 12,
  cardio: 4,
};

const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  pecho: 'Pecho',
  espalda: 'Espalda',
  cuadriceps: 'Cuádriceps',
  femorales: 'Femorales',
  gluteos: 'Glúteos',
  hombros: 'Hombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  pantorrillas: 'Pantorrillas',
  abdomen: 'Abdomen',
  antebrazos: 'Antebrazos',
  aductores: 'Aductores',
  cuerpo_completo: 'Cuerpo Completo',
  cardio: 'Cardio',
};

const CORE_HYPERTROPHY_GROUPS: MuscleGroup[] = [
  'pecho',
  'espalda',
  'cuadriceps',
  'femorales',
  'gluteos',
  'hombros',
  'biceps',
  'triceps',
];

function roundToHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

function getLocalWeekBounds(now: Date): { monday: Date; nextMonday: Date; sunday: Date } {
  const dayOfWeek = now.getDay();
  const distToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + distToMon, 0, 0, 0, 0);
  const nextMonday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7, 0, 0, 0, 0);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 23, 59, 59, 999);
  return { monday, nextMonday, sunday };
}

function formatShortDay(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}`;
}

export function isLogInCurrentWeek(log: SavedSession, now: Date = new Date()): boolean {
  const { monday, nextMonday } = getLocalWeekBounds(now);

  // Prefer dateKey (YYYY-MM-DD in user's local calendar) to avoid UTC offset shifts
  if (log.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(log.dateKey)) {
    const [y, m, d] = log.dateKey.split('-').map(Number);
    const localDate = new Date(y, m - 1, d, 12, 0, 0, 0);
    return localDate.getTime() >= monday.getTime() && localDate.getTime() < nextMonday.getTime();
  }

  // Handle date-only strings in log.date safely in local time
  if (log.date && /^\d{4}-\d{2}-\d{2}$/.test(log.date)) {
    const [y, m, d] = log.date.split('-').map(Number);
    const localDate = new Date(y, m - 1, d, 12, 0, 0, 0);
    return localDate.getTime() >= monday.getTime() && localDate.getTime() < nextMonday.getTime();
  }

  const ts = new Date(log.date).getTime();
  if (Number.isNaN(ts)) return false;
  return ts >= monday.getTime() && ts < nextMonday.getTime();
}

export function computeMuscleStats(
  rawLogs: SavedSession[],
  routines: Routine[] = [],
  now: Date = new Date()
) {
  // Índice de ejercicios de rutinas del usuario para no perder ejercicios personalizados
  const routineExerciseMap = new Map<
    string,
    {
      id: string;
      name: string;
      primaryMuscle: MuscleGroup;
      category?: string;
      baseMovement?: string;
      movementPattern?: any;
      goal?: 'fuerza' | 'hipertrofia' | 'auto';
    }
  >();

  const routineTargetedMuscles = new Set<MuscleGroup>();

  for (const r of routines) {
    for (const d of r.days || []) {
      for (const ex of d.exercises || []) {
        if (ex.primaryMuscle) {
          routineTargetedMuscles.add(ex.primaryMuscle);
        }
        if (!routineExerciseMap.has(ex.id)) {
          routineExerciseMap.set(ex.id, {
            id: ex.id,
            name: ex.name,
            primaryMuscle: ex.primaryMuscle,
            category: ex.category,
            baseMovement: ex.baseMovement || ex.name,
            movementPattern: ex.movementPattern,
            goal: ex.goal,
          });
        }
      }
    }
  }

  const resolveExercise = (exerciseId: string) => {
    const fromCatalog = resolveCatalogExercise(exerciseId);
    const fromRoutine = routineExerciseMap.get(exerciseId);
    if (fromCatalog) {
      return fromRoutine ? { ...fromCatalog, goal: fromRoutine.goal } : fromCatalog;
    }
    if (fromRoutine) return fromRoutine;
    return {
      id: exerciseId,
      name: exerciseId,
      primaryMuscle: 'pecho' as MuscleGroup,
      category: 'barra',
    };
  };

  // 1. Recopilar items históricos con ejercicios resueltos
  const exerciseItems: {
    exercise: {
      id: string;
      name: string;
      primaryMuscle: MuscleGroup;
      category?: string;
      baseMovement?: string;
      movementPattern?: any;
      goal?: 'fuerza' | 'hipertrofia' | 'auto';
    };
    workingSets: number;
    sessionSets: { weightKg: number; repsCompleted: number; rirLogged?: number }[];
  }[] = [];

  const { monday, sunday } = getLocalWeekBounds(now);
  const weekRangeLabel = `Lun ${formatShortDay(monday)} – Dom ${formatShortDay(sunday)}`;
  const thisWeekLogs = rawLogs.filter((l) => isLogInCurrentWeek(l, now));

  for (const log of rawLogs) {
    const cat = resolveExercise(log.exerciseId);
    const workingSets = (log.sets || []).filter((s) => !s.isWarmup && s.repsCompleted > 0);
    if (workingSets.length === 0) continue;

    const isDeloadSession = Boolean(log.isDeload) || workingSets.every((s) => s.isDeload);

    exerciseItems.push({
      exercise: cat,
      // Para historial general, contabilizamos series reales ejecutadas (sin penalizar fuerza ni descarga)
      workingSets: workingSets.length,
      sessionSets: isDeloadSession ? [] : workingSets.filter((s) => !s.isDeload),
    });
  }

  // 2. Unificar cómputo de volumen con la Single Source of Truth anatómica
  const unified = getUnifiedMuscleVolume(
    exerciseItems.map((item) => ({
      exercise: { ...item.exercise, goal: 'hipertrofia' },
      workingSets: item.workingSets,
    }))
  );

  // Cómputo semanal específico: series reales ejecutadas esta semana (Lun–Dom)
  let hasDeloadSetsThisWeek = false;
  const weeklyExerciseItems = thisWeekLogs
    .map((log) => {
      const cat = resolveExercise(log.exerciseId);
      const working = (log.sets || []).filter((s) => !s.isWarmup && s.repsCompleted > 0);
      if (working.length === 0) return null;
      if (Boolean(log.isDeload) || working.some((s) => s.isDeload)) {
        hasDeloadSetsThisWeek = true;
      }
      return {
        // Contamos cada serie efectiva real 1:1 para que coincida con lo que el atleta ejecutó en el gym
        exercise: { ...cat, goal: 'hipertrofia' as const },
        workingSets: working.length,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const weeklyUnified = getUnifiedMuscleVolume(weeklyExerciseItems);

  // 3. Métricas acumuladas por grupo principal
  const allMuscleGroups: MuscleGroup[] = [
    'pecho',
    'espalda',
    'cuadriceps',
    'femorales',
    'gluteos',
    'hombros',
    'biceps',
    'triceps',
    'pantorrillas',
    'abdomen',
    'aductores',
    'antebrazos',
  ];

  const parentStats: Record<MuscleGroup, ParentMuscleStat> = {} as any;
  const weeklyBreakdown: Record<
    MuscleGroup,
    { directSets: number; indirectSets: number; totalSets: number }
  > = {} as any;

  allMuscleGroups.forEach((mg) => {
    const parentData = unified.byParentGroup[mg] || { directSets: 0, indirectSets: 0, totalSets: 0 };
    const weeklyData = weeklyUnified.byParentGroup[mg] || { directSets: 0, indirectSets: 0, totalSets: 0 };
    const target = WEEKLY_TARGETS[mg] || 10;

    const directRounded = Math.round(weeklyData.directSets);
    const indirectRounded = roundToHalf(weeklyData.indirectSets);
    const doneThisWeek = roundToHalf(directRounded + indirectRounded);
    const deficit = Math.max(0, Math.round(target - doneThisWeek));

    weeklyBreakdown[mg] = {
      directSets: directRounded,
      indirectSets: indirectRounded,
      totalSets: doneThisWeek,
    };

    // Calcular tonelaje y e1RM máximo para este músculo
    let tonnage = 0;
    let peak1RM = 0;
    let bestExerciseName = '';

    for (const item of exerciseItems) {
      if (item.exercise.primaryMuscle === mg) {
        for (const s of item.sessionSets) {
          tonnage += s.weightKg * s.repsCompleted;
          const e1 = estimateAutoregulated1RM(s.weightKg, s.repsCompleted, s.rirLogged).e1rm;
          if (e1 > peak1RM) {
            peak1RM = e1;
            bestExerciseName = item.exercise.name;
          }
        }
      }
    }

    parentStats[mg] = {
      muscle: mg,
      sets: parentData.totalSets,
      directSets: parentData.directSets,
      secondarySets: parentData.indirectSets,
      tonnage: Math.round(tonnage),
      peak1RM: Math.round(peak1RM * 10) / 10,
      bestExerciseName: bestExerciseName || 'Sin registro',
      weeklyTarget: target,
      weeklyPendingSets: deficit,
    };
  });

  // 4. Métricas por sub-músculo (26 sub-cabezas)
  const subMuscleStats: Record<AnatomicalSubMuscle, SubMuscleStat> = {} as any;

  for (const spec of ANATOMICAL_SUB_MUSCLES) {
    const sets = Math.round((unified.bySubMuscle[spec.id] || 0) * 10) / 10;
    let tonnage = 0;
    let peak1RM = 0;
    let bestExerciseName = '';
    let directCount = 0;

    for (const item of exerciseItems) {
      const act = getAnatomicalActivation(item.exercise);
      const factor = act[spec.id] || 0;
      if (factor > 0) {
        if (factor >= 0.9) {
          directCount += item.workingSets;
          bestExerciseName = item.exercise.name;
        }
        for (const s of item.sessionSets) {
          tonnage += s.weightKg * s.repsCompleted * factor;
          const current1RM = estimateAutoregulated1RM(s.weightKg, s.repsCompleted, s.rirLogged ?? 2).e1rm;
          if (current1RM > peak1RM) {
            peak1RM = current1RM;
            if (factor >= 0.7) {
              bestExerciseName = item.exercise.name;
            }
          }
        }
      }
    }

    subMuscleStats[spec.id] = {
      id: spec.id,
      parentGroup: spec.parentGroup,
      name: spec.name,
      shortName: spec.shortName,
      emoji: spec.emoji,
      sets,
      tonnage: Math.round(tonnage),
      directSets: directCount,
      fractionSets: Math.max(0, Math.round((sets - directCount) * 10) / 10),
      peak1RM: Math.round(peak1RM * 10) / 10,
      bestExerciseName: bestExerciseName || 'Co-activación general',
    };
  }

  // 5. Lista priorizada de déficits semanales accionables
  // Incluimos los 8 grupos principales + grupos accesorios solo si están en las rutinas o tienen volumen esta semana
  const weeklyDeficits: MuscleDeficitItem[] = [];

  allMuscleGroups.forEach((mg) => {
    const stat = parentStats[mg];
    const wb = weeklyBreakdown[mg];
    const isRelevant =
      CORE_HYPERTROPHY_GROUPS.includes(mg) ||
      routineTargetedMuscles.has(mg) ||
      wb.totalSets > 0;

    if (stat && isRelevant && stat.weeklyPendingSets > 0) {
      const urgency = stat.weeklyPendingSets >= stat.weeklyTarget * 0.6 ? 'HIGH' : 'MEDIUM';
      weeklyDeficits.push({
        muscleGroup: mg,
        label: MUSCLE_LABELS[mg] || mg.charAt(0).toUpperCase() + mg.slice(1),
        currentSets: wb.totalSets,
        directSets: wb.directSets,
        indirectSets: wb.indirectSets,
        targetSets: stat.weeklyTarget,
        deficitSets: stat.weeklyPendingSets,
        urgency,
      });
    }
  });

  weeklyDeficits.sort((a, b) => b.deficitSets - a.deficitSets);

  return {
    parentStats,
    subMuscleStats,
    weeklyDeficits,
    weekRangeLabel,
    hasDeloadSetsThisWeek,
    totalWorkingSetsTracked: exerciseItems.reduce((acc, i) => acc + i.workingSets, 0),
  };
}

export function useMuscleStats(rawLogs: SavedSession[], routines: Routine[] = []) {
  return useMemo(() => computeMuscleStats(rawLogs, routines), [rawLogs, routines]);
}
