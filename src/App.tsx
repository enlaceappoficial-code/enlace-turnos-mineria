import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarRange,
  FileBarChart2,
  HardHat,
  Share2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { CalendarGrid } from './components/CalendarGrid';
import { HolidayReport } from './components/HolidayReport';
import { InstallBanner } from './components/InstallBanner';
import { PersonalPanel } from './components/PersonalPanel';
import { ShiftQuestionnaire } from './components/ShiftQuestionnaire';
import { ComputedDay, PersonalData, ShiftConfig } from './types';
import { formatReadableDate } from './utils/exportUtils';
import {
  buildReminders,
  expandDates,
  loadPersonal,
  savePersonal,
  showSystemNotification,
} from './utils/reminders';
import { generateCalendarAndStats, getStatusMeta, getTodayISO } from './utils/shiftEngine';

const STORAGE_KEY = 'turnominero_pwa_config_v1';

function loadInitialConfig(): ShiftConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ShiftConfig>;
      return {
        shiftCode: parsed.shiftCode ?? '7x7',
        startDate: parsed.startDate ?? getTodayISO(),
        horizonMonths: parsed.horizonMonths ?? 6,
        country: parsed.country ?? 'CL',
        includeTravelDays: parsed.includeTravelDays ?? true,
        projectBackwards: parsed.projectBackwards ?? false,
        workerName: parsed.workerName ?? '',
        faenaName: parsed.faenaName ?? '',
      };
    }
  } catch {
    // Fallback a valores por defecto
  }

  return {
    shiftCode: '7x7',
    startDate: getTodayISO(),
    horizonMonths: 6,
    country: 'CL',
    includeTravelDays: true,
    projectBackwards: false,
    workerName: '',
    faenaName: '',
  };
}

const SHARE_MSG =
  '⛏️ *Mi Turno Minero* — calendario automático de turnos (7x7, 14x14, 10x10, 4x3, 5x2) con días de subida/bajada e informe de feriados.\n\n📲 Úsala gratis y instálala en tu celular: https://turnos.redenlace.cl\n\n🌐 Más herramientas de *ENLACE · Soluciones Digitales*: https://redenlace.cl';

function shareApp() {
  window.open('https://wa.me/?text=' + encodeURIComponent(SHARE_MSG), '_blank', 'noopener');
}

export const App: React.FC = () => {
  const [config, setConfig] = useState<ShiftConfig>(loadInitialConfig);
  const [activeView, setActiveView] = useState<'both' | 'calendar' | 'report' | 'personal'>('both');
  const [personal, setPersonal] = useState<PersonalData>(loadPersonal);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignorar errores de cuota de almacenamiento
    }
  }, [config]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const { months, stats } = useMemo(() => generateCalendarAndStats(config), [config]);

  useEffect(() => savePersonal(personal), [personal]);

  const allDays = useMemo(
    () =>
      months
        .flatMap((m) => m.weeks.flat())
        .filter((d): d is ComputedDay => d !== null && d.status !== 'before_start'),
    [months]
  );

  const events = useMemo(() => {
    const y = new Date().getFullYear();
    const years = new Set<number>([y, y + 1, ...months.map((m) => m.year)]);
    return expandDates(personal.dates, [...years]);
  }, [personal.dates, months]);

  const reminders = useMemo(
    () => buildReminders(allDays, events, personal.settings, getTodayISO()),
    [allDays, events, personal.settings]
  );

  // Notificación del sistema al abrir la app y chequeo cada 60s estilo Mentrix
  useEffect(() => {
    if (!personal.settings.notify) return;
    const checkAndNotify = () => {
      for (const r of reminders) {
        const k = 'turnominero_notified_' + r.key;
        if (localStorage.getItem(k)) continue;
        localStorage.setItem(k, '1');
        void showSystemNotification(r.title, r.body, r.key);
      }
    };
    checkAndNotify();
    const timer = window.setInterval(checkAndNotify, 60_000);
    return () => window.clearInterval(timer);
  }, [reminders, personal.settings.notify]);

  const quickHighlights = useMemo(() => {
    const todayStr = getTodayISO();
    const todayInfo = allDays.find((d) => d.dateStr === todayStr);
    const nextTravel = allDays.find(
      (d) =>
        d.dateStr >= todayStr &&
        (d.status === 'travel_down' || d.status === 'travel_up')
    );
    const nextHoliday = stats.holidays.find((h) => h.holiday.date >= todayStr);

    return { todayInfo, nextTravel, nextHoliday };
  }, [allDays, stats]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      {/* Barra superior PWA */}
      <header className="border-b border-slate-800/80 bg-slate-950/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 shadow-lg shadow-amber-500/20">
              <HardHat className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black tracking-tight text-white">
                  Mi Turno Minero
                </h1>
                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300 ring-1 ring-amber-500/30">
                  PWA
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Programación automática de ciclos, días de viaje e informe de feriados
              </p>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={shareApp}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              Compartir app
            </button>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                isOnline
                  ? 'bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
              }`}
            >
              {isOnline ? (
                <>
                  <Wifi className="h-3 w-3" /> Guardado offline activo
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3" /> Modo sin conexión
                </>
              )}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Cuestionario automático de turno */}
        <ShiftQuestionnaire config={config} onChange={setConfig} />

        {/* Franja rápida de estado actual / próximos hitos */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="print-card rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Estado Hoy
            </span>
            {quickHighlights.todayInfo ? (
              <p className="mt-0.5 text-sm font-bold text-white">
                {getStatusMeta(quickHighlights.todayInfo.status).label}{' '}
                <span className="text-xs font-normal text-slate-400">
                  (Día {quickHighlights.todayInfo.phaseDay} de{' '}
                  {quickHighlights.todayInfo.phaseTotal})
                </span>
              </p>
            ) : (
              <p className="mt-0.5 text-sm font-semibold text-slate-300">
                Inicia el {formatReadableDate(config.startDate)}
              </p>
            )}
          </div>

          <div className="print-card rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Próximo Día de Viaje
            </span>
            {config.includeTravelDays && quickHighlights.nextTravel ? (
              <p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-white">
                {quickHighlights.nextTravel.status === 'travel_down' ? (
                  <span className="inline-flex items-center gap-1 text-violet-300">
                    <ArrowDownRight className="h-4 w-4" /> Bajada:
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-cyan-300">
                    <ArrowUpRight className="h-4 w-4" /> Subida:
                  </span>
                )}
                <span>{formatReadableDate(quickHighlights.nextTravel.dateStr)}</span>
              </p>
            ) : (
              <p className="mt-0.5 text-sm text-slate-400">
                {config.includeTravelDays
                  ? 'Sin viajes en el rango'
                  : 'Días de viaje desactivados'}
              </p>
            )}
          </div>

          <div className="print-card rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Próximo Feriado en tu Rango
            </span>
            {quickHighlights.nextHoliday ? (
              <p className="mt-0.5 truncate text-sm font-bold text-white">
                {quickHighlights.nextHoliday.holiday.name} ·{' '}
                <span
                  className={
                    quickHighlights.nextHoliday.dayInfo.status === 'rest'
                      ? 'text-emerald-400'
                      : quickHighlights.nextHoliday.dayInfo.status === 'work'
                      ? 'text-amber-400'
                      : 'text-violet-300'
                  }
                >
                  {getStatusMeta(quickHighlights.nextHoliday.dayInfo.status).shortLabel}
                </span>
              </p>
            ) : (
              <p className="mt-0.5 text-sm text-slate-400">
                Sin feriados próximos en este rango
              </p>
            )}
          </div>
        </div>

        {/* Selector rápido de vista adaptable en móvil y escritorio */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setActiveView('both')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeView === 'both'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Vista Completa
            </button>
            <button
              type="button"
              onClick={() => setActiveView('calendar')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeView === 'calendar'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <CalendarRange className="h-3.5 w-3.5" />
              Solo Calendario
            </button>
            <button
              type="button"
              onClick={() => setActiveView('report')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeView === 'report'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <FileBarChart2 className="h-3.5 w-3.5" />
              Informe Feriados ({stats.holidays.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveView('personal')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeView === 'personal'
                  ? 'bg-fuchsia-500 text-white'
                  : 'bg-fuchsia-500/15 text-fuchsia-200 hover:bg-fuchsia-500/25'
              }`}
            >
              🎂 Mis Fechas y Avisos ({personal.dates.length})
            </button>
          </div>
        </div>

        {reminders.length > 0 && activeView !== 'personal' && (
          <div className="no-print rounded-xl border border-amber-500/40 bg-amber-950/30 px-4 py-3 text-sm text-amber-100">
            {reminders.slice(0, 3).map((r) => (
              <p key={r.key}>
                <b>{r.title}</b>{' '}
                <span className="text-xs text-amber-200/70">{r.body}</span>
              </p>
            ))}
          </div>
        )}

        {activeView === 'personal' && (
          <PersonalPanel
            personal={personal}
            onChange={setPersonal}
            reminders={reminders}
            config={config}
            stats={stats}
            days={allDays}
          />
        )}

        {/* Calendario coloreado por semanas */}
        {(activeView === 'both' || activeView === 'calendar') && (
          <CalendarGrid
            months={months}
            config={config}
            events={events}
            onAddImportantDate={(item) =>
              setPersonal((prev) => ({ ...prev, dates: [...prev.dates, item] }))
            }
            onRemoveImportantDate={(id) =>
              setPersonal((prev) => ({
                ...prev,
                dates: prev.dates.filter((x) => x.id !== id),
              }))
            }
          />
        )}

        {activeView === 'both' && (
          <PersonalPanel
            personal={personal}
            onChange={setPersonal}
            reminders={reminders}
            config={config}
            stats={stats}
            days={allDays}
          />
        )}

        {/* Informe detallado de feriados */}
        {(activeView === 'both' || activeView === 'report') && (
          <HolidayReport config={config} stats={stats} months={months} />
        )}
      </main>

      <footer className="no-print mt-10 border-t border-slate-900 py-6 pb-32 text-center text-xs text-slate-500">
        Mi Turno Minero PWA · Tus datos se guardan automáticamente en este dispositivo y funcionan sin internet.
      </footer>
      <InstallBanner />
    </div>
  );
};

export default App;
