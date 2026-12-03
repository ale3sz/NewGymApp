import { describe, it, expect } from 'vitest';
import { computeMuscleStats, isLogInCurrentWeek } from '../../hooks/useMuscleStats';
import { SavedSession } from '../../storage/storage';
import { Routine } from '../../types';

const makeWorkingSets = (count: number, isDeload = false) =>
  Array.from({ length: count }, (_, i) => ({
    setNumber: i + 1,
    weightKg: 60,
    repsCompleted: 10,
    rirLogged: isDeload ? 3 : 1,
    isWarmup: false,
    isDeload,
  }));

describe('computeMuscleStats — Objetivo Semanal & Déficits Accionables', () => {
  // Jueves 3 de diciembre de 2026 (semana Lun 30/11 – Dom 06/12)
  const thursdayNow = new Date(2026, 11, 3, 14, 0, 0);

  it('cuenta series reales 1:1 incluso si la sesión se registró en descarga (sin recortar a 0.5x)', () => {
    const logs: SavedSession[] = [
      {
        id: 's1',
        date: '2026-11-30T20:00:00.000Z',
        dateKey: '2026-11-30',
        exerciseId: 'press_plano_barra',
        isDeload: true,
        sets: makeWorkingSets(5, true),
      },
    ];

    const res = computeMuscleStats(logs, [], thursdayNow);
    const pecho = res.weeklyDeficits.find((d) => d.muscleGroup === 'pecho');

    expect(res.hasDeloadSetsThisWeek).toBe(true);
    expect(pecho).toBeDefined();
    expect(pecho!.directSets).toBe(5);
    expect(pecho!.currentSets).toBe(5);
    expect(pecho!.deficitSets).toBe(9); // 14 - 5 = 9 (entero, nunca 11.5)
  });

  it('resuelve ejercicios personalizados desde las rutinas del usuario sin volcarlos a pecho', () => {
    const customRoutine: Routine = {
      id: 'r1',
      name: 'Rutina Custom',
      days: [
        {
          id: 'd1',
          name: 'Pull',
          exercises: [
            {
              id: 'mi_remo_custom_xyz',
              name: 'Mi Remo Especial en Polea',
              primaryMuscle: 'espalda',
              category: 'polea',
              targetRepsMin: 8,
              targetRepsMax: 10,
              targetRIR: 1,
            },
          ],
        },
      ],
    };

    const logs: SavedSession[] = [
      {
        id: 's2',
        date: '2026-12-01T20:00:00.000Z',
        dateKey: '2026-12-01',
        exerciseId: 'mi_remo_custom_xyz',
        sets: makeWorkingSets(4),
      },
    ];

    const res = computeMuscleStats(logs, [customRoutine], thursdayNow);
    const espalda = res.weeklyDeficits.find((d) => d.muscleGroup === 'espalda');
    const pecho = res.weeklyDeficits.find((d) => d.muscleGroup === 'pecho');

    expect(espalda!.directSets).toBe(4);
    expect(pecho!.directSets).toBe(0);
  });

  it('filtra correctamente la semana local (Lun–Dom) sin perder entrenamientos del lunes por desfase UTC', () => {
    const mondayLog: SavedSession = {
      id: 'mon',
      date: '2026-11-30',
      dateKey: '2026-11-30',
      exerciseId: 'press_plano_barra',
      sets: makeWorkingSets(3),
    };
    const prevSundayLog: SavedSession = {
      id: 'sun',
      date: '2026-11-29',
      dateKey: '2026-11-29',
      exerciseId: 'press_plano_barra',
      sets: makeWorkingSets(3),
    };

    expect(isLogInCurrentWeek(mondayLog, thursdayNow)).toBe(true);
    expect(isLogInCurrentWeek(prevSundayLog, thursdayNow)).toBe(false);
  });

  it('devuelve déficits enteros accionables, etiquetas con tilde y omite accesorios no incluidos en la rutina', () => {
    const logs: SavedSession[] = [
      {
        id: 's3',
        date: '2026-12-02T19:00:00.000Z',
        dateKey: '2026-12-02',
        exerciseId: 'press_plano_barra',
        sets: makeWorkingSets(3),
      },
    ];

    const res = computeMuscleStats(logs, [], thursdayNow);

    // Todos los déficits deben ser enteros (nunca 12.7 ni 8.8)
    for (const d of res.weeklyDeficits) {
      expect(Number.isInteger(d.deficitSets)).toBe(true);
      expect((d.currentSets * 2) % 1).toBe(0); // múltiplos de 0.5
    }

    const gluteos = res.weeklyDeficits.find((d) => d.muscleGroup === 'gluteos');
    const triceps = res.weeklyDeficits.find((d) => d.muscleGroup === 'triceps');
    expect(gluteos?.label).toBe('Glúteos');
    expect(triceps?.label).toBe('Tríceps');

    // Sin rutina que pida aductores/antebrazos, no deben inflar el conteo de grupos pendientes
    expect(res.weeklyDeficits.find((d) => d.muscleGroup === 'aductores')).toBeUndefined();
    expect(res.weeklyDeficits.find((d) => d.muscleGroup === 'antebrazos')).toBeUndefined();
    expect(res.weeklyDeficits.length).toBe(8);
  });
});
