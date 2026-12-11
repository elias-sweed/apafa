import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Html5Qrcode } from 'html5-qrcode';
import { QrCode, Download, Smartphone, CameraOff } from 'lucide-react';
import { asistenciaService } from '../services/asistenciaService';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface Hijo {
  grado?: string;
  seccion?: string;
  nivel?: string;
}

interface Resultado {
  estado: 'exito' | 'duplicado' | 'error';
  mensaje?: string;
  padre?: { asociado_nombre?: string };
  grados?: string;
  hora?: string;
}

const esStandalone = () =>
  Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );

export default function EscanerAsistencia() {
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [escaneando, setEscaneando] = useState(true);
  const [eventoSeleccionado, setEventoSeleccionado] = useState<number | null>(null);
  const [errorCamara, setErrorCamara] = useState<string | null>(null);
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [instalada, setInstalada] = useState(esStandalone);
  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);

  const { data: eventos } = useQuery({
    queryKey: ['eventos'],
    queryFn: async () => {
      const res = await asistenciaService.obtenerEventos();
      if (res.error) throw new Error(typeof res.error === 'string' ? res.error : 'Error al cargar eventos');
      return res.data || [];
    },
  });

  // Evento activo: el elegido por el usuario o el primero de la lista.
  const eventoActivo = eventoSeleccionado ?? eventos?.[0]?.id ?? null;

  // Detección de PWA instalada / prompt de instalación del navegador.
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalada(true);
      setInstallEvent(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  };

  useEffect(() => {
    if (!eventoActivo) return;
    const html5QrCode = new Html5Qrcode("lector-qr");
    html5QrCodeRef.current = html5QrCode;
    
    const iniciarCamara = async () => {
      try {
        setErrorCamara(null);
        const qrboxSize = Math.min(window.innerWidth, window.innerHeight) * 0.75;
        await html5QrCode.start(
          { facingMode: "environment" },
          { fps: 15, qrbox: { width: qrboxSize, height: qrboxSize } },
          async (decodedText) => {
            if (!escaneando) return;
            setEscaneando(false);
            html5QrCode.pause();

            const res = await asistenciaService.registrarAsistencia(decodedText, eventoActivo);

            if (res.error === 'DUPLICADO') {
              setResultado({ estado: 'duplicado', mensaje: 'Ya se registró su asistencia anteriormente.' });
            } else if (res.error) {
              setResultado({ estado: 'error', mensaje: res.error });
            } else {
              const hijos: Hijo[] = res.data?.hijos || [];
              const grados = [...new Set(hijos.map((h: Hijo) => `${h.grado} "${h.seccion}" - ${h.nivel}`))].join(' | ');
              setResultado({ 
                estado: 'exito', 
                padre: res.data,
                grados,
                hora: new Date().toLocaleTimeString()
              });
            }

            setTimeout(() => {
              setResultado(null);
              setEscaneando(true);
              html5QrCode.resume();
            }, 2000);
          },
          () => {}
        );
      } catch (err) {
        console.error("Error al iniciar cámara:", err);
        setErrorCamara(
          'No se pudo abrir la cámara. Revisa los permisos del navegador y usa HTTPS o localhost.'
        );
      }
    };

    iniciarCamara();

    return () => {
      try { html5QrCode.stop().catch(() => {}); } catch { /* la cámara ya estaba detenida */ }
    };
  }, [escaneando, eventoActivo]);

  return (
    <div
      className="min-h-screen flex flex-col items-center p-3 sm:p-5"
      style={{
        paddingTop: 'max(1rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))'
      }}
    >
      {/* HEADER */}
      <div className="w-full max-w-md pt-2 sm:pt-6 pb-3 sm:pb-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur-xl">
              <QrCode className="text-blue-300" size={22} />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-blue-200/60">APAFA QR</p>
              <h1 className="text-white text-lg sm:text-xl font-bold leading-tight">Escáner de Asistencia</h1>
            </div>
          </div>
          {!instalada && installEvent && (
            <button
              type="button"
              onClick={handleInstall}
              className="flex shrink-0 items-center gap-1.5 rounded-xl border border-blue-400/30 bg-blue-500/15 px-3 py-2 text-xs font-semibold text-blue-100 transition hover:bg-blue-500/25"
            >
              <Download size={15} />
              Instalar
            </button>
          )}
        </div>

        {!instalada && !installEvent && (
          <p className="mt-3 flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[11px] leading-snug text-slate-400 backdrop-blur-xl">
            <Smartphone size={14} className="mt-0.5 shrink-0 text-blue-300" />
            <span>
              En iPhone: toca <strong className="text-slate-200">Compartir</strong> y luego{' '}
              <strong className="text-slate-200">Añadir a pantalla de inicio</strong>. En Android: menú{' '}
              <strong className="text-slate-200">⋮</strong> → <strong className="text-slate-200">Instalar app</strong>.
            </span>
          </p>
        )}
      </div>

      {/* SELECTOR DE EVENTO */}
      <div className="w-full max-w-md mb-3 sm:mb-4">
        <label className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.18em] mb-1.5 block">Evento</label>
        <select
          value={eventoActivo || ''}
          onChange={e => {
            const id = Number(e.target.value);
            setEventoSeleccionado(Number.isFinite(id) && id > 0 ? id : null);
          }}
          className="w-full bg-white/[0.06] text-white rounded-2xl px-4 py-3 text-sm font-medium border border-white/10 backdrop-blur-xl focus:outline-none focus:border-blue-400/60"
        >
          {eventos?.length === 0 && <option value="">Sin eventos disponibles</option>}
          {eventos?.map(ev => (
            <option key={ev.id} value={ev.id} className="bg-slate-900">
              {ev.fecha?.slice(0, 10)} - {ev.nombre}
            </option>
          ))}
        </select>
      </div>

      {/* CÁMARA */}
      {eventoActivo && (
        <div className="relative w-full max-w-md aspect-square bg-black/60 rounded-3xl overflow-hidden border border-white/10 shadow-[0_24px_80px_-48px_rgba(0,0,0,0.95)] mx-auto backdrop-blur-xl">
          <div id="lector-qr" className="w-full h-full"></div>
          <div className="absolute top-3 left-3 sm:top-4 sm:left-4 w-6 h-6 sm:w-8 sm:h-8 border-t-[3px] sm:border-t-4 border-l-[3px] sm:border-l-4 border-blue-400 rounded-tl-lg z-10"></div>
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 w-6 h-6 sm:w-8 sm:h-8 border-t-[3px] sm:border-t-4 border-r-[3px] sm:border-r-4 border-blue-400 rounded-tr-lg z-10"></div>
          <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 w-6 h-6 sm:w-8 sm:h-8 border-b-[3px] sm:border-b-4 border-l-[3px] sm:border-l-4 border-blue-400 rounded-bl-lg z-10"></div>
          <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 w-6 h-6 sm:w-8 sm:h-8 border-b-[3px] sm:border-b-4 border-r-[3px] sm:border-r-4 border-blue-400 rounded-br-lg z-10"></div>
          {errorCamara && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-slate-950/90 p-6 text-center">
              <CameraOff className="text-red-300" size={40} />
              <p className="text-sm font-medium text-slate-200">{errorCamara}</p>
            </div>
          )}
        </div>
      )}

      {/* PANTALLA COMPLETA DE RESULTADO */}
      {resultado && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 animate-fade-in"
          style={resultado.estado === 'exito' ? { backgroundColor: 'rgba(22, 163, 74, 0.96)' } :
                 resultado.estado === 'duplicado' ? { backgroundColor: 'rgba(202, 138, 4, 0.96)' } :
                 { backgroundColor: 'rgba(185, 28, 28, 0.96)' }}
        >
          {resultado.estado === 'exito' && (
            <>
              <svg className="text-white mb-8 mx-auto" width={100} height={100} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
              <h1 className="text-white font-black text-5xl sm:text-6xl uppercase tracking-widest mb-4 text-center">Asistió</h1>
              <p className="text-white/80 text-base sm:text-lg font-medium mb-2">{resultado.hora}</p>
              <div className="bg-white/20 backdrop-blur rounded-2xl px-8 py-6 text-center max-w-md mx-auto">
                <p className="text-white font-bold text-2xl sm:text-3xl uppercase">{resultado.padre?.asociado_nombre}</p>
                {resultado.grados && (
                  <p className="text-white/80 font-semibold text-base md:text-lg mt-2">{resultado.grados}</p>
                )}
              </div>
            </>
          )}

          {resultado.estado === 'duplicado' && (
            <>
              <svg className="text-white mb-8 mx-auto" width={100} height={100} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              <h1 className="text-white font-black text-4xl sm:text-6xl uppercase tracking-widest mb-4 text-center">Ya escaneado</h1>
              <p className="text-white/80 text-base sm:text-xl font-medium text-center">{resultado.mensaje}</p>
            </>
          )}

          {resultado.estado === 'error' && (
            <>
              <svg className="text-white mb-8 mx-auto" width={100} height={100} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <line x1="15" y1="9" x2="9" y2="15"/>
                <line x1="9" y1="9" x2="15" y2="15"/>
              </svg>
              <h1 className="text-white font-black text-4xl sm:text-5xl uppercase tracking-widest mb-4 text-center">Error</h1>
              <p className="text-white/80 text-base sm:text-lg font-medium text-center">{resultado.mensaje}</p>
            </>
          )}
        </div>
      )}

    </div>
  );
}
