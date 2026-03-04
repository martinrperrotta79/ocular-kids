import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Lumi from '../../components/characters/Lumi';
import { useCamera } from '../../hooks/useCamera';
import useStore from '../../store/useStore';
import db from '../../db/database';

/**
 * TEST DE HIRSCHBERG
 * - Cámara trasera con overlay SVG de círculos concéntricos
 * - Captura de foto (ImageCapture o canvas fallback)
 * - Anotación del resultado sobre la foto
 * - Guardado automático en la consulta activa
 */

const RESULTADOS = [
  { valor: 'simetrico', label: 'Simétrico', desc: 'Reflejos centrados en ambos ojos', color: '#6BCB77' },
  { valor: 'asimetrico-od', label: 'Asimétrico OD', desc: 'Desvío en ojo derecho', color: '#FF6B6B' },
  { valor: 'asimetrico-oi', label: 'Asimétrico OI', desc: 'Desvío en ojo izquierdo', color: '#FF6B6B' },
  { valor: 'asimetrico-bilateral', label: 'Asimétrico bilateral', desc: 'Desvío en ambos ojos', color: '#FF6B6B' },
];

const ANGULOS = ['< 5°', '5-10°', '10-20°', '20-30°', '> 30°'];

export default function Hirschberg() {
  const navigate = useNavigate();
  const { consultaActiva, setResultadoTest, setAlerta } = useStore();

  const [fase, setFase] = useState('captura'); // 'captura' | 'revision' | 'guardado'
  const [fotoBlob, setFotoBlob] = useState(null);
  const [fotoUrl, setFotoUrl] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [anguloEstimado, setAnguloEstimado] = useState('');
  const [notas, setNotas] = useState('');
  const [anotacion, setAnotacion] = useState(null); // { x, y } posición del marcador en la foto
  const canvasRef = useRef(null);

  const { estado, errorMsg, videoElRef, iniciar, detener, tomarFoto, tieneCamera } = useCamera({ facingMode: 'environment' });

  useEffect(() => {
    // Auto-iniciar cámara al entrar
    iniciar();
    return () => { detener(); };
  }, []);

  const handleCaptura = useCallback(async () => {
    const blob = await tomarFoto();
    if (!blob) {
      setAlerta({ tipo: 'error', mensaje: 'No se pudo capturar la imagen', duracion: 3000 });
      return;
    }
    setFotoBlob(blob);
    setFotoUrl(URL.createObjectURL(blob));
    setFase('revision');
    detener();
  }, [tomarFoto, detener, setAlerta]);

  const handleAnotacion = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const touch = e.touches?.[0] ?? e;
    const x = ((touch.clientX - rect.left) / rect.width) * 100;
    const y = ((touch.clientY - rect.top) / rect.height) * 100;
    setAnotacion({ x, y });
  }, []);

  const guardar = useCallback(async () => {
    if (!resultado) {
      setAlerta({ tipo: 'info', mensaje: 'Seleccioná un resultado antes de guardar', duracion: 2500 });
      return;
    }

    const datosTest = {
      tipo: 'hirschberg',
      resultado,
      anguloEstimado,
      notas,
      anotacion,
      fecha: new Date().toISOString(),
    };

    // Guardar en store global
    setResultadoTest('hirschberg', datosTest);

    // Guardar en DB si hay consulta activa
    if (consultaActiva?.id) {
      await db.resultadosTests.add({
        consultaId: consultaActiva.id,
        tipoTest: 'hirschberg',
        resultado: JSON.stringify(datosTest),
        fecha: new Date().toISOString(),
      });
      // Guardar foto
      if (fotoBlob) {
        await db.archivos.add({
          consultaId: consultaActiva.id,
          tipo: 'foto-hirschberg',
          nombre: `hirschberg-${Date.now()}.jpg`,
          blob: fotoBlob,
          fecha: new Date().toISOString(),
        });
      }
    }

    setAlerta({ tipo: 'exito', mensaje: 'Resultado de Hirschberg guardado ✓', duracion: 2500 });
    setFase('guardado');
  }, [resultado, anguloEstimado, notas, anotacion, fotoBlob, consultaActiva, setResultadoTest, setAlerta]);

  const reiniciar = useCallback(() => {
    if (fotoUrl) URL.revokeObjectURL(fotoUrl);
    setFotoBlob(null);
    setFotoUrl(null);
    setResultado(null);
    setAnguloEstimado('');
    setNotas('');
    setAnotacion(null);
    setFase('captura');
    iniciar();
  }, [fotoUrl, iniciar]);

  return (
    <div className="bg-fondo-oscuro min-h-dvh flex flex-col select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4"
        style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))' }}
      >
        <motion.button whileTap={{ scale: 0.9 }}
          onClick={() => { detener(); navigate(-1); }}
          className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="white">
            <path d="M19 11H7.83l4.88-4.88c.39-.39.39-1.03 0-1.42-.39-.39-1.02-.39-1.41 0l-6.59 6.59c-.39.39-.39 1.02 0 1.41l6.59 6.59c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L7.83 13H19c.55 0 1-.45 1-1s-.45-1-1-1z"/>
          </svg>
        </motion.button>
        <h1 className="text-white font-extrabold text-lg">Hirschberg</h1>
        <div className="w-10" />
      </div>

      {/* ---- FASE: CAPTURA ---- */}
      <AnimatePresence mode="wait">
        {fase === 'captura' && (
          <motion.div key="captura" className="flex-1 flex flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {/* Error de cámara */}
            {(estado === 'error' || estado === 'denegado') && (
              <div className="flex-1 flex items-center justify-center px-6">
                <div className="card bg-white/10 border border-white/20 text-center p-6">
                  <p className="text-coral font-bold mb-2">⚠️ Sin acceso a la cámara</p>
                  <p className="text-white/70 text-sm">{errorMsg}</p>
                </div>
              </div>
            )}

            {/* Vista de cámara con overlay */}
            {(estado === 'activo' || estado === 'solicitando') && (
              <div className="flex-1 relative overflow-hidden">
                {/* Video stream */}
                <video
                  ref={videoElRef}
                  autoPlay
                  playsInline
                  muted
                  className="absolute inset-0 w-full h-full object-cover"
                />

                {/* Overlay SVG — círculos concéntricos para marcar reflejo corneal */}
                <svg
                  className="absolute inset-0 w-full h-full"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  {/* Cruz central */}
                  <line x1="50" y1="30" x2="50" y2="70" stroke="rgba(255,217,61,0.6)" strokeWidth="0.3" />
                  <line x1="30" y1="50" x2="70" y2="50" stroke="rgba(255,217,61,0.6)" strokeWidth="0.3" />
                  {/* Círculos concéntricos — 1mm, 2mm, 3mm estimados */}
                  {[3, 6, 10, 15].map((r, i) => (
                    <circle
                      key={i}
                      cx="50" cy="50" r={r}
                      fill="none"
                      stroke={i === 0 ? 'rgba(255,217,61,0.9)' : 'rgba(255,217,61,0.4)'}
                      strokeWidth="0.4"
                      strokeDasharray={i > 0 ? '2 1' : undefined}
                    />
                  ))}
                  {/* Labels de los círculos */}
                  <text x="53" y="44" fontSize="2.5" fill="rgba(255,217,61,0.7)" fontFamily="sans-serif">1mm</text>
                  <text x="57" y="40" fontSize="2.5" fill="rgba(255,217,61,0.5)" fontFamily="sans-serif">2mm</text>
                  {/* Marcador de nariz (derecha) */}
                  <text x="72" y="52" fontSize="3" fill="rgba(255,255,255,0.5)" fontFamily="sans-serif">N</text>
                  <text x="22" y="52" fontSize="3" fill="rgba(255,255,255,0.5)" fontFamily="sans-serif">T</text>
                </svg>

                {/* Instrucción */}
                <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                  <div className="bg-black/60 backdrop-blur-sm rounded-2xl px-4 py-2">
                    <p className="text-white text-xs font-bold text-center">
                      Apuntá la linterna entre los ojos y centrá la cara en los círculos
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Botón de captura */}
            <div className="p-6 flex flex-col items-center gap-4"
              style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
            >
              <motion.button
                whileTap={{ scale: 0.93 }}
                onClick={handleCaptura}
                disabled={!tieneCamera}
                className={`w-20 h-20 rounded-full border-4 border-white flex items-center justify-center shadow-2xl ${
                  !tieneCamera ? 'opacity-40' : ''
                }`}
                style={{ background: tieneCamera ? 'rgba(255,255,255,0.15)' : 'transparent' }}
              >
                <div className="w-14 h-14 rounded-full bg-white" />
              </motion.button>
              <p className="text-white/60 text-xs font-semibold">Tocá para capturar foto</p>
            </div>
          </motion.div>
        )}

        {/* ---- FASE: REVISIÓN Y REGISTRO ---- */}
        {fase === 'revision' && (
          <motion.div key="revision" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }}
            className="flex-1 overflow-y-auto bg-fondo"
          >
            <div className="max-w-lg mx-auto px-4 py-4">
              {/* Foto capturada con posibilidad de anotar */}
              <p className="text-texto-suave text-xs font-bold mb-2 uppercase tracking-wide">
                Foto capturada — tocá para marcar el reflejo
              </p>
              <div
                className="relative w-full rounded-2xl overflow-hidden mb-5 cursor-crosshair shadow-lg"
                style={{ aspectRatio: '4/3' }}
                onTouchStart={handleAnotacion}
                onClick={handleAnotacion}
              >
                {fotoUrl && (
                  <img src={fotoUrl} alt="Hirschberg" className="w-full h-full object-cover" />
                )}
                {/* Overlay de círculos sobre la foto */}
                <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                  {[3, 6, 10, 15].map((r, i) => (
                    <circle key={i} cx="50" cy="50" r={r} fill="none"
                      stroke={i === 0 ? 'rgba(255,217,61,0.7)' : 'rgba(255,217,61,0.3)'}
                      strokeWidth="0.4" strokeDasharray={i > 0 ? '2 1' : undefined}
                    />
                  ))}
                  <line x1="50" y1="30" x2="50" y2="70" stroke="rgba(255,217,61,0.4)" strokeWidth="0.2" />
                  <line x1="30" y1="50" x2="70" y2="50" stroke="rgba(255,217,61,0.4)" strokeWidth="0.2" />
                </svg>
                {/* Marcador de anotación */}
                {anotacion && (
                  <div
                    className="absolute w-5 h-5 rounded-full border-2 border-azul bg-azul/30"
                    style={{
                      left: `${anotacion.x}%`,
                      top: `${anotacion.y}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                  />
                )}
              </div>

              {/* Resultado */}
              <p className="text-texto-suave text-xs font-bold mb-2 uppercase tracking-wide">Resultado</p>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {RESULTADOS.map(r => (
                  <motion.button
                    key={r.valor}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setResultado(r.valor)}
                    className={`p-3 rounded-2xl border-2 text-left transition-all ${
                      resultado === r.valor
                        ? 'border-azul bg-azul-light'
                        : 'border-borde bg-white'
                    }`}
                  >
                    <p className={`text-xs font-extrabold ${resultado === r.valor ? 'text-azul' : 'text-texto'}`}>
                      {r.label}
                    </p>
                    <p className="text-xs text-texto-suave mt-0.5 leading-tight">{r.desc}</p>
                  </motion.button>
                ))}
              </div>

              {/* Ángulo estimado */}
              <p className="text-texto-suave text-xs font-bold mb-2 uppercase tracking-wide">Ángulo estimado</p>
              <div className="flex gap-2 flex-wrap mb-4">
                {ANGULOS.map(a => (
                  <motion.button
                    key={a}
                    whileTap={{ scale: 0.93 }}
                    onClick={() => setAnguloEstimado(a)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                      anguloEstimado === a ? 'bg-lumi border-lumi-dark text-texto' : 'border-borde bg-white text-texto-suave'
                    }`}
                  >
                    {a}
                  </motion.button>
                ))}
              </div>

              {/* Notas */}
              <p className="text-texto-suave text-xs font-bold mb-2 uppercase tracking-wide">Notas</p>
              <textarea
                value={notas}
                onChange={e => setNotas(e.target.value)}
                className="input-medico mb-5"
                rows="2"
                placeholder="Observaciones adicionales..."
              />

              {/* Acciones */}
              <div className="flex gap-3" style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>
                <button onClick={reiniciar} className="btn-ghost flex-1 text-sm">
                  Nueva foto
                </button>
                <button onClick={guardar} className="btn-verde flex-1 text-sm">
                  Guardar resultado
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* ---- FASE: GUARDADO ---- */}
        {fase === 'guardado' && (
          <motion.div key="guardado" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
            className="flex-1 flex flex-col items-center justify-center gap-5 px-6"
          >
            <Lumi estado="celebrando" size={100} />
            <h2 className="text-white text-2xl font-extrabold text-center">¡Guardado!</h2>
            <div className="card bg-white/10 border border-white/20 w-full text-center p-4">
              <p className="text-white font-bold text-sm">{RESULTADOS.find(r => r.valor === resultado)?.label}</p>
              {anguloEstimado && (
                <p className="text-white/70 text-xs mt-1">Ángulo estimado: {anguloEstimado}</p>
              )}
            </div>
            <div className="flex gap-3 w-full">
              <button onClick={reiniciar} className="btn-ghost flex-1">Repetir</button>
              <button onClick={() => navigate(-1)} className="btn-verde flex-1">Volver</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
