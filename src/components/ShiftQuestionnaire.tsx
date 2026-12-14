import React, { useState } from 'react';
import {
  Calendar,
  Compass,
  Globe2,
  HardHat,
  PlaneLanding,
  PlaneTakeoff,
  RotateCcw,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import { CountryCode, HorizonMonths, ShiftCode, ShiftConfig, StartPhase } from '../types';
import { COUNTRIES } from '../utils/holidays';
import { formatISODate, getPreset, getTodayISO, SHIFT_PRESETS } from '../utils/shiftEngine';

interface Props {
  config: ShiftConfig;
  onChange: (next: ShiftConfig) => void;
}

const HORIZON_OPTIONS: { months: HorizonMonths; label: string; tag?: string }[] = [
  { months: 3, label: '3 Meses' },
  { months: 4, label: '4 Meses' },
  { months: 5, label: '5 Meses' },
  { months: 6, label: '6 Meses' },
  { months: 12, label: 'Año Completo', tag: '12M' },
];

export const ShiftQuestionnaire: React.FC<Props> = ({ config, onChange }) => {
  const [showExtra, setShowExtra] = useState(
    Boolean(config.workerName || config.faenaName || config.projectBackwards)
  );

  const currentPreset = getPreset(config.shiftCode);
  const maxDaysInSelectedPhase =
    config.startPhase === 'rest' ? currentPreset.restDays : currentPreset.workDays;
  const activePhaseDay = Math.min(
    Math.max(1, config.startPhaseDay || 1),
    maxDaysInSelectedPhase
  );

  const update = <K extends keyof ShiftConfig>(key: K, value: ShiftConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  const handleShiftChange = (nextCode: ShiftCode) => {
    const nextPreset = getPreset(nextCode);
    const nextMax =
      config.startPhase === 'rest' ? nextPreset.restDays : nextPreset.workDays;
    onChange({
      ...config,
      shiftCode: nextCode,
      startPhaseDay: Math.min(Math.max(1, config.startPhaseDay || 1), nextMax),
    });
  };

  const handlePhaseChange = (nextPhase: StartPhase) => {
    const nextMax =
      nextPhase === 'rest' ? currentPreset.restDays : currentPreset.workDays;
    onChange({
      ...config,
      startPhase: nextPhase,
      startPhaseDay: Math.min(Math.max(1, config.startPhaseDay || 1), nextMax),
    });
  };

  const todayISO = getTodayISO();
  const tomorrowISO = (() => {
    const now = new Date();
    return formatISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  })();
  const nextMondayISO = (() => {
    const now = new Date();
    const day = now.getDay();
    const diffToMonday = day === 0 ? 1 : 8 - day;
    return formatISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday));
  })();
  const jan1ISO = (() => {
    const now = new Date();
    const yr = now.getFullYear() + (now.getMonth() >= 10 ? 1 : 0);
    return `${yr}-01-01`;
  })();

  const setStartYearJan1 = () => {
    onChange({
      ...config,
      startDate: jan1ISO,
      horizonMonths: 12,
    });
  };

  return (
    <section className="no-print rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-6 shadow-xl backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30">
            <HardHat className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Configura tu Turno Minero
            </h2>
            <p className="text-xs text-slate-400">
              Elige tu sistema, desde qué fecha quieres ver y en qué día de tu turno o descanso estás
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowExtra((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition cursor-pointer"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          {showExtra ? 'Ocultar extras' : 'Nombre / Opciones'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* PASO 1: Tipo de turno */}
        <div className="lg:col-span-4 space-y-2">
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/20 text-[11px]">
              1
            </span>
            ¿Cuál es tu jornada / turno?
          </label>
          <div className="grid grid-cols-5 gap-1.5">
            {SHIFT_PRESETS.map((preset) => {
              const active = config.shiftCode === preset.code;
              return (
                <button
                  key={preset.code}
                  type="button"
                  onClick={() => handleShiftChange(preset.code as ShiftCode)}
                  className={`flex flex-col items-center justify-center rounded-xl border px-1.5 py-2.5 text-center transition cursor-pointer ${
                    active
                      ? 'border-amber-400 bg-amber-500/20 text-white shadow-md shadow-amber-500/10 ring-1 ring-amber-400/50'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:bg-slate-800/60'
                  }`}
                >
                  <span className="text-sm sm:text-base font-extrabold tracking-tight">
                    {preset.label}
                  </span>
                  <span className="mt-0.5 text-[10px] text-slate-400 leading-tight">
                    {preset.workDays}T · {preset.restDays}D
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* PASO 2: Fecha de inicio + En qué día del turno o descanso vas */}
        <div className="lg:col-span-5 space-y-2.5">
          <label
            htmlFor="start-date-input"
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/20 text-[11px]">
              2
            </span>
            Fecha y día actual de tu ciclo
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            {/* Fecha */}
            <div className="sm:col-span-5">
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="start-date-input"
                  type="date"
                  value={config.startDate}
                  onChange={(e) => {
                    if (e.target.value) update('startDate', e.target.value);
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-2.5 py-2.5 text-xs sm:text-sm font-medium text-white focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400 [color-scheme:dark]"
                />
              </div>
            </div>

            {/* Selector En Turno / En Descanso + Número de Día (ej: Día 5, 10, 12...) */}
            <div className="sm:col-span-7 flex gap-1.5">
              <div className="inline-flex rounded-xl border border-slate-700 bg-slate-950 p-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handlePhaseChange('work')}
                  className={`rounded-lg px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                    config.startPhase === 'work'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Turno
                </button>
                <button
                  type="button"
                  onClick={() => handlePhaseChange('rest')}
                  className={`rounded-lg px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                    config.startPhase === 'rest'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Descanso
                </button>
              </div>

              <select
                aria-label="En qué día del ciclo estás en esa fecha"
                value={activePhaseDay}
                onChange={(e) => update('startPhaseDay', Number(e.target.value))}
                className={`w-full rounded-xl border px-2.5 py-2 text-xs sm:text-sm font-bold text-white focus:outline-none [color-scheme:dark] cursor-pointer ${
                  config.startPhase === 'work'
                    ? 'border-amber-500/50 bg-slate-950 focus:border-amber-400'
                    : 'border-emerald-500/50 bg-slate-950 focus:border-emerald-400'
                }`}
              >
                {Array.from({ length: maxDaysInSelectedPhase }, (_, idx) => {
                  const dayNum = idx + 1;
                  const isFirst = dayNum === 1;
                  const isLast = dayNum === maxDaysInSelectedPhase;
                  let suffix = '';
                  if (isFirst) {
                    suffix = ' (Inicio)';
                  } else if (isLast && config.includeTravelDays && maxDaysInSelectedPhase >= 2) {
                    suffix = config.startPhase === 'work' ? ' (Bajada)' : ' (Subida)';
                  }
                  return (
                    <option key={dayNum} value={dayNum}>
                      Día {dayNum} de {maxDaysInSelectedPhase}
                      {suffix}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Hoy', date: todayISO, onClick: () => update('startDate', todayISO), active: config.startDate === todayISO },
                { label: 'Mañana', date: tomorrowISO, onClick: () => update('startDate', tomorrowISO), active: config.startDate === tomorrowISO },
                { label: 'Próx. Lunes', date: nextMondayISO, onClick: () => update('startDate', nextMondayISO), active: config.startDate === nextMondayISO && nextMondayISO !== tomorrowISO },
                { label: '1 Ene + Año', date: jan1ISO, onClick: setStartYearJan1, active: config.startDate === jan1ISO },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={btn.onClick}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] transition cursor-pointer ${
                    btn.active
                      ? 'border-amber-400 bg-amber-500/25 font-bold text-white ring-1 ring-amber-400/50 shadow-sm shadow-amber-500/20'
                      : 'border-slate-800 bg-slate-800/80 font-medium text-slate-300 hover:border-slate-700 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <span className="text-[11px] text-slate-400">
              {activePhaseDay > 1 || config.startPhase === 'rest' ? (
                <strong className="text-amber-300">
                  Partiendo en Día {activePhaseDay}/{maxDaysInSelectedPhase} de{' '}
                  {config.startPhase === 'work' ? 'turno' : 'descanso'}
                </strong>
              ) : (
                'Si ya vas en turno avanzado, elige el día arriba'
              )}
            </span>
          </div>
        </div>

        {/* PASO 3: País de feriados */}
        <div className="lg:col-span-3 space-y-2">
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/20 text-[11px]">
              3
            </span>
            <Globe2 className="h-3.5 w-3.5" />
            País de Feriados
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {COUNTRIES.map((c) => {
              const active = config.country === c.code;
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => update('country', c.code as CountryCode)}
                  className={`flex flex-col items-center justify-center rounded-xl border py-2 px-2 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'border-amber-400 bg-amber-500/20 text-white ring-1 ring-amber-400/40'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="text-base leading-none">{c.flag}</span>
                  <span className="mt-1 text-[11px]">{c.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* PASO 4: Horizonte de meses + Días de viaje */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-4 pt-4 border-t border-slate-800/80">
        <div className="lg:col-span-6 space-y-2">
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500/20 text-[11px]">
              4
            </span>
            <Compass className="h-3.5 w-3.5" />
            ¿Cuántos meses deseas proyectar?
          </label>
          <div className="grid grid-cols-5 gap-1.5">
            {HORIZON_OPTIONS.map((opt) => {
              const active = config.horizonMonths === opt.months;
              return (
                <button
                  key={opt.months}
                  type="button"
                  onClick={() => update('horizonMonths', opt.months)}
                  className={`rounded-xl border px-2 py-2 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'border-sky-400 bg-sky-500/20 text-white ring-1 ring-sky-400/40'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggle Días de Viaje */}
        <div className="lg:col-span-6 flex items-center">
          <div
            onClick={() => update('includeTravelDays', !config.includeTravelDays)}
            role="switch"
            aria-checked={config.includeTravelDays}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                update('includeTravelDays', !config.includeTravelDays);
              }
            }}
            className={`w-full flex items-center justify-between gap-3 rounded-xl border p-3.5 transition cursor-pointer ${
              config.includeTravelDays
                ? 'border-violet-500/40 bg-gradient-to-r from-violet-950/40 via-slate-900 to-cyan-950/40'
                : 'border-slate-800 bg-slate-950/60'
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs sm:text-sm font-bold text-white">
                  Marcar Días de Viaje (Subida y Bajada)
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-semibold text-violet-300 ring-1 ring-violet-400/30">
                  <PlaneLanding className="h-3 w-3" /> Bajada = últ. trabajo
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-semibold text-cyan-300 ring-1 ring-cyan-400/30">
                  <PlaneTakeoff className="h-3 w-3" /> Subida = últ. descanso
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Pinta en color especial el último día de trabajo (bajada) y el último día de descanso (subida).
              </p>
            </div>

            <div
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                config.includeTravelDays ? 'bg-violet-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  config.includeTravelDays ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Opciones adicionales colapsables */}
      {showExtra && (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              <User className="inline h-3 w-3 mr-1" />
              Trabajador / Turno (opcional para informe)
            </label>
            <input
              type="text"
              placeholder="Ej: Juan Pérez · Turno B"
              value={config.workerName}
              onChange={(e) => update('workerName', e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Faena / Proyecto (opcional)
            </label>
            <input
              type="text"
              placeholder="Ej: Minera Escondida / Chuquicamata"
              value={config.faenaName}
              onChange={(e) => update('faenaName', e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2">
            <div>
              <span className="block text-xs font-semibold text-slate-200">
                <RotateCcw className="inline h-3 w-3 mr-1 text-amber-400" />
                Proyectar días previos del mes
              </span>
              <span className="text-[10px] text-slate-400">
                Calcula el ciclo antes de la fecha de inicio
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.projectBackwards}
              onChange={(e) => update('projectBackwards', e.target.checked)}
              className="h-4 w-4 accent-amber-500 rounded cursor-pointer"
            />
          </div>
        </div>
      )}
    </section>
  );
};
