import React, { useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Flag,
  Info,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { ComputedDay, DayStatus, ImportantDate, MonthCalendar, ShiftConfig } from '../types';
import { KIND_META } from '../utils/reminders';
import { formatReadableDate } from '../utils/exportUtils';
import { getStatusMeta, WEEKDAY_SHORT } from '../utils/shiftEngine';

interface Props {
  months: MonthCalendar[];
  config: ShiftConfig;
  events?: Map<string, ImportantDate[]>;
}

function getDayCellClasses(status: DayStatus, isToday: boolean, hasHoliday: boolean, isMajorHoliday: boolean): string {
  const base =
    'relative flex flex-col items-center justify-between p-1 sm:p-1.5 min-h-[50px] sm:min-h-[56px] transition select-none cursor-pointer';

  let colorCls = '';
  switch (status) {
    case 'work':
      colorCls =
        'bg-amber-500/25 text-amber-100 border-y border-amber-500/40 hover:bg-amber-500/35';
      break;
    case 'travel_down':
      colorCls =
        'bg-violet-500/35 text-violet-100 border-y border-violet-400/60 hover:bg-violet-500/45 font-semibold';
      break;
    case 'rest':
      colorCls =
        'bg-emerald-500/25 text-emerald-100 border-y border-emerald-500/40 hover:bg-emerald-500/35';
      break;
    case 'travel_up':
      colorCls =
        'bg-cyan-500/35 text-cyan-100 border-y border-cyan-400/60 hover:bg-cyan-500/45 font-semibold';
      break;
    default:
      colorCls =
        'bg-slate-900/40 text-slate-500 border-y border-slate-800/60 hover:bg-slate-800/40';
      break;
  }

  const holidayRing = hasHoliday
    ? isMajorHoliday
      ? 'ring-2 ring-inset ring-rose-400 z-10'
      : 'ring-1 ring-inset ring-rose-400/70 z-10'
    : '';

  const todayOutline = isToday ? 'outline outline-2 -outline-offset-2 outline-white z-20' : '';

  return `${base} ${colorCls} ${holidayRing} ${todayOutline}`;
}

/**
 * Determina el color de la barra lateral de la semana ("se marcan las semanas en colores")
 */
function getWeekRibbonInfo(week: (ComputedDay | null)[]): {
  barClass: string;
  title: string;
} {
  let workCount = 0;
  let restCount = 0;
  let travelCount = 0;

  for (const d of week) {
    if (!d || d.status === 'before_start') continue;
    if (d.status === 'work') workCount++;
    else if (d.status === 'rest') restCount++;
    else if (d.status === 'travel_down' || d.status === 'travel_up') travelCount++;
  }

  if (workCount === 0 && restCount === 0 && travelCount === 0) {
    return { barClass: 'bg-slate-800', title: 'Sin turno asignado' };
  }
  if (workCount > 0 && restCount === 0) {
    return { barClass: 'bg-amber-500', title: 'Semana completa de Trabajo' };
  }
  if (restCount > 0 && workCount === 0) {
    return { barClass: 'bg-emerald-500', title: 'Semana completa de Descanso' };
  }
  return {
    barClass: 'bg-gradient-to-b from-amber-400 via-violet-500 to-emerald-400',
    title: 'Semana de Cambio de Turno / Viaje',
  };
}

export const CalendarGrid: React.FC<Props> = ({ months, config, events }) => {
  const [selectedDay, setSelectedDay] = useState<ComputedDay | null>(null);

  return (
    <section className="space-y-4">
      {/* Leyenda visual fija */}
      <div className="print-card sticky top-2 z-30 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/95 px-4 py-3 shadow-lg backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
            <span className="h-3.5 w-3.5 rounded bg-amber-500/40 ring-1 ring-amber-400" />
            Trabajo
          </span>

          {config.includeTravelDays && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-violet-200">
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded bg-violet-500/60 ring-1 ring-violet-300 text-[9px]">
                ↓
              </span>
              Viaje Bajada (últ. trabajo)
            </span>
          )}

          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
            <span className="h-3.5 w-3.5 rounded bg-emerald-500/40 ring-1 ring-emerald-400" />
            Descanso
          </span>

          {config.includeTravelDays && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-200">
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded bg-cyan-500/60 ring-1 ring-cyan-300 text-[9px]">
                ↑
              </span>
              Viaje Subida (últ. descanso)
            </span>
          )}

          <span className="inline-flex items-center gap-1.5 font-semibold text-rose-300">
            <span className="flex h-3.5 w-3.5 items-center justify-center rounded ring-2 ring-rose-400 text-[9px]">
              ★
            </span>
            Feriado Importante
          </span>
        </div>

        <span className="no-print hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-400">
          <Info className="h-3.5 w-3.5 text-slate-400" />
          Toca cualquier día para ver detalle
        </span>
      </div>

      {/* Cuadrícula de meses */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {months.map((m) => (
          <article
            key={`${m.year}-${m.month}`}
            className="print-card flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/75 shadow-lg"
          >
            {/* Cabecera del mes */}
            <header className="flex items-center justify-between border-b border-slate-800 bg-slate-950/60 px-4 py-3">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-amber-400" />
                <h3 className="text-base font-bold text-white">
                  {m.monthName}{' '}
                  <span className="text-slate-400 font-medium">{m.year}</span>
                </h3>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <span
                  title="Días de trabajo en el mes"
                  className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-amber-300 ring-1 ring-amber-500/30"
                >
                  {m.summary.workDays + m.summary.travelDownDays}T
                </span>
                <span
                  title="Días de descanso en el mes"
                  className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300 ring-1 ring-emerald-500/30"
                >
                  {m.summary.restDays + m.summary.travelUpDays}D
                </span>
                {m.summary.holidaysCount > 0 && (
                  <span
                    title="Feriados en el mes"
                    className="rounded-md bg-rose-500/15 px-1.5 py-0.5 text-rose-300 ring-1 ring-rose-500/30"
                  >
                    {m.summary.holidaysCount}F
                  </span>
                )}
              </div>
            </header>

            {/* Encabezados Lun..Dom */}
            <div className="grid grid-cols-[6px_repeat(7,minmax(0,1fr))] border-b border-slate-800/80 bg-slate-950/40 text-center text-[11px] font-semibold text-slate-400">
              <div />
              {WEEKDAY_SHORT.map((wd, idx) => (
                <div
                  key={wd}
                  className={`py-1.5 ${idx >= 5 ? 'text-slate-300' : ''}`}
                >
                  {wd}
                </div>
              ))}
            </div>

            {/* Semanas coloreadas */}
            <div className="divide-y divide-slate-950/70 p-1.5 space-y-1">
              {m.weeks.map((week, wIdx) => {
                const ribbon = getWeekRibbonInfo(week);
                return (
                  <div
                    key={wIdx}
                    title={ribbon.title}
                    className="grid grid-cols-[6px_repeat(7,minmax(0,1fr))] overflow-hidden rounded-xl bg-slate-950/40"
                  >
                    {/* Indicador lateral de color de la semana */}
                    <div className={`${ribbon.barClass} w-1.5`} />

                    {week.map((day, dIdx) => {
                      if (!day) {
                        return (
                          <div
                            key={`empty-${dIdx}`}
                            className="min-h-[50px] sm:min-h-[56px] bg-slate-950/30"
                          />
                        );
                      }

                      const hasHoliday = Boolean(day.holiday);
                      const isMajor = Boolean(day.holiday?.isMajor);
                      const cls = getDayCellClasses(
                        day.status,
                        day.isToday,
                        hasHoliday,
                        isMajor
                      );

                      // Bordes redondeados cuando cambia el estado dentro de la fila semanal
                      const prevDay = dIdx > 0 ? week[dIdx - 1] : null;
                      const nextDay = dIdx < 6 ? week[dIdx + 1] : null;
                      const roundLeft =
                        !prevDay || prevDay.status !== day.status ? 'rounded-l-lg ml-0.5' : '';
                      const roundRight =
                        !nextDay || nextDay.status !== day.status ? 'rounded-r-lg mr-0.5' : '';

                      return (
                        <button
                          key={day.dateStr}
                          type="button"
                          onClick={() => setSelectedDay(day)}
                          className={`${cls} ${roundLeft} ${roundRight}`}
                        >
                          {/* Fila superior: Número de día + Estrella feriado */}
                          <div className="flex w-full items-center justify-between px-0.5">
                            <span
                              className={`text-xs sm:text-sm leading-none ${
                                day.isToday
                                  ? 'font-black underline decoration-2'
                                  : 'font-bold'
                              }`}
                            >
                              {day.dayOfMonth}
                            </span>

                            {day.isStartDate && (
                              <Flag
                                className="h-2.5 w-2.5 text-amber-300 shrink-0"
                                aria-label="Inicio de turno"
                              />
                            )}

                            {hasHoliday && (
                              <Star
                                className={`h-3 w-3 shrink-0 ${
                                  isMajor
                                    ? 'fill-rose-400 text-rose-300'
                                    : 'text-rose-300'
                                }`}
                              />
                            )}
                          </div>

                          {/* Fila inferior: Etiqueta de viaje o día de fase */}
                          <div className="mt-1 flex w-full items-center justify-center">
                            {events?.get(day.dateStr) && (<span className="mr-0.5 text-[11px] leading-none">{KIND_META[events.get(day.dateStr)![0].kind].emoji}</span>)}
                            {day.status === 'travel_down' ? (
                              <span className="inline-flex items-center gap-0.5 rounded bg-violet-950/80 px-1 py-0.5 text-[9px] font-bold text-violet-200 leading-none">
                                <ArrowDownRight className="h-2.5 w-2.5" />
                                BAJA
                              </span>
                            ) : day.status === 'travel_up' ? (
                              <span className="inline-flex items-center gap-0.5 rounded bg-cyan-950/80 px-1 py-0.5 text-[9px] font-bold text-cyan-200 leading-none">
                                <ArrowUpRight className="h-2.5 w-2.5" />
                                SUBE
                              </span>
                            ) : day.status === 'work' ? (
                              <span className="text-[9px] font-medium text-amber-200/80 leading-none">
                                T{day.phaseDay}
                              </span>
                            ) : day.status === 'rest' ? (
                              <span className="text-[9px] font-medium text-emerald-200/80 leading-none">
                                D{day.phaseDay}
                              </span>
                            ) : null}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* Lista rápida de feriados en ese mes si existen */}
            {m.summary.holidaysCount > 0 && (
              <footer className="mt-auto border-t border-slate-800/80 bg-slate-950/50 px-3.5 py-2 space-y-1">
                {m.weeks
                  .flat()
                  .filter((d): d is ComputedDay => Boolean(d && d.holiday))
                  .map((d) => {
                    const meta = getStatusMeta(d.status);
                    const pillColor =
                      d.status === 'rest'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : d.status === 'work'
                        ? 'bg-amber-500/20 text-amber-300'
                        : d.status === 'travel_down'
                        ? 'bg-violet-500/25 text-violet-200'
                        : d.status === 'travel_up'
                        ? 'bg-cyan-500/25 text-cyan-200'
                        : 'bg-slate-800 text-slate-400';

                    return (
                      <div
                        key={d.dateStr}
                        onClick={() => setSelectedDay(d)}
                        className="flex items-center justify-between gap-2 text-[11px] cursor-pointer hover:bg-slate-800/40 rounded px-1 py-0.5"
                      >
                        <span className="truncate text-slate-300">
                          <strong className="text-rose-300">{d.dayOfMonth}:</strong>{' '}
                          {d.holiday?.isMajor ? '⭐ ' : ''}
                          {d.holiday?.name}{d.dayOfWeek === 6 ? ' ⚠️ domingo (no se paga)' : ''}
                        </span>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${pillColor}`}
                        >
                          {meta.shortLabel}
                        </span>
                      </div>
                    );
                  })}
              </footer>
            )}
          </article>
        ))}
      </div>

      {/* Modal / Tarjeta de detalle de un día al hacer clic */}
      {selectedDay && (
        <div
          onClick={() => setSelectedDay(null)}
          className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Detalle de Jornada · Turno {config.shiftCode}
                </p>
                <h4 className="text-lg font-bold text-white mt-0.5">
                  {formatReadableDate(selectedDay.dateStr)}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="rounded-lg bg-slate-800 p-1.5 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {(() => {
              const meta = getStatusMeta(selectedDay.status);
              const badgeCls =
                selectedDay.status === 'work'
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                  : selectedDay.status === 'travel_down'
                  ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
                  : selectedDay.status === 'rest'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                  : selectedDay.status === 'travel_up'
                  ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-800 text-slate-300';

              return (
                <div className={`rounded-xl border p-3.5 ${badgeCls}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-extrabold">{meta.label}</span>
                    {selectedDay.status !== 'before_start' && (
                      <span className="text-xs font-semibold opacity-90">
                        Día {selectedDay.phaseDay} de {selectedDay.phaseTotal}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs opacity-85">{meta.description}</p>
                </div>
              );
            })()}

            {(events?.get(selectedDay.dateStr) ?? []).map((ev) => (
              <div key={ev.id} className="rounded-xl border border-fuchsia-500/40 bg-fuchsia-500/10 p-3.5 text-sm font-bold text-white">{KIND_META[ev.kind].emoji} {ev.title}</div>
            ))}

            {selectedDay.holiday && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5">
                <div className="flex items-center gap-2 text-rose-300">
                  <Sparkles className="h-4 w-4 shrink-0" />
                  <span className="text-xs font-bold uppercase tracking-wide">
                    {selectedDay.holiday.isMajor
                      ? `Feriado Importante (${selectedDay.holiday.categoryLabel ?? 'Clave'})`
                      : 'Feriado Nacional'}
                  </span>
                </div>
                <p className="mt-1 text-sm font-bold text-white">
                  {selectedDay.holiday.name}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};


