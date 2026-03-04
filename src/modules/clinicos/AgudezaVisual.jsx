import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Beto from '../../components/characters/Beto';
import Lumi from '../../components/characters/Lumi';
import DualMode, { BotonModoPaciente } from '../../components/DualMode';
import useStore from '../../store/useStore';
import db from '../../db/database';

/**
 * AGUDEZA VISUAL PEDIÁTRICA
 * - Tipos: LEA Symbols | HOTV | E girada | Snellen
 * - Calibración por distancia (3m estándar pediátrico)
 * - DualMode: paciente ve optotipo + opciones de matching
 * - Médico registra correcto/incorrecto (5 por fila, ≥3 pasa)
 * - Registro por OD / OI / AO, con y sin corrección
 * - Conversión automática Snellen ↔ LogMAR ↔ Decimal
 * - Personaje: Búho Beto 🦉 ("perdió sus anteojos")
 */

// ─── Constantes ────────────────────────────────────────────────────────────

const TIPOS_TEST = [
  { id: 'LEA', nombre: 'LEA Symbols', edades: '2-5 años', descripcion: 'Formas: círculo, cuadrado, casa, manzana' },
  { id: 'HOTV', nombre: 'HOTV', edades: '3-5 años', descripcion: 'Letras H, O, T, V — señalar la igual' },
  { id: 'E', nombre: 'E Girada', edades: '4+ años', descripcion: 'Señalar dirección de la E' },
  { id: 'Snellen', nombre: 'Snellen', edades: '6+ años', descripcion: 'Letras del alfabeto — leer en voz alta' },
];

// Niveles de AV: Snellen, LogMAR, Decimal, tamaño de letra en px a 3m
// Cálculo: heightPx = (snellenDenominador/20) × (distanciaM × 1000 × 5arcmin_en_rad) / 0.2646mm
// 5' de arco en rad = 0.001454; at 3m: heightMm = 3000 × 0.001454 × (denom/20) ≈ 4.36 × (denom/20)
const computeSize = (denom, distM = 3) =>
  Math.round((denom / 20) * distM * 1000 * (5 / 60 * Math.PI / 180) / 0.2646);

const AV_LEVELS = [
  { snellen: '20/400', logmar: 1.3, decimal: 0.05, denom: 400 },
  { snellen: '20/200', logmar: 1.0, decimal: 0.1,  denom: 200 },
  { snellen: '20/100', logmar: 0.7, decimal: 0.2,  denom: 100 },
  { snellen: '20/80',  logmar: 0.6, decimal: 0.25, denom: 80  },
  { snellen: '20/63',  logmar: 0.5, decimal: 0.32, denom: 63  },
  { snellen: '20/50',  logmar: 0.4, decimal: 0.4,  denom: 50  },
  { snellen: '20/40',  logmar: 0.3, decimal: 0.5,  denom: 40  },
  { snellen: '20/32',  logmar: 0.2, decimal: 0.63, denom: 32  },
  { snellen: '20/25',  logmar: 0.1, decimal: 0.8,  denom: 25  },
  { snellen: '20/20',  logmar: 0.0, decimal: 1.0,  denom: 20  },
  { snellen: '20/16',  logmar: -0.1, decimal: 1.25, denom: 16 },
];

// Filas de Snellen estándar (subconjunto de letras CDHKNORSVZ)
const SNELLEN_ROWS = [
  ['C'],               // 20/400 — 1 letra grande
  ['D', 'H'],          // 20/200
  ['N', 'O', 'Z'],     // 20/100
  ['F', 'Z', 'C', 'D'],
  ['H', 'K', 'S', 'V', 'O'],
  ['D', 'R', 'C', 'Z', 'K'],
  ['O', 'H', 'S', 'N', 'V'],
  ['Z', 'D', 'K', 'N', 'C'],
  ['S', 'C', 'H', 'V', 'R'],
  ['N', 'V', 'Z', 'K', 'D'],
  ['R', 'K', 'Z', 'C', 'S'],
];

// HOTV: las 4 letras siempre iguales
const HOTV_OPTS = ['H', 'O', 'T', 'V'];

// E en 4 rotaciones
const E_DIRECTIONS = [
  { angle: 0,   label: '→ Derecha' },
  { angle: 180, label: '← Izquierda' },
  { angle: 90,  label: '↓ Abajo' },
  { angle: 270, label: '↑ Arriba' },
];

// LEA Symbols como SVG
function LeaShape({ tipo, size, color = 'currentColor' }) {
  const s = size;
  if (tipo === 'circulo') return (
    <svg width={s} height={s} viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="42" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"/>
    </svg>
  );
  if (tipo === 'cuadrado') return (
    <svg width={s} height={s} viewBox="0 0 100 100">
      <rect x="10" y="10" width="80" height="80" fill="none" stroke={color} strokeWidth="10" strokeLinejoin="round"/>
    </svg>
  );
  if (tipo === 'casa') return (
    <svg width={s} height={s} viewBox="0 0 100 100">
      <path d="M50 10 L90 50 L90 90 L10 90 L10 50 Z" fill="none" stroke={color} strokeWidth="10" strokeLinejoin="round"/>
    </svg>
  );
  if (tipo === 'manzana') return (
    <svg width={s} height={s} viewBox="0 0 100 100">
      <path d="M50 30 C28 25 8 42 12 65 C16 85 33 95 50 95 C67 95 84 85 88 65 C92 42 72 25 50 30 Z" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"/>
      <path d="M50 30 L57 10" stroke={color} strokeWidth="7" strokeLinecap="round"/>
    </svg>
  );
  return null;
}

const LEA_SHAPES = ['circulo', 'cuadrado', 'casa', 'manzana'];

function getLeaStimulus(levelIdx) {
  return LEA_SHAPES[levelIdx % LEA_SHAPES.length];
}
function getHOTVStimulus(levelIdx, respIdx) {
  return HOTV_OPTS[(levelIdx * 4 + respIdx) % 4];
}
function getEStimulus(levelIdx, respIdx) {
  return E_DIRECTIONS[(levelIdx * 4 + respIdx) % 4];
}
function getSnellenRow(levelIdx) {
  return SNELLEN_ROWS[Math.min(levelIdx, SNELLEN_ROWS.length - 1)];
}
function getSnellenStimulus(levelIdx, respIdx, rowLetters) {
  return rowLetters[respIdx % rowLetters.length];
}

// ─── Componente principal ──────────────────────────────────────────────────

export default function AgudezaVisual() {
  const navigate = useNavigate();
  const { modo, setModo, consultaActiva, setResultadoTest, setAlerta } = useStore();

  // Config
  const [tipoTest, setTipoTest] = useState('LEA');
  const [distancia, setDistancia] = useState(3); // metros
  const [ojo, setOjo] = useState('od');
  const [conCorreccion, setConCorreccion] = useState(false);

  // Test state
  const [fase, setFase] = useState('config'); // config | test | resultado
  const [levelIdx, setLevelIdx] = useState(0); // índice en AV_LEVELS (empezar grande)
  const [respuestas, setRespuestas] = useState([]); // true/false por estímulo en fila actual
  const [respIdx, setRespIdx] = useState(0); // estímulo actual dentro de la fila

  // Registro: { od: { cc: snellen, sc: snellen }, oi: {...}, ao: {...} }
  const [registro, setRegistro] = useState({ od: {}, oi: {}, ao: {} });
  const [guardado, setGuardado] = useState(false);

  const level = AV_LEVELS[levelIdx];
  const letraSize = useMemo(() => computeSize(level.denom, distancia), [level.denom, distancia]);
  const snellenRow = useMemo(() => getSnellenRow(levelIdx), [levelIdx]);

  // Estímulo actual
  const stimulusInfo = useMemo(() => {
    if (tipoTest === 'LEA') return { tipo: getLeaStimulus(levelIdx) };
    if (tipoTest === 'HOTV') return { letra: getHOTVStimulus(levelIdx, respIdx) };
    if (tipoTest === 'E') return getEStimulus(levelIdx, respIdx);
    return { letra: getSnellenStimulus(levelIdx, respIdx, snellenRow) };
  }, [tipoTest, levelIdx, respIdx, snellenRow]);

  const iniciar = useCallback(() => {
    setLevelIdx(0);
    setRespuestas([]);
    setRespIdx(0);
    setFase('test');
    if (modo === 'medico') setModo('paciente');
  }, [modo, setModo]);

  const registrarRespuesta = useCallback((correcto) => {
    const nuevasResp = [...respuestas, correcto];

    // Por tipo de test, determinar cuántos estímulos por fila
    const perRow = tipoTest === 'Snellen' ? snellenRow.length : tipoTest === 'E' ? 4 : tipoTest === 'HOTV' ? 4 : 4;
    const nextIdx = respIdx + 1;

    if (nextIdx < perRow) {
      // Más estímulos en esta fila
      setRespIdx(nextIdx);
      setRespuestas(nuevasResp);
    } else {
      // Fin de fila — evaluar
      const correctas = nuevasResp.filter(Boolean).length;
      setRespuestas([]);
      setRespIdx(0);

      if (correctas >= Math.ceil(perRow * 0.6)) {
        // Pasa → nivel siguiente (más pequeño)
        if (levelIdx < AV_LEVELS.length - 1) {
          setLevelIdx(l => l + 1);
        } else {
          // Ya llegó al más pequeño
          finalizarOjo(level.snellen);
        }
      } else {
        // No pasa → este es el resultado para el ojo
        const avAlcanzada = levelIdx > 0 ? AV_LEVELS[levelIdx - 1].snellen : AV_LEVELS[0].snellen;
        finalizarOjo(avAlcanzada);
      }
    }
  }, [respuestas, respIdx, tipoTest, snellenRow, levelIdx, level]);

  const finalizarOjo = useCallback((snellen) => {
    const key = conCorreccion ? 'cc' : 'sc';
    setRegistro(r => ({ ...r, [ojo]: { ...r[ojo], [key]: snellen } }));
    setFase('resultado');
    setModo('medico');
  }, [ojo, conCorreccion, setModo]);

  const continuarSiguienteOjo = useCallback(() => {
    const ojoSig = ojo === 'od' ? 'oi' : ojo === 'oi' ? 'ao' : null;
    if (ojoSig) {
      setOjo(ojoSig);
      setFase('config');
    } else {
      setFase('guardar');
    }
  }, [ojo]);

  const guardar = useCallback(async () => {
    const datos = { ...registro, tipoTest, distancia, fecha: new Date().toISOString() };
    setResultadoTest('agudezaVisual', datos);
    if (consultaActiva?.id) {
      await db.resultadosTests.add({
        consultaId: consultaActiva.id,
        tipoTest: 'agudeza-visual',
        resultado: JSON.stringify(datos),
        fecha: new Date().toISOString(),
      });
    }
    setAlerta({ tipo: 'exito', mensaje: 'Agudeza Visual guardada ✓', duracion: 2500 });
    setGuardado(true);
    setFase('guardado');
  }, [registro, tipoTest, distancia, consultaActiva, setResultadoTest, setAlerta]);

  // Interpretación del resultado de ojo
  const interpretarAV = useCallback((snellen) => {
    if (!snellen) return null;
    const level = AV_LEVELS.find(l => l.snellen === snellen);
    if (!level) return null;
    if (level.logmar <= 0.1) return { label: 'Normal', color: '#6BCB77' };
    if (level.logmar <= 0.5) return { label: 'Reducida — control', color: '#FFD93D' };
    return { label: 'Ambliopía / derivar', color: '#FF6B6B' };
  }, []);

  // ---- VISTA PACIENTE ────────────────────────────────────────────────────

  const vistaPaciente = useMemo(() => {
    if (fase !== 'test') {
      return (
        <div className="flex flex-col items-center justify-center w-full h-full gap-6 bg-white">
          <Beto size={100} animado />
          <p className="text-xl font-extrabold text-gray-500 text-center px-8">
            ¡Esperando al médico!
          </p>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-center w-full h-full gap-8 bg-white px-4">
        {/* Ojo evaluado */}
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${ojo === 'od' ? 'bg-azul' : 'bg-verde'}`} />
          <p className="text-base font-extrabold text-gray-500">
            {ojo === 'od' ? 'OJO DERECHO' : ojo === 'oi' ? 'OJO IZQUIERDO' : 'AMBOS OJOS'}
            {conCorreccion ? ' (con corrección)' : ' (sin corrección)'}
          </p>
        </div>

        {/* Estímulo principal */}
        <AnimatePresence mode="wait">
          <motion.div key={`${levelIdx}-${respIdx}`}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            className="flex items-center justify-center"
            style={{ minHeight: Math.max(letraSize, 60) + 20 }}>

            {tipoTest === 'LEA' && (
              <LeaShape tipo={stimulusInfo.tipo} size={Math.max(letraSize, 40)} color="#1A1A2E" />
            )}
            {tipoTest === 'HOTV' && (
              <span style={{ fontSize: Math.max(letraSize, 40), fontFamily: 'monospace', fontWeight: 'bold', color: '#1A1A2E', lineHeight: 1 }}>
                {stimulusInfo.letra}
              </span>
            )}
            {tipoTest === 'E' && (
              <motion.span
                style={{ fontSize: Math.max(letraSize, 40), fontFamily: 'monospace', fontWeight: 'bold', color: '#1A1A2E', display: 'inline-block', lineHeight: 1 }}
                animate={{ rotate: stimulusInfo.angle }}>
                E
              </motion.span>
            )}
            {tipoTest === 'Snellen' && (
              <span style={{ fontSize: Math.max(letraSize, 30), fontFamily: 'monospace', fontWeight: 'bold', color: '#1A1A2E', lineHeight: 1 }}>
                {stimulusInfo.letra}
              </span>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Opciones de matching para LEA/HOTV/E */}
        {(tipoTest === 'LEA' || tipoTest === 'HOTV' || tipoTest === 'E') && (
          <div className={`flex gap-3 ${tipoTest === 'E' ? 'grid grid-cols-2' : 'flex-wrap justify-center'}`}>
            {tipoTest === 'LEA' && LEA_SHAPES.map(shape => (
              <div key={shape} className="w-14 h-14 flex items-center justify-center border-2 border-gray-200 rounded-xl">
                <LeaShape tipo={shape} size={44} color="#718096" />
              </div>
            ))}
            {tipoTest === 'HOTV' && HOTV_OPTS.map(l => (
              <div key={l} className="w-14 h-14 flex items-center justify-center border-2 border-gray-200 rounded-xl">
                <span className="text-3xl font-extrabold text-gray-400">{l}</span>
              </div>
            ))}
            {tipoTest === 'E' && E_DIRECTIONS.map(d => (
              <div key={d.angle} className="w-16 h-12 flex items-center justify-center border-2 border-gray-200 rounded-xl">
                <span className="font-extrabold text-gray-400" style={{ transform: `rotate(${d.angle}deg)`, display: 'inline-block', fontSize: 24 }}>E</span>
              </div>
            ))}
          </div>
        )}

        {/* Progreso de respuestas en fila */}
        <div className="flex gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={`w-3 h-3 rounded-full ${i < respuestas.length ? (respuestas[i] ? 'bg-verde' : 'bg-coral') : i === respIdx ? 'bg-azul' : 'bg-gray-200'}`} />
          ))}
        </div>

        <Beto size={60} animado />
      </div>
    );
  }, [fase, tipoTest, stimulusInfo, letraSize, levelIdx, respIdx, respuestas, ojo, conCorreccion]);

  // ---- VISTA MÉDICO ──────────────────────────────────────────────────────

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
          <h1 className="text-xl font-extrabold text-texto">Agudeza Visual</h1>
          <p className="text-xs text-texto-suave">Búho Beto 🦉 "¡perdió sus anteojos!"</p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* CONFIGURACIÓN */}
        {fase === 'config' && (
          <motion.div key="config" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {/* Tipo de test */}
            <div className="card">
              <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-3">Tipo de optotipo</p>
              <div className="space-y-2">
                {TIPOS_TEST.map(t => (
                  <button key={t.id} onClick={() => setTipoTest(t.id)}
                    className={`w-full p-3 rounded-xl text-left border transition-all ${tipoTest === t.id ? 'bg-azul/10 border-azul' : 'border-borde'}`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-texto text-sm">{t.nombre}</p>
                        <p className="text-xs text-texto-suave">{t.descripcion}</p>
                      </div>
                      <span className="text-xs bg-lumi/20 text-texto rounded-full px-2 py-0.5">{t.edades}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Distancia */}
            <div className="card">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold text-texto-suave uppercase tracking-wide">Distancia de examen</p>
                <span className="text-sm font-extrabold text-azul">{distancia}m</span>
              </div>
              <div className="flex gap-2">
                {[3, 5, 6].map(d => (
                  <button key={d} onClick={() => setDistancia(d)}
                    className={`flex-1 py-2 rounded-xl text-sm font-bold border transition-all ${distancia === d ? 'bg-azul text-white border-azul' : 'border-borde text-texto-suave'}`}>
                    {d}m
                  </button>
                ))}
              </div>
              <p className="text-xs text-texto-suave mt-1">Tamaño 20/20: {computeSize(20, distancia)}px en pantalla</p>
            </div>

            {/* Ojo y corrección */}
            <div className="card">
              <div className="flex gap-2 mb-3">
                {['od', 'oi', 'ao'].map(o => (
                  <button key={o} onClick={() => setOjo(o)}
                    className={`flex-1 py-2 rounded-xl text-xs font-extrabold border uppercase transition-all ${ojo === o ? 'bg-azul text-white border-azul' : 'border-borde text-texto-suave'}`}>
                    {o}
                    {(registro[o].cc || registro[o].sc) && ' ✓'}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <p className="text-sm text-texto">Con corrección óptica</p>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setConCorreccion(c => !c)}
                  className={`w-14 h-7 rounded-full transition-colors relative ${conCorreccion ? 'bg-azul' : 'bg-borde'}`}>
                  <motion.div animate={{ x: conCorreccion ? 28 : 2 }} className="absolute top-1 w-5 h-5 rounded-full bg-white shadow" />
                </motion.button>
              </div>
            </div>

            <div className="flex gap-3">
              <BotonModoPaciente className="flex-1" />
              <motion.button whileTap={{ scale: 0.95 }} onClick={iniciar}
                className="btn-verde flex-1 text-sm flex items-center gap-2 justify-center">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="white"><path d="M8 5v14l11-7z"/></svg>
                Iniciar — {ojo.toUpperCase()}
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* TEST EN CURSO */}
        {fase === 'test' && (
          <motion.div key="test" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {/* Status */}
            <div className="card" style={{ borderLeft: `4px solid ${ojo === 'od' ? '#4D96FF' : ojo === 'oi' ? '#6BCB77' : '#FFD93D'}` }}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-extrabold uppercase text-texto-suave">
                    {ojo.toUpperCase()} {conCorreccion ? 'cc' : 'sc'} — {tipoTest}
                  </p>
                  <p className="font-extrabold text-texto">{level.snellen}</p>
                  <p className="text-xs text-texto-suave">LogMAR {level.logmar} · Decimal {level.decimal}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-texto-suave">Tamaño</p>
                  <p className="font-bold text-texto">{letraSize}px</p>
                </div>
              </div>
              {/* Progreso nivel */}
              <div className="flex gap-1 mt-2">
                {AV_LEVELS.map((_, i) => (
                  <div key={i} className={`h-1 flex-1 rounded-full ${i < levelIdx ? 'bg-verde' : i === levelIdx ? 'bg-azul' : 'bg-borde'}`} />
                ))}
              </div>
            </div>

            {/* Estímulo actual */}
            <div className="card text-center">
              <p className="text-xs text-texto-suave mb-2">Estímulo actual — {respIdx + 1}/4</p>
              <div className="flex items-center justify-center py-4 min-h-20">
                {tipoTest === 'LEA' && (
                  <LeaShape tipo={stimulusInfo.tipo} size={80} color="#1A1A2E" />
                )}
                {(tipoTest === 'HOTV' || tipoTest === 'Snellen') && (
                  <span className="text-6xl font-extrabold text-texto" style={{ fontFamily: 'monospace' }}>
                    {stimulusInfo.letra}
                  </span>
                )}
                {tipoTest === 'E' && (
                  <div className="text-center">
                    <span className="text-6xl font-extrabold text-texto"
                      style={{ fontFamily: 'monospace', display: 'inline-block', transform: `rotate(${stimulusInfo.angle}deg)` }}>
                      E
                    </span>
                    <p className="text-sm text-texto-suave mt-1">{stimulusInfo.label}</p>
                  </div>
                )}
              </div>
              {/* Progreso respuestas actuales */}
              <div className="flex gap-2 justify-center">
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className={`w-3 h-3 rounded-full ${i < respuestas.length ? (respuestas[i] ? 'bg-verde' : 'bg-coral') : i === respIdx ? 'bg-azul animate-pulse' : 'bg-borde'}`} />
                ))}
              </div>
            </div>

            {/* Botones de respuesta */}
            <div className="flex gap-3">
              <motion.button whileTap={{ scale: 0.95 }}
                onClick={() => registrarRespuesta(false)}
                className="flex-1 py-4 rounded-2xl bg-coral/10 border-2 border-coral text-coral font-extrabold">
                ✗ Incorrecto
              </motion.button>
              <motion.button whileTap={{ scale: 0.95 }}
                onClick={() => registrarRespuesta(true)}
                className="flex-1 py-4 rounded-2xl bg-verde/10 border-2 border-verde text-verde font-extrabold">
                ✓ Correcto
              </motion.button>
            </div>

            <button onClick={() => { setFase('resultado'); setModo('medico'); }}
              className="text-xs text-texto-suave underline w-full text-center">
              Interrumpir y registrar resultado
            </button>
          </motion.div>
        )}

        {/* RESULTADO PARCIAL */}
        {fase === 'resultado' && (
          <motion.div key="resultado" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {/* AV actual */}
            <div className="card">
              <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-2">
                Resultado {ojo.toUpperCase()} {conCorreccion ? '(cc)' : '(sc)'}
              </p>
              {registro[ojo][conCorreccion ? 'cc' : 'sc'] ? (
                <div>
                  <p className="text-3xl font-extrabold text-texto">
                    {registro[ojo][conCorreccion ? 'cc' : 'sc']}
                  </p>
                  {(() => {
                    const interp = interpretarAV(registro[ojo][conCorreccion ? 'cc' : 'sc']);
                    return interp && (
                      <p className="text-sm font-bold mt-1" style={{ color: interp.color }}>{interp.label}</p>
                    );
                  })()}
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-texto-suave">
                    {(() => {
                      const l = AV_LEVELS.find(lv => lv.snellen === registro[ojo][conCorreccion ? 'cc' : 'sc']);
                      return l ? (
                        <>
                          <span>LogMAR: {l.logmar}</span>
                          <span>Decimal: {l.decimal}</span>
                        </>
                      ) : null;
                    })()}
                  </div>
                </div>
              ) : (
                <p className="text-texto-suave">No registrado</p>
              )}
            </div>

            {/* Tabla resumen de todos los ojos */}
            <div className="card">
              <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-3">Resumen completo</p>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-texto-suave">
                    <th className="text-left pb-1">Ojo</th>
                    <th className="text-center pb-1">Sin correc.</th>
                    <th className="text-center pb-1">Con correc.</th>
                  </tr>
                </thead>
                <tbody>
                  {['od', 'oi', 'ao'].map(o => (
                    <tr key={o} className={o === ojo ? 'font-extrabold' : ''}>
                      <td className="py-1 uppercase text-texto">{o}</td>
                      <td className="text-center text-texto">{registro[o].sc || '—'}</td>
                      <td className="text-center text-texto">{registro[o].cc || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setFase('config')} className="btn-ghost flex-1 text-sm">
                {ojo === 'od' ? 'Continuar con OI →' : ojo === 'oi' ? 'Continuar con AO →' : 'Registrar otro'}
              </button>
              <button onClick={guardar} className="btn-verde flex-1 text-sm">
                Guardar todo
              </button>
            </div>
          </motion.div>
        )}

        {/* GUARDADO */}
        {fase === 'guardado' && (
          <motion.div key="guardado" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-4 py-8">
            <Lumi estado="celebrando" size={90} />
            <h2 className="text-2xl font-extrabold text-texto">¡AV guardada!</h2>
            <div className="card w-full">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-texto-suave">
                    <th className="text-left pb-2">Ojo</th>
                    <th className="text-center pb-2">sc</th>
                    <th className="text-center pb-2">cc</th>
                  </tr>
                </thead>
                <tbody>
                  {['od', 'oi', 'ao'].map(o => (
                    <tr key={o}>
                      <td className="py-1 font-extrabold text-texto uppercase">{o}</td>
                      <td className="text-center text-texto">{registro[o].sc || '—'}</td>
                      <td className="text-center text-texto">{registro[o].cc || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex gap-3 w-full">
              <button onClick={() => { setRegistro({ od: {}, oi: {}, ao: {} }); setOjo('od'); setFase('config'); setGuardado(false); }}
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
