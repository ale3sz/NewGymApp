import { useState, useEffect, useCallback, useRef } from 'react';
import { SetLog } from '../types';
import {
  getActiveWorkoutDraft,
  saveActiveWorkoutDraft,
  clearActiveWorkoutDraft,
  hasRecentActiveWorkoutDraft,
} from '../storage/storage';

export function useSessionDraft(
  routineId?: string | null,
  dayId?: string | null,
  completedSets?: Record<string, SetLog[]>,
  onRestoreDraft?: (restoredSets: Record<string, SetLog[]>) => void
) {
  const [draftRestoredNotification, setDraftRestoredNotification] = useState<boolean>(false);
  const isFinalizedRef = useRef<boolean>(false);
  const latestSetsRef = useRef(completedSets);
  latestSetsRef.current = completedSets;

  const routineIdRef = useRef(routineId);
  routineIdRef.current = routineId;

  const dayIdRef = useRef(dayId);
  if (dayIdRef.current !== dayId) {
    // Al cambiar a un nuevo día de entrenamiento, rehabilitar el guardado de borradores
    isFinalizedRef.current = false;
  }
  dayIdRef.current = dayId;

  // Intentar restaurar borrador cuando se define un dayId explícito y coincide con el borrador no finalizado
  useEffect(() => {
    if (!dayId || isFinalizedRef.current) return;
    const draft = getActiveWorkoutDraft();
    if (!draft || !draft.completedSets) return;

    const totalSets = Object.values(draft.completedSets).reduce((sum, s) => sum + (s?.length || 0), 0);
    if (totalSets === 0) return;

    // Verificar que sea un borrador reciente (menos de 18 horas)
    const draftTime = new Date(draft.timestamp).getTime();
    if (isNaN(draftTime) || Date.now() - draftTime > 18 * 60 * 60 * 1000) return;

    // Restaurar únicamente si el día coincide exactamente
    if (draft.dayId === dayId && onRestoreDraft) {
      onRestoreDraft(draft.completedSets);
      setDraftRestoredNotification(true);
    }
  }, [routineId, dayId]);

  // Guardado continuo automático ante cualquier cambio en el estado de series (bloqueado si la sesión ya se finalizó)
  useEffect(() => {
    if (isFinalizedRef.current) return;
    if (!routineId || !dayId || !completedSets) return;

    const totalSets = Object.values(completedSets).reduce((sum, s) => sum + (s?.length || 0), 0);
    if (totalSets > 0) {
      saveActiveWorkoutDraft({
        routineId,
        dayId,
        completedSets,
        timestamp: new Date().toISOString(),
      });
    }
  }, [routineId, dayId, completedSets]);

  // Guardado de emergencia ante ciclo de vida móvil (pagehide, visibilitychange, beforeunload)
  useEffect(() => {
    const flushToStorage = () => {
      if (isFinalizedRef.current) return;
      const rId = routineIdRef.current;
      const dId = dayIdRef.current;
      const sets = latestSetsRef.current;
      if (!rId || !dId || !sets) return;

      const totalSets = Object.values(sets).reduce((sum, s) => sum + (s?.length || 0), 0);
      if (totalSets > 0) {
        saveActiveWorkoutDraft({
          routineId: rId,
          dayId: dId,
          completedSets: sets,
          timestamp: new Date().toISOString(),
        });
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushToStorage();
      }
    };

    window.addEventListener('pagehide', flushToStorage);
    window.addEventListener('beforeunload', flushToStorage);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('pagehide', flushToStorage);
      window.removeEventListener('beforeunload', flushToStorage);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const saveDraftNow = useCallback((overrideSets?: Record<string, SetLog[]>) => {
    isFinalizedRef.current = false;
    const rId = routineIdRef.current;
    const dId = dayIdRef.current;
    const sets = overrideSets || latestSetsRef.current;
    if (!rId || !dId || !sets) return;

    const totalSets = Object.values(sets).reduce((sum, s) => sum + (s?.length || 0), 0);
    if (totalSets > 0) {
      saveActiveWorkoutDraft({
        routineId: rId,
        dayId: dId,
        completedSets: sets,
        timestamp: new Date().toISOString(),
      });
    } else {
      clearActiveWorkoutDraft();
    }
  }, []);

  const clearDraft = useCallback(() => {
    isFinalizedRef.current = true;
    clearActiveWorkoutDraft();
    setDraftRestoredNotification(false);
  }, []);

  const dismissNotification = useCallback(() => {
    setDraftRestoredNotification(false);
  }, []);

  return {
    draftRestoredNotification,
    dismissNotification,
    clearDraft,
    saveDraftNow,
  };
}
