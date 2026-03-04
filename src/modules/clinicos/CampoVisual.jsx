import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Zuri from '../../components/characters/Zuri';
import Lumi from '../../components/characters/Lumi';
import DualMode, { BotonModoPaciente } from '../../components/DualMode';
import useStore from '../../store/useStore';
import db from '../../db/database';

/**
 * CAMPO VISUAL POR CONFRONTACIÓN
 * - Abeja Zuri aparece en distintos cuadrantes de la pantalla
 * - Modo médico: 4-cuadrante map por ojo para registrar
 * - Modo paciente: Zuri aparece en posición aleatoria, el nene señala
 * - Registro: OD + OI, 4 cuadrantes cada uno = normal / alterado / no evaluado
 */

const CUADRANTES = [
  { id: 'sup-nasal', label: 'Superior Nasal', row: 0, col: 1, x: '70%', y: '20%' },
  { id: 'sup-temp', label: 'Superior Temporal', row: 0, col: 0, x: '30%', y: '20%' },
  { id: 'inf-nasal', label: 'Inferior Nasal', row: 1, col: 1, x: '70%', y: '75%' },
  { id: 'inf-temp', label: 'Inferior Temporal', row: 1, col: 0, x: '30%', y: '75%' },
];

// Posiciones de Zuri en pantalla paciente según cuadrante
const POSICIONES_PACIENTE = {
  'sup-nasal': { x: '65%', y: '15%' },
  'sup-temp': { x: '25%', y: '15%' },
  'inf-nasal': { x: '65%', y: '72%' },
  'inf-temp': { x: '25%', y: '72%' },
};

const ESTADO_COLORS = {
  normal: '#6BCB77',
  alterado: '#FF6B6B',
  'no evaluado': '#718096',
};

const ESTADO_LABELS = {
  normal: 'Normal ✓',
  alterado: 'Alterado ✗',
  'no evaluado': '—',
};

function cicloEstado(estado) {
  const ciclo = ['no evaluado', 'normal', 'alterado'];
  const idx = ciclo.indexOf(estado);
  return ciclo[(idx + 1) % ciclo.length];
}

const defaultCuadrantes = () =>
  Object.fromEntries(CUADRANTES.map(c => [c.id, 'no evaluado']));

export default function CampoVisual() {
  const navigate = useNavigate();
  const { modo, setModo, consultaActiva, setResultadoTest, setAlerta } = useStore();

  const [ojo, setOjo] = useState('od');
  const [registro, setRegistro] = useState({ od: defaultCuadrantes(), oi: defaultCuadrantes() });
  const [zuriPos, setZuriPos] = useState(null); // cuadrante id donde aparece Zuri
  const [visible, setVisible] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const timerRef = useRef(null);

  // Animación de Zuri en modo paciente
  useEffect(() => {
    if (modo !== 'paciente') {
      clearTimeout(timerRef.current);
      return;
    }
    const mostrar = () => {
      const idx = Math.floor(Math.random() * CUADRANTES.length);
      setZuriPos(CUADRANTES[idx].id);
      setVisible(true);
      timerRef.current = setTimeout(() => {
        setVisible(false);
        timerRef.current = setTimeout(mostrar, 1200);
      }, 2000);
    };
    timerRef.current = setTimeout(mostrar, 800);
    return () => clearTimeout(timerRef.current);
  }, [modo]);

  const toggleCuadrante = useCallback((cuadId) => {
    setRegistro(r => ({
      ...r,
      [ojo]: { ...r[ojo], [cuadId]: cicloEstado(r[ojo][cuadId]) },
    }));
  }, [ojo]);

  const guardar = useCallback(async () => {
    const datos = { ...registro, fecha: new Date().toISOString() };
    setResultadoTest('campoVisual', datos);
    if (consultaActiva?.id) {
      await db.resultadosTests.add({
        consultaId: consultaActiva.id,
        tipoTest: 'campo-visual',
        resultado: JSON.stringify(datos),
        fecha: new Date().toISOString(),
      });
    }
    setAlerta({ tipo: 'exito', mensaje: 'Campo Visual guardado ✓', duracion: 2500 });
    setGuardado(true);
  }, [registro, consultaActiva, setResultadoTest, setAlerta]);

  // ---- VISTA PACIENTE ----
  const vistaPaciente = (
    <div className="relative w-full h-full bg-fondo flex items-center justify-center">
      {/* Cruz de fijación central */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-8 h-8 relative">
          <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-texto-suave -translate-y-1/2" />
          <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-texto-suave -translate-x-1/2" />
          <div className="absolute top-1/2 left-1/2 w-2 h-2 bg-azul rounded-full -translate-x-1/2 -translate-y-1/2" />
        </div>
      </div>

      {/* Instrucción */}
      <div className="absolute top-8 left-0 right-0 text-center">
        <p className="text-base font-bold text-texto-suave">¡Mirá el punto azul del centro!</p>
        <p className="text-sm text-texto-suave/60">¿Ves a Zuri la abeja?</p>
      </div>

      {/* Zuri que aparece */}
      <AnimatePresence>
        {visible && zuriPos && (
          <motion.div
            key={zuriPos}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            className="absolute"
            style={{ left: POSICIONES_PACIENTE[zuriPos].x, top: POSICIONES_PACIENTE[zuriPos].y, transform: 'translate(-50%, -50%)' }}
          >
            <Zuri size={60} animado />
          </motion.div>
        )}
      </AnimatePresence>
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
          <h1 className="text-xl font-extrabold text-texto">Campo Visual</h1>
          <p className="text-xs text-texto-suave">Confrontación con Zuri 🐝</p>
        </div>
      </div>

      {!guardado && (
        <>
          {/* Selector de ojo */}
          <div className="flex gap-2 mb-4">
            {['od', 'oi'].map(o => (
              <button key={o} onClick={() => setOjo(o)}
                className={`flex-1 py-2 rounded-xl text-sm font-extrabold border transition-all ${ojo === o ? 'bg-azul text-white border-azul' : 'border-borde text-texto-suave'}`}>
                {o === 'od' ? 'OD' : 'OI'}
                {Object.values(registro[o]).some(v => v !== 'no evaluado') && (
                  <span className="ml-1 text-xs">✓</span>
                )}
              </button>
            ))}
          </div>

          {/* Control paciente */}
          <div className="flex gap-3 mb-5">
            <BotonModoPaciente className="flex-1" />
          </div>

          {/* Instrucción médico */}
          <div className="card mb-4 bg-azul/10 border-azul/20">
            <p className="text-xs text-azul font-bold">
              Cubrir el ojo {ojo === 'od' ? 'izquierdo' : 'derecho'}. El paciente fija al frente.
              Activar modo paciente para que Zuri aparezca en distintos cuadrantes.
              Tocá cada cuadrante para registrar el resultado.
            </p>
          </div>

          {/* Mapa de 4 cuadrantes */}
          <div className="card mb-4">
            <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-3">
              {ojo === 'od' ? 'Ojo Derecho' : 'Ojo Izquierdo'} — Tocá para cambiar estado
            </p>
            <div className="grid grid-cols-2 gap-2">
              {CUADRANTES.map(c => {
                const estado = registro[ojo][c.id];
                return (
                  <motion.button key={c.id}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => toggleCuadrante(c.id)}
                    className="p-3 rounded-xl border-2 text-left transition-all"
                    style={{ borderColor: ESTADO_COLORS[estado], background: `${ESTADO_COLORS[estado]}15` }}>
                    <p className="text-xs font-bold text-texto">{c.label}</p>
                    <p className="text-xs mt-0.5 font-extrabold" style={{ color: ESTADO_COLORS[estado] }}>
                      {ESTADO_LABELS[estado]}
                    </p>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Mapa visual OD + OI juntos */}
          <div className="card mb-5">
            <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-3">Resumen binocular</p>
            <div className="flex gap-4 justify-center">
              {['od', 'oi'].map(o => (
                <div key={o} className="flex-1">
                  <p className="text-xs font-bold text-center mb-2 text-texto-suave">{o.toUpperCase()}</p>
                  <div className="grid grid-cols-2 gap-1">
                    {CUADRANTES.map(c => (
                      <div key={c.id}
                        className="h-8 rounded text-center flex items-center justify-center text-xs font-bold"
                        style={{ background: ESTADO_COLORS[registro[o][c.id]] + '40', color: ESTADO_COLORS[registro[o][c.id]] }}>
                        {registro[o][c.id] === 'normal' ? '✓' : registro[o][c.id] === 'alterado' ? '✗' : '—'}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button onClick={guardar} className="btn-verde w-full"
            style={{ marginBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
            Guardar resultado
          </button>
        </>
      )}

      {guardado && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-4 py-8">
          <Lumi estado="celebrando" size={90} />
          <h2 className="text-2xl font-extrabold text-texto">¡Campo Visual guardado!</h2>
          <div className="flex gap-3 w-full">
            <button onClick={() => { setRegistro({ od: defaultCuadrantes(), oi: defaultCuadrantes() }); setGuardado(false); }}
              className="btn-ghost flex-1">Repetir</button>
            <button onClick={() => navigate(-1)} className="btn-verde flex-1">Volver</button>
          </div>
        </motion.div>
      )}
    </div>
  );

  return <DualMode vistamedico={vistaMedico} vistaPaciente={vistaPaciente} />;
}
