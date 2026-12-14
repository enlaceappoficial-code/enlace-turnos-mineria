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
  otro: { emoji: '⭐', label: 'Fecha especial' },
};

export interface DatePresetOption {
  id: string;
  chipLabel: string;
  selectLabel: string;
  baseTitle: string;
  kind: DateKind;
  defaultYearly: boolean;
  namePlaceholder: string;
  requiresCustomText?: boolean;
}

export const DATE_PRESETS: DatePresetOption[] = [
  {
    id: 'cumple_hijo',
    chipLabel: '🎂 Cumpleaños Hijo',
    selectLabel: '🎂 Cumpleaños Hijo',
    baseTitle: 'Cumpleaños Hijo',
    kind: 'cumple',
    defaultYearly: true,
    namePlaceholder: 'Nombre del hijo (ej: Mateo)',
  },
  {
    id: 'cumple_hija',
    chipLabel: '🎂 Cumpleaños Hija',
    selectLabel: '🎂 Cumpleaños Hija',
    baseTitle: 'Cumpleaños Hija',
    kind: 'cumple',
    defaultYearly: true,
    namePlaceholder: 'Nombre de la hija (ej: Sofía)',
  },
  {
    id: 'cumple_esposa',
    chipLabel: '🎂 Esposa / Pareja',
    selectLabel: '🎂 Cumpleaños Esposa / Pareja',
    baseTitle: 'Cumpleaños Esposa',
    kind: 'cumple',
    defaultYearly: true,
    namePlaceholder: 'Nombre de tu esposa o pareja (ej: Carla)',
  },
  {
    id: 'cumple_esposo',
    chipLabel: '🎂 Esposo / Pareja',
    selectLabel: '🎂 Cumpleaños Esposo / Pareja',
    baseTitle: 'Cumpleaños Esposo',
    kind: 'cumple',
    defaultYearly: true,
    namePlaceholder: 'Nombre de tu esposo o pareja',
  },
  {
    id: 'cumple_mama',
    chipLabel: '🎂 Mamá',
    selectLabel: '🎂 Cumpleaños Mamá',
    baseTitle: 'Cumpleaños Mamá',
    kind: 'cumple',
    defaultYearly: true,
    namePlaceholder: 'Nombre de tu mamá (opcional)',
  },
  {
    id: 'cumple_papa',
    chipLabel: '🎂 Papá',
    selectLabel: '🎂 Cumpleaños Papá',
    baseTitle: 'Cumpleaños Papá',
    kind: 'cumple',
    defaultYearly: true,
    namePlaceholder: 'Nombre de tu papá (opcional)',
  },
  {
    id: 'aniversario',
    chipLabel: '💍 Aniversario',
    selectLabel: '💍 Aniversario de Matrimonio / Pareja',
    baseTitle: 'Aniversario',
    kind: 'aniversario',
    defaultYearly: true,
    namePlaceholder: 'Detalle o nombre (ej: Matrimonio con Carla)',
  },
  {
    id: 'cumple_hermano',
    chipLabel: '🎂 Hermano(a)',
    selectLabel: '🎂 Cumpleaños Hermano / Hermana',
    baseTitle: 'Cumpleaños Hermano(a)',
    kind: 'cumple',
    defaultYearly: true,
    namePlaceholder: 'Nombre de tu hermano(a)',
  },
  {
    id: 'cumple_nieto',
    chipLabel: '🎂 Nieto(a)',
    selectLabel: '🎂 Cumpleaños Nieto / Nieta',
    baseTitle: 'Cumpleaños Nieto(a)',
    kind: 'cumple',
    defaultYearly: true,
    namePlaceholder: 'Nombre de tu nieto(a)',
  },
  {
    id: 'mi_cumple',
    chipLabel: '🎂 Mi Cumpleaños',
    selectLabel: '🎂 Mi Cumpleaños',
    baseTitle: 'Mi Cumpleaños',
    kind: 'cumple',
    defaultYearly: true,
    namePlaceholder: 'Nota opcional',
  },
  {
    id: 'evento_escolar',
    chipLabel: '🎓 Evento Escolar',
    selectLabel: '🎓 Licenciatura / Acto Escolar Hijo(a)',
    baseTitle: 'Evento Escolar',
    kind: 'otro',
    defaultYearly: false,
    namePlaceholder: 'Nombre del hijo(a) o evento (ej: Graduación Mateo)',
  },
  {
    id: 'control_medico',
    chipLabel: '🏥 Médico / Examen',
    selectLabel: '🏥 Control Médico / Examen Ocupacional',
    baseTitle: 'Control Médico',
    kind: 'otro',
    defaultYearly: false,
    namePlaceholder: 'Detalle (ej: Examen ocupacional / Dentista)',
  },
  {
    id: 'custom',
    chipLabel: '✍️ Otro (escribir)',
    selectLabel: '✍️ Otro motivo (escribir libremente)',
    baseTitle: '',
    kind: 'otro',
    defaultYearly: true,
    namePlaceholder: 'Escribe la fecha importante (ej: Bautizo ahijado)',
    requiresCustomText: true,
  },
];

export function buildImportantDateTitle(preset: DatePresetOption, customText: string): string {
  const clean = customText.trim();
  if (preset.requiresCustomText) {
    return clean;
  }
  if (!clean) {
    return preset.baseTitle;
  }
  return `${preset.baseTitle}: ${clean}`;
}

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
          title: `${KIND_META[ev.kind].emoji} ${ev.title} (${when(left)})`,
          body: 'Fecha importante familiar: prepara un saludo, regalo o llamada.',
        });
      }
    }
  }

  return out.sort((a, b) => a.daysLeft - b.daysLeft);
}

/** Muestra una notificación del sistema con vibración estilo Mentrix. */
export async function showSystemNotification(title: string, body: string, tag = 'turnominero-notif'): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const options: NotificationOptions & { vibrate?: number[]; renotify?: boolean } = {
    body,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    vibrate: [200, 100, 200],
    tag,
    renotify: true,
  };

  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg) {
      await reg.showNotification(title, options);
      return true;
    }
  } catch {
    // cae al constructor directo
  }

  try {
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}
