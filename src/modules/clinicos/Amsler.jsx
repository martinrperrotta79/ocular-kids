import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Lumi from '../../components/characters/Lumi';
import useStore from '../../store/useStore';
import db from '../../db/database';

/**
 * TEST DE AMSLER
 * - Grilla SVG 20×20, fondo negro, punto de fijación amarillo
 * - Touch drawing para marcar zonas de distorsión o escotoma
 * - Captura SVG como resultado
 * - Para mayores de 7 años
 * - Registro por OD y OI
 */

const GRID_SIZE = 300; // px — cuadrado
const GRID_LINES = 20;
const CELL_SIZE = GRID_SIZE / GRID_LINES;
const CENTER = GRID_SIZE / 2;

function generateGridLines() {
  const lines = [];
  for (let i = 0; i <= GRID_LINES; i++) {
    const pos = i * CELL_SIZE;
    lines.push(
      <line key={`h${i}`} x1={0} y1={pos} x2={GRID_SIZE} y2={pos} stroke="#333" strokeWidth="0.5" />,
      <line key={`v${i}`} x1={pos} y1={0} x2={pos} y2={GRID_SIZE} stroke="#333" strokeWidth="0.5" />
    );
  }
  return lines;
}

function pathFromPoints(pts) {
  if (pts.length < 2) return '';
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
}

export default function Amsler() {
  const navigate = useNavigate();
  const { consultaActiva, setResultadoTest, setAlerta } = useStore();

  const [ojo, setOjo] = useState('od');
  const [fase, setFase] = useState('instrucciones'); // instrucciones | test | guardado
  const [paths, setPaths] = useState({ od: [], oi: [] }); // array of point-arrays
  const [currentPath, setCurrentPath] = useState(null);
  const [guardado, setGuardado] = useState(false);
  const svgRef = useRef(null);
  const drawingRef = useRef(false);

  const getRelativeCoords = useCallback((e) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const touch = e.touches ? e.touches[0] : e;
    return {
      x: ((touch.clientX - rect.left) / rect.width) * GRID_SIZE,
      y: ((touch.clientY - rect.top) / rect.height) * GRID_SIZE,
    };
  }, []);

  const startDraw = useCallback((e) => {
    e.preventDefault();
    drawingRef.current = true;
    const pt = getRelativeCoords(e);
    if (pt) setCurrentPath([pt]);
  }, [getRelativeCoords]);

  const continueDraw = useCallback((e) => {
    e.preventDefault();
    if (!drawingRef.current) return;
    const pt = getRelativeCoords(e);
    if (pt) setCurrentPath(prev => prev ? [...prev, pt] : [pt]);
  }, [getRelativeCoords]);

  const endDraw = useCallback(() => {
    drawingRef.current = false;
    if (currentPath && currentPath.length > 1) {
      setPaths(prev => ({
        ...prev,
        [ojo]: [...prev[ojo], currentPath],
      }));
    }
    setCurrentPath(null);
  }, [currentPath, ojo]);

  const deshacer = useCallback(() => {
    setPaths(prev => ({
      ...prev,
      [ojo]: prev[ojo].slice(0, -1),
    }));
  }, [ojo]);

  const limpiar = useCallback(() => {
    setPaths(prev => ({ ...prev, [ojo]: [] }));
  }, [ojo]);

  const getSvgData = useCallback((eyePaths) => {
    const allPaths = eyePaths.map(pts => pathFromPoints(pts)).join('\n');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${GRID_SIZE}" height="${GRID_SIZE}" style="background:#000">
      ${Array.from({ length: GRID_LINES + 1 }, (_, i) => `<line x1="0" y1="${i * CELL_SIZE}" x2="${GRID_SIZE}" y2="${i * CELL_SIZE}" stroke="#333" stroke-width="0.5"/><line x1="${i * CELL_SIZE}" y1="0" x2="${i * CELL_SIZE}" y2="${GRID_SIZE}" stroke="#333" stroke-width="0.5"/>`).join('')}
      <circle cx="${CENTER}" cy="${CENTER}" r="6" fill="#FFD93D"/>
      ${eyePaths.map(pts => `<path d="${pathFromPoints(pts)}" stroke="#FF6B6B" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}
    </svg>`;
  }, []);

  const guardar = useCallback(async () => {
    const datos = {
      od: { paths: paths.od, svgData: getSvgData(paths.od) },
      oi: { paths: paths.oi, svgData: getSvgData(paths.oi) },
      fecha: new Date().toISOString(),
    };
    setResultadoTest('amsler', datos);
    if (consultaActiva?.id) {
      await db.resultadosTests.add({
        consultaId: consultaActiva.id,
        tipoTest: 'amsler',
        resultado: JSON.stringify({ od: datos.od.paths.length > 0, oi: datos.oi.paths.length > 0 }),
        fecha: new Date().toISOString(),
      });
    }
    setAlerta({ tipo: 'exito', mensaje: 'Amsler guardado ✓', duracion: 2500 });
    setGuardado(true);
    setFase('guardado');
  }, [paths, getSvgData, consultaActiva, setResultadoTest, setAlerta]);

  const ojosCompletos = paths.od !== undefined && paths.oi !== undefined;

  return (
    <div className="min-h-dvh flex flex-col bg-fondo-oscuro text-white select-none"
      style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>

      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-safe py-4"
        style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))' }}>
        <motion.button whileTap={{ scale: 0.9 }}
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="white">
            <path d="M19 11H7.83l4.88-4.88c.39-.39.39-1.03 0-1.42-.39-.39-1.02-.39-1.41 0l-6.59 6.59c-.39.39-.39 1.02 0 1.41l6.59 6.59c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L7.83 13H19c.55 0 1-.45 1-1s-.45-1-1-1z"/>
          </svg>
        </motion.button>
        <div>
          <h1 className="text-xl font-extrabold">Test de Amsler</h1>
          <p className="text-xs text-white/60">Para mayores de 7 años</p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* INSTRUCCIONES */}
        {fase === 'instrucciones' && (
          <motion.div key="instrucciones"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex-1 flex flex-col items-center justify-center px-6 gap-6">
            <Lumi estado="pensando" size={80} />
            <div className="text-center space-y-3">
              <h2 className="text-2xl font-extrabold">¿Cómo funciona?</h2>
              <div className="space-y-2 text-sm text-white/80">
                <p>📋 Cubrir el ojo que <strong>no</strong> se evalúa</p>
                <p>👁️ Mirar al punto amarillo central sin mover la vista</p>
                <p>✋ Marcar con el dedo las zonas donde las líneas se ven distorsionadas o faltan</p>
                <p>🔄 Repetir con el otro ojo</p>
              </div>
            </div>
            <button onClick={() => setFase('test')} className="btn-verde w-full max-w-xs">
              Comenzar test
            </button>
          </motion.div>
        )}

        {/* TEST */}
        {fase === 'test' && (
          <motion.div key="test"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col items-center gap-4 px-4">

            {/* Selector de ojo */}
            <div className="flex gap-2 w-full max-w-sm">
              {['od', 'oi'].map(o => (
                <button key={o}
                  onClick={() => setOjo(o)}
                  className={`flex-1 py-2 rounded-xl text-sm font-extrabold border transition-all ${ojo === o ? 'bg-azul border-azul text-white' : 'border-white/20 text-white/60'}`}>
                  {o === 'od' ? 'OJO DERECHO' : 'OJO IZQUIERDO'}
                  {paths[o].length > 0 && <span className="ml-1">✓</span>}
                </button>
              ))}
            </div>

            {/* Instrucción rápida */}
            <p className="text-xs text-white/60 text-center">
              Marcá con el dedo las zonas de distorsión o escotoma
            </p>

            {/* Grilla Amsler */}
            <div className="flex items-center justify-center w-full">
              <svg
                ref={svgRef}
                width={GRID_SIZE}
                height={GRID_SIZE}
                viewBox={`0 0 ${GRID_SIZE} ${GRID_SIZE}`}
                style={{ background: '#000', touchAction: 'none', maxWidth: '90vw', maxHeight: '55vw', borderRadius: 8 }}
                onTouchStart={startDraw}
                onTouchMove={continueDraw}
                onTouchEnd={endDraw}
                onMouseDown={startDraw}
                onMouseMove={continueDraw}
                onMouseUp={endDraw}
              >
                {generateGridLines()}
                {/* Centro amarillo */}
                <circle cx={CENTER} cy={CENTER} r={6} fill="#FFD93D" />
                {/* Paths guardados */}
                {paths[ojo].map((pts, i) => (
                  <path key={i}
                    d={pathFromPoints(pts)}
                    stroke="#FF6B6B"
                    strokeWidth="3"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
                {/* Path en curso */}
                {currentPath && currentPath.length > 1 && (
                  <path
                    d={pathFromPoints(currentPath)}
                    stroke="#FF6B6B"
                    strokeWidth="3"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.7}
                  />
                )}
              </svg>
            </div>

            {/* Controles de dibujo */}
            <div className="flex gap-3 w-full max-w-sm">
              <button onClick={deshacer}
                disabled={paths[ojo].length === 0}
                className="flex-1 py-2 rounded-xl text-xs font-bold border border-white/20 text-white/70 disabled:opacity-30">
                ↩ Deshacer
              </button>
              <button onClick={limpiar}
                disabled={paths[ojo].length === 0}
                className="flex-1 py-2 rounded-xl text-xs font-bold border border-white/20 text-white/70 disabled:opacity-30">
                🗑 Limpiar
              </button>
              <button
                onClick={() => setOjo(o => o === 'od' ? 'oi' : 'od')}
                className="flex-1 py-2 rounded-xl text-xs font-bold bg-azul text-white">
                Cambiar ojo
              </button>
            </div>

            {/* Guardar */}
            <button onClick={guardar} className="btn-verde w-full max-w-sm">
              Guardar ambos ojos
            </button>
          </motion.div>
        )}

        {/* GUARDADO */}
        {fase === 'guardado' && (
          <motion.div key="guardado"
            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
            className="flex-1 flex flex-col items-center justify-center gap-6 px-6">
            <Lumi estado="celebrando" size={90} />
            <h2 className="text-2xl font-extrabold">¡Amsler guardado!</h2>
            <div className="w-full max-w-sm space-y-2">
              {['od', 'oi'].map(o => (
                <div key={o} className="flex items-center justify-between bg-white/10 rounded-xl px-4 py-3">
                  <span className="font-bold">{o === 'od' ? 'Ojo Derecho' : 'Ojo Izquierdo'}</span>
                  <span className="text-xs text-white/70">
                    {paths[o].length === 0 ? 'Sin alteraciones marcadas' : `${paths[o].length} zona(s) marcada(s)`}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex gap-3 w-full max-w-sm">
              <button onClick={() => { setFase('test'); setPaths({ od: [], oi: [] }); setGuardado(false); }}
                className="btn-ghost flex-1 text-white border-white/20">
                Repetir
              </button>
              <button onClick={() => navigate(-1)} className="btn-verde flex-1">
                Volver
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
