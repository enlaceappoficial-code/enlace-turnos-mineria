import React, { useEffect, useState } from 'react';
import { Download, Share, PlusSquare, X, Smartphone, CheckCircle2, MoreVertical } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'turnominero_install_dismissed_at';
const DISMISS_DAYS = 3;

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // iOS Safari
    (navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function isIOS(): boolean {
  const ua = navigator.userAgent;
  const iPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return /iPhone|iPad|iPod/i.test(ua) || iPadOS;
}

export const InstallBanner: React.FC = () => {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState<boolean>(isStandalone());
  const [hidden, setHidden] = useState<boolean>(() => {
    const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
    return at > 0 && Date.now() - at < DISMISS_DAYS * 86_400_000;
  });
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed || hidden) return null;

  const ios = isIOS();

  const handleInstall = async () => {
    if (promptEvent) {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') setInstalled(true);
      setPromptEvent(null);
      return;
    }
    // Sin diálogo nativo (iOS, o Chrome aún sin evento): mostrar guía paso a paso
    setShowGuide(true);
  };

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setHidden(true);
  };

  return (
    <>
      <div
        className="no-print fixed inset-x-0 bottom-0 z-40 p-3 sm:p-4"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        role="dialog"
        aria-label="Instalar aplicación"
      >
        <div className="mx-auto flex max-w-3xl items-center gap-3 rounded-2xl border border-amber-400/40 bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/60 p-3 sm:p-4 shadow-[0_-10px_40px_rgba(245,158,11,0.25)] backdrop-blur">
          <img src="/maskable-192.png" alt="Mi Turno Minero" className="h-14 w-14 shrink-0 rounded-2xl ring-1 ring-sky-400/40 sm:h-16 sm:w-16" />

          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-white sm:text-base">Instala Mi Turno Minero</p>
            <p className="text-xs text-slate-300 sm:text-sm">
              Ábrela como app desde tu pantalla de inicio, funciona sin internet.
            </p>
          </div>

          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-black text-slate-950 shadow-lg shadow-amber-500/30 transition hover:bg-amber-400 active:scale-95"
          >
            <Download className="h-4 w-4" />
            Instalar
          </button>

          <button
            type="button"
            onClick={dismiss}
            aria-label="Cerrar"
            className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showGuide && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-4 backdrop-blur-sm sm:items-center"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Cómo instalar en tu celular</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Cerrar"
                className="rounded-lg bg-slate-800 p-1.5 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {ios ? (
              <ol className="space-y-3 text-sm text-slate-200">
                <li className="flex items-start gap-3">
                  <Share className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
                  <span>Abre esta página en <b>Safari</b> y toca el botón <b>Compartir</b> (cuadro con flecha hacia arriba).</span>
                </li>
                <li className="flex items-start gap-3">
                  <PlusSquare className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
                  <span>Elige <b>«Agregar a pantalla de inicio»</b>.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  <span>Toca <b>Agregar</b>. Listo, aparecerá como app.</span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-3 text-sm text-slate-200">
                <li className="flex items-start gap-3">
                  <MoreVertical className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
                  <span>En <b>Chrome</b>, toca el menú <b>⋮</b> (arriba a la derecha).</span>
                </li>
                <li className="flex items-start gap-3">
                  <Download className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
                  <span>Elige <b>«Instalar aplicación»</b> o <b>«Agregar a pantalla principal»</b>.</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  <span>Confirma con <b>Instalar</b>. Si no aparece, recarga la página una vez y vuelve a intentar.</span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full rounded-xl bg-slate-800 py-2.5 text-sm font-semibold text-slate-100 hover:bg-slate-700"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
