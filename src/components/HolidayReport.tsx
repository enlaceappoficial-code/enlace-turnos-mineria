import React, { useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Briefcase,
  CalendarPlus,
  Check,
  Coffee,
  Filter,
  Printer,
  Share2,
  Star,
} from 'lucide-react';
import { ComputedDay, HolidayImpactItem, MonthCalendar, PeriodStats, ShiftConfig } from '../types';
import {
  buildShareReportText,
  downloadTravelAndHolidaysICS,
  formatReadableDate,
} from '../utils/exportUtils';
import { COUNTRIES } from '../utils/holidays';

interface Props {
  config: ShiftConfig;
  stats: PeriodStats;
  months: MonthCalendar[];
}

type FilterMode = 'all' | 'major' | 'free' | 'working' | 'travel';

export const HolidayReport: React.FC<Props> = ({ config, stats, months }) => {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [copied, setCopied] = useState(false);

  const countryObj = COUNTRIES.find((c) => c.code === config.country);

  const filteredHolidays = stats.holidays.filter((item) => {
    if (filter === 'major') return item.holiday.isMajor;
    if (filter === 'free') return item.dayInfo.status === 'rest';
    if (filter === 'working') return item.dayInfo.status === 'work';
    if (filter === 'travel')
      return (
        item.dayInfo.status === 'travel_down' || item.dayInfo.status === 'travel_up'
      );
    return true;
  });

  const handleShareOrCopy = async () => {
    const text = buildShareReportText(config, stats);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Mi Turno Minero ${config.shiftCode}`,
          text,
        });
        return;
      } catch {
        // Si el usuario cancela el share nativo, copiamos al portapapeles
      }
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadICS = () => {
    const allDays: ComputedDay[] = months
      .flatMap((m) => m.weeks.flat())
      .filter((d): d is ComputedDay => d !== null && d.status !== 'before_start');
    downloadTravelAndHolidaysICS(config, stats, allDays);
  };

  const renderHolidayStatusBadge = (item: HolidayImpactItem) => {
    const { status, phaseDay, phaseTotal } = item.dayInfo;
    switch (status) {
      case 'rest':
        return (
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300">
            <Coffee className="h-3.5 w-3.5" />
            <span>EN DESCANSO</span>
            <span className="text-[10px] font-medium text-emerald-200/80">
              (Día {phaseDay}/{phaseTotal})
            </span>
          </div>
        );
      case 'work':
        return (
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-300">
            <Briefcase className="h-3.5 w-3.5" />
            <span>TRABAJANDO</span>
            <span className="text-[10px] font-medium text-amber-200/80">
              (Día {phaseDay}/{phaseTotal})
            </span>
          </div>
        );
      case 'travel_down':
        return (
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/50 bg-violet-500/20 px-3 py-1.5 text-xs font-bold text-violet-200">
            <ArrowDownRight className="h-3.5 w-3.5" />
            <span>DÍA DE BAJADA</span>
            <span className="text-[10px] font-medium text-violet-200/80">
              (Últ. día trabajo)
            </span>
          </div>
        );
      case 'travel_up':
        return (
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/20 px-3 py-1.5 text-xs font-bold text-cyan-200">
            <ArrowUpRight className="h-3.5 w-3.5" />
            <span>DÍA DE SUBIDA</span>
            <span className="text-[10px] font-medium text-cyan-200/80">
              (Últ. día descanso)
            </span>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <section className="print-card rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-6 shadow-xl space-y-6">
      {/* Encabezado y botones de exportación */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
            <h2 className="text-lg sm:text-xl font-bold text-white">
              Informe de Feriados y Balance de Turno ({config.shiftCode})
            </h2>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">
            Calendario oficial de {countryObj?.flag} {countryObj?.name} ·{' '}
            {config.horizonMonths === 12
              ? 'Proyección de Año Completo (12 meses)'
              : `Próximos ${config.horizonMonths} meses`}
            {config.workerName ? ` · ${config.workerName}` : ''}
            {config.faenaName ? ` (${config.faenaName})` : ''}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleShareOrCopy}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition cursor-pointer shadow-md shadow-amber-500/10"
          >
            {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
            {copied ? '¡Resumen copiado!' : 'Compartir / WhatsApp'}
          </button>

          <button
            type="button"
            onClick={handleDownloadICS}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition cursor-pointer"
          >
            <CalendarPlus className="h-4 w-4 text-cyan-400" />
            Exportar .ICS
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition cursor-pointer"
          >
            <Printer className="h-4 w-4 text-slate-300" />
            Imprimir / PDF
          </button>
        </div>
      </div>

      {/* Tarjetas de resumen ejecutivo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
            Feriados en Descanso
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-white">
              {stats.allHolidaysFree}
            </span>
            <span className="text-xs text-emerald-300 font-medium">
              ({stats.majorHolidaysFree} importantes ⭐)
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Días feriados que estarás 100% libre en casa
          </p>
        </div>

        <div className="rounded-xl border border-amber-500/30 bg-amber-950/30 p-3.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
            Feriados Trabajando
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-white">
              {stats.allHolidaysWorking}
            </span>
            <span className="text-xs text-amber-300 font-medium">
              ({stats.majorHolidaysWorking} importantes ⭐)
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Feriados que caen dentro de tu turno en faena
          </p>
        </div>

        <div className="rounded-xl border border-violet-500/30 bg-violet-950/30 p-3.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-300">
            Feriados en Día de Viaje
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-white">
              {stats.allHolidaysTravel}
            </span>
            <span className="text-xs text-violet-300 font-medium">
              ({stats.majorHolidaysTravel} importantes ⭐)
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Coinciden con tu día de Subida o Bajada
          </p>
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-950/60 p-3.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Balance Total ({stats.totalDaysEvaluated} días)
          </span>
          <div className="mt-1.5 grid grid-cols-2 gap-1 text-xs">
            <span className="text-amber-300 font-bold">
              🟠 Trabajo: {stats.workPureDays}d
            </span>
            <span className="text-emerald-300 font-bold">
              🟢 Descanso: {stats.restPureDays}d
            </span>
            {config.includeTravelDays && (
              <>
                <span className="text-violet-300 font-semibold">
                  🟣 Bajadas: {stats.travelDownDays}
                </span>
                <span className="text-cyan-300 font-semibold">
                  🔵 Subidas: {stats.travelUpDays}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Filtros del listado de feriados */}
      <div className="no-print flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 mr-1">
          <Filter className="h-3.5 w-3.5" />
          Filtrar feriados:
        </span>
        {(
          [
            { id: 'all', label: `Todos (${stats.holidays.length})` },
            {
              id: 'major',
              label: `Importantes ⭐ (${
                stats.majorHolidaysFree +
                stats.majorHolidaysWorking +
                stats.majorHolidaysTravel
              })`,
            },
            { id: 'free', label: `En Descanso (${stats.allHolidaysFree})` },
            { id: 'working', label: `Trabajando (${stats.allHolidaysWorking})` },
            ...(config.includeTravelDays
              ? [{ id: 'travel', label: `En Viaje (${stats.allHolidaysTravel})` }]
              : []),
          ] as { id: FilterMode; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              filter === tab.id
                ? 'bg-slate-100 text-slate-950'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tabla / Tarjetas de feriados */}
      {filteredHolidays.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-6 text-center text-sm text-slate-400">
          No hay feriados que coincidan con este filtro en el periodo seleccionado.
        </div>
      ) : (
        <div className="divide-y divide-slate-800/80 overflow-hidden rounded-xl border border-slate-800 bg-slate-950/40">
          {filteredHolidays.map((item) => (
            <div
              key={item.holiday.date}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-slate-800/30 ${
                item.holiday.isMajor ? 'bg-rose-950/10' : ''
              }`}
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    {formatReadableDate(item.holiday.date)}
                  </span>
                  {item.holiday.isMajor && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300 ring-1 ring-rose-500/40">
                      <Star className="h-2.5 w-2.5 fill-rose-400" />
                      {item.holiday.categoryLabel ?? 'Importante'}
                    </span>
                  )}
                </div>
                <p className="text-sm sm:text-base font-bold text-white">
                  {item.holiday.name}
                </p>
                {item.dayInfo.dayOfWeek === 6 && (
                  <p className="mt-1 inline-block rounded-md bg-yellow-500/15 px-2 py-0.5 text-[11px] font-bold text-yellow-300 ring-1 ring-yellow-500/40">
                    ⚠️ Cae domingo: no se paga como feriado
                  </p>
                )}
              </div>

              <div className="shrink-0">{renderHolidayStatusBadge(item)}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

