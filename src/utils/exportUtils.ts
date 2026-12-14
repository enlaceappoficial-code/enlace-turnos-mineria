import { COUNTRIES } from './holidays';
import { getPreset, getStatusMeta, MONTH_NAMES, WEEKDAY_SHORT } from './shiftEngine';
import { PeriodStats, ShiftConfig } from '../types';
import { KIND_META, loadPersonal } from './reminders';

function alarm(daysBefore: number, text: string): string {
  const trigger = daysBefore === 0 ? 'PT0S' : `-P${daysBefore}D`;
  return ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text}`, `TRIGGER:${trigger}`, 'END:VALARM'].join('\r\n');
}

export function formatReadableDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const dow = (date.getDay() + 6) % 7;
  return `${WEEKDAY_SHORT[dow]} ${d} de ${MONTH_NAMES[m - 1]} ${y}`;
}

export function buildShareReportText(config: ShiftConfig, stats: PeriodStats): string {
  const countryObj = COUNTRIES.find((c) => c.code === config.country);
  const lines: string[] = [];

  lines.push(`⛏️ *MI TURNO MINERO (${config.shiftCode})*`);
  if (config.workerName || config.faenaName) {
    const meta = [config.workerName, config.faenaName].filter(Boolean).join(' · ');
    lines.push(`👤 ${meta}`);
  }
  const preset = getPreset(config.shiftCode);
  const phaseMax = config.startPhase === 'rest' ? preset.restDays : preset.workDays;
  const clampedDay = Math.min(Math.max(1, config.startPhaseDay || 1), phaseMax);
  if (config.startPhase === 'work' && clampedDay === 1) {
    lines.push(`📅 Inicio de ciclo: ${formatReadableDate(config.startDate)}`);
  } else {
    const phaseText = config.startPhase === 'rest' ? 'Descanso' : 'Trabajo';
    lines.push(
      `📅 Desde: ${formatReadableDate(config.startDate)} (partiendo en Día ${clampedDay}/${phaseMax} de ${phaseText})`
    );
  }
  lines.push(
    `🗓️ Proyección: ${config.horizonMonths === 12 ? 'Año completo (12 meses)' : `Próximos ${config.horizonMonths} meses`} | ${countryObj?.flag ?? ''} ${countryObj?.name ?? config.country}`
  );
  lines.push('');
  lines.push(`📊 *RESUMEN DEL PERIODO (${stats.totalDaysEvaluated} días)*`);
  lines.push(
    `🟠 Trabajo en turno: ${stats.totalWorkBlockDays} días` +
      (config.includeTravelDays ? ` (${stats.workPureDays} de faena + ${stats.travelDownDays} de bajada)` : '')
  );
  if (config.includeTravelDays) {
    lines.push(`🟣 Bajadas (día ${preset.workDays} de ${preset.workDays} de trabajo): ${stats.travelDownDays}`);
  }
  lines.push(
    `🟢 Descanso: ${stats.totalRestBlockDays} días` +
      (config.includeTravelDays ? ` (${stats.restPureDays} libres + ${stats.travelUpDays} de subida)` : '')
  );
  if (config.includeTravelDays) {
    lines.push(`🔵 Subidas (día ${preset.restDays} de ${preset.restDays} de descanso): ${stats.travelUpDays}`);
  }
  lines.push('');
  lines.push(
    `⭐ *FERIADOS IMPORTANTES:* ${stats.majorHolidaysFree} en descanso · ${stats.majorHolidaysWorking} trabajando${
      config.includeTravelDays ? ` · ${stats.majorHolidaysTravel} en viaje` : ''
    }`
  );

  if (stats.holidays.length > 0) {
    lines.push('');
    lines.push(`📌 *DETALLE DE FERIADOS:*`);
    for (const item of stats.holidays) {
      const pos = `día ${item.dayInfo.phaseDay}/${item.dayInfo.phaseTotal}`;
      const statusIcon =
        item.dayInfo.status === 'rest'
          ? `🟢 Libre (descanso ${pos})`
          : item.dayInfo.status === 'work'
          ? `🟠 Trabaja (turno ${pos})`
          : item.dayInfo.status === 'travel_down'
          ? `🟣 Bajada (turno ${pos})`
          : `🔵 Subida (descanso ${pos})`;
      const star = item.holiday.isMajor ? '⭐ ' : '';
      const sunday = item.dayInfo.dayOfWeek === 6 ? ' ⚠️ Cae domingo: no se paga como feriado' : '';
      lines.push(
        `• ${formatReadableDate(item.holiday.date)} — ${star}${item.holiday.name}: *${statusIcon}*${sunday}`
      );
    }
  }

  return lines.join('\n');
}

export function downloadTravelAndHolidaysICS(config: ShiftConfig, stats: PeriodStats, monthsDays: { dateStr: string; status: string; phaseDay: number; phaseTotal: number }[]): void {
  const events: string[] = [];
  const personal = loadPersonal();
  const { daysBefore, travel, dates } = personal.settings;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  for (const d of monthsDays) {
    if (d.status === 'travel_up' || d.status === 'travel_down') {
      const dt = d.dateStr.replace(/-/g, '');
      const title =
        d.status === 'travel_up'
          ? `🚌 SUBIDA A FAENA (Turno ${config.shiftCode})`
          : `🏠 BAJADA A CASA (Turno ${config.shiftCode})`;
      const desc = getStatusMeta(d.status).description;
      events.push(
        [
          'BEGIN:VEVENT',
          `UID:turno-${dt}-${d.status}@turnominero.pwa`,
          `DTSTAMP:${stamp}`,
          `DTSTART;VALUE=DATE:${dt}`,
          `SUMMARY:${title}`,
          `DESCRIPTION:${desc}`,
          ...(travel
            ? [alarm(daysBefore, d.status === 'travel_up' ? 'Prepara tu maleta: subes a faena' : 'Se viene tu bajada a casa')]
            : []),
          'END:VEVENT',
        ].join('\r\n')
      );
    }
  }

  for (const h of stats.holidays) {
    const dt = h.holiday.date.replace(/-/g, '');
    const meta = getStatusMeta(h.dayInfo.status);
    events.push(
      [
        'BEGIN:VEVENT',
        `UID:feriado-${dt}@turnominero.pwa`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${dt}`,
        `SUMMARY:${h.holiday.isMajor ? '⭐ ' : ''}${h.holiday.name} (${meta.shortLabel})`,
        `DESCRIPTION:Estado de turno: ${meta.label}`,
        'END:VEVENT',
      ].join('\r\n')
    );
  }

  if (dates) {
    for (const p of personal.dates) {
      const dt = p.date.replace(/-/g, '');
      events.push(
        [
          'BEGIN:VEVENT',
          `UID:fecha-${p.id}@turnominero.pwa`,
          `DTSTAMP:${stamp}`,
          `DTSTART;VALUE=DATE:${dt}`,
          ...(p.yearly ? ['RRULE:FREQ=YEARLY'] : []),
          `SUMMARY:${KIND_META[p.kind].emoji} ${p.title}`,
          alarm(daysBefore, `${p.title}: fecha importante`),
          'END:VEVENT',
        ].join('\r\n')
      );
    }
  }

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mi Turno Minero PWA//ES',
    'CALSCALE:GREGORIAN',
    ...events,
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `turno-${config.shiftCode}-${config.startDate}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

