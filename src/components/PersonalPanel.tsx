import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellRing,
  CalendarHeart,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ComputedDay, ImportantDate, PeriodStats, PersonalData, ShiftConfig } from '../types';
import { downloadTravelAndHolidaysICS, formatReadableDate } from '../utils/exportUtils';
import {
  buildImportantDateTitle,
  DATE_PRESETS,
  KIND_META,
  Reminder,
  showSystemNotification,
} from '../utils/reminders';
import { getStatusMeta, getTodayISO } from '../utils/shiftEngine';

interface Props {
  personal: PersonalData;
  onChange: (p: PersonalData) => void;
  reminders: Reminder[];
  config: ShiftConfig;
  stats: PeriodStats;
  days: ComputedDay[];
}

export const PersonalPanel: React.FC<Props> = ({
  personal,
  onChange,
  reminders,
  config,
  stats,
  days,
}) => {
  const [expanded, setExpanded] = useState(true);
  const [presetId, setPresetId] = useState<string>(DATE_PRESETS[0].id);
  const [personName, setPersonName] = useState('');
  const [date, setDate] = useState('');
  const [yearly, setYearly] = useState(true);
  const [testSent, setTestSent] = useState(false);
  const [perm, setPerm] = useState<NotificationPermission | 'unsupported'>(
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  const selectedPreset = useMemo(
    () => DATE_PRESETS.find((p) => p.id === presetId) ?? DATE_PRESETS[0],
    [presetId]
  );

  const { dates, settings } = personal;
  const setSettings = (s: Partial<typeof settings>) =>
    onChange({ ...personal, settings: { ...settings, ...s } });

  const handleSelectPreset = (id: string) => {
    setPresetId(id);
    const found = DATE_PRESETS.find((p) => p.id === id);
    if (found) {
      setYearly(found.defaultYearly);
    }
  };

  const previewTitle = buildImportantDateTitle(selectedPreset, personName);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return;
    if (selectedPreset.requiresCustomText && !personName.trim()) return;

    const finalTitle = buildImportantDateTitle(selectedPreset, personName);
    if (!finalTitle) return;

    const newItem: ImportantDate = {
      id: crypto.randomUUID(),
      title: finalTitle,
      date,
      kind: selectedPreset.kind,
      yearly,
    };

    onChange({
      ...personal,
      dates: [...dates, newItem],
    });
    setPersonName('');
    setDate('');
  };

  const findShiftForDate = (item: ImportantDate): ComputedDay | undefined => {
    const todayStr = getTodayISO();
    if (!item.yearly) {
      return days.find((d) => d.dateStr === item.date);
    }
    const md = item.date.slice(5);
    return (
      days.find((d) => d.dateStr >= todayStr && d.dateStr.slice(5) === md) ??
      days.find((d) => d.dateStr.slice(5) === md)
    );
  };

  const enableNotifications = async () => {
    if (!('Notification' in window)) return;
    const res = await Notification.requestPermission();
    setPerm(res);
    if (res === 'granted') {
      setSettings({ notify: true });
      await showSystemNotification(
        '🔔 Avisos activados en Mi Turno Minero',
        'Te recordaremos tus subidas, bajadas y fechas importantes familiares.'
      );
    }
  };

  const sendTestIn5Seconds = async () => {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') {
      const res = await Notification.requestPermission();
      setPerm(res);
      if (res !== 'granted') return;
      setSettings({ notify: true });
    }
    setTestSent(true);
    setTimeout(() => {
      void showSystemNotification(
        '⛏️ Prueba de Mi Turno Minero',
        '¡Notificación funcionando en tu teléfono! Te avisaremos maletas y cumpleaños.',
        'turnominero-test'
      );
      setTestSent(false);
    }, 4000);
  };

  const input =
    'w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm font-medium text-white placeholder-slate-500 focus:border-fuchsia-400 focus:outline-none focus:ring-1 focus:ring-fuchsia-400 [color-scheme:dark]';

  return (
    <section
      id="fechas-importantes"
      className="no-print w-full rounded-2xl border border-fuchsia-500/40 bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-fuchsia-950/30 p-4 sm:p-6 shadow-xl shadow-fuchsia-950/20 backdrop-blur"
    >
      {/* Cabecera principal a ancho completo con jerarquía equivalente a Configurar Turno */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-fuchsia-500/20 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-pink-600 text-white shadow-lg shadow-fuchsia-500/25">
            <CalendarHeart className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-white">
                Mis Fechas Familiares Importantes y Avisos
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-fuchsia-500/20 px-2.5 py-0.5 text-[11px] font-bold text-fuchsia-200 ring-1 ring-fuchsia-400/40">
                <Sparkles className="h-3 w-3" />
                {dates.length} {dates.length === 1 ? 'fecha guardada' : 'fechas guardadas'}
              </span>
              {reminders.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-300 ring-1 ring-amber-400/40">
                  🔔 {reminders.length} {reminders.length === 1 ? 'aviso próximo' : 'avisos próximos'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Marca cumpleaños (hijo, hija, esposa, mamá, papá), aniversarios y activa avisos anticipados de maleta, subida y bajada.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-fuchsia-500/30 bg-fuchsia-500/10 px-3 py-1.5 text-xs font-bold text-fuchsia-200 hover:bg-fuchsia-500/20 transition cursor-pointer"
        >
          {expanded ? (
            <>
              <ChevronUp className="h-4 w-4" /> Minimizar panel
            </>
          ) : (
            <>
              <ChevronDown className="h-4 w-4" /> Abrir Mis Fechas y Avisos
            </>
          )}
        </button>
      </div>

      {/* Avisos inmediatos siempre visibles incluso si se minimiza */}
      {reminders.length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-950/30 px-4 py-3">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-1.5">
            🔔 Recordatorios activos ({settings.daysBefore === 0 ? 'hoy' : `próximos ${settings.daysBefore} días`})
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {reminders.map((r) => (
              <div
                key={r.key}
                className="rounded-lg border border-amber-500/20 bg-slate-950/60 px-3 py-2 text-sm text-white"
              >
                <div className="flex items-center justify-between gap-2">
                  <b>{r.title}</b>
                  <span className="text-[11px] text-amber-200/80">
                    {formatReadableDate(r.dateStr)}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">{r.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {expanded && (
        <div className="mt-5 space-y-5">
          {/* FILA COMPLETA 1: Agregar fecha familiar con chips sugeridos + nombre */}
          <form
            onSubmit={add}
            className="space-y-4 rounded-2xl border border-fuchsia-500/25 bg-slate-950/75 p-4 sm:p-5"
          >
            <div className="space-y-2.5">
              <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-fuchsia-300">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-fuchsia-500/25 text-[11px] text-fuchsia-200">
                  1
                </span>
                Selecciona una sugerencia rápida o elige del listado
              </label>

              <div className="flex flex-wrap gap-2">
                {DATE_PRESETS.map((preset) => {
                  const active = preset.id === presetId;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset.id)}
                      className={`rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                        active
                          ? 'border-fuchsia-400 bg-fuchsia-500/25 text-white shadow-md shadow-fuchsia-500/15 ring-1 ring-fuchsia-400/50'
                          : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-700 hover:text-white'
                      }`}
                    >
                      {preset.chipLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 pt-1">
              <div className="lg:col-span-4">
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Categoría sugerida
                </label>
                <select
                  className={input}
                  value={presetId}
                  onChange={(e) => handleSelectPreset(e.target.value)}
                >
                  {DATE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.selectLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-4">
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  {selectedPreset.requiresCustomText
                    ? 'Escribe el motivo importante *'
                    : 'Escribe el nombre o detalle'}
                </label>
                <input
                  className={input}
                  placeholder={selectedPreset.namePlaceholder}
                  value={personName}
                  required={Boolean(selectedPreset.requiresCustomText)}
                  maxLength={50}
                  onChange={(e) => setPersonName(e.target.value)}
                />
              </div>

              <div className="lg:col-span-4">
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Fecha del evento *
                </label>
                <div className="flex gap-2">
                  <input
                    type="date"
                    required
                    className={input}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-fuchsia-500 px-5 py-2.5 text-sm font-black text-white shadow-lg shadow-fuchsia-500/25 hover:bg-fuchsia-400 transition cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Agregar
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={yearly}
                  onChange={(e) => setYearly(e.target.checked)}
                  className="h-4 w-4 accent-fuchsia-500 rounded"
                />
                Repetir automáticamente todos los años en el calendario
              </label>

              {previewTitle && (
                <span className="text-xs text-fuchsia-300">
                  Vista previa:{' '}
                  <strong className="text-white">
                    {KIND_META[selectedPreset.kind].emoji} {previewTitle}
                  </strong>
                </span>
              )}
            </div>
          </form>

          {/* FILA COMPLETA 2: Listado de fechas guardadas + Configuración de avisos lado a lado en escritorio */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Fechas registradas y cruce con el turno */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-fuchsia-300">
                  Mis fechas importantes y cómo caen en mi turno ({dates.length})
                </h3>
              </div>

              {dates.length > 0 ? (
                <ul className="divide-y divide-slate-800/90 overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60">
                  {[...dates]
                    .sort((a, b) => a.date.slice(5).localeCompare(b.date.slice(5)))
                    .map((d) => {
                      const matchedDay = findShiftForDate(d);
                      const statusMeta = matchedDay ? getStatusMeta(matchedDay.status) : null;
                      const badgeCls =
                        matchedDay?.status === 'rest'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : matchedDay?.status === 'work'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : matchedDay?.status === 'travel_down'
                          ? 'bg-violet-500/25 text-violet-200 border-violet-400/50'
                          : matchedDay?.status === 'travel_up'
                          ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/50'
                          : 'bg-slate-800 text-slate-400 border-slate-700';

                      return (
                        <li
                          key={d.id}
                          className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white">
                              {KIND_META[d.kind].emoji} {d.title}
                            </p>
                            <p className="text-xs text-slate-400">
                              {formatReadableDate(matchedDay ? matchedDay.dateStr : d.date)}{' '}
                              {d.yearly ? '· Cada año' : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            {matchedDay && statusMeta && (
                              <span
                                className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${badgeCls}`}
                              >
                                {statusMeta.shortLabel} (Día {matchedDay.phaseDay}/
                                {matchedDay.phaseTotal})
                              </span>
                            )}
                            <button
                              type="button"
                              aria-label="Eliminar"
                              onClick={() =>
                                onChange({
                                  ...personal,
                                  dates: dates.filter((x) => x.id !== d.id),
                                })
                              }
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                </ul>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/30 p-5 text-center text-xs text-slate-400">
                  Todavía no tienes fechas familiares cargadas. Agrega arriba un cumpleaños o aniversario para saber de inmediato si ese día estarás en casa o en faena.
                </div>
              )}
            </div>

            {/* Panel de notificaciones y alarmas de subida/bajada */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-3.5">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                <Bell className="h-4 w-4 text-amber-400" />
                Avisos de Subida, Bajada y Cumpleaños
              </h3>

              <label className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs sm:text-sm text-slate-200">
                <span>Avisarme con anticipación:</span>
                <select
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs sm:text-sm font-bold text-amber-300"
                  value={settings.daysBefore}
                  onChange={(e) => setSettings({ daysBefore: Number(e.target.value) })}
                >
                  {[0, 1, 2, 3, 5, 7].map((n) => (
                    <option key={n} value={n}>
                      {n === 0 ? 'El mismo día' : `${n} día${n > 1 ? 's' : ''} antes`}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-2 text-xs sm:text-sm">
                <label className="flex items-center gap-2.5 text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-amber-500 rounded"
                    checked={settings.travel}
                    onChange={(e) => setSettings({ travel: e.target.checked })}
                  />
                  Recordar Subidas y Bajadas (preparar maleta)
                </label>
                <label className="flex items-center gap-2.5 text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-fuchsia-500 rounded"
                    checked={settings.dates}
                    onChange={(e) => setSettings({ dates: e.target.checked })}
                  />
                  Recordar Cumpleaños y Fechas Importantes
                </label>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                {perm !== 'unsupported' && perm !== 'granted' && (
                  <button
                    type="button"
                    onClick={enableNotifications}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2.5 text-xs font-black text-slate-950 hover:bg-emerald-400 cursor-pointer"
                  >
                    <BellRing className="h-4 w-4" /> Activar notificaciones en el celular
                  </button>
                )}

                {perm !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={sendTestIn5Seconds}
                    disabled={testSent}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25 cursor-pointer disabled:opacity-60"
                  >
                    {testSent ? (
                      <>
                        <Check className="h-4 w-4" /> Enviando prueba en 4 seg...
                      </>
                    ) : (
                      <>
                        <BellRing className="h-4 w-4" /> Probar notificación ahora
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => downloadTravelAndHolidaysICS(config, stats, days)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-100 hover:bg-slate-700 cursor-pointer"
                >
                  <CalendarPlus className="h-4 w-4 text-cyan-400" /> Guardar alarmas en Calendario del celular
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
