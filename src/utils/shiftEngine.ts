import {
  ComputedDay,
  DayStatus,
  Holiday,
  HolidayImpactItem,
  MonthCalendar,
  PeriodStats,
  ShiftCode,
  ShiftConfig,
  ShiftPreset,
  StartPhase,
} from '../types';
import { getHolidaysMap } from './holidays';

export const SHIFT_PRESETS: ShiftPreset[] = [
  {
    code: '7x7',
    workDays: 7,
    restDays: 7,
    label: '7x7',
    subtitle: '7 trabajo · 7 descanso',
  },
  {
    code: '14x14',
    workDays: 14,
    restDays: 14,
    label: '14x14',
    subtitle: '14 trabajo · 14 descanso',
  },
  {
    code: '10x10',
    workDays: 10,
    restDays: 10,
    label: '10x10',
    subtitle: '10 trabajo · 10 descanso',
  },
  {
    code: '4x3',
    workDays: 4,
    restDays: 3,
    label: '4x3',
    subtitle: '4 trabajo · 3 descanso',
  },
  {
    code: '5x2',
    workDays: 5,
    restDays: 2,
    label: '5x2',
    subtitle: '5 trabajo · 2 descanso',
  },
];

export const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const WEEKDAY_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export function getPreset(code: ShiftCode): ShiftPreset {
  return SHIFT_PRESETS.find((p) => p.code === code) ?? SHIFT_PRESETS[0];
}

export function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISO(): string {
  return formatISODate(new Date());
}

/**
 * Diferencia exacta en días calendario evitando desajustes por cambio de hora (DST)
 */
export function diffCalendarDays(target: Date, start: Date): number {
  const utcTarget = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());
  const utcStart = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  return Math.round((utcTarget - utcStart) / 86_400_000);
}

export function getInitialCycleOffset(
  preset: ShiftPreset,
  startPhase: StartPhase = 'work',
  startPhaseDay = 1
): number {
  if (startPhase === 'rest') {
    const clamped = Math.min(Math.max(1, startPhaseDay || 1), preset.restDays);
    return preset.workDays + (clamped - 1);
  }
  const clamped = Math.min(Math.max(1, startPhaseDay || 1), preset.workDays);
  return clamped - 1;
}

export function computeSingleDay(
  date: Date,
  startDate: Date,
  preset: ShiftPreset,
  includeTravelDays: boolean,
  projectBackwards: boolean,
  todayStr: string,
  holidaysMap: Map<string, Holiday>,
  initialCycleOffset = 0
): ComputedDay {
  const dateStr = formatISODate(date);
  const diff = diffCalendarDays(date, startDate);
  // Lunes = 0 ... Domingo = 6
  const dayOfWeek = (date.getDay() + 6) % 7;
  const holiday = holidaysMap.get(dateStr);

  if (diff < 0 && !projectBackwards) {
    return {
      dateStr,
      date,
      dayOfMonth: date.getDate(),
      dayOfWeek,
      status: 'before_start',
      phaseDay: 0,
      phaseTotal: 0,
      cycleNumber: 0,
      isStartDate: false,
      isToday: dateStr === todayStr,
      holiday,
    };
  }

  const cycleLen = preset.workDays + preset.restDays;
  const shiftedDiff = diff + initialCycleOffset;
  const cycleIndex = ((shiftedDiff % cycleLen) + cycleLen) % cycleLen;
  const cycleNumber = Math.floor(shiftedDiff / cycleLen) + 1;

  let status: DayStatus;
  let phaseDay: number;
  let phaseTotal: number;

  if (cycleIndex < preset.workDays) {
    // Bloque de trabajo
    phaseDay = cycleIndex + 1;
    phaseTotal = preset.workDays;
    const isLastWorkDay = cycleIndex === preset.workDays - 1;
    if (includeTravelDays && isLastWorkDay && preset.workDays >= 2) {
      status = 'travel_down'; // Último día de trabajo = Día de viaje (Bajada)
    } else {
      status = 'work';
    }
  } else {
    // Bloque de descanso
    const restIndex = cycleIndex - preset.workDays;
    phaseDay = restIndex + 1;
    phaseTotal = preset.restDays;
    const isLastRestDay = restIndex === preset.restDays - 1;
    if (includeTravelDays && isLastRestDay && preset.restDays >= 2) {
      status = 'travel_up'; // Último día de descanso = Día de viaje (Subida)
    } else {
      status = 'rest';
    }
  }

  return {
    dateStr,
    date,
    dayOfMonth: date.getDate(),
    dayOfWeek,
    status,
    phaseDay,
    phaseTotal,
    cycleNumber,
    isStartDate: diff === 0,
    isToday: dateStr === todayStr,
    holiday,
  };
}

export function generateCalendarAndStats(config: ShiftConfig): {
  months: MonthCalendar[];
  stats: PeriodStats;
} {
  const preset = getPreset(config.shiftCode);
  const startDate = parseLocalDate(config.startDate);
  const todayStr = getTodayISO();
  const initialCycleOffset = getInitialCycleOffset(
    preset,
    config.startPhase,
    config.startPhaseDay
  );

  const firstMonthYear = startDate.getFullYear();
  const firstMonthIdx = startDate.getMonth();

  // Recolectar años involucrados para calcular feriados
  const yearsNeeded: number[] = [];
  for (let i = 0; i < config.horizonMonths; i++) {
    const d = new Date(firstMonthYear, firstMonthIdx + i, 1);
    yearsNeeded.push(d.getFullYear());
  }
  const holidaysMap = getHolidaysMap(config.country, yearsNeeded);

  const months: MonthCalendar[] = [];
  const stats: PeriodStats = {
    totalDaysEvaluated: 0,
    workPureDays: 0,
    travelDownDays: 0,
    restPureDays: 0,
    travelUpDays: 0,
    totalWorkBlockDays: 0,
    totalRestBlockDays: 0,
    holidays: [],
    majorHolidaysFree: 0,
    majorHolidaysWorking: 0,
    majorHolidaysTravel: 0,
    allHolidaysFree: 0,
    allHolidaysWorking: 0,
    allHolidaysTravel: 0,
  };

  for (let mOffset = 0; mOffset < config.horizonMonths; mOffset++) {
    const monthStart = new Date(firstMonthYear, firstMonthIdx + mOffset, 1);
    const yr = monthStart.getFullYear();
    const mo = monthStart.getMonth();
    const daysInMonth = new Date(yr, mo + 1, 0).getDate();

    const weeks: (ComputedDay | null)[][] = [];
    let currentWeek: (ComputedDay | null)[] = new Array(7).fill(null);

    let monthWork = 0;
    let monthRest = 0;
    let monthUp = 0;
    let monthDown = 0;
    let monthHolidays = 0;

    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const currentDate = new Date(yr, mo, dayNum);
      const computed = computeSingleDay(
        currentDate,
        startDate,
        preset,
        config.includeTravelDays,
        config.projectBackwards,
        todayStr,
        holidaysMap,
        initialCycleOffset
      );

      currentWeek[computed.dayOfWeek] = computed;

      if (computed.dayOfWeek === 6 || dayNum === daysInMonth) {
        weeks.push(currentWeek);
        currentWeek = new Array(7).fill(null);
      }

      if (computed.status !== 'before_start') {
        stats.totalDaysEvaluated++;

        if (computed.status === 'work') {
          monthWork++;
          stats.workPureDays++;
          stats.totalWorkBlockDays++;
        } else if (computed.status === 'travel_down') {
          monthDown++;
          stats.travelDownDays++;
          stats.totalWorkBlockDays++;
        } else if (computed.status === 'rest') {
          monthRest++;
          stats.restPureDays++;
          stats.totalRestBlockDays++;
        } else if (computed.status === 'travel_up') {
          monthUp++;
          stats.travelUpDays++;
          stats.totalRestBlockDays++;
        }

        if (computed.holiday) {
          monthHolidays++;
          const impactItem: HolidayImpactItem = {
            holiday: computed.holiday,
            dayInfo: computed,
          };
          stats.holidays.push(impactItem);

          if (computed.status === 'rest') {
            stats.allHolidaysFree++;
            if (computed.holiday.isMajor) stats.majorHolidaysFree++;
          } else if (computed.status === 'work') {
            stats.allHolidaysWorking++;
            if (computed.holiday.isMajor) stats.majorHolidaysWorking++;
          } else {
            // travel_up o travel_down
            stats.allHolidaysTravel++;
            if (computed.holiday.isMajor) stats.majorHolidaysTravel++;
          }
        }
      }
    }

    months.push({
      year: yr,
      month: mo,
      monthName: MONTH_NAMES[mo],
      weeks,
      summary: {
        workDays: monthWork,
        restDays: monthRest,
        travelUpDays: monthUp,
        travelDownDays: monthDown,
        holidaysCount: monthHolidays,
      },
    });
  }

  return { months, stats };
}

export function getStatusMeta(status: DayStatus): {
  label: string;
  shortLabel: string;
  description: string;
} {
  switch (status) {
    case 'work':
      return {
        label: 'Trabajo en Turno',
        shortLabel: 'Trabajo',
        description: 'Jornada activa en faena / turno',
      };
    case 'travel_down':
      return {
        label: 'Viaje — Bajada',
        shortLabel: 'Bajada',
        description: 'Último día de trabajo · Retorno a casa',
      };
    case 'rest':
      return {
        label: 'Descanso Libre',
        shortLabel: 'Descanso',
        description: 'Día libre de descanso en casa',
      };
    case 'travel_up':
      return {
        label: 'Viaje — Subida',
        shortLabel: 'Subida',
        description: 'Último día de descanso · Traslado a faena',
      };
    default:
      return {
        label: 'Previo al inicio',
        shortLabel: 'Sin turno',
        description: 'Anterior a la fecha configurada de inicio de turno',
      };
  }
}
