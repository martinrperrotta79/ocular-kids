import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import db from '../db/database';
import Lumi from '../components/characters/Lumi';

const GRUPOS = [
  { key: 'todos', label: 'Todos' },
  { key: 'Midriático/Ciclopléjico', label: 'Midriático' },
  { key: 'Antibiótico aminoglucósido', label: 'Antibiótico' },
  { key: 'Antibiótico fluoroquinolona', label: 'Fluoroquinolona' },
  { key: 'Corticoide ocular', label: 'Corticoide' },
  { key: 'Betabloqueante ocular', label: 'Glaucoma' },
  { key: 'Análogo de prostaglandina', label: 'Prostaglandina' },
  { key: 'Inhibidor de anhidrasa carbónica', label: 'Anhidrasa' },
  { key: 'Agonista alfa-2 adrenérgico', label: 'Alfa-2' },
  { key: 'Antihistamínico ocular', label: 'Alérgico' },
  { key: 'Antihistamínico / Estabilizador mastocitos', label: 'Antihist.' },
  { key: 'Lágrima artificial', label: 'Lágrima' },
  { key: 'AINE analgésico', label: 'AINE' },
  { key: 'Inhibidor de anhidrasa carbónica sistémico', label: 'Acetazolamida' },
  { key: 'Midriático simpaticomiméti­co', label: 'Fenilefrina' },
];

const GROUP_COLORS = {
  'Midriático/Ciclopléjico':                     { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' },
  'Midriático simpaticomiméti­co':               { bg: 'bg-violet-100', text: 'text-violet-700', border: 'border-violet-200' },
  'Midriático':                                  { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-200' },
  'Antibiótico aminoglucósido':                  { bg: 'bg-blue-100',   text: 'text-blue-700',   border: 'border-blue-200'   },
  'Antibiótico fluoroquinolona':                 { bg: 'bg-cyan-100',   text: 'text-cyan-700',   border: 'border-cyan-200'   },
  'Corticoide ocular':                           { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-200' },
  'Betabloqueante ocular':                       { bg: 'bg-teal-100',   text: 'text-teal-700',   border: 'border-teal-200'   },
  'Agonista alfa-2 adrenérgico':                 { bg: 'bg-teal-100',   text: 'text-teal-700',   border: 'border-teal-200'   },
  'Inhibidor de anhidrasa carbónica':            { bg: 'bg-teal-100',   text: 'text-teal-700',   border: 'border-teal-200'   },
  'Inhibidor de anhidrasa carbónica sistémico':  { bg: 'bg-teal-100',   text: 'text-teal-700',   border: 'border-teal-200'   },
  'Análogo de prostaglandina':                   { bg: 'bg-teal-100',   text: 'text-teal-700',   border: 'border-teal-200'   },
  'Antihistamínico ocular':                      { bg: 'bg-green-100',  text: 'text-green-700',  border: 'border-green-200'  },
  'Antihistamínico / Estabilizador mastocitos':  { bg: 'bg-green-100',  text: 'text-green-700',  border: 'border-green-200'  },
  'Lágrima artificial':                          { bg: 'bg-sky-100',    text: 'text-sky-700',    border: 'border-sky-200'    },
  'AINE analgésico':                             { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-200' },
};

function DrugCard({ med, index, isFav, onToggleFav }) {
  const [expanded, setExpanded] = useState(false);
  const colors = GROUP_COLORS[med.grupo] ?? { bg: 'bg-gray-100', text: 'text-gray-700', border: 'border-gray-200' };
  const comerciales = Array.isArray(med.nombreComercial)
    ? med.nombreComercial.join(', ')
    : med.nombreComercial ?? '';

  return (
    <motion.div className="card mb-3" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04, duration: 0.3 }} layout>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-bold text-texto leading-tight">{med.nombreGenerico}</h3>
            {med.requiereReceta && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-coral/10 text-coral border border-coral/20">Receta</span>
            )}
          </div>
          {comerciales && <p className="text-xs text-texto-suave mt-0.5">{comerciales}</p>}
          <div className="mt-1.5">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${colors.bg} ${colors.text} ${colors.border}`}>{med.grupo}</span>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={() => onToggleFav(med.id)} className="p-1.5 rounded-full hover:bg-lumi/20 transition-colors" title={isFav ? 'Quitar de favoritos' : 'Agregar a favoritos'}>
            <span className="text-lg leading-none">{isFav ? '⭐' : '☆'}</span>
          </button>
          <button onClick={() => setExpanded(v => !v)} className="p-1.5 rounded-full hover:bg-azul/10 transition-colors">
            <motion.span animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }} className="block text-azul text-lg leading-none">▾</motion.span>
          </button>
        </div>
      </div>

      {Array.isArray(med.indicaciones) && med.indicaciones.length > 0 && (
        <div className="mt-2">
          <p className="text-xs text-texto-suave font-semibold uppercase tracking-wide mb-1">Indicaciones</p>
          <div className="flex flex-wrap gap-1">
            {med.indicaciones.slice(0, expanded ? undefined : 3).map((ind, i) => (
              <span key={i} className="text-xs bg-azul/10 text-azul px-2 py-0.5 rounded-full">{ind}</span>
            ))}
            {!expanded && med.indicaciones.length > 3 && (
              <span className="text-xs text-texto-suave px-1">+{med.indicaciones.length - 3} más</span>
            )}
          </div>
        </div>
      )}

      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
            <div className="mt-3 pt-3 border-t border-borde space-y-3">
              {med.dosisPediatrica && (
                <div>
                  <p className="text-xs font-semibold text-texto-suave uppercase tracking-wide mb-1">Dosis pediátrica</p>
                  <p className="text-sm text-texto leading-relaxed bg-verde/10 rounded-xl px-3 py-2">{med.dosisPediatrica}</p>
                </div>
              )}
              {Array.isArray(med.presentaciones) && med.presentaciones.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-texto-suave uppercase tracking-wide mb-1">Presentaciones</p>
                  <ul className="space-y-0.5">
                    {med.presentaciones.map((p, i) => <li key={i} className="text-sm text-texto flex items-start gap-1.5"><span className="text-azul mt-0.5 shrink-0">•</span>{p}</li>)}
                  </ul>
                </div>
              )}
              {Array.isArray(med.contraindicaciones) && med.contraindicaciones.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-texto-suave uppercase tracking-wide mb-1">Contraindicaciones</p>
                  <ul className="space-y-0.5">
                    {med.contraindicaciones.map((c, i) => <li key={i} className="text-sm text-texto flex items-start gap-1.5"><span className="text-coral mt-0.5 shrink-0">✕</span>{c}</li>)}
                  </ul>
                </div>
              )}
              {Array.isArray(med.alertas) && med.alertas.length > 0 && (
                <div className="rounded-xl bg-coral/10 border border-coral/25 px-3 py-2.5">
                  <p className="text-xs font-bold text-coral uppercase tracking-wide mb-1.5">⚠️ Alertas</p>
                  <ul className="space-y-1">
                    {med.alertas.map((a, i) => <li key={i} className="text-sm text-coral flex items-start gap-1.5"><span className="shrink-0 mt-0.5">·</span>{a}</li>)}
                  </ul>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function Vademecum() {
  const navigate = useNavigate();
  const [medicamentos, setMedicamentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [grupoActivo, setGrupoActivo] = useState('todos');
  const [favoritos, setFavoritos] = useState(new Set());
  const [soloFavs, setSoloFavs] = useState(false);

  useEffect(() => {
    db.medicamentos.toArray()
      .then(meds => setMedicamentos(meds))
      .catch(e => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const toggleFav = useCallback(id => {
    setFavoritos(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const gruposDisponibles = useMemo(() => {
    const set = new Set(medicamentos.map(m => m.grupo).filter(Boolean));
    return GRUPOS.filter(g => g.key === 'todos' || set.has(g.key));
  }, [medicamentos]);

  const filtered = useMemo(() => {
    let result = medicamentos;
    if (soloFavs) result = result.filter(m => favoritos.has(m.id));
    if (grupoActivo !== 'todos') result = result.filter(m => m.grupo === grupoActivo);
    if (busqueda.trim()) {
      const q = busqueda.toLowerCase().trim();
      result = result.filter(m => {
        if (m.nombreGenerico?.toLowerCase().includes(q)) return true;
        if (Array.isArray(m.nombreComercial) && m.nombreComercial.some(c => c.toLowerCase().includes(q))) return true;
        if (typeof m.nombreComercial === 'string' && m.nombreComercial.toLowerCase().includes(q)) return true;
        if (Array.isArray(m.indicaciones) && m.indicaciones.some(ind => ind.toLowerCase().includes(q))) return true;
        return false;
      });
    }
    return [...result].sort((a, b) => {
      const aFav = favoritos.has(a.id) ? 0 : 1;
      const bFav = favoritos.has(b.id) ? 0 : 1;
      return aFav - bFav;
    });
  }, [medicamentos, busqueda, grupoActivo, favoritos, soloFavs]);

  return (
    <div className="min-h-screen bg-fondo pb-24">
      <div className="sticky top-0 z-30 bg-fondo/95 backdrop-blur-sm border-b border-borde">
        <div className="flex items-center gap-3 px-4 pt-4 pb-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-azul/10 shrink-0">
            <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-azul"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-extrabold text-texto leading-tight">Vademécum</h1>
            <p className="text-xs text-texto-suave">Medicamentos oftálmicos pediátricos</p>
          </div>
          <button onClick={() => setSoloFavs(v => !v)} className={`p-2 rounded-full transition-colors ${soloFavs ? 'bg-lumi/30' : 'hover:bg-lumi/10'}`}>
            <span className="text-xl leading-none">{soloFavs ? '⭐' : '☆'}</span>
          </button>
        </div>
        <div className="px-4 pb-3">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-texto-suave pointer-events-none">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="6" cy="6" r="5"/><path d="M15 15l-3.5-3.5"/></svg>
            </span>
            <input type="search" placeholder="Buscar por nombre, comercial o indicación..."
              value={busqueda} onChange={e => setBusqueda(e.target.value)}
              className="input-medico pl-9 w-full text-sm" />
          </div>
        </div>
        <div className="flex gap-2 px-4 pb-3 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          {gruposDisponibles.map(g => {
            const active = grupoActivo === g.key;
            const colors = g.key !== 'todos' ? GROUP_COLORS[g.key] : null;
            return (
              <button key={g.key} onClick={() => setGrupoActivo(g.key)}
                className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full border transition-all ${
                  active
                    ? colors ? `${colors.bg} ${colors.text} ${colors.border}` : 'bg-azul text-white border-azul'
                    : 'bg-white text-texto-suave border-borde hover:border-azul/40'
                }`}>
                {g.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-4 pt-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-4">
            <Lumi estado="pensando" size={80} />
            <p className="text-texto-suave text-sm">Cargando medicamentos...</p>
          </div>
        ) : filtered.length === 0 ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center justify-center py-16 gap-4 text-center">
            <Lumi estado="pensando" size={90} />
            <div>
              <p className="font-bold text-texto text-base">{soloFavs ? 'No hay favoritos aún' : 'Sin resultados'}</p>
              <p className="text-texto-suave text-sm mt-1">
                {soloFavs ? 'Marcá medicamentos con ☆ para guardarlos acá'
                  : busqueda ? `No encontré "${busqueda}" en el vademécum`
                  : 'No hay medicamentos en esta categoría'}
              </p>
            </div>
            {(busqueda || grupoActivo !== 'todos' || soloFavs) && (
              <button onClick={() => { setBusqueda(''); setGrupoActivo('todos'); setSoloFavs(false); }} className="btn-ghost text-sm">Limpiar filtros</button>
            )}
          </motion.div>
        ) : (
          <>
            <p className="text-xs text-texto-suave mb-3 font-medium">
              {filtered.length} medicamento{filtered.length !== 1 ? 's' : ''}{busqueda ? ` para "${busqueda}"` : ''}{grupoActivo !== 'todos' ? ` · ${gruposDisponibles.find(g => g.key === grupoActivo)?.label}` : ''}
            </p>
            <AnimatePresence mode="popLayout">
              {filtered.map((med, i) => (
                <DrugCard key={med.id ?? med.nombreGenerico} med={med} index={i} isFav={favoritos.has(med.id)} onToggleFav={toggleFav} />
              ))}
            </AnimatePresence>
          </>
        )}
      </div>
    </div>
  );
}
