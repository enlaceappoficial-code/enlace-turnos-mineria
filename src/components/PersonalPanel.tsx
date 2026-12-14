import React, { useMemo, useState } from 'react';
import { Bell, BellRing, CalendarPlus, Check, Plus, Sparkles, Trash2 } from 'lucide-react';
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

  // Busca en qué estado de turno cae la próxima ocurrencia dentro de los meses calculados
  const findShiftForDate = (item: ImportantDate): ComputedDay | undefined => {
    const todayStr = getTodayISO();
    if (!item.yearly) {
      return days.find((d) => d.dateStr === item.date);
    }
    const md = item.date.slice(5); // MM-DD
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
    'w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-fuchsia-400 focus:outline-none focus:ring-1 focus:ring-fuchsia-400 [color-scheme:dark]';

  return (
    <section
      id="fechas-importantes"
      className="print-card space-y-6 rounded-2xl border border-fuchsia-500/30 bg-slate-900/85 p-4 shadow-xl sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg sm:text-xl font-bold text-white">
            <Sparkles className="h-5 w-5 text-fuchsia-400" />
            Mis Fechas Importantes y Avisos de Viaje
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">
            Elige del listado familiar sugerido (o escribe uno propio), agrégale el nombre y mira al instante si ese día estarás en turno o de descanso.
          </p>
        </div>
      </div>

      {/* Formulario guiado con sugerencias predefinidas + nombre */}
      <form
        onSubmit={add}
        className="space-y-4 rounded-2xl border border-fuchsia-500/25 bg-gradient-to-br from-fuchsia-950/20 via-slate-950/70 to-slate-950/90 p-4"
      >
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-fuchsia-300">
            1. Elige quién o qué fecha quieres recordar (sugerencias rápidas)
          </label>

          {/* Chips rápidos para tocar con un dedo */}
          <div className="flex flex-wrap gap-1.5">
            {DATE_PRESETS.slice(0, 8).map((preset) => {
              const active = preset.id === presetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'border-fuchsia-400 bg-fuchsia-500/25 text-white ring-1 ring-fuchsia-400/50'
                      : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {preset.chipLabel}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleSelectPreset('custom')}
              className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                presetId === 'custom'
                  ? 'border-fuchsia-400 bg-fuchsia-500/25 text-white ring-1 ring-fuchsia-400/50'
                  : 'border-slate-800 bg-slate-900/90 text-amber-300 hover:border-slate-700'
              }`}
            >
              ✍️ Otro motivo...
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Selector desplegable completo con todas las opciones */}
          <div className="md:col-span-4">
            <label className="mb-1 block text-[11px] font-semibold text-slate-300">
              Tipo de fecha (listado completo)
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

          {/* Nombre de la persona o texto personalizado */}
          <div className="md:col-span-4">
            <label className="mb-1 block text-[11px] font-semibold text-slate-300">
              {selectedPreset.requiresCustomText
                ? 'Escribe el motivo *'
                : 'Nombre o detalle (puedes escribirlo aquí)'}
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

          {/* Fecha + botón Agregar */}
          <div className="md:col-span-4 flex flex-col justify-end">
            <label className="mb-1 block text-[11px] font-semibold text-slate-300">
              Fecha *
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
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-fuchsia-500 px-4 py-2.5 text-sm font-black text-white shadow-md shadow-fuchsia-500/20 hover:bg-fuchsia-400 transition cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Guardar
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={yearly}
              onChange={(e) => setYearly(e.target.checked)}
              className="h-4 w-4 accent-fuchsia-500 rounded"
            />
            Repetir automáticamente todos los años
          </label>

          {previewTitle && (
            <span className="text-xs text-fuchsia-300">
              Se guardará como:{' '}
              <strong className="text-white">
                {KIND_META[selectedPreset.kind].emoji} {previewTitle}
              </strong>
            </span>
          )}
        </div>
      </form>

      {/* Lista de fechas importantes guardadas con cruce automático de turno */}
      {dates.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Mis fechas registradas ({dates.length})
          </h3>
          <ul className="divide-y divide-slate-800 overflow-hidden rounded-xl border border-fuchsia-500/30 bg-slate-950/60">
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
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white">
                        {KIND_META[d.kind].emoji} {d.title}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formatReadableDate(matchedDay ? matchedDay.dateStr : d.date)}{' '}
                        {d.yearly ? '· Se repite cada año' : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {matchedDay && statusMeta && (
                        <span
                          className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${badgeCls}`}
                        >
                          {statusMeta.shortLabel} (Día {matchedDay.phaseDay}/{matchedDay.phaseTotal})
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label="Eliminar"
                        onClick={() =>
                          onChange({ ...personal, dates: dates.filter((x) => x.id !== d.id) })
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
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-800 bg-slate-950/40 p-4 text-center text-xs text-slate-400">
          Aún no agregas fechas familiares. Elige arriba por ejemplo <b>🎂 Cumpleaños Hijo</b> o <b>🎂 Mamá</b>, escribe su nombre y guárdala para verla marcada en fucsia en tu calendario.
        </p>
      )}

      {/* Próximos avisos inmediatos */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3.5">
        <h3 className="mb-1.5 text-sm font-bold text-amber-300">
          Próximos recordatorios ({settings.daysBefore === 0 ? 'hoy' : `próximos ${settings.daysBefore} días`})
        </h3>
        {reminders.length === 0 ? (
          <p className="text-xs text-slate-400">
            No tienes subidas, bajadas ni cumpleaños dentro de los próximos {settings.daysBefore} días.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {reminders.map((r) => (
              <li key={r.key} className="text-sm text-white">
                <b>{r.title}</b>{' '}
                <span className="text-xs text-slate-400">· {formatReadableDate(r.dateStr)}</span>
                <p className="text-xs text-slate-300">{r.body}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Configuración de notificaciones y alarmas */}
      <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-white">
          <Bell className="h-4 w-4 text-amber-400" /> Programar recordatorios (maleta, subida, bajada y cumpleaños)
        </h3>

        <label className="flex flex-wrap items-center gap-2 text-sm text-slate-200">
          Avisarme con anticipación de:
          <select
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm font-semibold text-white"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label className="flex items-center gap-2 text-sm text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 accent-amber-500"
              checked={settings.travel}
              onChange={(e) => setSettings({ travel: e.target.checked })}
            />
            Avisar Subidas y Bajadas (preparar maleta)
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 accent-fuchsia-500"
              checked={settings.dates}
              onChange={(e) => setSettings({ dates: e.target.checked })}
            />
            Avisar Cumpleaños y Fechas Importantes
          </label>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          {perm !== 'unsupported' && perm !== 'granted' && (
            <button
              type="button"
              onClick={enableNotifications}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
            >
              <BellRing className="h-4 w-4" /> Activar notificaciones en este teléfono
            </button>
          )}

          {perm !== 'unsupported' && (
            <button
              type="button"
              onClick={sendTestIn5Seconds}
              disabled={testSent}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25 cursor-pointer disabled:opacity-60"
            >
              {testSent ? (
                <>
                  <Check className="h-4 w-4" /> Enviando prueba en 4 seg...
                </>
              ) : (
                <>
                  <BellRing className="h-4 w-4" /> Probar notificación en el celular
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => downloadTravelAndHolidaysICS(config, stats, days)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-100 hover:bg-slate-700 cursor-pointer"
          >
            <CalendarPlus className="h-4 w-4 text-cyan-400" /> Guardar alarmas en Calendario del celular
          </button>
        </div>
      </div>
    </section>
  );
};
