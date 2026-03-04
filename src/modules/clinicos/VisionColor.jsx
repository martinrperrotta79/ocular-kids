import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useDragControls, Reorder } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Copi from '../../components/characters/Copi';
import Lumi from '../../components/characters/Lumi';
import DualMode, { BotonModoPaciente } from '../../components/DualMode';
import useStore from '../../store/useStore';
import db from '../../db/database';

/**
 * VISIÓN DEL COLOR — Screening Pediátrico
 * - Placas pseudoisocromáticas generadas programáticamente (no Ishihara original)
 * - Test D-15 simplificado: 8 chips de color, drag & drop con Framer Motion Reorder
 * - Personaje: Mariposa Copi 🦋
 * - Resultado: Normal / Deuteranopia / Protanopia / Tritanopia + severidad
 */

// ─── Generación de placas pseudoisocromáticas ──────────────────────────────

// Máscara 7×7 para dígitos simples
const DIGIT_MASKS = {
  '0': [[0,1,1,1,0],[1,0,0,0,1],[1,0,0,0,1],[1,0,0,0,1],[0,1,1,1,0]],
  '1': [[0,0,1,0,0],[0,1,1,0,0],[0,0,1,0,0],[0,0,1,0,0],[0,1,1,1,0]],
  '2': [[0,1,1,1,0],[1,0,0,0,1],[0,0,1,1,0],[0,1,0,0,0],[1,1,1,1,1]],
  '3': [[1,1,1,1,0],[0,0,0,0,1],[0,1,1,1,0],[0,0,0,0,1],[1,1,1,1,0]],
  '4': [[1,0,0,1,0],[1,0,0,1,0],[1,1,1,1,1],[0,0,0,1,0],[0,0,0,1,0]],
  '5': [[1,1,1,1,1],[1,0,0,0,0],[1,1,1,1,0],[0,0,0,0,1],[1,1,1,1,0]],
  '6': [[0,1,1,1,0],[1,0,0,0,0],[1,1,1,1,0],[1,0,0,0,1],[0,1,1,1,0]],
  '7': [[1,1,1,1,1],[0,0,0,1,0],[0,0,1,0,0],[0,1,0,0,0],[1,0,0,0,0]],
  '8': [[0,1,1,1,0],[1,0,0,0,1],[0,1,1,1,0],[1,0,0,0,1],[0,1,1,1,0]],
  '9': [[0,1,1,1,0],[1,0,0,0,1],[0,1,1,1,0],[0,0,0,0,1],[0,1,1,1,0]],
};

// Colores de figura vs fondo para cada tipo de placa
const PLATE_CONFIGS = [
  { num: '6',  figureHue: 120, bgHue: 40,  tipo: 'rojo-verde',  sat: 60 }, // normal ve 6
  { num: '8',  figureHue: 0,   bgHue: 90,  tipo: 'rojo-verde',  sat: 55 }, // normal ve 8
  { num: '3',  figureHue: 150, bgHue: 30,  tipo: 'rojo-verde',  sat: 65 }, // normal ve 3
  { num: '5',  figureHue: 90,  bgHue: 20,  tipo: 'rojo-verde',  sat: 50 }, // normal ve 5
  { num: '2',  figureHue: 200, bgHue: 50,  tipo: 'azul-amarillo', sat: 60 }, // tritanopia
  { num: '7',  figureHue: 260, bgHue: 80,  tipo: 'azul-amarillo', sat: 55 }, // tritanopia
];

function hsl(h, s, l) {
  return `hsl(${h}, ${s}%, ${l}%)`;
}

// Genera puntos para una placa pseudoisocromática
function generarPlaca(config, seed, size = 280) {
  const { figureHue, bgHue, sat } = config;
  const mask = DIGIT_MASKS[config.num];
  const ROWS = 5, COLS = 5;
  const cellW = size * 0.5 / COLS;
  const cellH = size * 0.5 / ROWS;
  const offsetX = size * 0.25;
  const offsetY = size * 0.25;

  // Pseudo-random
  let s = seed;
  const rng = () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };

  const dots = [];
  // Background dots
  for (let i = 0; i < 300; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 4 + rng() * 7;
    const l = 45 + rng() * 20;
    const h = bgHue + (rng() - 0.5) * 30;
    dots.push({ x, y, r, color: hsl(h, sat * 0.6, l), isFigure: false });
  }
  // Figure dots (from digit mask)
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (!mask[row]?.[col]) continue;
      const cx = offsetX + (col + 0.5) * cellW;
      const cy = offsetY + (row + 0.5) * cellH;
      for (let k = 0; k < 8; k++) {
        const jx = (rng() - 0.5) * cellW * 0.9;
        const jy = (rng() - 0.5) * cellH * 0.9;
        const r = 4 + rng() * 6;
        const l = 45 + rng() * 20;
        const h = figureHue + (rng() - 0.5) * 25;
        dots.push({ x: cx + jx, y: cy + jy, r, color: hsl(h, sat, l), isFigure: true });
      }
    }
  }
  return dots;
}

function PlacaPseudoisocromatica({ config, seed, size = 280, respuestaCorrecta }) {
  const dots = useMemo(() => generarPlaca(config, seed, size), [config, seed, size]);
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}
        style={{ background: '#d4c5a0', borderRadius: 16 }}>
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={d.color} />
        ))}
      </svg>
      {respuestaCorrecta && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="bg-black/50 rounded-xl px-4 py-2">
            <p className="text-white text-3xl font-extrabold">{config.num}</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── D-15 Simplificado ────────────────────────────────────────────────────

// 9 chips de color (1 referencia fija + 8 para ordenar)
const D15_CHIPS = [
  { id: '1', hue: 0,   label: 'Rojo' },      // Referencia
  { id: '2', hue: 20,  label: 'Rojo-naranja' },
  { id: '3', hue: 40,  label: 'Naranja' },
  { id: '4', hue: 70,  label: 'Amarillo' },
  { id: '5', hue: 110, label: 'Verde-amarillo' },
  { id: '6', hue: 145, label: 'Verde' },
  { id: '7', hue: 185, label: 'Cian' },
  { id: '8', hue: 220, label: 'Azul' },
  { id: '9', hue: 270, label: 'Violeta' },
];

function shuffleArray(arr, seed) {
  const a = [...arr];
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    const j = (s >>> 0) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Análisis del eje de confusión D-15
function analizarD15(orden) {
  const posCorrecta = D15_CHIPS.map(c => c.id);
  const idx = orden.map(id => D15_CHIPS.findIndex(c => c.id === id));
  const errores = idx.reduce((acc, pos, i) => {
    if (i > 0) acc += Math.abs(pos - idx[i-1]) > 1 ? 1 : 0;
    return acc;
  }, 0);

  if (errores === 0) return { diagnostico: 'Normal', severidad: '', color: '#6BCB77' };
  if (errores <= 2) return { diagnostico: 'Posible discromatopsia leve', severidad: 'Leve', color: '#FFD93D' };

  // Detectar eje de confusión por los saltos más grandes
  const saltos = idx.map((pos, i) => i > 0 ? { de: idx[i-1], a: pos, dist: Math.abs(pos - idx[i-1]) } : null).filter(Boolean);
  const mayorSalto = saltos.reduce((max, s) => s.dist > max.dist ? s : max, { dist: 0, de: 0, a: 0 });
  const protonAxis = mayorSalto.de < 5 && mayorSalto.a > 4;
  const tritanAxis = (mayorSalto.de < 4 && mayorSalto.a > 5) || (mayorSalto.de > 6 && mayorSalto.a < 3);

  if (tritanAxis) return { diagnostico: 'Tritanopia', severidad: errores > 3 ? 'Severa' : 'Moderada', color: '#4D96FF' };
  if (protonAxis) return { diagnostico: 'Protanopia', severidad: errores > 3 ? 'Severa' : 'Moderada', color: '#FF6B6B' };
  return { diagnostico: 'Deuteranopia', severidad: errores > 3 ? 'Severa' : 'Moderada', color: '#6BCB77' };
}

function D15Test({ onResultado }) {
  const [chips, setChips] = useState(() => shuffleArray(D15_CHIPS.slice(1), 999));
  const [listo, setListo] = useState(false);
  const referencia = D15_CHIPS[0];

  const resultado = useMemo(() => {
    if (!listo) return null;
    return analizarD15(['1', ...chips.map(c => c.id)]);
  }, [listo, chips]);

  return (
    <div className="space-y-4">
      {/* Chip de referencia fijo */}
      <div className="card">
        <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-2">Color de referencia (fijo)</p>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl shadow-md border-4 border-white"
            style={{ background: `hsl(${referencia.hue}, 70%, 50%)` }} />
          <p className="text-sm text-texto-suave">Punto de partida — ordenar los demás en continuidad</p>
        </div>
      </div>

      {/* Chips para ordenar */}
      <div className="card">
        <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-3">
          Arrastrá los colores para ordenarlos del más parecido al de referencia al más diferente
        </p>
        <Reorder.Group axis="x" values={chips} onReorder={setChips}
          className="flex flex-wrap gap-2 justify-center pb-2">
          {chips.map(chip => (
            <Reorder.Item key={chip.id} value={chip}
              className="cursor-grab active:cursor-grabbing touch-none">
              <motion.div
                whileDrag={{ scale: 1.15, zIndex: 50 }}
                className="w-12 h-12 rounded-xl shadow-md border-2 border-white"
                style={{ background: `hsl(${chip.hue}, 70%, 50%)` }}
              />
            </Reorder.Item>
          ))}
        </Reorder.Group>
      </div>

      {!listo ? (
        <button onClick={() => setListo(true)} className="btn-verde w-full">
          Confirmar orden →
        </button>
      ) : (
        resultado && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="space-y-3">
            <div className="card" style={{ borderLeft: `4px solid ${resultado.color}` }}>
              <p className="text-xs font-bold text-texto-suave uppercase">Resultado D-15</p>
              <p className="text-xl font-extrabold" style={{ color: resultado.color }}>{resultado.diagnostico}</p>
              {resultado.severidad && <p className="text-sm text-texto-suave">Severidad: {resultado.severidad}</p>}
            </div>
            <div className="flex gap-3">
              <button onClick={() => { setChips(shuffleArray(D15_CHIPS.slice(1), Date.now())); setListo(false); }}
                className="btn-ghost flex-1 text-sm">Repetir</button>
              <button onClick={() => onResultado(resultado)} className="btn-verde flex-1 text-sm">
                Guardar este resultado
              </button>
            </div>
          </motion.div>
        )
      )}
    </div>
  );
}

// ─── Componente principal ──────────────────────────────────────────────────

const TABS = [
  { id: 'placas', label: 'Placas', descripcion: 'Pseudoisocromáticas' },
  { id: 'd15', label: 'D-15', descripcion: 'Ordenamiento de colores' },
];

export default function VisionColor() {
  const navigate = useNavigate();
  const { consultaActiva, setResultadoTest, setAlerta } = useStore();

  const [tab, setTab] = useState('placas');
  const [placaActual, setPlacaActual] = useState(0);
  const [respuestas, setRespuestas] = useState([]); // true/false por placa
  const [mostrarNum, setMostrarNum] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [guardado, setGuardado] = useState(false);
  const [fase, setFase] = useState('test'); // test | guardado

  const placa = PLATE_CONFIGS[placaActual];
  const totalPlacas = PLATE_CONFIGS.length;

  const registrarRespuesta = useCallback((correcto) => {
    const nuevas = [...respuestas, correcto];
    setRespuestas(nuevas);
    if (placaActual < totalPlacas - 1) {
      setPlacaActual(p => p + 1);
      setMostrarNum(false);
    } else {
      // Analizar resultado
      const errores = nuevas.filter(r => !r).length;
      const rojoVerdeErrors = nuevas.slice(0, 4).filter(r => !r).length;
      const azulAmarilloErrors = nuevas.slice(4).filter(r => !r).length;
      let diag;
      if (errores === 0) diag = { diagnostico: 'Normal', color: '#6BCB77', severidad: '' };
      else if (azulAmarilloErrors >= 1) diag = { diagnostico: 'Tritanopia', color: '#4D96FF', severidad: azulAmarilloErrors === 2 ? 'Moderada' : 'Leve' };
      else if (rojoVerdeErrors >= 3) diag = { diagnostico: 'Posible Protanopia/Deuteranopia', color: '#FF6B6B', severidad: rojoVerdeErrors === 4 ? 'Severa' : 'Moderada' };
      else diag = { diagnostico: 'Posible discromatopsia leve', color: '#FFD93D', severidad: 'Leve' };
      setResultado(diag);
    }
  }, [respuestas, placaActual, totalPlacas]);

  const guardar = useCallback(async (res = resultado) => {
    const datos = { ...res, test: tab, fecha: new Date().toISOString() };
    setResultadoTest('visionColor', datos);
    if (consultaActiva?.id) {
      await db.resultadosTests.add({
        consultaId: consultaActiva.id,
        tipoTest: 'vision-color',
        resultado: JSON.stringify(datos),
        fecha: new Date().toISOString(),
      });
    }
    setAlerta({ tipo: 'exito', mensaje: 'Visión del color guardada ✓', duracion: 2500 });
    setGuardado(true);
    setFase('guardado');
  }, [resultado, tab, consultaActiva, setResultadoTest, setAlerta]);

  const reiniciar = useCallback(() => {
    setPlacaActual(0);
    setRespuestas([]);
    setResultado(null);
    setGuardado(false);
    setFase('test');
    setMostrarNum(false);
  }, []);

  // ---- VISTA PACIENTE ----
  const vistaPaciente = (
    <div className="flex flex-col items-center justify-center w-full h-full gap-6 bg-fondo">
      <p className="text-2xl font-extrabold text-texto text-center px-8">
        ¿Ves algún número acá?
      </p>
      {tab === 'placas' && !resultado && (
        <PlacaPseudoisocromatica
          config={PLATE_CONFIGS[placaActual]}
          seed={placaActual * 137 + 42}
          size={Math.min(300, window.innerWidth * 0.8)}
        />
      )}
      <motion.div
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}>
        <Copi size={80} animado />
      </motion.div>
      <p className="text-sm text-texto-suave text-center px-8">
        Copi perdió sus colores — ¡ayudala a encontrarlos!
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
          <h1 className="text-xl font-extrabold text-texto">Visión del Color</h1>
          <p className="text-xs text-texto-suave">Mariposa Copi 🦋</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        {TABS.map(t => (
          <button key={t.id}
            onClick={() => { setTab(t.id); reiniciar(); }}
            className={`flex-1 py-2 rounded-xl text-sm font-bold border transition-all ${tab === t.id ? 'bg-azul text-white border-azul' : 'border-borde text-texto-suave'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* PLACAS TEST */}
        {tab === 'placas' && fase === 'test' && !resultado && (
          <motion.div key="placas" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {/* Progreso */}
            <div className="flex gap-1">
              {PLATE_CONFIGS.map((_, i) => (
                <div key={i} className={`h-1.5 flex-1 rounded-full transition-all ${i < respuestas.length ? (respuestas[i] ? 'bg-verde' : 'bg-coral') : i === placaActual ? 'bg-azul' : 'bg-borde'}`} />
              ))}
            </div>

            <div className="card text-center">
              <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-1">
                Placa {placaActual + 1} de {totalPlacas}
              </p>
              {/* Placa */}
              <div className="flex justify-center my-3">
                <PlacaPseudoisocromatica
                  config={placa}
                  seed={placaActual * 137 + 42}
                  size={220}
                  respuestaCorrecta={mostrarNum}
                />
              </div>
              <button onClick={() => setMostrarNum(m => !m)}
                className="text-xs text-texto-suave underline">
                {mostrarNum ? 'Ocultar número' : 'Ver número correcto'}
              </button>
            </div>

            {/* Botones de respuesta */}
            <div className="flex gap-3">
              <BotonModoPaciente className="flex-1 text-sm" />
            </div>
            <div className="flex gap-3">
              <motion.button whileTap={{ scale: 0.95 }}
                onClick={() => registrarRespuesta(false)}
                className="flex-1 py-3 rounded-2xl bg-coral/10 border-2 border-coral text-coral font-extrabold">
                ✗ No ve número
              </motion.button>
              <motion.button whileTap={{ scale: 0.95 }}
                onClick={() => registrarRespuesta(true)}
                className="flex-1 py-3 rounded-2xl bg-verde/10 border-2 border-verde text-verde font-extrabold">
                ✓ Ve el {placa.num}
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* RESULTADO PLACAS */}
        {tab === 'placas' && resultado && fase === 'test' && (
          <motion.div key="resultado-placas" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="space-y-4">
            <div className="card" style={{ borderLeft: `4px solid ${resultado.color}` }}>
              <p className="text-xs font-bold text-texto-suave uppercase">Resultado de placas</p>
              <p className="text-2xl font-extrabold" style={{ color: resultado.color }}>{resultado.diagnostico}</p>
              {resultado.severidad && <p className="text-sm text-texto-suave">Severidad: {resultado.severidad}</p>}
              <p className="text-xs text-texto-suave mt-1">
                {respuestas.filter(Boolean).length}/{totalPlacas} placas correctas
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={reiniciar} className="btn-ghost flex-1 text-sm">Repetir</button>
              <button onClick={() => guardar(resultado)} className="btn-verde flex-1 text-sm">Guardar</button>
            </div>
          </motion.div>
        )}

        {/* D-15 TEST */}
        {tab === 'd15' && fase === 'test' && (
          <motion.div key="d15" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <D15Test onResultado={(res) => guardar(res)} />
          </motion.div>
        )}

        {/* GUARDADO */}
        {fase === 'guardado' && (
          <motion.div key="guardado" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-4 py-8">
            <Lumi estado="celebrando" size={90} />
            <h2 className="text-2xl font-extrabold text-texto">¡Guardado!</h2>
            {resultado && (
              <div className="card text-center w-full" style={{ borderLeft: `4px solid ${resultado.color}` }}>
                <p className="font-extrabold text-lg" style={{ color: resultado.color }}>{resultado.diagnostico}</p>
                {resultado.severidad && <p className="text-sm text-texto-suave">{resultado.severidad}</p>}
              </div>
            )}
            <div className="flex gap-3 w-full">
              <button onClick={reiniciar} className="btn-ghost flex-1">Repetir</button>
              <button onClick={() => navigate(-1)} className="btn-verde flex-1">Volver</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return <DualMode vistamedico={vistaMedico} vistaPaciente={vistaPaciente} />;
}
