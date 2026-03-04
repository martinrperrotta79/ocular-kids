import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import db from '../db/database';
import Lumi from '../components/characters/Lumi';

const DERIVACION_URGENTE = {
  'Retinoblastoma': '⚠️ DERIVAR URGENTE — sospecha de retinoblastoma',
  'Leucocoria': '⚠️ DERIVAR URGENTE — sospecha de retinoblastoma',
  'Glaucoma congénito': '⚠️ DERIVAR URGENTE — riesgo de ceguera irreversible',
  'Celulitis orbitaria': '⚠️ DERIVAR URGENTE — riesgo de complicaciones sistémicas',
};

function getDerivacion(nombre) {
  for (const key of Object.keys(DERIVACION_URGENTE)) {
    if (nombre.toLowerCase().includes(key.toLowerCase())) {
      return DERIVACION_URGENTE[key];
    }
  }
  return null;
}

async function fetchInfo(nombre) {
  const url = `https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(nombre)}`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    return {
      titulo: data.title,
      resumen: data.extract,
      pagina: data.content_urls?.desktop?.page,
    };
  } catch {
    return null;
  }
}

function formatFecha(iso) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString('es-AR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function Atlas() {
  const navigate = useNavigate();
  const [enfermedades, setEnfermedades] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [seleccionada, setSeleccionada] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [sinConexion, setSinConexion] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    db.atlasEnfermedades.toArray()
      .then(lista => setEnfermedades(lista))
      .catch(() => setError('No se pudo cargar el atlas.'));
  }, []);

  const enfermedadesFiltradas = enfermedades.filter(e =>
    e.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    (e.codigoCIE10 && e.codigoCIE10.toLowerCase().includes(busqueda.toLowerCase()))
  );

  const handleSeleccionar = useCallback(async (enfermedad) => {
    setSeleccionada(enfermedad);
    setSinConexion(false);
    setError(null);

    if (enfermedad.data) return;

    if (!navigator.onLine) { setSinConexion(true); return; }

    setCargando(true);
    try {
      const info = await fetchInfo(enfermedad.nombre);
      if (info) {
        const ahora = new Date().toISOString();
        await db.atlasEnfermedades.update(enfermedad.id, { data: info, ultimaActualizacion: ahora });
        const actualizada = { ...enfermedad, data: info, ultimaActualizacion: ahora };
        setSeleccionada(actualizada);
        setEnfermedades(prev => prev.map(e => e.id === enfermedad.id ? actualizada : e));
      } else {
        setError('No se encontró información para esta enfermedad en Wikipedia.');
      }
    } catch {
      setError('Error al obtener información. Intentá de nuevo.');
    } finally {
      setCargando(false);
    }
  }, []);

  const handleActualizar = useCallback(async () => {
    if (!seleccionada) return;
    if (!navigator.onLine) { setSinConexion(true); return; }
    setSinConexion(false); setError(null); setCargando(true);
    try {
      const info = await fetchInfo(seleccionada.nombre);
      if (info) {
        const ahora = new Date().toISOString();
        await db.atlasEnfermedades.update(seleccionada.id, { data: info, ultimaActualizacion: ahora });
        const actualizada = { ...seleccionada, data: info, ultimaActualizacion: ahora };
        setSeleccionada(actualizada);
        setEnfermedades(prev => prev.map(e => e.id === seleccionada.id ? actualizada : e));
      } else {
        setError('No se encontró información actualizada.');
      }
    } catch {
      setError('Error al actualizar. Intentá de nuevo.');
    } finally {
      setCargando(false);
    }
  }, [seleccionada]);

  const derivacion = seleccionada ? getDerivacion(seleccionada.nombre) : null;

  return (
    <div className="min-h-screen bg-fondo pb-24">
      {/* Header */}
      <div className="bg-white border-b border-borde px-4 pt-6 pb-4 sticky top-0 z-10">
        <div className="flex items-center gap-3 mb-1">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-fondo text-texto-suave">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
          </button>
          <div>
            <h1 className="text-xl font-extrabold text-texto">Atlas de Enfermedades</h1>
            <p className="text-xs text-texto-suave">Oftalmología pediátrica</p>
          </div>
        </div>
        {!seleccionada && (
          <div className="mt-3 relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-texto-suave" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"/></svg>
            <input type="text" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar enfermedad o código CIE-10..." className="input-medico pl-9 w-full text-sm" />
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">
        {seleccionada ? (
          <motion.div key="detalle" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.25 }} className="px-4 pt-5 max-w-2xl mx-auto">
            <button onClick={() => { setSeleccionada(null); setSinConexion(false); setError(null); }}
              className="flex items-center gap-1 text-azul text-sm font-medium mb-4 hover:underline">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
              Volver al atlas
            </button>

            <h2 className="text-2xl font-extrabold text-texto leading-tight">{seleccionada.nombre}</h2>
            {seleccionada.codigoCIE10 && (
              <span className="inline-block mt-2 px-3 py-1 rounded-full bg-azul/10 text-azul text-xs font-semibold tracking-wide">CIE-10: {seleccionada.codigoCIE10}</span>
            )}

            {derivacion && (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                className="mt-4 bg-coral/10 border border-coral/30 rounded-xl px-4 py-3 text-coral font-semibold text-sm">
                {derivacion}
              </motion.div>
            )}

            {cargando && (
              <div className="mt-6 flex flex-col items-center gap-3 py-8">
                <Lumi size={64} estado="pensando" />
                <p className="text-texto-suave text-sm">Cargando información...</p>
              </div>
            )}

            {!cargando && sinConexion && (
              <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-4 text-sm text-yellow-800">
                Sin conexión — esta enfermedad no tiene datos guardados. Conectate a internet para cargar la información.
              </div>
            )}

            {!cargando && error && (
              <div className="mt-4 bg-coral/10 border border-coral/30 rounded-xl px-4 py-3 text-sm text-coral">{error}</div>
            )}

            {!cargando && seleccionada.data && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-5 space-y-4">
                <div className="flex items-center gap-2 text-xs text-texto-suave">
                  <svg className="w-3.5 h-3.5 text-verde" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/></svg>
                  Cargado desde Wikipedia{seleccionada.ultimaActualizacion ? ` · ${formatFecha(seleccionada.ultimaActualizacion)}` : ''}
                </div>

                <div className="card">
                  <h3 className="text-sm font-semibold text-texto-suave uppercase tracking-wide mb-2">Resumen</h3>
                  <p className="text-texto text-sm leading-relaxed">{seleccionada.data.resumen || 'Sin resumen disponible.'}</p>
                </div>

                {seleccionada.data.pagina && (
                  <a href={seleccionada.data.pagina} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-azul text-white font-semibold text-sm hover:bg-azul/90 transition-colors shadow">
                    Ver artículo completo en Wikipedia
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/></svg>
                  </a>
                )}

                <button onClick={handleActualizar} disabled={cargando}
                  className="w-full py-2.5 rounded-xl border border-azul/30 text-azul font-medium text-sm hover:bg-azul/5 transition-colors disabled:opacity-50">
                  Actualizar información
                </button>
              </motion.div>
            )}

            <div className="mt-6 mb-4 bg-fondo rounded-xl px-4 py-3 text-xs text-texto-suave leading-relaxed">
              Información de referencia. No reemplaza el criterio médico. <span className="font-medium">Fuente: Wikipedia.</span>
            </div>
          </motion.div>
        ) : (
          <motion.div key="lista" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="px-4 pt-5 max-w-2xl mx-auto">
            {error && <div className="mb-4 bg-coral/10 border border-coral/30 rounded-xl px-4 py-3 text-sm text-coral">{error}</div>}

            {enfermedadesFiltradas.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-16 text-texto-suave">
                <Lumi size={80} estado="dormido" />
                <p className="text-sm">{busqueda ? `Sin resultados para "${busqueda}"` : 'No hay enfermedades cargadas.'}</p>
              </div>
            ) : (
              <>
                <p className="text-xs text-texto-suave mb-3">{enfermedadesFiltradas.length} enfermedades{busqueda ? ` · "${busqueda}"` : ''}</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {enfermedadesFiltradas.map(enfermedad => (
                    <motion.button key={enfermedad.id}
                      whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                      onClick={() => handleSeleccionar(enfermedad)}
                      className="text-left card hover:border-azul hover:shadow-md transition-all">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold text-texto leading-snug flex-1">{enfermedad.nombre}</span>
                        {enfermedad.data && <span title="Datos en caché" className="text-lumi text-base flex-shrink-0">⚡</span>}
                      </div>
                      {enfermedad.codigoCIE10 && (
                        <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-azul/10 text-azul text-xs font-medium">{enfermedad.codigoCIE10}</span>
                      )}
                      {enfermedad.ultimaActualizacion && (
                        <p className="mt-1.5 text-xs text-texto-suave">Act. {formatFecha(enfermedad.ultimaActualizacion)}</p>
                      )}
                    </motion.button>
                  ))}
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
