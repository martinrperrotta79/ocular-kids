import { useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useStore from '../store/useStore';

/**
 * DualMode — Envuelve las pantallas que tienen modo médico y modo paciente.
 *
 * Modo médico: UI adulta y funcional con todos los controles.
 * Modo paciente: Pantalla completa, inmersiva, sin distracciones.
 *
 * Triple tap en esquina superior izquierda → regresa al modo médico.
 * Botón flotante en esquina inferior derecha para el médico.
 */
export default function DualMode({ children, vistamedico, vistaPaciente, titulo = '' }) {
  const { modo, setModo } = useStore();
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef(null);
  const wakeLockRef = useRef(null);

  // ---- FULLSCREEN (Android Chrome compatible) ----
  const entrarFullscreen = useCallback(async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch (e) {
      // Fullscreen puede ser rechazado por el browser; no es crítico
    }
  }, []);

  const salirFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch (e) {
      // Ignorar
    }
  }, []);

  // ---- WAKE LOCK — mantener pantalla activa ----
  const activarWakeLock = useCallback(async () => {
    try {
      if ('wakeLock' in navigator) {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      }
    } catch (e) {
      // WakeLock puede ser rechazado
    }
  }, []);

  const liberarWakeLock = useCallback(() => {
    if (wakeLockRef.current) {
      wakeLockRef.current.release();
      wakeLockRef.current = null;
    }
  }, []);

  // Al entrar en modo paciente: fullscreen + wake lock
  useEffect(() => {
    if (modo === 'paciente') {
      entrarFullscreen();
      activarWakeLock();
    } else {
      salirFullscreen();
      liberarWakeLock();
    }
    return () => {
      liberarWakeLock();
    };
  }, [modo, entrarFullscreen, salirFullscreen, activarWakeLock, liberarWakeLock]);

  // Manejar botón "atrás" de Android en modo paciente
  useEffect(() => {
    const handlePopState = () => {
      if (modo === 'paciente') {
        setModo('medico');
        // Empujar un estado para evitar salir de la app
        window.history.pushState(null, '', window.location.href);
      }
    };

    if (modo === 'paciente') {
      window.history.pushState(null, '', window.location.href);
      window.addEventListener('popstate', handlePopState);
    }

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [modo, setModo]);

  // Re-adquirir WakeLock si se pierde (ej: tab oculto)
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (document.visibilityState === 'visible' && modo === 'paciente') {
        await activarWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [modo, activarWakeLock]);

  // ---- TRIPLE TAP en esquina superior izquierda → modo médico ----
  const handleCornerTap = useCallback(() => {
    tapCountRef.current += 1;

    if (tapTimerRef.current) {
      clearTimeout(tapTimerRef.current);
    }

    tapTimerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
    }, 800);

    if (tapCountRef.current >= 3) {
      tapCountRef.current = 0;
      clearTimeout(tapTimerRef.current);
      setModo('medico');
    }
  }, [setModo]);

  // Si no se proveen vistas separadas, usamos children para ambos modos
  const contenidoMedico = vistamedico ?? children;
  const contenidoPaciente = vistaPaciente ?? children;

  return (
    <div className="relative w-full min-h-screen">
      {/* ---- MODO MÉDICO ---- */}
      <AnimatePresence mode="wait">
        {modo === 'medico' && (
          <motion.div
            key="modo-medico"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="w-full min-h-screen"
          >
            {contenidoMedico}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---- MODO PACIENTE ---- */}
      <AnimatePresence mode="wait">
        {modo === 'paciente' && (
          <motion.div
            key="modo-paciente"
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.3 }}
            className="modo-paciente"
          >
            {/* Zona de triple tap (esquina superior izquierda) — invisible para el niño */}
            <div
              onClick={handleCornerTap}
              className="absolute top-0 left-0 z-[10001]"
              style={{ width: 60, height: 60, opacity: 0, WebkitTapHighlightColor: 'transparent' }}
              aria-hidden="true"
            />

            {/* Contenido del modo paciente */}
            <div className="w-full h-full flex items-center justify-center">
              {contenidoPaciente}
            </div>

            {/* Botón flotante para el médico (discreto, esquina inferior derecha) */}
            <motion.div
              className="modo-paciente-controles"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 0.7, scale: 1 }}
              whileHover={{ opacity: 1 }}
              transition={{ delay: 1 }}
            >
              <button
                onClick={() => setModo('medico')}
                className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center shadow-lg"
                style={{ WebkitTapHighlightColor: 'transparent' }}
                title="Volver al modo médico"
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="white">
                  <path d="M19 11H7.83l4.88-4.88c.39-.39.39-1.03 0-1.42-.39-.39-1.02-.39-1.41 0l-6.59 6.59c-.39.39-.39 1.02 0 1.41l6.59 6.59c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L7.83 13H19c.55 0 1-.45 1-1s-.45-1-1-1z"/>
                </svg>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---- Botón para activar el modo paciente ----
export function BotonModoPaciente({ className = '' }) {
  const { setModo } = useStore();

  return (
    <motion.button
      onClick={() => setModo('paciente')}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className={`btn-verde flex items-center gap-2 ${className}`}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="white">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/>
      </svg>
      Modo Paciente
    </motion.button>
  );
}
