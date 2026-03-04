import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Lumi from '../../components/characters/Lumi';
import DualMode, { BotonModoPaciente } from '../../components/DualMode';
import useStore from '../../store/useStore';
import db from '../../db/database';

/**
 * MOTILIDAD OCULAR — 9 POSICIONES DE MIRADA
 * - Lumi se mueve por las 9 posiciones (3×3 grid)
 * - Médico registra cada posición: normal / limitación leve / severa
 * - Velocidad configurable: lenta / media / rápida
 * - Registro de nistagmo: dirección, frecuencia, amplitud
 * - DualMode: paciente ve Lumi moverse con estela de estrellitas
 */

const POSICIONES = [
  { id: 'sup-izq', label: 'Sup Izq', row: 0, col: 0, x: 20, y: 20 },
  { id: 'sup-centro', label: 'Sup Centro', row: 0, col: 1, x: 50, y: 20 },
  { id: 'sup-der', label: 'Sup Der', row: 0, col: 2, x: 80, y: 20 },
  { id: 'centro-izq', label: 'Centro Izq', row: 1, col: 0, x: 20, y: 50 },
  { id: 'centro', label: 'Centro', row: 1, col: 1, x: 50, y: 50 },
  { id: 'centro-der', label: 'Centro Der', row: 1, col: 2, x: 80, y: 50 },
  { id: 'inf-izq', label: 'Inf Izq', row: 2, col: 0, x: 20, y: 80 },
  { id: 'inf-centro', label: 'Inf Centro', row: 2, col: 1, x: 50, y: 80 },
  { id: 'inf-der', label: 'Inf Der', row: 2, col: 2, x: 80, y: 80 },
];

// Secuencia de posiciones H-pattern (motilidad estándar)
const SECUENCIA = [4, 0, 3, 6, 4, 1, 4, 2, 5, 8, 4, 7]; // índices en POSICIONES

const VELOCIDADES = { lenta: 2500, media: 1800, rapida: 1100 };

const ESTADO_MOTILIDAD = {
  'normal': { label: 'Normal', color: '#6BCB77' },
  'leve': { label: 'Lim. Leve', color: '#FFD93D' },
  'severa': { label: 'Lim. Severa', color: '#FF6B6B' },
};

function cicloEstado(estado) {
  const ciclo = ['normal', 'leve', 'severa'];
  return ciclo[(ciclo.indexOf(estado) + 1) % ciclo.length];
}

// Estrellitas decorativas
function Estrellas({ x, y }) {
  return (
    <>
      {[...Array(6)].map((_, i) => {
        const angle = (i / 6) * 2 * Math.PI;
        const dist = 30 + i * 5;
        return (
          <motion.div key={i}
            className="absolute text-lumi text-xs pointer-events-none"
            style={{ left: `${x}%`, top: `${y}%` }}
            animate={{
              x: Math.cos(angle) * dist,
              y: Math.sin(angle) * dist,
              opacity: [1, 0],
              scale: [1, 0.5],
            }}
            transition={{ duration: 0.8, delay: i * 0.05, ease: 'easeOut' }}
          >
            ✨
          </motion.div>
        );
      })}
    </>
  );
}

export default function Motilidad() {
  const navigate = useNavigate();
  const { modo, setModo, consultaActiva, setResultadoTest, setAlerta } = useStore();

  const [velocidad, setVelocidad] = useState('media');
  const [corriendo, setCorriendo] = useState(false);
  const [seqIdx, setSeqIdx] = useState(0); // índice en SECUENCIA
  const [posActual, setPosActual] = useState(4); // índice en POSICIONES (centro)
  const [estrellasKey, setEstrellasKey] = useState(0);
  const [registro, setRegistro] = useState(
    Object.fromEntries(POSICIONES.map(p => [p.id, 'normal']))
  );
  const [nistagmo, setNistagmo] = useState({
    presente: false,
    direccion: '',
    frecuencia: '',
    amplitud: '',
  });
  const [guardado, setGuardado] = useState(false);
  const [fase, setFase] = useState('config'); // config | test | nistagmo | guardado
  const timerRef = useRef(null);

  // Animación automática de Lumi
  useEffect(() => {
    if (!corriendo) {
      clearTimeout(timerRef.current);
      return;
    }
    const siguiente = () => {
      setSeqIdx(prev => {
        const nextIdx = (prev + 1) % SECUENCIA.length;
        setPosActual(SECUENCIA[nextIdx]);
        setEstrellasKey(k => k + 1);
        return nextIdx;
      });
      timerRef.current = setTimeout(siguiente, VELOCIDADES[velocidad]);
    };
    timerRef.current = setTimeout(siguiente, VELOCIDADES[velocidad]);
    return () => clearTimeout(timerRef.current);
  }, [corriendo, velocidad]);

  const iniciar = useCallback(() => {
    setSeqIdx(0);
    setPosActual(POSICIONES[4].id === 'centro' ? 4 : 4);
    setCorriendo(true);
    if (modo === 'medico') setModo('paciente');
  }, [modo, setModo]);

  const detener = useCallback(() => {
    clearTimeout(timerRef.current);
    setCorriendo(false);
    setModo('medico');
  }, [setModo]);

  const togglePosicion = useCallback((posId) => {
    setRegistro(prev => ({ ...prev, [posId]: cicloEstado(prev[posId]) }));
  }, []);

  const guardar = useCallback(async () => {
    const datos = { registro, nistagmo, fecha: new Date().toISOString() };
    setResultadoTest('motilidad', datos);
    if (consultaActiva?.id) {
      await db.resultadosTests.add({
        consultaId: consultaActiva.id,
        tipoTest: 'motilidad',
        resultado: JSON.stringify(datos),
        fecha: new Date().toISOString(),
      });
    }
    setAlerta({ tipo: 'exito', mensaje: 'Motilidad guardada ✓', duracion: 2500 });
    setGuardado(true);
    setFase('guardado');
  }, [registro, nistagmo, consultaActiva, setResultadoTest, setAlerta]);

  const posObj = POSICIONES[posActual];

  // ---- VISTA PACIENTE ----
  const vistaPaciente = (
    <div className="relative w-full h-full bg-fondo-oscuro overflow-hidden">
      {/* Instrucción */}
      <div className="absolute top-12 left-0 right-0 text-center z-10">
        <p className="text-white text-xl font-extrabold drop-shadow-lg">
          ¡Seguí a Lumi con la mirada!
        </p>
      </div>

      {/* Lumi animado en la posición */}
      <AnimatePresence mode="wait">
        <motion.div
          key={posObj.id}
          className="absolute"
          style={{ left: `${posObj.x}%`, top: `${posObj.y}%`, transform: 'translate(-50%, -50%)' }}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.5, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
        >
          <Lumi estado="feliz" size={80} />
          {/* Estela de estrellitas */}
          <AnimatePresence>
            <Estrellas key={estrellasKey} x={0} y={0} />
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>

      {/* Indicador de posición para el médico (esquina) */}
      {corriendo && (
        <div className="absolute bottom-8 left-0 right-0 flex justify-center">
          <div className="bg-black/50 px-4 py-2 rounded-full">
            <span className="text-white/70 text-xs font-bold">{posObj.label}</span>
          </div>
        </div>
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
          className="w-10 h-10 rounded-full bg-borde flex items-center justify-center">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="#718096">
            <path d="M19 11H7.83l4.88-4.88c.39-.39.39-1.03 0-1.42-.39-.39-1.02-.39-1.41 0l-6.59 6.59c-.39.39-.39 1.02 0 1.41l6.59 6.59c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L7.83 13H19c.55 0 1-.45 1-1s-.45-1-1-1z"/>
          </svg>
        </motion.button>
        <div>
          <h1 className="text-xl font-extrabold text-texto">Motilidad Ocular</h1>
          <p className="text-xs text-texto-suave">Lumi en 9 posiciones ⭐</p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* CONFIGURACIÓN */}
        {fase === 'config' && (
          <motion.div key="config" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {/* Velocidad */}
            <div className="card">
              <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-2">Velocidad de Lumi</p>
              <div className="flex gap-2">
                {Object.keys(VELOCIDADES).map(v => (
                  <button key={v} onClick={() => setVelocidad(v)}
                    className={`flex-1 py-2 rounded-xl text-sm font-bold border capitalize transition-all ${velocidad === v ? 'bg-lumi text-texto border-lumi' : 'border-borde text-texto-suave'}`}>
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <BotonModoPaciente className="flex-1" />
              <motion.button whileTap={{ scale: 0.95 }}
                onClick={iniciar}
                className="btn-verde flex-1 text-sm flex items-center gap-2 justify-center">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="white"><path d="M8 5v14l11-7z"/></svg>
                Iniciar
              </motion.button>
            </div>

            <button onClick={() => setFase('test')}
              className="btn-ghost w-full text-sm">
              Registrar sin animación →
            </button>
          </motion.div>
        )}

        {/* TEST EN CURSO */}
        {fase !== 'config' && fase !== 'nistagmo' && fase !== 'guardado' && (
          <motion.div key="test" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {corriendo && (
              <div className="card bg-azul/10 border-azul/30 flex items-center justify-between">
                <div>
                  <p className="text-xs font-extrabold text-azul uppercase">En curso</p>
                  <p className="font-bold text-texto">{posObj.label}</p>
                </div>
                <button onClick={detener} className="btn-ghost text-sm px-4">Parar</button>
              </div>
            )}

            {!corriendo && (
              <div className="flex gap-3">
                <BotonModoPaciente className="flex-1" />
                <motion.button whileTap={{ scale: 0.95 }}
                  onClick={iniciar}
                  className="btn-verde flex-1 text-sm flex items-center gap-2 justify-center">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="white"><path d="M8 5v14l11-7z"/></svg>
                  Reanudar
                </motion.button>
              </div>
            )}

            {/* Grilla 3×3 para registrar */}
            <div className="card">
              <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-3">
                Tocá cada posición para registrar
              </p>
              <div className="grid grid-cols-3 gap-2">
                {POSICIONES.map(pos => {
                  const estado = registro[pos.id];
                  const info = ESTADO_MOTILIDAD[estado];
                  const esCentro = pos.id === 'centro';
                  return (
                    <motion.button key={pos.id}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => !esCentro && togglePosicion(pos.id)}
                      className={`p-2 rounded-xl text-center border-2 transition-all ${esCentro ? 'opacity-50 cursor-default' : ''}`}
                      style={{ borderColor: info.color, background: `${info.color}20` }}>
                      <p className="text-xs text-texto" style={{ fontSize: '0.6rem', lineHeight: 1.2 }}>
                        {pos.label}
                      </p>
                      <p className="text-xs font-extrabold mt-0.5" style={{ color: info.color, fontSize: '0.6rem' }}>
                        {esCentro ? '—' : info.label}
                      </p>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <button onClick={() => setFase('nistagmo')} className="btn-primary w-full text-sm">
              Siguiente: Nistagmo →
            </button>
          </motion.div>
        )}

        {/* NISTAGMO */}
        {fase === 'nistagmo' && (
          <motion.div key="nistagmo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <div className="card">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-bold text-texto">¿Nistagmo presente?</p>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setNistagmo(n => ({ ...n, presente: !n.presente }))}
                  className={`w-14 h-7 rounded-full transition-colors relative ${nistagmo.presente ? 'bg-azul' : 'bg-borde'}`}>
                  <motion.div
                    animate={{ x: nistagmo.presente ? 28 : 2 }}
                    className="absolute top-1 w-5 h-5 rounded-full bg-white shadow" />
                </motion.button>
              </div>
            </div>

            {nistagmo.presente && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="space-y-3">
                <div className="card">
                  <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-2">Dirección</p>
                  <div className="flex flex-wrap gap-2">
                    {['Horizontal', 'Vertical', 'Rotatorio', 'Mixto'].map(d => (
                      <button key={d} onClick={() => setNistagmo(n => ({ ...n, direccion: d }))}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${nistagmo.direccion === d ? 'bg-azul text-white border-azul' : 'border-borde text-texto-suave'}`}>
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="card">
                  <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-2">Frecuencia</p>
                  <div className="flex gap-2">
                    {['Lento', 'Medio', 'Rápido'].map(f => (
                      <button key={f} onClick={() => setNistagmo(n => ({ ...n, frecuencia: f }))}
                        className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-all ${nistagmo.frecuencia === f ? 'bg-azul text-white border-azul' : 'border-borde text-texto-suave'}`}>
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="card">
                  <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-2">Amplitud</p>
                  <div className="flex gap-2">
                    {['Fino', 'Medio', 'Grueso'].map(a => (
                      <button key={a} onClick={() => setNistagmo(n => ({ ...n, amplitud: a }))}
                        className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-all ${nistagmo.amplitud === a ? 'bg-azul text-white border-azul' : 'border-borde text-texto-suave'}`}>
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            <div className="flex gap-3">
              <button onClick={() => setFase('test')} className="btn-ghost flex-1 text-sm">← Volver</button>
              <button onClick={guardar} className="btn-verde flex-1 text-sm">Guardar</button>
            </div>
          </motion.div>
        )}

        {/* GUARDADO */}
        {fase === 'guardado' && (
          <motion.div key="guardado" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-4 py-8">
            <Lumi estado="celebrando" size={90} />
            <h2 className="text-2xl font-extrabold text-texto">¡Motilidad guardada!</h2>
            <div className="card w-full">
              <div className="grid grid-cols-3 gap-1">
                {POSICIONES.map(pos => {
                  const estado = registro[pos.id];
                  const info = ESTADO_MOTILIDAD[estado];
                  return (
                    <div key={pos.id} className="p-1.5 rounded text-center"
                      style={{ background: `${info.color}30` }}>
                      <p style={{ fontSize: '0.55rem', color: info.color, fontWeight: 'bold' }}>
                        {pos.id === 'centro' ? '—' : info.label}
                      </p>
                    </div>
                  );
                })}
              </div>
              {nistagmo.presente && (
                <p className="text-xs text-texto-suave mt-2 text-center">
                  Nistagmo: {[nistagmo.direccion, nistagmo.frecuencia, nistagmo.amplitud].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
            <div className="flex gap-3 w-full">
              <button onClick={() => { setRegistro(Object.fromEntries(POSICIONES.map(p => [p.id, 'normal']))); setNistagmo({ presente: false, direccion: '', frecuencia: '', amplitud: '' }); setGuardado(false); setFase('config'); }}
                className="btn-ghost flex-1">Repetir</button>
              <button onClick={() => navigate(-1)} className="btn-verde flex-1">Volver</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return <DualMode vistamedico={vistaMedico} vistaPaciente={vistaPaciente} />;
}
