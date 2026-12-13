import { CountryCode, Holiday } from '../types';

export const COUNTRIES: { code: CountryCode; name: string; flag: string }[] = [
  { code: 'CL', name: 'Chile', flag: '🇨🇱' },
  { code: 'PE', name: 'Perú', flag: '🇵🇪' },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷' },
];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function fmtDate(year: number, month1Based: number, day: number): string {
  return `${year}-${pad(month1Based)}-${pad(day)}`;
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return d;
}

function toISODate(d: Date): string {
  return fmtDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/**
 * Calcula Domingo de Pascua (Algoritmo Gregoriano de Meeus/Jones/Butcher)
 */
function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=Marzo, 4=Abril
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/**
 * Ley 19.668 (Chile): mueve feriados en martes/miércoles/jueves al lunes previo,
 * y si caen viernes al lunes siguiente.
 */
function moveChileMondayLaw(year: number, month1: number, day: number): string {
  const d = new Date(year, month1 - 1, day);
  const dow = d.getDay(); // 0=Dom, 1=Lun, 2=Mar, 3=Mié, 4=Jue, 5=Vie, 6=Sáb
  if (dow === 2) return toISODate(addDays(d, -1));
  if (dow === 3) return toISODate(addDays(d, -2));
  if (dow === 4) return toISODate(addDays(d, -3));
  if (dow === 5) return toISODate(addDays(d, 3));
  return toISODate(d);
}

/**
 * Ley 20.299 (Chile - Iglesias Evangélicas 31 Oct):
 * Si cae martes -> viernes previo; si cae miércoles -> viernes siguiente.
 */
function moveChileOct31(year: number): string {
  const d = new Date(year, 9, 31);
  const dow = d.getDay();
  if (dow === 2) return toISODate(addDays(d, -4));
  if (dow === 3) return toISODate(addDays(d, 2));
  return toISODate(d);
}

/**
 * Ley 27.399 (Argentina - feriados trasladables):
 * Martes/Miércoles -> lunes anterior; Jueves/Viernes -> lunes siguiente.
 */
function moveArgentinaMondayLaw(year: number, month1: number, day: number): string {
  const d = new Date(year, month1 - 1, day);
  const dow = d.getDay();
  if (dow === 2) return toISODate(addDays(d, -1));
  if (dow === 3) return toISODate(addDays(d, -2));
  if (dow === 4) return toISODate(addDays(d, 4));
  if (dow === 5) return toISODate(addDays(d, 3));
  return toISODate(d);
}

function getChileHolidays(year: number): Holiday[] {
  const easter = getEasterSunday(year);
  const list: Holiday[] = [
    {
      date: fmtDate(year, 1, 1),
      name: 'Año Nuevo',
      country: 'CL',
      isMajor: true,
      categoryLabel: 'Irrenunciable',
    },
    {
      date: toISODate(addDays(easter, -2)),
      name: 'Viernes Santo',
      country: 'CL',
      isMajor: true,
      categoryLabel: 'Semana Santa',
    },
    {
      date: toISODate(addDays(easter, -1)),
      name: 'Sábado Santo',
      country: 'CL',
      isMajor: true,
      categoryLabel: 'Semana Santa',
    },
    {
      date: fmtDate(year, 5, 1),
      name: 'Día Nacional del Trabajo',
      country: 'CL',
      isMajor: true,
      categoryLabel: 'Irrenunciable',
    },
    {
      date: fmtDate(year, 5, 21),
      name: 'Día de las Glorias Navales',
      country: 'CL',
      isMajor: false,
    },
    {
      date: fmtDate(year, 6, year % 4 === 0 || year % 4 === 1 ? 20 : 21),
      name: 'Día Nacional de los Pueblos Indígenas',
      country: 'CL',
      isMajor: false,
    },
    {
      date: moveChileMondayLaw(year, 6, 29),
      name: 'San Pedro y San Pablo',
      country: 'CL',
      isMajor: false,
    },
    {
      date: fmtDate(year, 7, 16),
      name: 'Día de la Virgen del Carmen',
      country: 'CL',
      isMajor: false,
    },
    {
      date: fmtDate(year, 8, 15),
      name: 'Asunción de la Virgen',
      country: 'CL',
      isMajor: false,
    },
    {
      date: fmtDate(year, 9, 18),
      name: 'Independencia Nacional (Fiestas Patrias)',
      country: 'CL',
      isMajor: true,
      categoryLabel: 'Irrenunciable',
    },
    {
      date: fmtDate(year, 9, 19),
      name: 'Día de las Glorias del Ejército (Fiestas Patrias)',
      country: 'CL',
      isMajor: true,
      categoryLabel: 'Irrenunciable',
    },
    {
      date: moveChileMondayLaw(year, 10, 12),
      name: 'Encuentro de Dos Mundos',
      country: 'CL',
      isMajor: false,
    },
    {
      date: moveChileOct31(year),
      name: 'Día de las Iglesias Evangélicas y Protestantes',
      country: 'CL',
      isMajor: false,
    },
    {
      date: fmtDate(year, 11, 1),
      name: 'Día de Todos los Santos',
      country: 'CL',
      isMajor: false,
    },
    {
      date: fmtDate(year, 12, 8),
      name: 'Inmaculada Concepción',
      country: 'CL',
      isMajor: false,
    },
    {
      date: fmtDate(year, 12, 25),
      name: 'Navidad',
      country: 'CL',
      isMajor: true,
      categoryLabel: 'Irrenunciable',
    },
  ];

  // Ley 20.215 y 20.983 Fiestas Patrias adicionales (17 o 20 de septiembre según día de semana)
  const sep18Dow = new Date(year, 8, 18).getDay();
  const sep19Dow = new Date(year, 8, 19).getDay();
  if (sep18Dow === 2 || sep18Dow === 6) {
    // Martes 18 -> Lunes 17 feriado; Sábado 18 -> Viernes 17 feriado
    list.push({
      date: fmtDate(year, 9, 17),
      name: 'Feriado Adicional Fiestas Patrias',
      country: 'CL',
      isMajor: true,
      categoryLabel: 'Fiestas Patrias',
    });
  }
  if (sep19Dow === 4) {
    // Jueves 19 -> Viernes 20 feriado
    list.push({
      date: fmtDate(year, 9, 20),
      name: 'Feriado Adicional Fiestas Patrias',
      country: 'CL',
      isMajor: true,
      categoryLabel: 'Fiestas Patrias',
    });
  }

  return list;
}

function getPeruHolidays(year: number): Holiday[] {
  const easter = getEasterSunday(year);
  return [
    {
      date: fmtDate(year, 1, 1),
      name: 'Año Nuevo',
      country: 'PE',
      isMajor: true,
      categoryLabel: 'Feriado Nacional Clave',
    },
    {
      date: toISODate(addDays(easter, -3)),
      name: 'Jueves Santo',
      country: 'PE',
      isMajor: true,
      categoryLabel: 'Semana Santa',
    },
    {
      date: toISODate(addDays(easter, -2)),
      name: 'Viernes Santo',
      country: 'PE',
      isMajor: true,
      categoryLabel: 'Semana Santa',
    },
    {
      date: fmtDate(year, 5, 1),
      name: 'Día del Trabajo',
      country: 'PE',
      isMajor: true,
      categoryLabel: 'Feriado Nacional Clave',
    },
    {
      date: fmtDate(year, 6, 7),
      name: 'Batalla de Arica y Día de la Bandera',
      country: 'PE',
      isMajor: false,
    },
    {
      date: fmtDate(year, 6, 29),
      name: 'San Pedro y San Pablo',
      country: 'PE',
      isMajor: false,
    },
    {
      date: fmtDate(year, 7, 23),
      name: 'Día de la Fuerza Aérea del Perú',
      country: 'PE',
      isMajor: false,
    },
    {
      date: fmtDate(year, 7, 28),
      name: 'Fiestas Patrias — Independencia del Perú',
      country: 'PE',
      isMajor: true,
      categoryLabel: 'Fiestas Patrias',
    },
    {
      date: fmtDate(year, 7, 29),
      name: 'Fiestas Patrias — Gran Parada Militar',
      country: 'PE',
      isMajor: true,
      categoryLabel: 'Fiestas Patrias',
    },
    {
      date: fmtDate(year, 8, 6),
      name: 'Batalla de Junín',
      country: 'PE',
      isMajor: false,
    },
    {
      date: fmtDate(year, 8, 30),
      name: 'Santa Rosa de Lima',
      country: 'PE',
      isMajor: false,
    },
    {
      date: fmtDate(year, 10, 8),
      name: 'Combate de Angamos',
      country: 'PE',
      isMajor: false,
    },
    {
      date: fmtDate(year, 11, 1),
      name: 'Día de Todos los Santos',
      country: 'PE',
      isMajor: false,
    },
    {
      date: fmtDate(year, 12, 8),
      name: 'Inmaculada Concepción',
      country: 'PE',
      isMajor: false,
    },
    {
      date: fmtDate(year, 12, 9),
      name: 'Batalla de Ayacucho',
      country: 'PE',
      isMajor: false,
    },
    {
      date: fmtDate(year, 12, 25),
      name: 'Navidad',
      country: 'PE',
      isMajor: true,
      categoryLabel: 'Feriado Nacional Clave',
    },
  ];
}

function getArgentinaHolidays(year: number): Holiday[] {
  const easter = getEasterSunday(year);
  return [
    {
      date: fmtDate(year, 1, 1),
      name: 'Año Nuevo',
      country: 'AR',
      isMajor: true,
      categoryLabel: 'Inamovible Clave',
    },
    {
      date: toISODate(addDays(easter, -48)),
      name: 'Lunes de Carnaval',
      country: 'AR',
      isMajor: true,
      categoryLabel: 'Carnaval',
    },
    {
      date: toISODate(addDays(easter, -47)),
      name: 'Martes de Carnaval',
      country: 'AR',
      isMajor: true,
      categoryLabel: 'Carnaval',
    },
    {
      date: fmtDate(year, 3, 24),
      name: 'Día Nacional de la Memoria por la Verdad y la Justicia',
      country: 'AR',
      isMajor: false,
    },
    {
      date: fmtDate(year, 4, 2),
      name: 'Día del Veterano y de los Caídos en Malvinas',
      country: 'AR',
      isMajor: false,
    },
    {
      date: toISODate(addDays(easter, -2)),
      name: 'Viernes Santo',
      country: 'AR',
      isMajor: true,
      categoryLabel: 'Semana Santa',
    },
    {
      date: fmtDate(year, 5, 1),
      name: 'Día del Trabajador',
      country: 'AR',
      isMajor: true,
      categoryLabel: 'Inamovible Clave',
    },
    {
      date: fmtDate(year, 5, 25),
      name: 'Día de la Revolución de Mayo',
      country: 'AR',
      isMajor: true,
      categoryLabel: 'Fecha Patria',
    },
    {
      date: moveArgentinaMondayLaw(year, 6, 17),
      name: 'Paso a la Inmortalidad del Gral. Güemes',
      country: 'AR',
      isMajor: false,
    },
    {
      date: fmtDate(year, 6, 20),
      name: 'Paso a la Inmortalidad del Gral. Manuel Belgrano',
      country: 'AR',
      isMajor: false,
    },
    {
      date: fmtDate(year, 7, 9),
      name: 'Día de la Independencia',
      country: 'AR',
      isMajor: true,
      categoryLabel: 'Fecha Patria',
    },
    {
      date: moveArgentinaMondayLaw(year, 8, 17),
      name: 'Paso a la Inmortalidad del Gral. José de San Martín',
      country: 'AR',
      isMajor: false,
    },
    {
      date: moveArgentinaMondayLaw(year, 10, 12),
      name: 'Día del Respeto a la Diversidad Cultural',
      country: 'AR',
      isMajor: false,
    },
    {
      date: moveArgentinaMondayLaw(year, 11, 20),
      name: 'Día de la Soberanía Nacional',
      country: 'AR',
      isMajor: false,
    },
    {
      date: fmtDate(year, 12, 8),
      name: 'Inmaculada Concepción de María',
      country: 'AR',
      isMajor: false,
    },
    {
      date: fmtDate(year, 12, 25),
      name: 'Navidad',
      country: 'AR',
      isMajor: true,
      categoryLabel: 'Inamovible Clave',
    },
  ];
}

export function getHolidaysMap(country: CountryCode, years: number[]): Map<string, Holiday> {
  const map = new Map<string, Holiday>();
  const uniqueYears = Array.from(new Set(years));

  for (const yr of uniqueYears) {
    let holidays: Holiday[] = [];
    if (country === 'CL') holidays = getChileHolidays(yr);
    else if (country === 'PE') holidays = getPeruHolidays(yr);
    else holidays = getArgentinaHolidays(yr);

    for (const h of holidays) {
      // Si dos feriados coinciden el mismo día, priorizar el más importante o combinar nombres
      const existing = map.get(h.date);
      if (existing) {
        map.set(h.date, {
          ...existing,
          name: `${existing.name} / ${h.name}`,
          isMajor: existing.isMajor || h.isMajor,
        });
      } else {
        map.set(h.date, h);
      }
    }
  }

  return map;
}
