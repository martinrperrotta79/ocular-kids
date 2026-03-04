import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import Lumi from '../../components/characters/Lumi';
import Milu from '../../components/characters/Milu';
import { useCamera } from '../../hooks/useCamera';
import useStore from '../../store/useStore';
import db from '../../db/database';

/**
 * REFLEJO ROJO
 * - Guía paso a paso para el médico
 * - Captura foto con cámara trasera
 * - Registro: presente bilateral / ausente OD / ausente OI / sospechoso
 * - ALERTA ROJA URGENTE si resultado es sospechoso/ausente
 *   "Posible leucocoria — Descartar retinoblastoma"
 * - Vibración del dispositivo (Vibration API) en alerta urgente
 */

const PASOS = [
  {
    num: 1,
    titulo: 'Preparación del ambiente',
    detalle: 'Oscurecer la habitación al máximo. El nene debe estar tranquilo, ojos abiertos.',
    emoji: '🌑',
  },
  {
    num: 2,
    titulo: 'Posición del oftalmoscopio',
    detalle: 'A 30-50 cm de distancia. Usar la apertura grande del retinoscopio/oftalmoscopio directo. Observar ambos ojos simultáneamente primero.',
    emoji: '🔦',
  },
  {
    num: 3,
    titulo: 'Capturar imagen de referencia',
    detalle: 'Activar modo foto. El flash de la cámara puede ayudar a simular el reflejo. No reemplaza el oftalmoscopio — es solo documentación.',
    emoji: '📸',
  },
  {
    num: 4,
    titulo: 'Evaluar el reflejo',
    detalle: 'Bilateralmente: ¿ambos reflejos son rojos/naranja y simétricos? Un reflejo blanco (leucocoria), gris, o ausente es sospechoso.',
    emoji: '👁️',
  },
  {
    num: 5,
    titulo: 'Registrar resultado',
    detalle: 'Documentar el hallazgo. Si hay cualquier asimetría, zona blanca o reflejo ausente: DERIVACIÓN URGENTE.',
    emoji: '📋',
  },
];

const RESULTADOS = [
  { id: 'bilateral', label: 'Presente bilateral', descripcion: 'Reflejo rojo/naranja simétrico en ambos ojos', color: '#6BCB77', urgente: false },
  { id: 'asimetrico', label: 'Asimétrico', descripcion: 'Diferencia de color/brillo entre OD y OI', color: '#FFD93D', urgente: true },
  { id: 'ausente-od', label: 'Ausente OD', descripcion: 'Sin reflejo rojo en ojo derecho', color: '#FF6B6B', urgente: true },
  { id: 'ausente-oi', label: 'Ausente OI', descripcion: 'Sin reflejo rojo en ojo izquierdo', color: '#FF6B6B', urgente: true },
  { id: 'leucocoria', label: 'Leucocoria ⚠️', descripcion: 'Reflejo blanco visible — URGENTE', color: '#FF2D55', urgente: true },
  { id: 'sospechoso', label: 'Sospechoso', descripcion: 'Hallazgo incierto — requiere evaluación adicional', color: '#FF6B6B', urgente: true },
];

function AlertaUrgente({ onDismiss }) {
  useEffect(() => {
    // Vibración de urgencia: patrón largo-corto-corto-largo
    if (navigator.vibrate) navigator.vibrate([500, 200, 200, 200, 500]);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ background: 'rgba(255,45,85,0.95)' }}>
      <div className="bg-white rounded-3xl p-6 text-center max-w-sm w-full shadow-2xl">
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 0.5, repeat: Infinity }}>
          <p className="text-6xl mb-4">⚠️</p>
        </motion.div>
        <h2 className="text-2xl font-extrabold text-red-600 mb-3">
          DERIVAR URGENTE
        </h2>
        <p className="text-red-700 font-bold text-base mb-2">
          Posible leucocoria detectada
        </p>
        <p className="text-gray-600 text-sm mb-1">
          Descartar: retinoblastoma, catarata congénita, glaucoma congénito, desprendimiento de retina, toxocariasis.
        </p>
        <p className="text-gray-500 text-xs mb-6">
          Derivar a oftalmología pediátrica de tercer nivel a la brevedad posible.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onDismiss}
            className="flex-1 py-3 rounded-2xl bg-red-600 text-white font-extrabold text-sm">
            Entendido — Derivaré urgente
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default function ReflejoRojo() {
  const navigate = useNavigate();
  const { consultaActiva, setResultadoTest, setAlerta } = useStore();
  const { estado, errorMsg, iniciar, detener, tomarFoto, tieneTorch, setTorch } = useCamera({ facingMode: 'environment' });

  const [paso, setPaso] = useState(0); // 0-based, índice en PASOS
  const [foto, setFoto] = useState(null); // blob URL
  const [resultado, setResultado] = useState('');
  const [notas, setNotas] = useState('');
  const [fase, setFase] = useState('pasos'); // pasos | foto | registro | guardado
  const [alertaUrgente, setAlertaUrgente] = useState(false);
  const [guardado, setGuardado] = useState(false);

  const capturarFoto = useCallback(async () => {
    if (estado !== 'activo') await iniciar();
    // Flash suave
    if (tieneTorch) {
      await setTorch(true, 0.7);
      await new Promise(r => setTimeout(r, 300));
    }
    const blob = await tomarFoto();
    if (tieneTorch) await setTorch(false);
    if (blob) {
      setFoto(URL.createObjectURL(blob));
      setFase('registro');
    }
  }, [estado, iniciar, tieneTorch, setTorch, tomarFoto]);

  const seleccionarResultado = useCallback((id) => {
    setResultado(id);
    const res = RESULTADOS.find(r => r.id === id);
    if (res?.urgente) {
      setAlertaUrgente(true);
    }
  }, []);

  const guardar = useCallback(async () => {
    const datos = { resultado, notas, tieneFoto: !!foto, fecha: new Date().toISOString() };
    setResultadoTest('reflejoRojo', datos);
    if (consultaActiva?.id) {
      if (foto) {
        const r = await fetch(foto);
        const blob = await r.blob();
        await db.archivos.add({
          consultaId: consultaActiva.id,
          tipoArchivo: 'foto-reflejo-rojo',
          blob,
          fecha: new Date().toISOString(),
        });
      }
      await db.resultadosTests.add({
        consultaId: consultaActiva.id,
        tipoTest: 'reflejo-rojo',
        resultado: JSON.stringify(datos),
        fecha: new Date().toISOString(),
      });
    }
    const res = RESULTADOS.find(r => r.id === resultado);
    if (res?.urgente) {
      setAlerta({ tipo: 'urgente', mensaje: '⚠️ Resultado requiere derivación urgente', duracion: 5000 });
    } else {
      setAlerta({ tipo: 'exito', mensaje: 'Reflejo Rojo guardado ✓', duracion: 2500 });
    }
    setGuardado(true);
    setFase('guardado');
  }, [resultado, notas, foto, consultaActiva, setResultadoTest, setAlerta]);

  useEffect(() => {
    return () => { if (foto) URL.revokeObjectURL(foto); detener(); };
  }, [foto, detener]);

  const resObj = RESULTADOS.find(r => r.id === resultado);

  return (
    <div className="min-h-dvh flex flex-col bg-fondo"
      style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))' }}>

      {/* ALERTA URGENTE OVERLAY */}
      <AnimatePresence>
        {alertaUrgente && <AlertaUrgente onDismiss={() => setAlertaUrgente(false)} />}
      </AnimatePresence>

      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-safe py-4 bg-white border-b border-borde"
        style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))' }}>
        <motion.button whileTap={{ scale: 0.9 }}
          onClick={() => { detener(); navigate(-1); }}
          className="w-10 h-10 rounded-full bg-borde flex items-center justify-center">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="#718096">
            <path d="M19 11H7.83l4.88-4.88c.39-.39.39-1.03 0-1.42-.39-.39-1.02-.39-1.41 0l-6.59 6.59c-.39.39-.39 1.02 0 1.41l6.59 6.59c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L7.83 13H19c.55 0 1-.45 1-1s-.45-1-1-1z"/>
          </svg>
        </motion.button>
        <div>
          <h1 className="text-xl font-extrabold text-texto">Reflejo Rojo</h1>
          <p className="text-xs text-texto-suave">Bruckner — guía paso a paso 🔴</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 max-w-lg mx-auto w-full">
        <AnimatePresence mode="wait">

          {/* PASOS GUIADOS */}
          {fase === 'pasos' && (
            <motion.div key="pasos" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              {/* Progress bar */}
              <div className="flex gap-1">
                {PASOS.map((_, i) => (
                  <div key={i} className={`h-1.5 flex-1 rounded-full transition-all ${i <= paso ? 'bg-coral' : 'bg-borde'}`} />
                ))}
              </div>

              {/* Paso actual */}
              <AnimatePresence mode="wait">
                <motion.div key={paso}
                  initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
                  className="card">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-coral/10 flex items-center justify-center flex-shrink-0 text-2xl">
                      {PASOS[paso].emoji}
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-coral uppercase tracking-wide mb-0.5">
                        Paso {PASOS[paso].num} de {PASOS.length}
                      </p>
                      <h2 className="font-extrabold text-texto text-base mb-1">{PASOS[paso].titulo}</h2>
                      <p className="text-sm text-texto-suave leading-relaxed">{PASOS[paso].detalle}</p>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Milu de acompañamiento */}
              <div className="flex justify-center py-2">
                <Milu size={70} animado />
              </div>

              {/* Navegación */}
              <div className="flex gap-3">
                {paso > 0 && (
                  <button onClick={() => setPaso(p => p - 1)} className="btn-ghost flex-1 text-sm">← Anterior</button>
                )}
                {paso < PASOS.length - 1 ? (
                  <motion.button whileTap={{ scale: 0.95 }}
                    onClick={() => setPaso(p => p + 1)}
                    className="btn-primary flex-1 text-sm">
                    Siguiente →
                  </motion.button>
                ) : (
                  <motion.button whileTap={{ scale: 0.95 }}
                    onClick={() => setFase('foto')}
                    className="btn-verde flex-1 text-sm flex items-center gap-2 justify-center">
                    <span>📸</span> Capturar foto
                  </motion.button>
                )}
              </div>

              {/* Saltar a registro */}
              <button onClick={() => setFase('registro')} className="text-xs text-texto-suave underline w-full text-center py-2">
                Saltar foto — ir directo al registro
              </button>
            </motion.div>
          )}

          {/* CAPTURA DE FOTO */}
          {fase === 'foto' && (
            <motion.div key="foto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <div className="card bg-gray-900 text-white text-center">
                <p className="text-sm font-bold mb-4">Apuntá la cámara trasera hacia los ojos del paciente</p>

                {estado === 'error' || estado === 'denegado' ? (
                  <div className="py-8">
                    <p className="text-coral text-sm">{errorMsg}</p>
                    <p className="text-white/60 text-xs mt-2">Podés saltearte la foto e ir al registro manual</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-4 py-4">
                    <Milu size={80} animado />
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={capturarFoto}
                      className="w-20 h-20 rounded-full bg-white flex items-center justify-center shadow-lg">
                      <div className="w-16 h-16 rounded-full border-4 border-gray-300 flex items-center justify-center">
                        <span className="text-2xl">📸</span>
                      </div>
                    </motion.button>
                    <p className="text-white/60 text-xs">Tocá para capturar</p>
                  </div>
                )}
              </div>

              <button onClick={() => setFase('registro')} className="btn-ghost w-full text-sm">
                Saltar foto → Ir al registro
              </button>
            </motion.div>
          )}

          {/* REGISTRO */}
          {fase === 'registro' && (
            <motion.div key="registro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              {/* Foto capturada */}
              {foto && (
                <div className="card overflow-hidden p-0">
                  <img src={foto} alt="Foto reflejo rojo" className="w-full rounded-2xl" style={{ maxHeight: 200, objectFit: 'cover' }} />
                </div>
              )}

              {/* Resultado */}
              <div className="card">
                <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-3">Resultado del reflejo</p>
                <div className="space-y-2">
                  {RESULTADOS.map(res => (
                    <motion.button key={res.id}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => seleccionarResultado(res.id)}
                      className={`w-full p-3 rounded-xl text-left border-2 transition-all ${resultado === res.id ? 'border-current' : 'border-borde'}`}
                      style={resultado === res.id ? { borderColor: res.color, background: `${res.color}15` } : {}}>
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: res.color }} />
                        <div>
                          <p className="font-extrabold text-texto text-sm">{res.label}</p>
                          <p className="text-xs text-texto-suave">{res.descripcion}</p>
                        </div>
                        {res.urgente && (
                          <span className="ml-auto text-xs font-bold text-coral">⚠️ URGENTE</span>
                        )}
                      </div>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Notas */}
              <div className="card">
                <p className="text-xs font-bold text-texto-suave uppercase tracking-wide mb-2">Notas</p>
                <textarea
                  value={notas}
                  onChange={e => setNotas(e.target.value)}
                  className="input-medico"
                  rows="2"
                  placeholder="Descripción del hallazgo, simetría, color del reflejo..."
                />
              </div>

              <button onClick={guardar}
                disabled={!resultado}
                className="btn-verde w-full disabled:opacity-40"
                style={{ marginBottom: 'calc(0.5rem + env(safe-area-inset-bottom))' }}>
                Guardar resultado
              </button>
            </motion.div>
          )}

          {/* GUARDADO */}
          {fase === 'guardado' && (
            <motion.div key="guardado" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center gap-4 py-8">
              {resObj?.urgente ? (
                <>
                  <div className="w-24 h-24 rounded-full bg-coral/20 flex items-center justify-center">
                    <span className="text-5xl">⚠️</span>
                  </div>
                  <h2 className="text-xl font-extrabold text-coral text-center">
                    Resultado registrado — Derivar urgente
                  </h2>
                </>
              ) : (
                <>
                  <Lumi estado="celebrando" size={90} />
                  <h2 className="text-2xl font-extrabold text-texto">¡Guardado!</h2>
                </>
              )}

              <div className="card w-full" style={{ borderLeft: `4px solid ${resObj?.color}` }}>
                <p className="font-extrabold text-texto">{resObj?.label}</p>
                <p className="text-sm text-texto-suave">{resObj?.descripcion}</p>
                {notas && <p className="text-xs text-texto-suave mt-1 italic">{notas}</p>}
              </div>

              <div className="flex gap-3 w-full">
                <button onClick={() => { setResultado(''); setNotas(''); setFoto(null); setGuardado(false); setFase('pasos'); setPaso(0); }}
                  className="btn-ghost flex-1">Repetir</button>
                <button onClick={() => navigate(-1)} className="btn-verde flex-1">Volver</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
