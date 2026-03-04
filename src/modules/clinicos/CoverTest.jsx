import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Kiko from '../../components/characters/Kiko';
import Lumi from '../../components/characters/Lumi';
import DualMode, { BotonModoPaciente } from '../../components/DualMode';
import useStore from '../../store/useStore';
import db from '../../db/database';

/**
 * COVER TEST GUIADO
 * - Modo médico: instrucciones + controles + registro
 * - Modo paciente: Kiko animado en pantalla completa
 * - Fases: cover → uncover → cover alternante
 * - Timer configurable: 3, 5, 10 segundos
 * - Checklist: ET/XT/HT, manifiesto/latente, magnitud
 */

const DURACIONES = [3, 5, 10];
const FASES = [
  { id: 'cover-od', label: 'CUBRIR OD', kiko: 'od', instruccion: 'Cubrí el ojo DERECHO con el oclusor', color: '#4D96FF' },
  { id: 'uncover-od', label: 'DESCUBRIR OD', kiko: null, instruccion: 'Descubrí el ojo DERECHO — observá el movimiento', color: '#6BCB77' },
  { id: 'cover-oi', label: 'CUBRIR OI', kiko: 'oi', instruccion: 'Cubrí el ojo IZQUIERDO con el oclusor', color: '#4D96FF' },
  { id: 'uncover-oi', label: 'DESCUBRIR OI', kiko: null, instruccion: 'Descubrí el ojo IZQUIERDO — observá el movimiento', color: '#6BCB77' },
  { id: 'cover-alt', label: 'COVER ALTERNANTE', kiko: 'od', instruccion: 'Alternando: cubrí un ojo luego el otro rápidamente', color: '#FFD93D' },
];

const TIPO_DESVIO = ['ET (esotropia)', 'XT (exotropia)', 'HT (hipertropia)', 'HoT (hipotropia)', 'Ortofórico'];
const TIPO_ESTRABISMO = ['Manifiesto (tropia)', 'Latente (foria)', 'Intermitente'];
const MAGNITUDES = ['< 5 DP', '5-10 DP', '10-20 DP', '20-35 DP', '> 35 DP'];

function useAudioClick(activado) {
  const ctxRef = useRef(null);
  return useCallback(() => {
    if (!activado) return;
    try {
      if (!ctxRef.current) ctxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = ctxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.value = 600;
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.15);
    } catch {}
  }, [activado]);
}

export default function CoverTest() {
  const navigate = useNavigate();
  const { modo, setModo, consultaActiva, setResultadoTest, setAlerta, audioActivado } = useStore();
  const playClick = useAudioClick(audioActivado);

  const [duracion, setDuracion] = useState(5);
  const [faseActual, setFaseActual] = useState(0); // índice en FASES
  const [corriendo, setCorriendo] = useState(false);
  const [tiempoRestante, setTiempoRestante] = useState(5);
  const [registro, setRegistro] = useState({
    desvio: '',
    tipo: '',
    magnitud: '',
    notas: '',
    ojoDominante: '',
  });
  const [guardado, setGuardado] = useState(false);
  const timerRef = useRef(null);

  const fase = FASES[faseActual];

  // Timer de cada fase
  useEffect(() => {
    if (!corriendo) return;
    setTiempoRestante(duracion);
    timerRef.current = setInterval(() => {
      setTiempoRestante(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          // Avanzar a siguiente fase automáticamente
          setFaseActual(f => {
            const siguiente = f + 1;
            if (siguiente < FASES.length) {
              playClick();
              if (navigator.vibrate) navigator.vibrate(80);
              setTiempoRestante(duracion);
              return siguiente;
            } else {
              setCorriendo(false);
              return f;
            }
          });
          return duracion;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [corriendo, duracion, playClick]);

  const iniciar = useCallback(() => {
    setFaseActual(0);
    setCorriendo(true);
    setTiempoRestante(duracion);
    if (modo === 'medico') setModo('paciente');
  }, [duracion, modo, setModo]);

  const detener = useCallback(() => {
    clearInterval(timerRef.current);
    setCorriendo(false);
    setModo('medico');
  }, [setModo]);

  const siguienteFase = useCallback(() => {
    clearInterval(timerRef.current);
    playClick();
    if (navigator.vibrate) navigator.vibrate(80);
    const siguiente = faseActual + 1;
    if (siguiente < FASES.length) {
      setFaseActual(siguiente);
      setTiempoRestante(duracion);
    } else {
      setCorriendo(false);
      setModo('medico');
    }
  }, [faseActual, duracion, playClick, setModo]);

  const guardar = useCallback(async () => {
    const datos = { ...registro, fases: FASES.map(f => f.id), duracion, fecha: new Date().toISOString() };
    setResultadoTest('alineacion', datos);
    if (consultaActiva?.id) {
      await db.resultadosTests.add({
        consultaId: consultaActiva.id,
        tipoTest: 'cover-test',
        resultado: JSON.stringify(datos),
        fecha: new Date().toISOString(),
      });
    }
    setAlerta({ tipo: 'exito', mensaje: 'Cover Test guardado ✓', duracion: 2500 });
    setGuardado(true);
  }, [registro, duracion, consultaActiva, setResultadoTest, setAlerta]);

  // ---- VISTA PACIENTE — Kiko en pantalla completa ----
  const vistaPaciente = (
    <div className="flex flex-col items-center justify-center w-full h-full gap-6 bg-fondo">
      <AnimatePresence mode="wait">
        <motion.div
          key={fase.id}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          className="flex flex-col items-center gap-4"
        >
          <Kiko
            size={180}
            ojoCubierto={corriendo ? fase.kiko : null}
            animado
          />
          <p className="text-5xl font-extrabold text-texto" style={{ fontSize: 'clamp(2rem, 10vw, 4rem)' }}>
            {corriendo ? '😊' : '🙈'}
          </p>
        </motion.div>
      </AnimatePresence>

      {/* Timer en modo paciente (grande, para que el médico lo vea) */}
      {corriendo && (
        <motion.div
          key={tiempoRestante}
          initial={{ scale: 1.2 }}
          animate={{ scale: 1 }}
          className="text-8xl font-extrabold text-texto"
          style={{ color: tiempoRestante <= 2 ? '#FF6B6B' : '#4D96FF' }}
        >
          {tiempoRestante}
        </motion.div>
      )}
    </div>
  );

  // ---- VISTA MÉDICO ----
  const vistaMedico = (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <motion.button whileTap={{ scale: 0.9 }}
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-full bg-borde flex items-center justify-center"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="#718096">
            <path d="M19 11H7.83l4.88-4.88c.39-.39.39-1.03 0-1.42-.39-.39-1.02-.39-1.41 0l-6.59 6.59c-.39.39-.39 1.02 0 1.41l6.59 6.59c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L7.83 13H19c.55 0 1-.45 1-1s-.45-1-1-1z"/>
          </svg>
        </motion.button>
        <div>
          <h1 className="text-xl font-extrabold text-texto">Cover Test</h1>
          <p className="text-xs text-texto-suave">Guiado por Kiko 🐒</p>
        </div>
      </div>

      {/* Configuración */}
      {!corriendo && !guardado && (
        <div className="card mb-4">
          <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-2">Duración por fase</p>
          <div className="flex gap-2">
            {DURACIONES.map(d => (
              <button
                key={d}
                onClick={() => setDuracion(d)}
                className={`flex-1 py-2 rounded-xl text-sm font-bold border transition-all ${
                  duracion === d ? 'bg-azul text-white border-azul' : 'border-borde text-texto-suave'
                }`}
              >
                {d}s
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Estado actual */}
      {corriendo && (
        <motion.div
          key={fase.id}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="card mb-4"
          style={{ borderLeft: `4px solid ${fase.color}` }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-extrabold uppercase tracking-wide" style={{ color: fase.color }}>
              FASE {faseActual + 1}/{FASES.length}
            </span>
            <span className="text-2xl font-extrabold" style={{ color: tiempoRestante <= 2 ? '#FF6B6B' : fase.color }}>
              {tiempoRestante}s
            </span>
          </div>
          <p className="font-extrabold text-texto">{fase.label}</p>
          <p className="text-sm text-texto-suave mt-0.5">{fase.instruccion}</p>

          {/* Barra de progreso */}
          <div className="mt-3 h-1.5 bg-borde rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ background: fase.color }}
              initial={{ width: '100%' }}
              animate={{ width: `${(tiempoRestante / duracion) * 100}%` }}
              transition={{ duration: 0.9, ease: 'linear' }}
            />
          </div>
        </motion.div>
      )}

      {/* Controles de test */}
      {!guardado && (
        <div className="flex gap-3 mb-5">
          {!corriendo ? (
            <BotonModoPaciente className="flex-1" />
          ) : (
            <>
              <button onClick={siguienteFase} className="btn-primary flex-1 text-sm">
                {faseActual < FASES.length - 1 ? 'Siguiente fase →' : 'Finalizar'}
              </button>
              <button onClick={detener} className="btn-ghost px-4 text-sm">Parar</button>
            </>
          )}
          {!corriendo && (
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={iniciar}
              className="btn-verde flex-1 flex items-center gap-2 justify-center text-sm"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="white">
                <path d="M8 5v14l11-7z"/>
              </svg>
              Iniciar test
            </motion.button>
          )}
        </div>
      )}

      {/* Registro de resultado */}
      {!guardado && (
        <div className="space-y-4">
          <div className="card">
            <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-3">Tipo de desvío</p>
            <div className="flex flex-wrap gap-2">
              {TIPO_DESVIO.map(t => (
                <button key={t} onClick={() => setRegistro(r => ({ ...r, desvio: t }))}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                    registro.desvio === t ? 'bg-lumi border-lumi-dark text-texto' : 'border-borde text-texto-suave'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-3">Clasificación</p>
            <div className="flex flex-wrap gap-2">
              {TIPO_ESTRABISMO.map(t => (
                <button key={t} onClick={() => setRegistro(r => ({ ...r, tipo: t }))}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                    registro.tipo === t ? 'bg-azul text-white border-azul' : 'border-borde text-texto-suave'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-3">Magnitud estimada</p>
            <div className="flex flex-wrap gap-2">
              {MAGNITUDES.map(m => (
                <button key={m} onClick={() => setRegistro(r => ({ ...r, magnitud: m }))}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                    registro.magnitud === m ? 'bg-verde text-white border-verde' : 'border-borde text-texto-suave'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-2">Notas adicionales</p>
            <textarea
              value={registro.notas}
              onChange={e => setRegistro(r => ({ ...r, notas: e.target.value }))}
              className="input-medico"
              rows="2"
              placeholder="Observaciones, ojo dominante, fijación..."
            />
          </div>

          <button
            onClick={guardar}
            className="btn-verde w-full"
            style={{ marginBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
          >
            Guardar resultado
          </button>
        </div>
      )}

      {/* Resultado guardado */}
      {guardado && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-4 py-8"
        >
          <Lumi estado="celebrando" size={90} />
          <h2 className="text-2xl font-extrabold text-texto">¡Cover Test guardado!</h2>
          {registro.desvio && (
            <div className="card text-center w-full">
              <p className="font-extrabold text-texto">{registro.desvio}</p>
              {registro.tipo && <p className="text-sm text-texto-suave">{registro.tipo}</p>}
              {registro.magnitud && <p className="text-sm text-texto-suave">{registro.magnitud}</p>}
            </div>
          )}
          <div className="flex gap-3 w-full">
            <button onClick={() => { setGuardado(false); setFaseActual(0); setCorriendo(false); }} className="btn-ghost flex-1">
              Repetir
            </button>
            <button onClick={() => navigate(-1)} className="btn-verde flex-1">
              Volver
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );

  return (
    <DualMode vistamedico={vistaMedico} vistaPaciente={vistaPaciente} />
  );
}
