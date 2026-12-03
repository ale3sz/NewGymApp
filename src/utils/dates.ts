/**
 * Utilidades centralizadas de Fechas y Zonas Horarias
 * Resuelve el desfase entre fecha local (calendario del usuario) y fecha UTC (ISO String).
 */

/**
 * Parsea una fecha evitando la trampa de ECMAScript donde 'YYYY-MM-DD'
 * se interpreta como medianoche UTC (00:00Z), lo que en husos como Argentina (UTC-3)
 * retrocede al día anterior a las 21:00 hs.
 */
export function parseSafeLocalDate(dateInput?: Date | string | number): Date {
  if (!dateInput) return new Date();
  if (dateInput instanceof Date) {
    return isNaN(dateInput.getTime()) ? new Date() : new Date(dateInput.getTime());
  }
  if (typeof dateInput === 'string') {
    const trimmed = dateInput.trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (match) {
      const y = Number(match[1]);
      const m = Number(match[2]);
      const day = Number(match[3]);
      return new Date(y, m - 1, day, 12, 0, 0, 0);
    }
  }
  const d = new Date(dateInput);
  return isNaN(d.getTime()) ? new Date() : d;
}

export function formatLocalDateKey(dateInput?: Date | string | number): string {
  if (typeof dateInput === 'string') {
    const trimmed = dateInput.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
  }
  const d = parseSafeLocalDate(dateInput);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayKey(): string {
  return formatLocalDateKey(new Date());
}

/**
 * Calcula la diferencia en días calendario locales entre dos fechas (ej. ayer 22:00 vs hoy 10:00 = 1 día).
 */
export function calendarDaysBetween(
  olderInput: Date | string | number,
  newerInput: Date | string | number = new Date()
): number {
  const olderKey = formatLocalDateKey(olderInput);
  const newerKey = formatLocalDateKey(newerInput);
  const olderNoon = parseSafeLocalDate(olderKey);
  const newerNoon = parseSafeLocalDate(newerKey);
  return Math.max(0, Math.round((newerNoon.getTime() - olderNoon.getTime()) / (1000 * 60 * 60 * 24)));
}
