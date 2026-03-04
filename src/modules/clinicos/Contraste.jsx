import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Pochi from '../../components/characters/Pochi';
import Lumi from '../../components/characters/Lumi';
import DualMode, { BotonModoPaciente } from '../../components/DualMode';
import useStore from '../../store/useStore';
import db from '../../db/database';

/**
 * SENSIBILIDAD AL CONTRASTE — Pelli-Robson Simplificado
 * - Modo letras Sloan: 4 niveles de contraste (100%, 50%, 20%, 5%)
 * - Modo figuras (Panda Pochi): 4 figuras con contraste decreciente — para no lectores
 * - Registro por OD y OI
 * - Personaje: Panda Pochi 🐼
 */

const NIVELES = [
  { contraste: 1.0, label: '100%', descripcion: 'Contraste pleno', color: '#000000', bg: '#ffffff' },
  { contraste: 0.5, label: '50%', descripcion: 'Contraste alto', color: '#808080', bg: '#ffffff' },
  { contraste: 0.2, label: '20%', descripcion: 'Contraste medio', color: '#cccccc', bg: '#ffffff' },
  { contraste: 0.05, label: '5%', descripcion: 'Contraste bajo', color: '#f2f2f2', bg: '#ffffff' },
];

// Letras Sloan estándar (subconjunto)
const FILAS_LETRAS = [
  ['C', 'D', 'H', 'K'],
  ['N', 'O', 'R', 'S'],
  ['V', 'Z', 'C', 'D'],
  ['H', 'K', 'N', 'O'],
];

// Figuras simples como SVG para no lectores
function FiguraPochi({ tipo, color, size = 80 }) {
  if (tipo === 'circulo') return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <circle cx="50" cy="50" r="40" fill={color} />
    </svg>
  );
  if (tipo === 'cuadrado') return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <rect x="10" y="10" width="80" height="80" fill={color} />
    </svg>
  );
  if (tipo === 'triangulo') return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <polygon points="50,10 90,90 10,90" fill={color} />
    </svg>
  );
  if (tipo === 'estrella') return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <polygon points="50,5 61,35 95,35 68,57 79,91 50,70 21,91 32,57 5,35 39,35" fill={color} />
    </svg>
  );
  return null;
}

const FIGURAS = ['circulo', 'cuadrado', 'triangulo', 'estrella'];

export default function Contraste() {
  const navigate = useNavigate();
  const { consultaActiva, setResultadoTest, setAlerta } = useStore();

  const [modo, setModoTest] = useState('letras'); // 'letras' | 'figuras'
  const [nivelActual, setNivelActual] = useState(0);
  const [ojo, setOjo] = useState('od');
  const [registro, setRegistro] = useState({ od: null, oi: null }); // nivel más bajo leído
  const [corriendo, setCorriendo] = useState(false);
  const [respuestas, setRespuestas] = useState([]); // true/false por estímulo
  const [guardado, setGuardado] = useState(false);
  const [fase, setFase] = useState('config'); // config | test | guardado

  const nivel = NIVELES[nivelActual];

  const iniciarTest = useCallback(() => {
    setNivelActual(0);
    setRespuestas([]);
    setCorriendo(true);
    setFase('test');
  }, []);

  const registrarRespuesta = useCallback((correcto) => {
    const nuevas = [...respuestas, correcto];
    setRespuestas(nuevas);

    // 4 respuestas por nivel: si ≥3 correctas → avanzar nivel; si ≤1 → fin
    if (nuevas.length >= 4) {
      const correctas = nuevas.filter(Boolean).length;
      setRespuestas([]);
      if (correctas >= 3 && nivelActual < NIVELES.length - 1) {
        setNivelActual(prev => prev + 1);
      } else {
        // Fin del test para este ojo — guardar nivel alcanzado
        const nivelAlcanzado = correctas >= 3 ? nivelActual : Math.max(0, nivelActual - 1);
        setRegistro(prev => ({ ...prev, [ojo]: NIVELES[nivelAlcanzado].label }));
        setCorriendo(false);
        if (ojo === 'od') {
          setOjo('oi');
          setNivelActual(0);
        } else {
          setFase('resultado');
        }
      }
    }
  }, [respuestas, nivelActual, ojo]);

  const guardar = useCallback(async () => {
    const datos = { ...registro, modo, fecha: new Date().toISOString() };
    setResultadoTest('contraste', datos);
    if (consultaActiva?.id) {
      await db.resultadosTests.add({
        consultaId: consultaActiva.id,
        tipoTest: 'contraste',
        resultado: JSON.stringify(datos),
        fecha: new Date().toISOString(),
      });
    }
    setAlerta({ tipo: 'exito', mensaje: 'Contraste guardado ✓', duracion: 2500 });
    setGuardado(true);
    setFase('guardado');
  }, [registro, modo, consultaActiva, setResultadoTest, setAlerta]);

  // Estímulo actual para paciente
  const estimuloActual = modo === 'letras'
    ? FILAS_LETRAS[nivelActual][respuestas.length % 4]
    : FIGURAS[nivelActual];

  // ---- VISTA PACIENTE ----
  const vistaPaciente = (
    <div className="flex flex-col items-center justify-center w-full h-full gap-8 bg-white">
      {corriendo ? (
        <>
          <p className="text-lg font-bold text-gray-500">
            {ojo === 'od' ? 'OJO DERECHO' : 'OJO IZQUIERDO'}
          </p>
          {modo === 'letras' ? (
            <div className="flex items-center justify-center"
              style={{ width: 200, height: 200, background: nivel.bg }}>
              <span style={{ fontSize: 120, fontFamily: 'monospace', color: nivel.color, fontWeight: 'bold' }}>
                {estimuloActual}
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-center" style={{ width: 200, height: 200, background: nivel.bg }}>
              <FiguraPochi tipo={estimuloActual} color={nivel.color} size={160} />
            </div>
          )}
          <div className="flex items-center gap-2">
            <Pochi size={60} animado />
            <p className="text-sm font-bold text-gray-400">Nivel: {nivel.label}</p>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <Pochi size={100} animado />
          <p className="text-lg font-bold text-gray-500">¡Esperando al médico!</p>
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
          <h1 className="text-xl font-extrabold text-texto">Sensibilidad al Contraste</h1>
          <p className="text-xs text-texto-suave">Pelli-Robson simplificado 🐼</p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* CONFIGURACIÓN */}
        {fase === 'config' && (
          <motion.div key="config" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <div className="card">
              <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-3">Modo de test</p>
              <div className="flex gap-2">
                {[{ id: 'letras', label: 'Letras (CDHK)' }, { id: 'figuras', label: 'Figuras (Pochi)' }].map(m => (
                  <button key={m.id} onClick={() => setModoTest(m.id)}
                    className={`flex-1 py-2 rounded-xl text-sm font-bold border transition-all ${modo === m.id ? 'bg-azul text-white border-azul' : 'border-borde text-texto-suave'}`}>
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="card bg-lumi/10 border-lumi/30">
              <p className="text-xs font-bold text-texto-suave uppercase mb-2">Protocolo</p>
              <ul className="text-sm text-texto space-y-1">
                <li>• 4 estímulos por nivel de contraste</li>
                <li>• ≥3 correctas → nivel siguiente</li>
                <li>• Empezar con OD, luego OI</li>
                <li>• 4 niveles: 100% → 50% → 20% → 5%</li>
              </ul>
            </div>

            <div className="flex gap-3">
              <BotonModoPaciente className="flex-1" />
              <motion.button whileTap={{ scale: 0.95 }}
                onClick={iniciarTest}
                className="btn-verde flex-1 text-sm flex items-center gap-2 justify-center">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="white"><path d="M8 5v14l11-7z"/></svg>
                Iniciar — OD
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* TEST EN CURSO */}
        {fase === 'test' && (
          <motion.div key="test" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {/* Status */}
            <div className="card" style={{ borderLeft: `4px solid ${ojo === 'od' ? '#4D96FF' : '#6BCB77'}` }}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-extrabold uppercase" style={{ color: ojo === 'od' ? '#4D96FF' : '#6BCB77' }}>
                    {ojo === 'od' ? 'OJO DERECHO' : 'OJO IZQUIERDO'}
                  </p>
                  <p className="font-bold text-texto">Contraste: {nivel.label}</p>
                </div>
                <div className="flex gap-1">
                  {NIVELES.map((n, i) => (
                    <div key={i} className={`w-3 h-3 rounded-full ${i === nivelActual ? 'bg-azul' : i < nivelActual ? 'bg-verde' : 'bg-borde'}`} />
                  ))}
                </div>
              </div>
              {/* Progreso respuestas */}
              <div className="flex gap-1 mt-2">
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className={`h-1.5 flex-1 rounded-full ${i < respuestas.length ? (respuestas[i] ? 'bg-verde' : 'bg-coral') : 'bg-borde'}`} />
                ))}
              </div>
            </div>

            {/* Estímulo actual */}
            <div className="card text-center">
              <p className="text-xs font-bold text-texto-suave mb-2">Estímulo actual</p>
              {modo === 'letras' ? (
                <div className="flex items-center justify-center mx-auto rounded-xl overflow-hidden"
                  style={{ width: 120, height: 120, background: nivel.bg }}>
                  <span style={{ fontSize: 80, fontFamily: 'monospace', color: nivel.color, fontWeight: 'bold' }}>
                    {estimuloActual}
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-center mx-auto rounded-xl overflow-hidden"
                  style={{ width: 120, height: 120, background: nivel.bg }}>
                  <FiguraPochi tipo={estimuloActual} color={nivel.color} size={100} />
                </div>
              )}
            </div>

            {/* Botones de respuesta */}
            {corriendo ? (
              <div className="flex gap-3">
                <motion.button whileTap={{ scale: 0.95 }}
                  onClick={() => registrarRespuesta(false)}
                  className="flex-1 py-4 rounded-2xl bg-coral/10 border-2 border-coral text-coral font-extrabold text-lg">
                  ✗ Incorrecto
                </motion.button>
                <motion.button whileTap={{ scale: 0.95 }}
                  onClick={() => registrarRespuesta(true)}
                  className="flex-1 py-4 rounded-2xl bg-verde/10 border-2 border-verde text-verde font-extrabold text-lg">
                  ✓ Correcto
                </motion.button>
              </div>
            ) : (
              <div className="card text-center">
                <p className="font-bold text-texto">
                  {ojo === 'od' && !registro.oi ? (
                    <>OD completado. Ahora continuar con OI.</>
                  ) : (
                    <>Test completado</>
                  )}
                </p>
                {ojo === 'od' && !registro.oi && (
                  <button onClick={iniciarTest} className="btn-verde w-full mt-3">
                    Iniciar OI →
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}

        {/* RESULTADO */}
        {fase === 'resultado' && (
          <motion.div key="resultado" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <div className="card">
              <p className="text-sm font-bold text-texto-suave mb-3">Contraste mínimo percibido</p>
              <div className="flex gap-4">
                {['od', 'oi'].map(o => (
                  <div key={o} className="flex-1 text-center p-3 bg-fondo rounded-xl">
                    <p className="text-xs font-bold text-texto-suave">{o.toUpperCase()}</p>
                    <p className="text-2xl font-extrabold text-texto">{registro[o] || '—'}</p>
                  </div>
                ))}
              </div>
            </div>
            <button onClick={guardar} className="btn-verde w-full">Guardar resultado</button>
          </motion.div>
        )}

        {/* GUARDADO */}
        {fase === 'guardado' && (
          <motion.div key="guardado" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-4 py-8">
            <Lumi estado="celebrando" size={90} />
            <h2 className="text-2xl font-extrabold text-texto">¡Guardado!</h2>
            <div className="card w-full">
              <div className="flex justify-around">
                {['od', 'oi'].map(o => (
                  <div key={o} className="text-center">
                    <p className="text-xs text-texto-suave">{o === 'od' ? 'Ojo Derecho' : 'Ojo Izquierdo'}</p>
                    <p className="text-xl font-extrabold text-texto">{registro[o] || '—'}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex gap-3 w-full">
              <button onClick={() => { setRegistro({ od: null, oi: null }); setOjo('od'); setNivelActual(0); setFase('config'); setGuardado(false); }}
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
