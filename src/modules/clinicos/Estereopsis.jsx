import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Remi from '../../components/characters/Remi';
import Lumi from '../../components/characters/Lumi';
import DualMode, { BotonModoPaciente } from '../../components/DualMode';
import useStore from '../../store/useStore';
import db from '../../db/database';

/**
 * TEST DE ESTEREOPSIS
 * - Test tipo Lang: figuras ocultas en patrones de puntos
 * - Registro: presente / ausente / valor en segundos de arco
 * - Personaje: Rana Remi "¡estoy saltando en 3D!"
 * - DualMode: paciente ve a Remi + estímulo; médico registra
 */

const VALORES_ARC = [
  { label: '< 40"', segundos: 40, descripcion: 'Excelente' },
  { label: '40"', segundos: 40, descripcion: 'Normal' },
  { label: '60"', segundos: 60, descripcion: 'Normal' },
  { label: '100"', segundos: 100, descripcion: 'Leve reducción' },
  { label: '200"', segundos: 200, descripcion: 'Reducción moderada' },
  { label: '400"', segundos: 400, descripcion: 'Reducción severa' },
  { label: '> 400"', segundos: 800, descripcion: 'Muy reducida o ausente' },
];

const TESTS = [
  { id: 'lang', nombre: 'Test tipo Lang', descripcion: 'El paciente señala si ve la figura oculta' },
  { id: 'tno', nombre: 'TNO simplificado', descripcion: 'Figuras en patrón de puntos aleatorios' },
  { id: 'titmus', nombre: 'Titmus simplificado', descripcion: 'Círculos en disparidad graduada' },
];

// Patrón de puntos aleatorio que representa una figura "3D" (estrella/círculo)
function PuntosBinoculares({ size = 280, figura = 'estrella', seed = 42 }) {
  const pts = useMemo(() => {
    // Pseudo-random points
    const arr = [];
    let s = seed;
    const rng = () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
    for (let i = 0; i < 400; i++) {
      arr.push({ x: rng() * 100, y: rng() * 100, r: 0.8 + rng() * 1.2 });
    }
    return arr;
  }, [seed]);

  // Figura oculta en el centro (posiciones relativas 30-70%)
  const figuraPoints = useMemo(() => {
    if (figura === 'estrella') {
      const sp = [];
      for (let a = 0; a < 360; a += 15) {
        const r = a % 60 === 0 ? 18 : 10;
        const rad = a * Math.PI / 180;
        sp.push({ x: 50 + r * Math.cos(rad), y: 50 + r * Math.sin(rad), r: 1.5 });
      }
      return sp;
    }
    if (figura === 'circulo') {
      return Array.from({ length: 30 }, (_, i) => {
        const a = (i / 30) * 2 * Math.PI;
        return { x: 50 + 15 * Math.cos(a), y: 50 + 15 * Math.sin(a), r: 1.5 };
      });
    }
    return [];
  }, [figura]);

  return (
    <svg width={size} height={size} viewBox="0 0 100 100"
      style={{ borderRadius: 8, background: '#1a1a1a' }}>
      {/* Background dots */}
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={p.r} fill="#666" />
      ))}
      {/* Figure dots (slightly different shade — represents binocular disparity) */}
      {figuraPoints.map((p, i) => (
        <circle key={`f${i}`} cx={p.x} cy={p.y} r={p.r} fill="#AAA" />
      ))}
    </svg>
  );
}

export default function Estereopsis() {
  const navigate = useNavigate();
  const { consultaActiva, setResultadoTest, setAlerta } = useStore();

  const [testActual, setTestActual] = useState('lang');
  const [figura, setFigura] = useState('estrella');
  const [remisaltando, setRemiSaltando] = useState(false);
  const [registro, setRegistro] = useState({
    resultado: '', // 'presente' | 'ausente'
    valor: '',     // segundos de arco
    test: '',
  });
  const [guardado, setGuardado] = useState(false);
  const [fase, setFase] = useState('config'); // config | test | guardado

  const handleRemi = useCallback(() => {
    setRemiSaltando(true);
    setTimeout(() => setRemiSaltando(false), 800);
  }, []);

  const guardar = useCallback(async () => {
    const datos = {
      ...registro,
      test: testActual,
      fecha: new Date().toISOString(),
    };
    setResultadoTest('estereopsis', datos);
    if (consultaActiva?.id) {
      await db.resultadosTests.add({
        consultaId: consultaActiva.id,
        tipoTest: 'estereopsis',
        resultado: JSON.stringify(datos),
        fecha: new Date().toISOString(),
      });
    }
    setAlerta({ tipo: 'exito', mensaje: 'Estereopsis guardada ✓', duracion: 2500 });
    setGuardado(true);
    setFase('guardado');
  }, [registro, testActual, consultaActiva, setResultadoTest, setAlerta]);

  // Interpretación clínica
  const interpretacion = useMemo(() => {
    if (registro.resultado === 'ausente') return { label: 'Ausente', color: '#FF6B6B', badge: 'patologico' };
    if (!registro.valor) return null;
    const seg = VALORES_ARC.find(v => v.label === registro.valor);
    if (!seg) return null;
    if (seg.segundos <= 60) return { label: 'Normal', color: '#6BCB77', badge: 'normal' };
    if (seg.segundos <= 200) return { label: 'Levemente reducida', color: '#FFD93D', badge: 'sospechoso' };
    return { label: 'Severamente reducida', color: '#FF6B6B', badge: 'patologico' };
  }, [registro]);

  // ---- VISTA PACIENTE ----
  const vistaPaciente = (
    <div className="flex flex-col items-center justify-center w-full h-full gap-6 bg-fondo-oscuro">
      <p className="text-xl font-extrabold text-white text-center px-8">
        ¿Ves algo escondido acá?
      </p>
      <PuntosBinoculares size={Math.min(320, window.innerWidth * 0.85)} figura={figura} />
      <motion.div
        animate={{ y: [0, -20, 0] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        onClick={handleRemi}
      >
        <Remi size={80} saltando={remisaltando} animado />
      </motion.div>
      <p className="text-sm text-white/60 text-center px-8">
        Remi está saltando en 3D — ¿vos también ves en 3D?
      </p>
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
          <h1 className="text-xl font-extrabold text-texto">Estereopsis</h1>
          <p className="text-xs text-texto-suave">Rana Remi en 3D 🐸</p>
        </div>
      </div>

      {fase === 'config' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          {/* Selector de test */}
          <div className="card">
            <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-3">Tipo de test</p>
            <div className="space-y-2">
              {TESTS.map(t => (
                <button key={t.id}
                  onClick={() => setTestActual(t.id)}
                  className={`w-full p-3 rounded-xl text-left border transition-all ${testActual === t.id ? 'bg-azul/10 border-azul' : 'border-borde'}`}>
                  <p className="font-bold text-texto text-sm">{t.nombre}</p>
                  <p className="text-xs text-texto-suave">{t.descripcion}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Figura */}
          <div className="card">
            <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-3">Figura oculta</p>
            <div className="flex gap-2">
              {['estrella', 'circulo'].map(f => (
                <button key={f}
                  onClick={() => setFigura(f)}
                  className={`flex-1 py-2 rounded-xl text-sm font-bold border transition-all ${figura === f ? 'bg-azul text-white border-azul' : 'border-borde text-texto-suave'}`}>
                  {f === 'estrella' ? '⭐ Estrella' : '⭕ Círculo'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <BotonModoPaciente className="flex-1" />
            <motion.button whileTap={{ scale: 0.95 }}
              onClick={() => setFase('test')}
              className="btn-verde flex-1 text-sm">
              Registrar resultado →
            </motion.button>
          </div>
        </motion.div>
      )}

      {fase === 'test' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          {/* Resultado general */}
          <div className="card">
            <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-3">¿Percibió la figura 3D?</p>
            <div className="flex gap-3">
              {['presente', 'ausente'].map(r => (
                <button key={r}
                  onClick={() => setRegistro(prev => ({ ...prev, resultado: r }))}
                  className={`flex-1 py-3 rounded-xl font-extrabold border text-sm transition-all ${registro.resultado === r
                    ? r === 'presente' ? 'bg-verde text-white border-verde' : 'bg-coral text-white border-coral'
                    : 'border-borde text-texto-suave'
                  }`}>
                  {r === 'presente' ? '✓ Presente' : '✗ Ausente'}
                </button>
              ))}
            </div>
          </div>

          {registro.resultado === 'presente' && (
            <div className="card">
              <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-3">
                Agudeza estereoscópica (segundos de arco)
              </p>
              <div className="flex flex-wrap gap-2">
                {VALORES_ARC.map(v => (
                  <button key={v.label}
                    onClick={() => setRegistro(prev => ({ ...prev, valor: v.label }))}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${registro.valor === v.label
                      ? 'bg-azul text-white border-azul' : 'border-borde text-texto-suave'
                    }`}>
                    {v.label}
                    <span className="ml-1 opacity-60">{v.descripcion}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {interpretacion && (
            <div className="card" style={{ borderLeft: `4px solid ${interpretacion.color}` }}>
              <p className="text-xs font-bold text-texto-suave uppercase">Interpretación</p>
              <p className="font-extrabold text-lg" style={{ color: interpretacion.color }}>
                {interpretacion.label}
              </p>
            </div>
          )}

          <div className="flex gap-3">
            <button onClick={() => setFase('config')} className="btn-ghost flex-1 text-sm">← Volver</button>
            <button onClick={guardar}
              disabled={!registro.resultado}
              className="btn-verde flex-1 text-sm disabled:opacity-40">
              Guardar
            </button>
          </div>
        </motion.div>
      )}

      {fase === 'guardado' && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-4 py-8">
          <Lumi estado="celebrando" size={90} />
          <h2 className="text-2xl font-extrabold text-texto">¡Guardado!</h2>
          <div className="card text-center w-full">
            <p className="font-extrabold text-texto capitalize">{registro.resultado}</p>
            {registro.valor && <p className="text-sm text-texto-suave">{registro.valor}</p>}
            {interpretacion && (
              <span className={`badge badge-${interpretacion.badge} mt-1`}>{interpretacion.label}</span>
            )}
          </div>
          <div className="flex gap-3 w-full">
            <button onClick={() => { setRegistro({ resultado: '', valor: '', test: '' }); setGuardado(false); setFase('config'); }}
              className="btn-ghost flex-1">Repetir</button>
            <button onClick={() => navigate(-1)} className="btn-verde flex-1">Volver</button>
          </div>
        </motion.div>
      )}
    </div>
  );

  return <DualMode vistamedico={vistaMedico} vistaPaciente={vistaPaciente} />;
}
