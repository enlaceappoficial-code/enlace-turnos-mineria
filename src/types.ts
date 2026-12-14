export type ShiftCode = '5x2' | '4x3' | '7x7' | '10x10' | '14x14';

export type CountryCode = 'CL' | 'PE' | 'AR';

export type HorizonMonths = 3 | 4 | 5 | 6 | 12;

export type DayStatus =
  | 'work'
  | 'travel_down' // Bajada: último día de trabajo
  | 'rest'
  | 'travel_up'   // Subida: último día de descanso
  | 'before_start';

export interface ShiftPreset {
  code: ShiftCode;
  workDays: number;
  restDays: number;
  label: string;
  subtitle: string;
}

export type StartPhase = 'work' | 'rest';

export interface ShiftConfig {
  shiftCode: ShiftCode;
  startDate: string; // YYYY-MM-DD (Fecha desde donde inicia el cálculo)
  startPhase: StartPhase; // Si en esa fecha está en 'work' (turno) o 'rest' (descanso)
  startPhaseDay: number; // En qué día va en esa fecha (ej: Día 5, 10, 12...)
  horizonMonths: HorizonMonths;
  country: CountryCode;
  includeTravelDays: boolean;
  projectBackwards: boolean;
  workerName: string;
  faenaName: string;
}

export type DateKind = 'cumple' | 'aniversario' | 'otro';

export interface ImportantDate {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  kind: DateKind;
  yearly: boolean;
}

export interface ReminderSettings {
  daysBefore: number; // días de anticipación del aviso
  travel: boolean; // avisar subidas y bajadas
  dates: boolean; // avisar fechas importantes
  notify: boolean; // notificaciones del sistema al abrir la app
}

export interface PersonalData {
  dates: ImportantDate[];
  settings: ReminderSettings;
}

export interface Holiday {
  date: string; // YYYY-MM-DD
  name: string;
  country: CountryCode;
  isMajor: boolean; // Feriado importante / irrenunciable
  categoryLabel?: string;
}

export interface ComputedDay {
  dateStr: string; // YYYY-MM-DD
  date: Date;
  dayOfMonth: number;
  dayOfWeek: number; // 0 (Lun) .. 6 (Dom) ISO
  status: DayStatus;
  phaseDay: number; // Ej. Día 3 de 7 de trabajo, o Día 7 de 7 (Bajada)
  phaseTotal: number;
  cycleNumber: number;
  isStartDate: boolean;
  isToday: boolean;
  holiday?: Holiday;
}

export interface MonthCalendar {
  year: number;
  month: number; // 0..11
  monthName: string;
  weeks: (ComputedDay | null)[][]; // Filas de lunes a domingo
  summary: {
    workDays: number;
    restDays: number;
    travelUpDays: number;
    travelDownDays: number;
    holidaysCount: number;
  };
}

export interface HolidayImpactItem {
  holiday: Holiday;
  dayInfo: ComputedDay;
}

export interface PeriodStats {
  totalDaysEvaluated: number;
  workPureDays: number;
  travelDownDays: number;
  restPureDays: number;
  travelUpDays: number;
  totalWorkBlockDays: number; // work + travel_down
  totalRestBlockDays: number; // rest + travel_up
  holidays: HolidayImpactItem[];
  majorHolidaysFree: number;
  majorHolidaysWorking: number;
  majorHolidaysTravel: number;
  allHolidaysFree: number;
  allHolidaysWorking: number;
  allHolidaysTravel: number;
}
