import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Milu from '../../components/characters/Milu';
import Lumi from '../../components/characters/Lumi';
import { useCamera } from '../../hooks/useCamera';
import useStore from '../../store/useStore';
import db from '../../db/database';

/**
 * RAPD — REFLEJO PUPILAR ALTERNANTE
 * Protocolo: luz OD 2s → luz OI 2s → repetir 3 veces
 * Usa la linterna del dispositivo para iluminar
 * Luna Milu acompaña el proceso
 *
 * Registro: 0 / 1+ / 2+ / 3+ / 4+ para directo y consensual por ojo
 */

const SECUENCIA = [
  { ojo: 'OD', lado: 'od', label: 'OJO DERECHO', color: '#4D96FF', ciclo: 1 },
  { ojo: 'OI', lado: 'oi', label: 'OJO IZQUIERDO', color: '#6BCB77', ciclo: 1 },
  { ojo: 'OD', lado: 'od', label: 'OJO DERECHO', color: '#4D96FF', ciclo: 2 },
  { ojo: 'OI', lado: 'oi', label: 'OJO IZQUIERDO', color: '#6BCB77', ciclo: 2 },
  { ojo: 'OD', lado: 'od', label: 'OJO DERECHO', color: '#4D96FF', ciclo: 3 },
  { ojo: 'OI', lado: 'oi', label: 'OJO IZQUIERDO', color: '#6BCB77', ciclo: 3 },
];

const GRADOS = ['0', '1+', '2+', '3+', '4+'];
const DURACION_PASO = 2; // segundos por paso

export default function RAPD() {
  const navigate = useNavigate();
  const { consultaActiva, setResultadoTest, setAlerta, audioActivado } = useStore();

  const [fase, setFase] = useState('intro'); // 'intro' | 'test' | 'registro' | 'guardado'
  const [pasoActual, setPasoActual] = useState(0);
  const [tiempoRestante, setTiempoRestante] = useState(DURACION_PASO);
  const [corriendo, setCorriendo] = useState(false);
  const [registro, setRegistro] = useState({
    od_directo: '', od_consensual: '',
    oi_directo: '', oi_consensual: '',
    rapd_presente: null, // null | 'od' | 'oi' | 'no'
    notas: '',
  });
  const timerRef = useRef(null);
  const audioCtxRef = useRef(null);

  const { estado, iniciar: iniciarCam, detener, setTorch, tieneTorch, tieneCamera } = useCamera({ facingMode: 'environment' });

  const paso = SECUENCIA[pasoActual];

  // Sonido de cambio de ojo
  const playBeep = useCallback((frecuencia = 800, duracion = 0.2) => {
    if (!audioActivado) return;
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.value = frecuencia;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duracion);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + duracion);
    } catch {}
  }, [audioActivado]);

  // Timer principal
  useEffect(() => {
    if (!corriendo) return;

    setTiempoRestante(DURACION_PASO);
    timerRef.current = setInterval(() => {
      setTiempoRestante(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          const siguiente = pasoActual + 1;
          if (siguiente < SECUENCIA.length) {
            setPasoActual(siguiente);
            // Actualizar torch para el siguiente ojo
            const sigPaso = SECUENCIA[siguiente];
            playBeep(sigPaso.ojo === 'OD' ? 800 : 600);
            if (navigator.vibrate) navigator.vibrate(100);
            setTiempoRestante(DURACION_PASO);
          } else {
            // Secuencia completa
            setCorriendo(false);
            setTorch(false);
            playBeep(1000, 0.4);
            if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
            setFase('registro');
          }
          return DURACION_PASO;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [corriendo, pasoActual, playBeep, setTorch]);

  // Activar/desactivar torch al cambiar de paso
  useEffect(() => {
    if (corriendo && tieneTorch) {
      setTorch(true);
    }
  }, [pasoActual, corriendo, tieneTorch, setTorch]);

  const iniciarTest = useCallback(async () => {
    if (!tieneCamera) {
      await iniciarCam();
    }
    setPasoActual(0);
    setCorriendo(true);
    setFase('test');
    playBeep(800);
  }, [tieneCamera, iniciarCam, playBeep]);

  const detenerTest = useCallback(() => {
    clearInterval(timerRef.current);
    setCorriendo(false);
    setTorch(false);
    detener();
    setFase('intro');
  }, [setTorch, detener]);

  const guardar = useCallback(async () => {
    const datos = { ...registro, secuencia: SECUENCIA.length, fecha: new Date().toISOString() };
    setResultadoTest('rapd', datos);
    if (consultaActiva?.id) {
      await db.resultadosTests.add({
        consultaId: consultaActiva.id,
        tipoTest: 'rapd',
        resultado: JSON.stringify(datos),
        fecha: new Date().toISOString(),
      });
    }
    setAlerta({ tipo: 'exito', mensaje: 'RAPD guardado ✓', duracion: 2500 });
    setFase('guardado');
  }, [registro, consultaActiva, setResultadoTest, setAlerta]);

  const RapdInput = ({ label, field }) => (
    <div>
      <p className="text-xs font-bold text-texto-suave mb-1">{label}</p>
      <div className="flex gap-1.5">
        {GRADOS.map(g => (
          <motion.button
            key={g}
            whileTap={{ scale: 0.9 }}
            onClick={() => setRegistro(r => ({ ...r, [field]: g }))}
            className={`flex-1 py-2 rounded-xl text-xs font-extrabold border transition-all ${
              registro[field] === g
                ? 'bg-azul text-white border-azul'
                : 'border-borde text-texto-suave bg-white'
            }`}
          >
            {g}
          </motion.button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh flex flex-col bg-fondo-oscuro select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4"
        style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))' }}
      >
        <motion.button whileTap={{ scale: 0.9 }}
          onClick={() => { detenerTest(); navigate(-1); }}
          className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="white">
            <path d="M19 11H7.83l4.88-4.88c.39-.39.39-1.03 0-1.42-.39-.39-1.02-.39-1.41 0l-6.59 6.59c-.39.39-.39 1.02 0 1.41l6.59 6.59c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L7.83 13H19c.55 0 1-.45 1-1s-.45-1-1-1z"/>
          </svg>
        </motion.button>
        <h1 className="text-white font-extrabold text-lg">RAPD</h1>
        <div className="w-10" />
      </div>

      <AnimatePresence mode="wait">

        {/* ---- INTRO ---- */}
        {fase === 'intro' && (
          <motion.div key="intro" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex-1 flex flex-col items-center justify-between px-6 pb-safe"
            style={{ paddingBottom: 'calc(2rem + env(safe-area-inset-bottom))' }}
          >
            <div className="flex-1 flex flex-col items-center justify-center gap-5 text-center">
              <Milu size={110} animado />
              <div>
                <h2 className="text-white text-2xl font-extrabold mb-2">Reflejo Pupilar Alternante</h2>
                <p className="text-white/70 text-sm leading-relaxed max-w-xs">
                  Protocolo de 6 pasos (3 ciclos):
                  <br />
                  <strong className="text-azul">OD 2s</strong> → <strong className="text-verde">OI 2s</strong> → repetir
                </p>
              </div>

              {/* Pasos visuales */}
              <div className="w-full max-w-xs space-y-2">
                {[
                  { texto: 'Apagá la luz de la sala', emoji: '💡' },
                  { texto: 'Usá la linterna del celular', emoji: '🔦' },
                  { texto: 'El texto grande indica qué ojo iluminar', emoji: '👁️' },
                  { texto: 'El timer cambia automáticamente', emoji: '⏱️' },
                ].map((paso, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-center gap-3 bg-white/10 rounded-2xl px-4 py-3"
                  >
                    <span className="text-xl">{paso.emoji}</span>
                    <p className="text-white/80 text-sm font-semibold text-left">{paso.texto}</p>
                  </motion.div>
                ))}
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={iniciarTest}
              className="w-full btn-primary py-4 text-lg font-extrabold"
            >
              Iniciar protocolo RAPD
            </motion.button>
          </motion.div>
        )}

        {/* ---- TEST EN CURSO ---- */}
        {fase === 'test' && (
          <motion.div key="test" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex-1 flex flex-col items-center justify-between px-6"
            style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
          >
            <div className="flex-1 flex flex-col items-center justify-center gap-6 w-full">
              {/* Indicador de ojo actual */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={paso.ojo + paso.ciclo}
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.7, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                  className="text-center"
                >
                  <p className="text-white/60 text-sm font-bold mb-2">ILUMINÁ EL</p>
                  <p
                    className="font-extrabold leading-none"
                    style={{
                      fontSize: 'clamp(2.5rem, 15vw, 5rem)',
                      color: paso.color,
                      textShadow: `0 0 40px ${paso.color}80`,
                    }}
                  >
                    {paso.label}
                  </p>
                  <p className="text-white/50 text-sm mt-2">Ciclo {paso.ciclo} de 3</p>
                </motion.div>
              </AnimatePresence>

              {/* Milu animada */}
              <Milu size={90} animado />

              {/* Timer circular */}
              <div className="relative w-28 h-28">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="8" />
                  <motion.circle
                    cx="50" cy="50" r="44"
                    fill="none"
                    stroke={paso.color}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 44}
                    animate={{
                      strokeDashoffset: 2 * Math.PI * 44 * (1 - tiempoRestante / DURACION_PASO)
                    }}
                    transition={{ duration: 0.8, ease: 'linear' }}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.span
                    key={tiempoRestante}
                    initial={{ scale: 1.3 }}
                    animate={{ scale: 1 }}
                    className="text-4xl font-extrabold text-white"
                  >
                    {tiempoRestante}
                  </motion.span>
                </div>
              </div>

              {/* Progreso de ciclos */}
              <div className="flex gap-2">
                {SECUENCIA.map((s, i) => (
                  <div
                    key={i}
                    className="w-6 h-2 rounded-full transition-all"
                    style={{
                      background: i < pasoActual ? s.color
                        : i === pasoActual ? `${s.color}80`
                        : 'rgba(255,255,255,0.15)'
                    }}
                  />
                ))}
              </div>
            </div>

            <button onClick={detenerTest} className="btn-ghost w-full text-white/60 border-white/20">
              Cancelar
            </button>
          </motion.div>
        )}

        {/* ---- REGISTRO ---- */}
        {fase === 'registro' && (
          <motion.div key="registro" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
            className="flex-1 overflow-y-auto bg-fondo"
          >
            <div className="max-w-lg mx-auto px-4 py-5 space-y-4"
              style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
            >
              <div className="flex items-center gap-3 mb-2">
                <Lumi estado="feliz" size={50} />
                <div>
                  <h2 className="text-xl font-extrabold text-texto">Protocolo completado</h2>
                  <p className="text-xs text-texto-suave">Registrá los hallazgos</p>
                </div>
              </div>

              {/* OD */}
              <div className="card space-y-3">
                <p className="font-extrabold text-azul text-sm">OJO DERECHO (OD)</p>
                <RapdInput label="Reflejo directo OD" field="od_directo" />
                <RapdInput label="Reflejo consensual OD" field="od_consensual" />
              </div>

              {/* OI */}
              <div className="card space-y-3">
                <p className="font-extrabold text-verde-dark text-sm">OJO IZQUIERDO (OI)</p>
                <RapdInput label="Reflejo directo OI" field="oi_directo" />
                <RapdInput label="Reflejo consensual OI" field="oi_consensual" />
              </div>

              {/* Conclusión */}
              <div className="card">
                <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-3">
                  RAPD presente en
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { val: 'no', label: 'Negativo', color: '#6BCB77' },
                    { val: 'od', label: 'OD', color: '#FF6B6B' },
                    { val: 'oi', label: 'OI', color: '#FF6B6B' },
                  ].map(op => (
                    <button key={op.val}
                      onClick={() => setRegistro(r => ({ ...r, rapd_presente: op.val }))}
                      className={`py-3 rounded-2xl text-sm font-extrabold border transition-all ${
                        registro.rapd_presente === op.val
                          ? 'text-white border-transparent'
                          : 'border-borde text-texto-suave'
                      }`}
                      style={registro.rapd_presente === op.val ? { background: op.color } : {}}
                    >
                      {op.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="card">
                <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-2">Notas</p>
                <textarea
                  value={registro.notas}
                  onChange={e => setRegistro(r => ({ ...r, notas: e.target.value }))}
                  className="input-medico" rows="2"
                  placeholder="Observaciones adicionales..."
                />
              </div>

              <button onClick={guardar} className="btn-verde w-full">
                Guardar resultado RAPD
              </button>
            </div>
          </motion.div>
        )}

        {/* ---- GUARDADO ---- */}
        {fase === 'guardado' && (
          <motion.div key="guardado" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
            className="flex-1 flex flex-col items-center justify-center gap-5 px-6"
          >
            <Lumi estado="celebrando" size={100} />
            <h2 className="text-white text-2xl font-extrabold">¡RAPD guardado!</h2>
            <div className="card bg-white/10 border border-white/20 w-full max-w-xs text-center p-5 space-y-1">
              <p className="text-white font-extrabold text-lg">
                {registro.rapd_presente === 'no' ? 'RAPD Negativo' :
                  registro.rapd_presente === 'od' ? 'RAPD presente en OD' :
                  registro.rapd_presente === 'oi' ? 'RAPD presente en OI' : '—'}
              </p>
              <div className="grid grid-cols-2 gap-2 mt-3 text-xs text-white/70">
                <p>OD directo: <strong className="text-white">{registro.od_directo || '—'}</strong></p>
                <p>OD consensual: <strong className="text-white">{registro.od_consensual || '—'}</strong></p>
                <p>OI directo: <strong className="text-white">{registro.oi_directo || '—'}</strong></p>
                <p>OI consensual: <strong className="text-white">{registro.oi_consensual || '—'}</strong></p>
              </div>
            </div>
            <div className="flex gap-3 w-full max-w-xs">
              <button onClick={() => { setFase('intro'); setPasoActual(0); }} className="btn-ghost flex-1 text-white border-white/30">
                Repetir
              </button>
              <button onClick={() => navigate(-1)} className="btn-verde flex-1">Volver</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
