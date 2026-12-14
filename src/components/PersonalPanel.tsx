import React, { useState } from 'react';
import { Bell, BellRing, CalendarPlus, Plus, Trash2 } from 'lucide-react';
import { DateKind, PersonalData, ShiftConfig, PeriodStats, ComputedDay } from '../types';
import { KIND_META, Reminder, showSystemNotification } from '../utils/reminders';
import { downloadTravelAndHolidaysICS, formatReadableDate } from '../utils/exportUtils';

interface Props {
  personal: PersonalData;
  onChange: (p: PersonalData) => void;
  reminders: Reminder[];
  config: ShiftConfig;
  stats: PeriodStats;
  days: ComputedDay[];
}

export const PersonalPanel: React.FC<Props> = ({ personal, onChange, reminders, config, stats, days }) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [kind, setKind] = useState<DateKind>('cumple');
  const [yearly, setYearly] = useState(true);
  const [perm, setPerm] = useState<NotificationPermission | 'unsupported'>(
    'Notification' in window ? Notification.permission : 'unsupported'
  );

  const { dates, settings } = personal;
  const setSettings = (s: Partial<typeof settings>) =>
    onChange({ ...personal, settings: { ...settings, ...s } });

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    onChange({
      ...personal,
      dates: [...dates, { id: crypto.randomUUID(), title: title.trim(), date, kind, yearly }],
    });
    setTitle('');
    setDate('');
  };

  const enableNotifications = async () => {
    if (!('Notification' in window)) return;
    const res = await Notification.requestPermission();
    setPerm(res);
    if (res === 'granted') {
      setSettings({ notify: true });
      await showSystemNotification('🔔 Avisos activados', 'Te avisaremos tus subidas, bajadas y fechas importantes.');
    }
  };

  const input =
    'w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none [color-scheme:dark]';

  return (
    <section className="print-card space-y-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl sm:p-6">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          <BellRing className="h-5 w-5 text-amber-400" /> Mis fechas importantes y avisos
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Cumpleaños, aniversarios y recordatorios de subida/bajada. Se guardan solo en tu teléfono.
        </p>
      </div>

      {/* Próximos avisos */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3.5">
        <h3 className="mb-2 text-sm font-bold text-amber-300">Próximos avisos</h3>
        {reminders.length === 0 ? (
          <p className="text-xs text-slate-400">Nada que avisar en los próximos {settings.daysBefore} días.</p>
        ) : (
          <ul className="space-y-1.5">
            {reminders.map((r) => (
              <li key={r.key} className="text-sm text-white">
                <b>{r.title}</b> <span className="text-xs text-slate-400">· {formatReadableDate(r.dateStr)}</span>
                <p className="text-xs text-slate-300">{r.body}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Agregar fecha */}
      <form onSubmit={add} className="grid grid-cols-1 gap-3 sm:grid-cols-6">
        <input
          className={`${input} sm:col-span-2`}
          placeholder="Ej: Cumpleaños de mamá"
          value={title}
          maxLength={60}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input type="date" className={`${input} sm:col-span-2`} value={date} onChange={(e) => setDate(e.target.value)} />
        <select className={input} value={kind} onChange={(e) => setKind(e.target.value as DateKind)}>
          {(Object.keys(KIND_META) as DateKind[]).map((k) => (
            <option key={k} value={k}>
              {KIND_META[k].emoji} {KIND_META[k].label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400"
        >
          <Plus className="h-4 w-4" /> Agregar
        </button>
        <label className="flex items-center gap-2 text-xs text-slate-300 sm:col-span-6">
          <input type="checkbox" checked={yearly} onChange={(e) => setYearly(e.target.checked)} className="h-4 w-4 accent-amber-500" />
          Repetir todos los años (cumpleaños, aniversarios)
        </label>
      </form>

      {/* Lista */}
      {dates.length > 0 && (
        <ul className="divide-y divide-slate-800 overflow-hidden rounded-xl border border-slate-800 bg-slate-950/40">
          {[...dates]
            .sort((a, b) => a.date.slice(5).localeCompare(b.date.slice(5)))
            .map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="text-sm text-white">
                  {KIND_META[d.kind].emoji} <b>{d.title}</b>{' '}
                  <span className="text-xs text-slate-400">
                    · {formatReadableDate(d.date)} {d.yearly ? '(cada año)' : ''}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label="Eliminar"
                  onClick={() => onChange({ ...personal, dates: dates.filter((x) => x.id !== d.id) })}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
        </ul>
      )}

      {/* Configuración de avisos */}
      <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-white">
          <Bell className="h-4 w-4 text-amber-400" /> Configuración de avisos
        </h3>

        <label className="flex flex-wrap items-center gap-2 text-sm text-slate-200">
          Avisarme
          <select
            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-sm text-white"
            value={settings.daysBefore}
            onChange={(e) => setSettings({ daysBefore: Number(e.target.value) })}
          >
            {[0, 1, 2, 3, 5, 7].map((n) => (
              <option key={n} value={n}>
                {n === 0 ? 'el mismo día' : `${n} día${n > 1 ? 's' : ''} antes`}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 text-sm text-slate-200">
          <input type="checkbox" className="h-4 w-4 accent-amber-500" checked={settings.travel} onChange={(e) => setSettings({ travel: e.target.checked })} />
          Subidas y bajadas (preparar maleta, avisar traslado)
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-200">
          <input type="checkbox" className="h-4 w-4 accent-amber-500" checked={settings.dates} onChange={(e) => setSettings({ dates: e.target.checked })} />
          Cumpleaños y fechas importantes
        </label>

        <div className="flex flex-wrap gap-2 pt-1">
          {perm !== 'unsupported' && perm !== 'granted' && (
            <button
              type="button"
              onClick={enableNotifications}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              <BellRing className="h-4 w-4" /> Activar notificaciones
            </button>
          )}
          <button
            type="button"
            onClick={() => downloadTravelAndHolidaysICS(config, stats, days)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-slate-100 hover:bg-slate-700"
          >
            <CalendarPlus className="h-4 w-4 text-cyan-400" /> Enviar avisos a mi calendario del celular
          </button>
        </div>

        <p className="text-[11px] leading-relaxed text-slate-400">
          {perm === 'granted'
            ? '✅ Notificaciones activas: te avisamos cada vez que abres la app. '
            : perm === 'denied'
            ? '⚠️ Bloqueaste las notificaciones en el navegador. '
            : ''}
          Para que el celular te avise <b>aunque la app esté cerrada</b>, usa «Enviar avisos a mi calendario»: se agregan al calendario de tu teléfono con alarma {settings.daysBefore === 0 ? 'el mismo día' : `${settings.daysBefore} día(s) antes`}.
        </p>
      </div>
    </section>
  );
};
