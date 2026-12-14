import { ComputedDay, DateKind, ImportantDate, PersonalData, ReminderSettings } from '../types';
import { diffCalendarDays, parseLocalDate } from './shiftEngine';

const KEY = 'turnominero_personal_v1';

export const DEFAULT_SETTINGS: ReminderSettings = {
  daysBefore: 2,
  travel: true,
  dates: true,
  notify: false,
};

export const KIND_META: Record<DateKind, { emoji: string; label: string }> = {
  cumple: { emoji: '🎂', label: 'Cumpleaños' },
  aniversario: { emoji: '💍', label: 'Aniversario' },
  otro: { emoji: '⭐', label: 'Otra fecha' },
};

export function loadPersonal(): PersonalData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<PersonalData>;
      return {
        dates: Array.isArray(p.dates) ? p.dates : [],
        settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) },
      };
    }
  } catch {
    // datos corruptos: se parte de cero
  }
  return { dates: [], settings: DEFAULT_SETTINGS };
}

export function savePersonal(p: PersonalData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // sin espacio: se ignora
  }
}

/** Expande las fechas importantes (las anuales se repiten cada año) a un mapa YYYY-MM-DD → fechas. */
export function expandDates(dates: ImportantDate[], years: number[]): Map<string, ImportantDate[]> {
  const map = new Map<string, ImportantDate[]>();
  const add = (key: string, d: ImportantDate) => map.set(key, [...(map.get(key) ?? []), d]);
  for (const d of dates) {
    const [, m, day] = d.date.split('-').map(Number);
    if (!d.yearly) {
      add(d.date, d);
      continue;
    }
    for (const y of years) {
      // 29 de febrero en año no bisiesto → 28 de febrero
      const real = new Date(y, m - 1, day);
      const dd = real.getMonth() === m - 1 ? day : 28;
      add(`${y}-${String(m).padStart(2, '0')}-${String(dd).padStart(2, '0')}`, d);
    }
  }
  return map;
}

export interface Reminder {
  key: string;
  dateStr: string;
  daysLeft: number;
  title: string;
  body: string;
}

function when(n: number): string {
  return n === 0 ? 'HOY' : n === 1 ? 'MAÑANA' : `en ${n} días`;
}

export function buildReminders(
  days: ComputedDay[],
  events: Map<string, ImportantDate[]>,
  settings: ReminderSettings,
  todayStr: string
): Reminder[] {
  const today = parseLocalDate(todayStr);
  const out: Reminder[] = [];

  if (settings.travel) {
    for (const d of days) {
      if (d.status !== 'travel_up' && d.status !== 'travel_down') continue;
      const left = diffCalendarDays(d.date, today);
      if (left < 0 || left > settings.daysBefore) continue;
      out.push(
        d.status === 'travel_up'
          ? {
              key: `up-${d.dateStr}-${left}`,
              dateStr: d.dateStr,
              daysLeft: left,
              title: `🧳 Subida ${when(left)}`,
              body: 'Prepara tu maleta y confirma tu traslado a faena.',
            }
          : {
              key: `down-${d.dateStr}-${left}`,
              dateStr: d.dateStr,
              daysLeft: left,
              title: `🏠 Bajada ${when(left)}`,
              body: 'Termina tu turno, ordena tus cosas y avisa que bajas.',
            }
      );
    }
  }

  if (settings.dates) {
    for (const [dateStr, list] of events) {
      const left = diffCalendarDays(parseLocalDate(dateStr), today);
      if (left < 0 || left > settings.daysBefore) continue;
      for (const ev of list) {
        out.push({
          key: `ev-${ev.id}-${dateStr}-${left}`,
          dateStr,
          daysLeft: left,
          title: `${KIND_META[ev.kind].emoji} ${ev.title} ${when(left)}`,
          body: 'Fecha importante: prepara un saludo, regalo o llamada.',
        });
      }
    }
  }

  return out.sort((a, b) => a.daysLeft - b.daysLeft);
}

/** Muestra una notificación del sistema (solo si el usuario dio permiso). */
export async function showSystemNotification(title: string, body: string): Promise<void> {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg) {
      await reg.showNotification(title, { body, icon: '/icon-192.png', badge: '/icon-192.png' });
      return;
    }
  } catch {
    // cae al método clásico
  }
  new Notification(title, { body, icon: '/icon-192.png' });
}
