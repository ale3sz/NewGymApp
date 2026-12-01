import { Exercise, SetLog, GymEquipmentProfile } from '../types';
import { predictNextSetReps, solveOptimalNextSetWeight } from './bayesianFatigueEngine';
import { quantizeEquipmentWeight } from '../utils/weightQuantization';
import { getExerciseCustomWeightStep } from '../storage/storage';

export type NextSetAction = 'MAINTAIN' | 'DROP_WEIGHT' | 'INCREASE_WEIGHT' | 'COMPLETED';

export interface NextSetObjective {
  nextSetNumber: number;
  action: NextSetAction;
  recommendedWeightKg: number;
  targetRepsMin: number;
  targetRepsMax: number;
  targetReps: number;
  targetRIR: number;
  badgeLabel: string;
  badgeColor: 'emerald' | 'amber' | 'rose' | 'sky' | 'red';
  headline: string;
  advice: string;
  isDeloadDrop: boolean;
  predictedReps?: number;
  confidencePercent?: number;
  modelBasisExplanation?: string;
}

/**
 * Calcula el siguiente peso superior disponible según la categoría y perfil de equipamiento
 */
export function getNextHigherWeight(
  currentWeight: number,
  category: string,
  equipment?: GymEquipmentProfile,
  customStepKg?: number | null
): number {
  if (customStepKg !== undefined && customStepKg !== null && customStepKg > 0 && isFinite(customStepKg)) {
    return quantizeEquipmentWeight(currentWeight + 0.05, category, equipment, 'up', customStepKg);
  }
  if (category === 'mancuerna') {
    const dumbbells = [...(equipment?.availableDumbbellsKg || [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40])].sort((a, b) => a - b);
    const higher = dumbbells.find(w => w > currentWeight);
    return higher !== undefined ? higher : currentWeight + 2;
  }
  // En polea, máquina o barra: calcular salto ascendente con cuantización estricta
  return quantizeEquipmentWeight(currentWeight + 0.1, category, equipment, 'up');
}

/**
 * Calcula el siguiente peso inferior según la categoría y equipamiento (Back-off set)
 */
export function getNextLowerWeight(
  currentWeight: number,
  category: string,
  equipment?: GymEquipmentProfile,
  customStepKg?: number | null
): number {
  if (customStepKg !== undefined && customStepKg !== null && customStepKg > 0 && isFinite(customStepKg)) {
    return quantizeEquipmentWeight(Math.max(0, currentWeight - 0.05), category, equipment, 'down', customStepKg);
  }
  if (category === 'mancuerna') {
    const dumbbells = [...(equipment?.availableDumbbellsKg || [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40])].sort((a, b) => b - a);
    const lower = dumbbells.find(w => w < currentWeight);
    return lower !== undefined ? lower : Math.max(0, currentWeight - 2);
  }
  return quantizeEquipmentWeight(currentWeight - 0.1, category, equipment, 'down');
}

/**
 * COACH BIOMECÁNICO EN VIVO (Dr. Marcus Vance, CSCS)
 * 
 * Evalúa la serie recién registrada y prescribe en tiempo real:
 * 1. Subida inmediata de peso (Carga demasiado liviana / repeticiones o RIR excesivos en CUALQUIER serie).
 * 2. Bajada inmediata de peso (Back-off táctico por colapso prematuro o RIR 0 no deseado).
 * 3. Mantenimiento de carga (Ventana óptima de hipertrofia).
 * 4. Resumen al completar volumen con recomendación para serie extra o próxima sesión.
 */
export function evaluateNextSetObjective(
  exercise: Exercise,
  completedSets: SetLog[],
  targetSetsCount: number = 3,
  equipment?: GymEquipmentProfile,
  acuteModifier: number = 1.0,
  restSeconds: number = 90,
  crossMuscleFatigueFactor?: number,
  isDeloadMode: boolean = false
): NextSetObjective {
  const workingSets = completedSets.filter((s) => !s.isWarmup);
  const currentSetCount = workingSets.length;
  const nextSetNumber = currentSetCount + 1;
  const effectiveTargetSets = targetSetsCount || exercise.targetSets || 3;
  const effectiveTargetRIR = isDeloadMode ? Math.max(3, exercise.targetRIR) : exercise.targetRIR;

  // 1. Caso: Sin series registradas aún
  if (completedSets.length === 0) {
    return {
      nextSetNumber: 1,
      action: 'MAINTAIN',
      recommendedWeightKg: 0,
      targetRepsMin: exercise.targetRepsMin,
      targetRepsMax: exercise.targetRepsMax,
      targetReps: exercise.targetRepsMin,
      targetRIR: effectiveTargetRIR,
      badgeLabel: isDeloadMode ? 'MODO DESCARGA • SERIE 1 CONTROLADA' : 'SERIE 1: CALIBRACIÓN BASE',
      badgeColor: isDeloadMode ? 'sky' : 'red',
      headline: isDeloadMode
        ? 'Serie 1 de Descarga: Técnica impecable y baja fatiga'
        : 'Serie 1: Apertura con técnica estricta',
      advice: isDeloadMode
        ? `Estás en Semana de Descarga. Usa la carga reducida buscando ${exercise.targetRepsMin}–${exercise.targetRepsMax} reps fluidas dejando ${effectiveTargetRIR} reps en reserva (RIR ${effectiveTargetRIR}).`
        : `Inicia con tu carga objetivo buscando entre ${exercise.targetRepsMin} y ${exercise.targetRepsMax} reps. Detén la serie dejando ${effectiveTargetRIR} reps en reserva (RIR ${effectiveTargetRIR}).`,
      isDeloadDrop: false,
    };
  }

  const customStep = getExerciseCustomWeightStep(exercise.id);

  // 1b. Caso: Solo se registraron series de aproximación / calentamiento (0 series efectivas aún)
  if (workingSets.length === 0) {
    const lastWarmup = completedSets[completedSets.length - 1];
    const suggestedWorkWeight = quantizeEquipmentWeight(
      lastWarmup.weightKg / 0.75,
      exercise.category,
      equipment,
      'nearest',
      customStep
    );
    return {
      nextSetNumber: 1,
      action: 'INCREASE_WEIGHT',
      recommendedWeightKg: Math.max(getNextHigherWeight(lastWarmup.weightKg, exercise.category, equipment, customStep), suggestedWorkWeight),
      targetRepsMin: exercise.targetRepsMin,
      targetRepsMax: exercise.targetRepsMax,
      targetReps: exercise.targetRepsMin,
      targetRIR: effectiveTargetRIR,
      badgeLabel: 'CALENTAMIENTO LISTO • INICIAR SERIE 1 EFECTIVA',
      badgeColor: isDeloadMode ? 'sky' : 'emerald',
      headline: 'Potenciación neuronal completada (0 fatiga acumulada)',
      advice: `Registraste ${completedSets.length} ${completedSets.length === 1 ? 'serie' : 'series'} de aproximación (última con ${lastWarmup.weightKg} kg). Estas series no descuentan de tus ${effectiveTargetSets} series de trabajo. Carga ahora tu peso efectivo para la Serie 1.`,
      isDeloadDrop: false,
    };
  }

  const lastSet = workingSets[workingSets.length - 1];
  const currentWeight = lastSet.weightKg;

  const nextHigher = getNextHigherWeight(currentWeight, exercise.category, equipment, customStep);
  const nextLower = getNextLowerWeight(currentWeight, exercise.category, equipment, customStep);

  // EVALUACIÓN DE FATIGA Y ESFUERZO:
  // ¿La carga es francamente demasiado liviana?
  // Ocurre si:
  // - Superó el tope de repeticiones (ej. 13 reps en rango 8-10).
  // - O bien estuvo en el rango pero con RIR >= 3 (muy lejos de la fatiga efectiva).
  // EVALUACIÓN DE FATIGA Y ESFUERZO:
  // Histéresis fisiológica (Dr. Marcus Vance): Evitar oscilaciones pendulares.
  // La sobrecarga o subida intra-sesión solo debe prescribirse si la carga es claramente subumbral
  // (ej. 8 reps con RIR 4, o superó por 3+ reps el tope).
  const targetVirtual = exercise.targetRepsMax + exercise.targetRIR;
  const setVirtual = lastSet.repsCompleted + (lastSet.rirLogged ?? 1);
  const isTooLight =
    (lastSet.repsCompleted >= exercise.targetRepsMax + 3) ||
    (lastSet.repsCompleted >= exercise.targetRepsMax && (lastSet.rirLogged ?? 1) >= 3) ||
    (setVirtual >= targetVirtual + 3);

  // ¿Hubo colapso agudo por fatiga o fallo concéntrico que justifique un Back-off Set?
  // Ocurre si:
  // - Fue al fallo total (RIR 0) y no alcanzó el rango mínimo de repeticiones.
  // - O las reps cayeron sensiblemente por debajo del umbral mínimo de trabajo (>= 2 reps por debajo).
  const isFatigueCollapse =
    (lastSet.rirLogged === 0 && lastSet.repsCompleted < exercise.targetRepsMin) ||
    (lastSet.repsCompleted < Math.max(1, exercise.targetRepsMin - 2) && (lastSet.rirLogged ?? 1) <= 1);

  const safeRest = Math.max(45, restSeconds || 90);

  // 2. CASO: VOLUMEN DE SERIES PRESCRITO COMPLETADO (ej. 3 de 3 series)
  if (currentSetCount >= effectiveTargetSets) {
    if (isTooLight && !isDeloadMode) {
      const solved = solveOptimalNextSetWeight(
        exercise,
        workingSets,
        exercise.targetRepsMax,
        exercise.targetRIR,
        120,
        equipment,
        0,
        acuteModifier
      );
      const recommendedWeight = Math.max(nextHigher, solved.calculatedWeightKg);
      const pred = predictNextSetReps(exercise, workingSets, recommendedWeight, 120, 0, acuteModifier, undefined, crossMuscleFatigueFactor);
      const boundedTargetReps = Math.min(exercise.targetRepsMax, Math.max(exercise.targetRepsMin, pred.predictedReps));
      return {
        nextSetNumber,
        action: 'COMPLETED',
        recommendedWeightKg: recommendedWeight,
        targetRepsMin: exercise.targetRepsMin,
        targetRepsMax: exercise.targetRepsMax,
        targetReps: boundedTargetReps,
        targetRIR: exercise.targetRIR,
        badgeLabel: `SERIE SUPERADA: SUBIR A ${recommendedWeight} KG`,
        badgeColor: 'emerald',
        headline: '¡Excelente! Has superado ampliamente esta carga',
        advice: `En la Serie ${lastSet.setNumber} registraste ${lastSet.repsCompleted} reps con RIR ${lastSet.rirLogged}. Para tu próxima sesión (o si sumas una serie extra hoy), sube a ${recommendedWeight} kg. (Predicción: lograrás ~${boundedTargetReps} reps @ RIR ${exercise.targetRIR}).`,
        isDeloadDrop: false,
        predictedReps: boundedTargetReps,
        confidencePercent: pred.confidencePercent,
        modelBasisExplanation: pred.basisExplanation,
      };
    }

    if (isFatigueCollapse) {
      const pred = predictNextSetReps(exercise, workingSets, nextLower, 150, 0, acuteModifier, undefined, crossMuscleFatigueFactor);
      const boundedTargetReps = Math.min(exercise.targetRepsMax, Math.max(exercise.targetRepsMin, pred.predictedReps));
      return {
        nextSetNumber,
        action: 'COMPLETED',
        recommendedWeightKg: nextLower,
        targetRepsMin: exercise.targetRepsMin,
        targetRepsMax: exercise.targetRepsMax,
        targetReps: boundedTargetReps,
        targetRIR: 2,
        badgeLabel: 'VOLUMEN COMPLETADO CON FATIGA',
        badgeColor: 'rose',
        headline: 'Volumen completado (Rendimiento al límite)',
        advice: `Completaste las ${effectiveTargetSets} series efectivas, pero en la última caíste a ${lastSet.repsCompleted} reps @ RIR ${lastSet.rirLogged}. Has alcanzado el estímulo efectivo; pasa al siguiente ejercicio y disipa la fatiga neuromuscular.`,
        isDeloadDrop: true,
        predictedReps: boundedTargetReps,
        confidencePercent: pred.confidencePercent,
        modelBasisExplanation: pred.basisExplanation,
      };
    }

    // Completado óptimo estándar (o descarga completada)
    const pred = predictNextSetReps(exercise, workingSets, currentWeight, 120, 0, acuteModifier, undefined, crossMuscleFatigueFactor);
    const boundedTargetReps = Math.min(exercise.targetRepsMax, Math.max(exercise.targetRepsMin, pred.predictedReps || lastSet.repsCompleted));
    if (isDeloadMode) {
      return {
        nextSetNumber,
        action: 'COMPLETED',
        recommendedWeightKg: currentWeight,
        targetRepsMin: exercise.targetRepsMin,
        targetRepsMax: exercise.targetRepsMax,
        targetReps: boundedTargetReps,
        targetRIR: effectiveTargetRIR,
        badgeLabel: 'DESCARGA COMPLETADA',
        badgeColor: 'sky',
        headline: `¡Volumen de descarga (${effectiveTargetSets} series) completado!`,
        advice: `Excelente control en ${currentWeight} kg. Es normal que la carga se haya sentido liviana; completaste el estímulo de mantenimiento sin acumular fatiga. Pasa al siguiente ejercicio sin subir peso.`,
        isDeloadDrop: false,
        predictedReps: boundedTargetReps,
        confidencePercent: pred.confidencePercent,
        modelBasisExplanation: pred.basisExplanation,
      };
    }
    return {
      nextSetNumber,
      action: 'COMPLETED',
      recommendedWeightKg: currentWeight,
      targetRepsMin: exercise.targetRepsMin,
      targetRepsMax: exercise.targetRepsMax,
      targetReps: boundedTargetReps,
      targetRIR: effectiveTargetRIR,
      badgeLabel: 'EJERCICIO COMPLETADO',
      badgeColor: 'emerald',
      headline: `¡Objetivo de ${effectiveTargetSets} series alcanzado!`,
      advice: `Has completado el volumen efectivo para ${exercise.name} en ${currentWeight} kg. Pasa al siguiente ejercicio o añade una serie extra si hoy te sientes con energía superior.`,
      isDeloadDrop: false,
      predictedReps: boundedTargetReps,
      confidencePercent: pred.confidencePercent,
      modelBasisExplanation: pred.basisExplanation,
    };
  }

  // 3. CASO: ENTRE SERIES (Serie 1 -> Serie 2, Serie 2 -> Serie 3)

  // Subcaso A0: En Semana de Descarga, una serie fácil / poca exigencia es exactamente el objetivo -> NUNCA subir peso
  if (isDeloadMode && isTooLight) {
    const pred = predictNextSetReps(exercise, workingSets, currentWeight, safeRest, 0, acuteModifier, undefined, crossMuscleFatigueFactor);
    const boundedDeloadReps = Math.min(exercise.targetRepsMax, Math.max(exercise.targetRepsMin, pred.predictedReps || exercise.targetRepsMin));
    return {
      nextSetNumber,
      action: 'MAINTAIN',
      recommendedWeightKg: currentWeight,
      targetRepsMin: exercise.targetRepsMin,
      targetRepsMax: exercise.targetRepsMax,
      targetReps: boundedDeloadReps,
      targetRIR: effectiveTargetRIR,
      badgeLabel: `MODO DESCARGA: MANTENER ${currentWeight} KG`,
      badgeColor: 'sky',
      headline: `Mantén ${currentWeight} kg controlado (RIR ${effectiveTargetRIR})`,
      advice: `Estás en Semana de Descarga: es completamente normal que ${currentWeight} kg se sienta liviano (${lastSet.repsCompleted} reps @ RIR ${lastSet.rirLogged}). No subas el peso ni busques el fallo hoy; mantén esta carga con ${effectiveTargetRIR}–4 reps en reserva para disipar fatiga y supercompensar.`,
      isDeloadDrop: false,
      predictedReps: boundedDeloadReps,
      confidencePercent: pred.confidencePercent,
      modelBasisExplanation: pred.basisExplanation,
    };
  }

  // Subcaso A: La carga está exageradamente liviana (subir peso) — solo fuera de descarga
  if (isTooLight && !isDeloadMode) {
    const solved = solveOptimalNextSetWeight(
      exercise,
      workingSets,
      exercise.targetRepsMax,
      exercise.targetRIR,
      safeRest,
      equipment,
      0,
      acuteModifier
    );
    const recommendedWeight = Math.max(nextHigher, solved.calculatedWeightKg);
    const pred = predictNextSetReps(exercise, workingSets, recommendedWeight, safeRest, 0, acuteModifier, undefined, crossMuscleFatigueFactor);
    const boundedTargetReps = Math.min(exercise.targetRepsMax, Math.max(exercise.targetRepsMin, pred.predictedReps));
    return {
      nextSetNumber,
      action: 'INCREASE_WEIGHT',
      recommendedWeightKg: recommendedWeight,
      targetRepsMin: exercise.targetRepsMin,
      targetRepsMax: exercise.targetRepsMax,
      targetReps: boundedTargetReps,
      targetRIR: exercise.targetRIR,
      badgeLabel: `SUBIR CARGA A ${recommendedWeight} KG`,
      badgeColor: 'emerald',
      headline: `Ajuste en vivo: ${currentWeight} kg te queda muy ligero`,
      advice: `Hiciste ${lastSet.repsCompleted} reps con RIR ${lastSet.rirLogged}. Sube la carga a ${recommendedWeight} kg para que la Serie ${nextSetNumber} entre en verdadera tensión mecánica efectiva. Predicción: ~${boundedTargetReps} reps @ RIR ${exercise.targetRIR}.`,
      isDeloadDrop: false,
      predictedReps: boundedTargetReps,
      confidencePercent: pred.confidencePercent,
      modelBasisExplanation: pred.basisExplanation,
    };
  }

  // Subcaso B: Colapso agudo real por fatiga extrema (bajar peso)
  if (isFatigueCollapse && currentWeight > 0) {
    const pred = predictNextSetReps(exercise, workingSets, nextLower, Math.max(120, safeRest), 0, acuteModifier, undefined, crossMuscleFatigueFactor);
    const boundedTargetReps = Math.min(exercise.targetRepsMax, Math.max(exercise.targetRepsMin, pred.predictedReps));
    return {
      nextSetNumber,
      action: 'DROP_WEIGHT',
      recommendedWeightKg: nextLower,
      targetRepsMin: exercise.targetRepsMin,
      targetRepsMax: exercise.targetRepsMax,
      targetReps: boundedTargetReps,
      targetRIR: 2,
      badgeLabel: `BAJAR PESO A ${nextLower} KG`,
      badgeColor: 'rose',
      headline: `Back-off Set táctico para Serie ${nextSetNumber}`,
      advice: `En la Serie ${lastSet.setNumber} caíste a ${lastSet.repsCompleted} reps con RIR ${lastSet.rirLogged} (fatiga excesiva). Mantener ${currentWeight} kg causará fallo prematuro. Baja a ${nextLower} kg para rescatar el volumen efectivo (~${boundedTargetReps} reps).`,
      isDeloadDrop: true,
      predictedReps: boundedTargetReps,
      confidencePercent: pred.confidencePercent,
      modelBasisExplanation: pred.basisExplanation,
    };
  }

  // Subcaso C: Evaluación estándar intra-sesión
  const pred = predictNextSetReps(exercise, workingSets, currentWeight, safeRest, 0, acuteModifier, undefined, crossMuscleFatigueFactor);

  // PRINCIPIO DE ESTABILIDAD DE CARGA (Dr. Marcus Vance):
  // Si fue al fallo absoluto (RIR 0) y el modelo proyecta que las reps caerán por debajo del mínimo,
  // prescribir Back-off táctico para rescatar la ventana hipertrófica.
  // Pero si el atleta dejó reserva (RIR >= 1) y estuvo cerca del rango (ej. 11 reps en rango 12-15):
  // ¡MANTENER LA CARGA! La fatiga inter-serie de 1-2 reps es normal y no debe generar oscilaciones pendulares.
  const isWithinOperationalZone = lastSet.repsCompleted >= Math.max(1, exercise.targetRepsMin - 2);
  const isRirZeroCollapse = lastSet.rirLogged === 0 && pred.predictedReps < exercise.targetRepsMin;
  const isSevereRepDeficit = !isWithinOperationalZone && pred.predictedReps < Math.max(4, exercise.targetRepsMin - 2);

  if ((isRirZeroCollapse || isSevereRepDeficit) && currentWeight > 0) {
    const solved = solveOptimalNextSetWeight(
      exercise,
      workingSets,
      exercise.targetRepsMin,
      exercise.targetRIR,
      Math.max(120, safeRest),
      equipment,
      0,
      acuteModifier
    );

    // Salvaguarda biomecánica: acotar caída máxima al 15% de la carga actual (Dr. Marcus Vance)
    const minAcceptableWeight = currentWeight * 0.85;
    let recommendedWeight = solved.calculatedWeightKg > 0 && solved.calculatedWeightKg < currentWeight
      ? Math.max(minAcceptableWeight, solved.calculatedWeightKg)
      : nextLower;

    if (recommendedWeight >= currentWeight) {
      recommendedWeight = nextLower;
    }

    const backoffPred = predictNextSetReps(exercise, workingSets, recommendedWeight, Math.max(120, safeRest), 0, acuteModifier, undefined, crossMuscleFatigueFactor);
    const targetRepsPrescribed = Math.min(exercise.targetRepsMax, Math.max(exercise.targetRepsMin, backoffPred.predictedReps));

    const isRepDeficit = lastSet.repsCompleted < exercise.targetRepsMin;
    const adviceText = isRepDeficit
      ? `La caída de reps (${lastSet.repsCompleted} reps) indica fatiga acumulada. Para asegurar volumen efectivo de alta calidad dentro de tu ventana (${exercise.targetRepsMin}–${exercise.targetRepsMax} reps), ajusta a ${recommendedWeight} kg para buscar ~${targetRepsPrescribed} reps limpias.`
      : `Completaste ${lastSet.repsCompleted} reps pero alcanzaste el fallo concéntrico (RIR 0). Para mantener calidad técnica y evitar colapso prematuro dentro de tu ventana (${exercise.targetRepsMin}–${exercise.targetRepsMax} reps), ajusta a ${recommendedWeight} kg para buscar ~${targetRepsPrescribed} reps con reserva.`;

    return {
      nextSetNumber,
      action: 'DROP_WEIGHT',
      recommendedWeightKg: recommendedWeight,
      targetRepsMin: exercise.targetRepsMin,
      targetRepsMax: exercise.targetRepsMax,
      targetReps: targetRepsPrescribed,
      targetRIR: exercise.targetRIR,
      badgeLabel: `BAJAR A ${recommendedWeight} KG (BACK-OFF TÁCTICO)`,
      badgeColor: 'amber',
      headline: `Ajuste táctico para sostener hipertrofia`,
      advice: adviceText,
      isDeloadDrop: true,
      predictedReps: targetRepsPrescribed,
      confidencePercent: pred.confidencePercent,
      modelBasisExplanation: pred.basisExplanation,
    };
  }

  // Comportamiento óptimo: Mantener carga (Straight Sets)
  const boundedMaintainReps = Math.min(exercise.targetRepsMax, Math.max(exercise.targetRepsMin - 2, pred.predictedReps));
  if (isDeloadMode) {
    const pushedTooHard = (lastSet.rirLogged ?? 3) <= 1;
    return {
      nextSetNumber,
      action: 'MAINTAIN',
      recommendedWeightKg: currentWeight,
      targetRepsMin: exercise.targetRepsMin,
      targetRepsMax: exercise.targetRepsMax,
      targetReps: boundedMaintainReps,
      targetRIR: effectiveTargetRIR,
      badgeLabel: `MODO DESCARGA: MANTENER ${currentWeight} KG`,
      badgeColor: 'sky',
      headline: pushedTooHard
        ? `Frena un poco en Serie ${nextSetNumber} (RIR ${effectiveTargetRIR}+)`
        : `Descarga controlada: Mantén ${currentWeight} kg para Serie ${nextSetNumber}`,
      advice: pushedTooHard
        ? `Registraste RIR ${lastSet.rirLogged} en Semana de Descarga. Mantén ${currentWeight} kg (o baja un escalón si se siente pesado) pero frena antes dejando ${effectiveTargetRIR}–4 reps en reserva para que la descarga recupere tu SNC.`
        : `Mantén los ${currentWeight} kg en Serie ${nextSetNumber} buscando ~${boundedMaintainReps} reps fluidas con RIR ${effectiveTargetRIR}. El objetivo hoy es conservar técnica y disipar fatiga, no subir carga.`,
      isDeloadDrop: false,
      predictedReps: boundedMaintainReps,
      confidencePercent: pred.confidencePercent,
      modelBasisExplanation: pred.basisExplanation,
    };
  }
  return {
    nextSetNumber,
    action: 'MAINTAIN',
    recommendedWeightKg: currentWeight,
    targetRepsMin: exercise.targetRepsMin,
    targetRepsMax: exercise.targetRepsMax,
    targetReps: boundedMaintainReps,
    targetRIR: effectiveTargetRIR,
    badgeLabel: `MANTENER PESO (${currentWeight} KG)`,
    badgeColor: 'emerald',
    headline: `Excelente control: Mantén la carga para Serie ${nextSetNumber}`,
    advice: `Mantén los ${currentWeight} kg. Hiciste ${lastSet.repsCompleted} reps con RIR ${lastSet.rirLogged}. El modelo proyecta ~${boundedMaintainReps} reps con RIR ${effectiveTargetRIR} tras ${safeRest}s de descanso. La fatiga inter-serie de 1-2 reps es normal; concéntrate en reclutamiento motor puro.${
      lastSet.restExtensionRatio && lastSet.restExtensionRatio >= 1.20
        ? ` (Registrado descanso extendido de ${lastSet.actualRestSeconds}s).`
        : ''
    }`,
    isDeloadDrop: false,
    predictedReps: boundedMaintainReps,
    confidencePercent: pred.confidencePercent,
    modelBasisExplanation: pred.basisExplanation,
  };
}
