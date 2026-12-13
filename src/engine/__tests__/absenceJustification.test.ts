import { describe, it, expect, beforeEach, vi } from 'vitest';
import { analyzeWeeklyTrainingState } from '../sessionFusionEngine';
import {
  getAbsenceJustifications,
  saveAbsenceJustification,
  removeAbsenceJustification,
  exportBackupData,
  importBackupData,
} from '../../storage/storage';
import { Routine, CompletedDayLog, AbsenceJustification } from '../../types';

const sampleRoutine: Routine = {
  id: 'r_test',
  name: 'PPL 5 días',
  days: [
    { id: 'push_1', name: 'Lunes – Push 1', exercises: [] },
    { id: 'pull_1', name: 'Martes – Pull 1', exercises: [] },
    { id: 'legs_1', name: 'Miércoles – Legs', exercises: [] },
  ],
};

describe('Justificación de Faltas (AbsenceJustification)', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
      clear: () => store.clear(),
    });
  });

  it('marca enfermedad y gim_cerrado como EXCUSED (sin inflar missedCount)', () => {
    // Jueves 10 de diciembre de 2026 (semana Lun 07/12 – Dom 13/12)
    const thursday = new Date(2026, 11, 10, 15, 0, 0);
    const history: CompletedDayLog[] = [
      {
        id: 'c1',
        routineId: 'r_test',
        dayId: 'push_1',
        dayName: 'Lunes – Push 1',
        date: '2026-12-07T20:00:00.000Z',
        dateKey: '2026-12-07',
        primaryMuscles: ['pecho'],
        totalSets: 12,
        completedExerciseIds: [],
      },
    ];
    const justifications: AbsenceJustification[] = [
      {
        dateKey: '2026-12-08',
        reason: 'gim_cerrado',
        note: 'Feriado 8 de diciembre',
        createdAt: '2026-12-08T12:00:00.000Z',
      },
      {
        dateKey: '2026-12-09',
        reason: 'enfermedad',
        note: 'Fiebre',
        createdAt: '2026-12-09T12:00:00.000Z',
      },
    ];

    const res = analyzeWeeklyTrainingState(sampleRoutine, history, thursday, justifications);

    expect(res.completedCount).toBe(1);
    expect(res.excusedCount).toBe(2);
    expect(res.missedCount).toBe(0);

    const tue = res.daysTimeline.find((d) => d.dateKey === '2026-12-08');
    const wed = res.daysTimeline.find((d) => d.dateKey === '2026-12-09');
    expect(tue?.status).toBe('EXCUSED');
    expect(tue?.label).toContain('Feriado 8 de diciembre');
    expect(wed?.status).toBe('EXCUSED');
    expect(wed?.label).toContain('Fiebre');
  });

  it('mantiene ausencia_real como MISSED (rose) contando como falta real', () => {
    const thursday = new Date(2026, 11, 10, 15, 0, 0);
    const history: CompletedDayLog[] = [
      {
        id: 'c1',
        routineId: 'r_test',
        dayId: 'push_1',
        dayName: 'Lunes – Push 1',
        date: '2026-12-07T20:00:00.000Z',
        dateKey: '2026-12-07',
        primaryMuscles: ['pecho'],
        totalSets: 12,
        completedExerciseIds: [],
      },
    ];
    const justifications: AbsenceJustification[] = [
      {
        dateKey: '2026-12-08',
        reason: 'ausencia_real',
        note: 'Paja total',
        createdAt: '2026-12-08T22:00:00.000Z',
      },
    ];

    const res = analyzeWeeklyTrainingState(sampleRoutine, history, thursday, justifications);
    const tue = res.daysTimeline.find((d) => d.dateKey === '2026-12-08');

    expect(tue?.status).toBe('MISSED');
    expect(tue?.badgeColor).toBe('rose');
    expect(res.missedCount).toBeGreaterThanOrEqual(1);
    expect(res.excusedCount).toBe(0);
  });

  it('persiste, elimina y respalda justificaciones en export/import JSON', () => {
    saveAbsenceJustification('2026-12-08', 'gim_cerrado', 'Feriado');
    saveAbsenceJustification('2026-12-09', 'enfermedad', 'Gripe');
    expect(getAbsenceJustifications()).toHaveLength(2);

    const exported = exportBackupData();
    removeAbsenceJustification('2026-12-08');
    expect(getAbsenceJustifications()).toHaveLength(1);

    const ok = importBackupData(exported);
    expect(ok).toBe(true);
    expect(getAbsenceJustifications()).toHaveLength(2);
    expect(getAbsenceJustifications()[0].reason).toBe('gim_cerrado');
  });
});
