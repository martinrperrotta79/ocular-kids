import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Milu from '../../components/characters/Milu';
import { useCamera } from '../../hooks/useCamera';
import useStore from '../../store/useStore';

/**
 * LINTERNA DE EXPLORACIÓN
 * - Torch via MediaDevices API + ImageCapture
 * - Control de intensidad (si el dispositivo lo soporta)
 * - Modo estroboscópico configurable (1-10 Hz)
 * - Personaje: Luna Milu en modo noche
 */
export default function Linterna() {
  const navigate = useNavigate();
  const { audioActivado } = useStore();

  const [encendida, setEncendida] = useState(false);
  const [intensidad, setIntensidad] = useState(1.0);
  const [estroboActivo, setEstroboActivo] = useState(false);
  const [frecuencia, setFrecuencia] = useState(4); // Hz
  const [estadoEstrobo, setEstadoEstrobo] = useState(false); // ciclo on/off
  const estroboTimerRef = useRef(null);

  const { estado, errorMsg, capacidades, iniciar, detener, setTorch, tieneTorch } = useCamera({ facingMode: 'environment' });

  // Efecto estroboscópico
  useEffect(() => {
    if (estroboActivo && encendida) {
      const intervalo = 1000 / (frecuencia * 2); // on+off en cada ciclo
      estroboTimerRef.current = setInterval(() => {
        setEstadoEstrobo(prev => {
          setTorch(!prev, intensidad);
          return !prev;
        });
      }, intervalo);
    } else {
      clearInterval(estroboTimerRef.current);
      if (encendida && !estroboActivo) {
        setTorch(true, intensidad);
      }
    }
    return () => clearInterval(estroboTimerRef.current);
  }, [estroboActivo, encendida, frecuencia, intensidad, setTorch]);

  const toggleLinterna = useCallback(async () => {
    if (!encendida) {
      // Necesita estar iniciada la cámara
      if (estado !== 'activo') {
        await iniciar();
      }
      setEncendida(true);
      if (!estroboActivo) {
        await setTorch(true, intensidad);
      }
    } else {
      clearInterval(estroboTimerRef.current);
      await setTorch(false);
      setEncendida(false);
      setEstroboActivo(false);
    }
  }, [encendida, estado, iniciar, setTorch, intensidad, estroboActivo]);

  // Cambio de intensidad en tiempo real
  const handleIntensidad = useCallback(async (val) => {
    setIntensidad(val);
    if (encendida && !estroboActivo) {
      await setTorch(true, val);
    }
  }, [encendida, estroboActivo, setTorch]);

  // Sonido estroboscópico suave (Web Audio API)
  const audioCtxRef = useRef(null);
  const playClick = useCallback(() => {
    if (!audioActivado) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 800;
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.05);
    } catch {}
  }, [audioActivado]);

  // Limpiar al salir
  useEffect(() => {
    return () => {
      clearInterval(estroboTimerRef.current);
      setTorch(false);
      detener();
    };
  }, [detener, setTorch]);

  const noSoportaTorch = estado === 'activo' && !tieneTorch;

  return (
    <div className="modo-noche min-h-dvh flex flex-col items-center justify-between pb-safe select-none"
      style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
    >
      {/* Header */}
      <div className="w-full flex items-center justify-between px-5 pt-safe"
        style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))' }}
      >
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => { detener(); navigate(-1); }}
          className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="white">
            <path d="M19 11H7.83l4.88-4.88c.39-.39.39-1.03 0-1.42-.39-.39-1.02-.39-1.41 0l-6.59 6.59c-.39.39-.39 1.02 0 1.41l6.59 6.59c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L7.83 13H19c.55 0 1-.45 1-1s-.45-1-1-1z"/>
          </svg>
        </motion.button>
        <h1 className="text-white font-extrabold text-lg">Linterna</h1>
        <div className="w-10" />
      </div>

      {/* Personaje Milu */}
      <div className="flex-1 flex flex-col items-center justify-center gap-6">
        <motion.div
          animate={encendida ? {
            filter: ['drop-shadow(0 0 20px rgba(147,197,253,0.6))', 'drop-shadow(0 0 40px rgba(147,197,253,0.9))', 'drop-shadow(0 0 20px rgba(147,197,253,0.6))'],
          } : {}}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <Milu size={120} animado={!encendida} />
        </motion.div>

        {/* Estado / Mensaje */}
        <AnimatePresence mode="wait">
          {estado === 'idle' && (
            <motion.p key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="text-white/60 text-sm font-semibold text-center px-8"
            >
              Tocá el botón para encender la linterna
            </motion.p>
          )}
          {estado === 'solicitando' && (
            <motion.p key="solicitando" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="text-azul text-sm font-bold text-center"
            >
              Solicitando permiso de cámara...
            </motion.p>
          )}
          {noSoportaTorch && (
            <motion.div key="no-torch" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              className="card bg-white/10 border border-white/20 text-center px-6 py-4 mx-6"
            >
              <p className="text-white/80 text-sm font-semibold leading-relaxed">
                Tu dispositivo no soporta control de linterna desde el navegador.
                <br /><br />
                <span className="text-lumi font-bold">Usá la linterna nativa del teléfono.</span>
              </p>
            </motion.div>
          )}
          {(estado === 'error' || estado === 'denegado') && (
            <motion.div key="error" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              className="card bg-coral/20 border border-coral/40 text-center px-6 py-4 mx-6"
            >
              <p className="text-coral text-sm font-bold">{errorMsg}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Controles adicionales cuando está encendida */}
        <AnimatePresence>
          {encendida && tieneTorch && (
            <motion.div
              key="controles"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="w-full px-8 space-y-5"
            >
              {/* Control de intensidad */}
              {capacidades?.torchIntensity && (
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-white/70 text-xs font-bold uppercase tracking-wide">Intensidad</span>
                    <span className="text-lumi text-xs font-bold">{Math.round(intensidad * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={intensidad}
                    onChange={e => handleIntensidad(parseFloat(e.target.value))}
                    className="w-full accent-lumi"
                  />
                </div>
              )}

              {/* Modo estroboscópico */}
              <div className="card bg-white/10 border border-white/20 p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-white font-bold text-sm">Estroboscópico</span>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => {
                      setEstroboActivo(prev => !prev);
                      if (audioActivado) playClick();
                    }}
                    className={`w-14 h-7 rounded-full transition-colors relative ${estroboActivo ? 'bg-azul' : 'bg-white/20'}`}
                  >
                    <motion.div
                      animate={{ x: estroboActivo ? 28 : 2 }}
                      className="absolute top-1 w-5 h-5 rounded-full bg-white shadow"
                    />
                  </motion.button>
                </div>
                {estroboActivo && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <div className="flex justify-between mb-1">
                      <span className="text-white/70 text-xs font-bold">Frecuencia</span>
                      <span className="text-azul text-xs font-bold">{frecuencia} Hz</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      step="1"
                      value={frecuencia}
                      onChange={e => setFrecuencia(parseInt(e.target.value))}
                      className="w-full accent-azul"
                    />
                    <div className="flex justify-between mt-0.5">
                      <span className="text-white/40 text-xs">1 Hz</span>
                      <span className="text-white/40 text-xs">10 Hz</span>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Botón principal — grande y centrado */}
      <div className="flex flex-col items-center gap-4 pb-6 px-8 w-full">
        <motion.button
          whileTap={{ scale: 0.93 }}
          onClick={toggleLinterna}
          disabled={estado === 'solicitando'}
          className={`w-32 h-32 rounded-full flex flex-col items-center justify-center gap-2 shadow-2xl transition-all ${
            encendida
              ? 'bg-white text-texto'
              : 'bg-lumi text-texto'
          }`}
          style={encendida ? { boxShadow: '0 0 60px rgba(255,255,255,0.4)' } : {
            boxShadow: '0 0 40px rgba(255, 217, 61, 0.5)'
          }}
          animate={encendida ? {
            boxShadow: ['0 0 40px rgba(255,255,255,0.3)', '0 0 70px rgba(255,255,255,0.5)', '0 0 40px rgba(255,255,255,0.3)']
          } : {}}
          transition={{ duration: 2, repeat: Infinity }}
        >
          {estado === 'solicitando' ? (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-10 h-10 border-4 border-texto/20 border-t-texto rounded-full"
            />
          ) : (
            <>
              <svg viewBox="0 0 24 24" width="40" height="40" fill="currentColor">
                <path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z"/>
              </svg>
              <span className="text-xs font-extrabold">
                {encendida ? 'APAGAR' : 'ENCENDER'}
              </span>
            </>
          )}
        </motion.button>

        {/* Indicador estroboscópico */}
        {estroboActivo && encendida && (
          <motion.div
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1 / frecuencia, repeat: Infinity }}
            className="flex items-center gap-2"
          >
            <div className="w-2 h-2 rounded-full bg-azul" />
            <span className="text-azul text-xs font-bold">ESTROBO {frecuencia}Hz</span>
          </motion.div>
        )}
      </div>
    </div>
  );
}
