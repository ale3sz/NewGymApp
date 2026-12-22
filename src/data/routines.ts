import { WorkoutDay, Routine } from '../types';

export const fiveDaySplit: WorkoutDay[] = [
  {
    id: 'push_1',
    name: 'Lunes – Push 1',
    description: 'Pecho, Hombros y Tríceps (Fuerza e Hipertrofia)',
    exercises: [
      {
        id: 'press_plano_barra',
        name: 'Press Banca Plano con Barra',
        primaryMuscle: 'pecho',
        category: 'barra',
        targetRepsMin: 6,
        targetRepsMax: 8,
        targetRIR: 2
      },
      {
        id: 'press_inclinado_mancuernas',
        name: 'Press Inclinado con Mancuernas',
        primaryMuscle: 'pecho',
        category: 'mancuerna',
        targetRepsMin: 8,
        targetRepsMax: 10,
        targetRIR: 1
      },
      {
        id: 'aperturas_polea',
        name: 'Aperturas en Polea (Cruce de Poleas)',
        primaryMuscle: 'pecho',
        category: 'polea',
        targetRepsMin: 12,
        targetRepsMax: 15,
        targetRIR: 0
      },
      {
        id: 'press_militar_barra',
        name: 'Press Militar de Pie con Barra',
        primaryMuscle: 'hombros',
        category: 'barra',
        targetRepsMin: 8,
        targetRepsMax: 10,
        targetRIR: 1
      },
      {
        id: 'elevaciones_laterales_mancuernas',
        name: 'Elevaciones Laterales con Mancuernas',
        primaryMuscle: 'hombros',
        category: 'mancuerna',
        targetRepsMin: 12,
        targetRepsMax: 15,
        targetRIR: 0
      },
      {
        id: 'pushdown_cuerda',
        name: 'Extensión de Tríceps en Polea Alta',
        primaryMuscle: 'triceps',
        category: 'polea',
        targetRepsMin: 10,
        targetRepsMax: 12,
        targetRIR: 0
      }
    ]
  },
  {
    id: 'pull_1',
    name: 'Martes – Pull 1',
    description: 'Espalda, Bíceps y Deltoide Posterior',
    exercises: [
      {
        id: 'jalon_pecho_barra',
        name: 'Jalón al Pecho en Polea (o Dominadas)',
        primaryMuscle: 'espalda',
        category: 'polea',
        targetRepsMin: 6,
        targetRepsMax: 8,
        targetRIR: 2
      },
      {
        id: 'remo_barra',
        name: 'Remo Pendlay / Con Barra 45°',
        primaryMuscle: 'espalda',
        category: 'barra',
        targetRepsMin: 8,
        targetRepsMax: 10,
        targetRIR: 1
      },
      {
        id: 'remo_polea',
        name: 'Remo Sentado en Polea (Gironda)',
        primaryMuscle: 'espalda',
        category: 'polea',
        targetRepsMin: 10,
        targetRepsMax: 12,
        targetRIR: 0
      },
      {
        id: 'face_pull_cuerda',
        name: 'Face Pull con Cuerda',
        primaryMuscle: 'hombros',
        category: 'polea',
        targetRepsMin: 12,
        targetRepsMax: 15,
        targetRIR: 1
      },
      {
        id: 'curl_barra_ez',
        name: 'Curl de Bíceps con Barra Z',
        primaryMuscle: 'biceps',
        category: 'barra',
        targetRepsMin: 8,
        targetRepsMax: 10,
        targetRIR: 1
      },
      {
        id: 'curl_martillo_mancuernas',
        name: 'Curl Martillo con Mancuernas',
        primaryMuscle: 'biceps',
        category: 'mancuerna',
        targetRepsMin: 10,
        targetRepsMax: 12,
        targetRIR: 0
      }
    ]
  },
  {
    id: 'legs_1',
    name: 'Miércoles – Legs 1',
    description: 'Cuádriceps, Femorales y Pantorrillas',
    exercises: [
      {
        id: 'sentadilla_barra',
        name: 'Sentadilla Trasera con Barra',
        primaryMuscle: 'cuadriceps',
        category: 'barra',
        targetRepsMin: 6,
        targetRepsMax: 8,
        targetRIR: 2
      },
      {
        id: 'prensa_inclinada',
        name: 'Prensa Inclinada 45°',
        primaryMuscle: 'cuadriceps',
        category: 'maquina',
        targetRepsMin: 8,
        targetRepsMax: 12,
        targetRIR: 1
      },
      {
        id: 'rdl_barra',
        name: 'Peso Muerto Rumano con Barra (RDL)',
        primaryMuscle: 'femorales',
        category: 'barra',
        targetRepsMin: 8,
        targetRepsMax: 10,
        targetRIR: 2
      },
      {
        id: 'curl_femoral_acostado',
        name: 'Curl Femoral Tumbado en Máquina',
        primaryMuscle: 'femorales',
        category: 'maquina',
        targetRepsMin: 10,
        targetRepsMax: 12,
        targetRIR: 0
      },
      {
        id: 'gemelos_pie_maquina',
        name: 'Elevación de Talones de Pie',
        primaryMuscle: 'pantorrillas',
        category: 'maquina',
        targetRepsMin: 12,
        targetRepsMax: 15,
        targetRIR: 0
      }
    ]
  },
  {
    id: 'torso_2',
    name: 'Viernes – Torso 2',
    description: 'Pecho, Espalda y Brazos (Frecuencia 2)',
    exercises: [
      {
        id: 'press_inclinado_barra',
        name: 'Press Inclinado con Barra',
        primaryMuscle: 'pecho',
        category: 'barra',
        targetRepsMin: 6,
        targetRepsMax: 8,
        targetRIR: 1
      },
      {
        id: 'remo_unilateral_mancuerna',
        name: 'Remo Unilateral con Mancuerna',
        primaryMuscle: 'espalda',
        category: 'mancuerna',
        targetRepsMin: 8,
        targetRepsMax: 10,
        targetRIR: 1
      },
      {
        id: 'fondos_paralelas',
        name: 'Fondos en Paralelas (Dips)',
        primaryMuscle: 'pecho',
        category: 'corporal',
        targetRepsMin: 8,
        targetRepsMax: 12,
        targetRIR: 1
      },
      {
        id: 'elevaciones_laterales_polea',
        name: 'Elevaciones Laterales en Polea Baja',
        primaryMuscle: 'hombros',
        category: 'polea',
        baseMovement: 'Elevación lateral',
        movementPattern: 'lateral_raise',
        targetRepsMin: 12,
        targetRepsMax: 15,
        targetRIR: 0
      },
      {
        id: 'curl_inclinado_mancuernas',
        name: 'Curl Inclinado en Banco 45°',
        primaryMuscle: 'biceps',
        category: 'mancuerna',
        baseMovement: 'Curl inclinado',
        movementPattern: 'biceps_curl_supinated',
        targetRepsMin: 10,
        targetRepsMax: 12,
        targetRIR: 0
      },
      {
        id: 'skull_crusher_barra_ez',
        name: 'Press Francés con Barra EZ',
        primaryMuscle: 'triceps',
        category: 'barra',
        baseMovement: 'Skull crusher',
        movementPattern: 'triceps_skullcrusher',
        targetRepsMin: 10,
        targetRepsMax: 12,
        targetRIR: 0
      }
    ]
  },
  {
    id: 'legs_2',
    name: 'Sábado – Legs 2 & Core',
    description: 'Cadena Posterior, Glúteos y Abdomen',
    exercises: [
      {
        id: 'hip_thrust_barra',
        name: 'Hip Thrust con Barra',
        primaryMuscle: 'gluteos',
        category: 'barra',
        targetRepsMin: 8,
        targetRepsMax: 10,
        targetRIR: 1
      },
      {
        id: 'bulgara_mancuernas',
        name: 'Sentadilla Búlgara con Mancuernas',
        primaryMuscle: 'cuadriceps',
        category: 'mancuerna',
        baseMovement: 'Split squat / búlgara',
        movementPattern: 'split_squat_lunge',
        targetRepsMin: 8,
        targetRepsMax: 10,
        targetRIR: 1
      },
      {
        id: 'curl_femoral_sentado',
        name: 'Curl Femoral Sentado en Máquina',
        primaryMuscle: 'femorales',
        category: 'maquina',
        targetRepsMin: 10,
        targetRepsMax: 12,
        targetRIR: 0
      },
      {
        id: 'extension_maquina',
        name: 'Extensión de Cuádriceps en Máquina',
        primaryMuscle: 'cuadriceps',
        category: 'maquina',
        targetRepsMin: 12,
        targetRepsMax: 15,
        targetRIR: 0
      },
      {
        id: 'elevacion_piernas_colgado',
        name: 'Elevación de Piernas Colgado',
        primaryMuscle: 'abdomen',
        category: 'corporal',
        targetRepsMin: 12,
        targetRepsMax: 15,
        targetRIR: 0
      }
    ]
  }
];

export const myCustomPplSplit: WorkoutDay[] = [
  {
    id: 'custom_push_1',
    name: 'Lunes – Día 1: Fuerza Banca + Pecho Superior + Lateral',
    description: 'Press plano fuerza (3-6 reps), inclinado en Multipower/barra para superar el tope de 21.5 kg, aperturas, laterales, tríceps y HIIT silencioso opcional.',
    exercises: [
      {
        id: 'press_plano_barra',
        name: 'Press Plano con Barra (Fuerza)',
        primaryMuscle: 'pecho',
        category: 'barra',
        goal: 'fuerza',
        targetSets: 4,
        targetRepsMin: 3,
        targetRepsMax: 6,
        targetRIR: 2,
        restSeconds: 210
      },
      {
        id: 'press_inclinado_smith',
        name: 'Press Inclinado 30° en Multipower (o Barra)',
        primaryMuscle: 'pecho',
        category: 'smith',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 6,
        targetRepsMax: 10,
        targetRIR: 1,
        notes: 'Banco a ~30° y omóplatos clavados. Permite seguir subiendo kilos sin el tope de mancuernas de 21.5 kg.'
      },
      {
        id: 'aperturas_mancuernas',
        name: 'Aperturas con Mancuernas (Estiramiento Profundo)',
        primaryMuscle: 'pecho',
        category: 'mancuerna',
        goal: 'hipertrofia',
        targetSets: 2,
        targetRepsMin: 10,
        targetRepsMax: 14,
        targetRIR: 1
      },
      {
        id: 'elevaciones_laterales_mancuernas',
        name: 'Elevaciones Laterales con Mancuernas',
        primaryMuscle: 'hombros',
        category: 'mancuerna',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 12,
        targetRepsMax: 16,
        targetRIR: 0
      },
      {
        id: 'pushdown_cuerda',
        name: 'Extensión de Codo en Polea (Cuerda)',
        primaryMuscle: 'triceps',
        category: 'polea',
        goal: 'hipertrofia',
        targetSets: 2,
        targetRepsMin: 8,
        targetRepsMax: 12,
        targetRIR: 0
      },
      {
        id: 'hiit_colchoneta_silencioso',
        name: '🔥 [OPCIONAL 12 min] HIIT Silencioso Colchoneta',
        primaryMuscle: 'cardio',
        category: 'corporal',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 12,
        targetRepsMax: 15,
        targetRIR: 1,
        notes: '3 vueltas sin saltar (40s continuo / 20s aire): 1) Mountain Climbers 2) Bicicleta Abdominal 3) Paso del Oso corto en colchoneta 4) Giros Rusos o Tijeras.'
      }
    ]
  },
  {
    id: 'custom_pull_1',
    name: 'Martes – Día 2: Pull Completo (Amplitud V + Bíceps + Abdomen 1)',
    description: '4 series de jalón para amplitud en V, remo en punta pesado, hombro trasero, banco Scott en máquina y abdomen declinado.',
    exercises: [
      {
        id: 'jalon_pecho_barra',
        name: 'Jalón al Pecho con Barra Larga',
        primaryMuscle: 'espalda',
        category: 'polea',
        goal: 'hipertrofia',
        targetSets: 4,
        targetRepsMin: 8,
        targetRepsMax: 10,
        targetRIR: 1
      },
      {
        id: 'landmine_row',
        name: 'Remo en Punta / Landmine Row (Codos pegados)',
        primaryMuscle: 'espalda',
        category: 'barra',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 10,
        targetRIR: 1,
        notes: 'Secar bien el agarre o usar straps para que no limite el antebrazo.'
      },
      {
        id: 'pajaros_mancuernas',
        name: 'Hombro Trasero en Banco Inclinado',
        primaryMuscle: 'hombros',
        category: 'mancuerna',
        goal: 'hipertrofia',
        targetSets: 2,
        targetRepsMin: 12,
        targetRepsMax: 15,
        targetRIR: 0
      },
      {
        id: 'curl_predicador_maquina',
        name: 'Banco Scott en Máquina para Bíceps',
        primaryMuscle: 'biceps',
        category: 'maquina',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 10,
        targetRIR: 0
      },
      {
        id: 'crunch_disco',
        name: 'Abdomen Declinado con Disco Trasnuca',
        primaryMuscle: 'abdomen',
        category: 'corporal',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 10,
        targetRepsMax: 14,
        targetRIR: 0,
        notes: 'Enroscar columna acercando costillas a la pelvis, sin empujar el cuello.'
      }
    ]
  },
  {
    id: 'custom_legs',
    name: 'Miércoles – Día 3: Pierna Efectiva (o Fútbol)',
    description: 'Prensa 45°, sentadilla búlgara (sin peso muerto), curl femoral, extensión de rodilla y gemelos con pausa en estiramiento.',
    exercises: [
      {
        id: 'prensa_inclinada',
        name: 'Prensa Inclinada 45°',
        primaryMuscle: 'cuadriceps',
        category: 'maquina',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 11,
        targetRIR: 1
      },
      {
        id: 'bulgara_mancuernas',
        name: 'Sentadilla Búlgara con Mancuernas',
        primaryMuscle: 'cuadriceps',
        category: 'mancuerna',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 10,
        targetRIR: 1,
        notes: 'Leve inclinación de torso adelante para activar cuádriceps y glúteo sin cargar lumbares.'
      },
      {
        id: 'curl_femoral_acostado',
        name: 'Curl de Femoral en Máquina',
        primaryMuscle: 'femorales',
        category: 'maquina',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 10,
        targetRepsMax: 12,
        targetRIR: 0
      },
      {
        id: 'extension_maquina',
        name: 'Extensión de Rodilla en Máquina',
        primaryMuscle: 'cuadriceps',
        category: 'maquina',
        goal: 'hipertrofia',
        targetSets: 2,
        targetRepsMin: 10,
        targetRepsMax: 12,
        targetRIR: 0
      },
      {
        id: 'gemelos_pie_maquina',
        name: 'Elevación de Talones de Pie en Máquina',
        primaryMuscle: 'pantorrillas',
        category: 'maquina',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 10,
        targetRepsMax: 15,
        targetRIR: 0,
        notes: 'Pies derechos estables y 1 segundo de pausa abajo eliminando el rebote.'
      }
    ]
  },
  {
    id: 'custom_push_2',
    name: 'Jueves – Día 4: Fuerza Militar + Brazos Frescos & Dorsal',
    description: 'Press militar de pie en fuerza (meta <55 kg), frecuencia 2 garantizada de dorsal y superseries dedicadas de brazos y hombro lateral.',
    exercises: [
      {
        id: 'press_militar_barra',
        name: 'Press Militar de Pie con Barra (Fuerza)',
        primaryMuscle: 'hombros',
        category: 'barra',
        goal: 'fuerza',
        targetSets: 3,
        targetRepsMin: 4,
        targetRepsMax: 6,
        targetRIR: 2,
        restSeconds: 210,
        notes: 'Calentar manguito 2 min antes. Glúteos y abdomen trabados al 100% para proteger lumbar.'
      },
      {
        id: 'jalon_agarre_neutro',
        name: 'Jalón al Pecho Agarre Neutro / Cerrado (Frecuencia 2 Dorsal)',
        primaryMuscle: 'espalda',
        category: 'polea',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 12,
        targetRIR: 1
      },
      {
        id: 'extension_overhead_mancuerna',
        name: 'Extensión Trasnuca con Mancuerna (Biserie Brazos 1A)',
        primaryMuscle: 'triceps',
        category: 'mancuerna',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 12,
        targetRIR: 1,
        supersetGroupId: 'ss_brazos_1',
        supersetType: 'biserie',
        supersetOrder: 1,
        supersetTransitionSeconds: 15
      },
      {
        id: 'curl_barra_ez',
        name: 'Curl de Bíceps con Barra Z o Recta (Biserie Brazos 1B)',
        primaryMuscle: 'biceps',
        category: 'barra',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 12,
        targetRIR: 1,
        supersetGroupId: 'ss_brazos_1',
        supersetType: 'biserie',
        supersetOrder: 2,
        supersetTransitionSeconds: 90
      },
      {
        id: 'pushdown_barra_recta',
        name: 'Pushdown Tríceps Barra Recta Pesado (Biserie 2A)',
        primaryMuscle: 'triceps',
        category: 'polea',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 8,
        targetRepsMax: 12,
        targetRIR: 0,
        supersetGroupId: 'ss_brazos_2',
        supersetType: 'biserie',
        supersetOrder: 1,
        supersetTransitionSeconds: 15
      },
      {
        id: 'elevaciones_laterales_mancuernas',
        name: 'Elevaciones Laterales con Mancuernas (Biserie 2B)',
        primaryMuscle: 'hombros',
        category: 'mancuerna',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 12,
        targetRepsMax: 16,
        targetRIR: 0,
        supersetGroupId: 'ss_brazos_2',
        supersetType: 'biserie',
        supersetOrder: 2,
        supersetTransitionSeconds: 75
      },
      {
        id: 'hiit_colchoneta_silencioso',
        name: '🔥 [OPCIONAL 12 min] HIIT Silencioso Colchoneta',
        primaryMuscle: 'cardio',
        category: 'corporal',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 12,
        targetRepsMax: 15,
        targetRIR: 1,
        notes: '3 vueltas sin saltar (40s continuo / 20s aire): 1) Mountain Climbers 2) Bicicleta Abdominal 3) Paso del Oso corto en colchoneta 4) Giros Rusos o Tijeras.'
      }
    ]
  },
  {
    id: 'custom_pull_2',
    name: 'Viernes – Día 5 (Bonus): V-Taper + Pecho Superior + Abdomen 2',
    description: 'Sesión estética rápida sin carga lumbar: pecho superior controlado, espalda alta, frecuencia 3 de laterales, braquial, abdomen y HIIT opcional.',
    exercises: [
      {
        id: 'press_inclinado_mancuernas',
        name: 'Press Inclinado 30° con Mancuernas',
        primaryMuscle: 'pecho',
        category: 'mancuerna',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 10,
        targetRepsMax: 14,
        targetRIR: 1
      },
      {
        id: 'remo_alto_polea',
        name: 'Remo Alto en Polea (Espalda Alta / Deltoide Posterior)',
        primaryMuscle: 'espalda',
        category: 'polea',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 10,
        targetRepsMax: 13,
        targetRIR: 1
      },
      {
        id: 'elevaciones_laterales_mancuernas',
        name: 'Elevaciones Laterales Estrictas (Pausa 1s Arriba - Frec. 3)',
        primaryMuscle: 'hombros',
        category: 'mancuerna',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 12,
        targetRepsMax: 15,
        targetRIR: 1
      },
      {
        id: 'curl_martillo_mancuernas',
        name: 'Curl Martillo con Mancuernas (Controlado)',
        primaryMuscle: 'biceps',
        category: 'mancuerna',
        goal: 'hipertrofia',
        targetSets: 2,
        targetRepsMin: 12,
        targetRepsMax: 16,
        targetRIR: 0
      },
      {
        id: 'elevacion_piernas_colgado',
        name: 'Elevación de Piernas Colgado (o Declinado - Abdomen 2)',
        primaryMuscle: 'abdomen',
        category: 'corporal',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 10,
        targetRepsMax: 15,
        targetRIR: 1
      },
      {
        id: 'hiit_colchoneta_silencioso',
        name: '🔥 [OPCIONAL 12 min] HIIT Silencioso Colchoneta',
        primaryMuscle: 'cardio',
        category: 'corporal',
        goal: 'hipertrofia',
        targetSets: 3,
        targetRepsMin: 12,
        targetRepsMax: 15,
        targetRIR: 1,
        notes: '3 vueltas sin saltar (40s continuo / 20s aire): 1) Mountain Climbers 2) Bicicleta Abdominal 3) Paso del Oso corto en colchoneta 4) Giros Rusos o Tijeras.'
      }
    ]
  }
];

function deepCloneDays(days: WorkoutDay[]): WorkoutDay[] {
  return days.map(d => ({
    ...d,
    exercises: d.exercises.map(e => ({ ...e }))
  }));
}

export const MI_RUTINA_PPL_OPTIMIZADA: Routine = {
  id: 'mi_rutina_ppl_optimizada',
  name: 'Sistema 4+1: Fuerza + V-Taper + Brazos',
  description: 'Rutina personalizada 4+1 (40-45 min): Fuerza Banca y Militar, día dedicado de brazos + dorsal, progresión adaptada a tu gym y HIIT silencioso opcional.',
  days: deepCloneDays(myCustomPplSplit),
  isFavorite: true,
  createdAt: '2026-01-01T00:00:00.000Z'
};

export const INITIAL_PRESET_ROUTINES: Routine[] = [
  MI_RUTINA_PPL_OPTIMIZADA,
  {
    id: '5_day_split',
    name: 'Split 5 Días (Frecuencia 2 Híbrido)',
    description: 'Distribución óptima de hipertrofia con 48-72h de descanso entre grupos musculares sinergistas.',
    days: deepCloneDays(fiveDaySplit),
    isFavorite: false,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'ppl_6_day',
    name: 'Push / Pull / Legs (PPL Clásico 6 Días)',
    description: 'Alta frecuencia y división biomecánica pura de empuje, tracción y pierna.',
    days: [
      { ...fiveDaySplit[0], id: 'push_1_ppl6', exercises: fiveDaySplit[0].exercises.map(e => ({ ...e })) },
      { ...fiveDaySplit[1], id: 'pull_1_ppl6', exercises: fiveDaySplit[1].exercises.map(e => ({ ...e })) },
      { ...fiveDaySplit[2], id: 'legs_1_ppl6', exercises: fiveDaySplit[2].exercises.map(e => ({ ...e })) },
      { ...fiveDaySplit[0], id: 'push_2_ppl6', name: 'Jueves – Push 2', exercises: fiveDaySplit[0].exercises.map(e => ({ ...e })) },
      { ...fiveDaySplit[1], id: 'pull_2_ppl6', name: 'Viernes – Pull 2', exercises: fiveDaySplit[1].exercises.map(e => ({ ...e })) },
      { ...fiveDaySplit[2], id: 'legs_2_ppl6', name: 'Sábado – Legs 2', exercises: fiveDaySplit[2].exercises.map(e => ({ ...e })) },
    ],
    isFavorite: false,
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'upper_lower_4_day',
    name: 'Torso / Pierna (4 Días)',
    description: 'Ideal para compaginar progreso constante con recuperación profunda de tendones y articulaciones.',
    days: [
      { ...fiveDaySplit[3], id: 'upper_1_ul4', name: 'Lunes – Torso 1', exercises: fiveDaySplit[3].exercises.map(e => ({ ...e })) },
      { ...fiveDaySplit[2], id: 'lower_1_ul4', name: 'Martes – Pierna 1', exercises: fiveDaySplit[2].exercises.map(e => ({ ...e })) },
      { ...fiveDaySplit[0], id: 'upper_2_ul4', name: 'Jueves – Torso 2', exercises: fiveDaySplit[0].exercises.map(e => ({ ...e })) },
      { ...fiveDaySplit[4], id: 'lower_2_ul4', name: 'Viernes – Pierna 2', exercises: fiveDaySplit[4].exercises.map(e => ({ ...e })) },
    ],
    isFavorite: false,
    createdAt: '2026-01-01T00:00:00.000Z'
  }
];
