import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import db from '../db/database';
import Lumi from '../components/characters/Lumi';

function calcEdad(fechaNac) {
  if (!fechaNac) return '—';
  const hoy = new Date();
  const nac = new Date(fechaNac);
  const diffMs = hoy - nac;
  const años = Math.floor(diffMs / (365.25 * 24 * 60 * 60 * 1000));
  if (años < 1) {
    const meses = Math.floor(diffMs / (30.4 * 24 * 60 * 60 * 1000));
    if (meses < 1) return `${Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000))} sem`;
    return `${meses} mes${meses > 1 ? 'es' : ''}`;
  }
  return `${años} año${años > 1 ? 's' : ''}`;
}

const TABS = [
  { id: 'datos',      label: 'Datos',     emoji: '👤' },
  { id: 'tutores',    label: 'Tutores',   emoji: '👨‍👩‍👧' },
  { id: 'coberturas', label: 'Coberturas',emoji: '🏥' },
  { id: 'historia',   label: 'Historia',  emoji: '📋' },
  { id: 'acuerdos',   label: 'Acuerdos',  emoji: '📄' },
];

const RELACION_OPTIONS = ['Madre', 'Padre', 'Tutor/a legal', 'Abuelo/a', 'Otro'];
const ESTADO_COBERTURA = ['activa', 'vencida', 'a verificar'];

function estadoBadgeClass(estado) {
  if (estado === 'activa') return 'bg-verde text-white';
  if (estado === 'vencida') return 'bg-coral text-white';
  return 'bg-yellow-400 text-white';
}

function sexoBadge(sexo) {
  if (!sexo) return null;
  const map = {
    M: { label: 'Masculino', cls: 'bg-azul text-white' },
    F: { label: 'Femenino',  cls: 'bg-coral text-white' },
    X: { label: 'No binario', cls: 'bg-purple-400 text-white' },
  };
  const s = map[sexo] || { label: sexo, cls: 'bg-gray-300 text-gray-700' };
  return <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${s.cls}`}>{s.label}</span>;
}

function BottomSheet({ title, onClose, onGuardar, children }) {
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl z-50 shadow-2xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mt-3 mb-1" />
        <div className="px-4 pb-2 pt-1 flex items-center justify-between">
          <h2 className="font-extrabold text-texto text-lg">{title}</h2>
          <button onClick={onClose} className="text-texto-suave p-2 rounded-full">
            <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div className="px-4 pb-4 max-h-[70vh] overflow-y-auto">
          {children}
          <div className="pt-4">
            <button onClick={onGuardar} className="w-full bg-azul text-white font-bold py-3 rounded-2xl text-base">Guardar</button>
          </div>
        </div>
      </motion.div>
    </>
  );
}

function SectionCard({ title, children }) {
  return (
    <div className="card">
      {title && <h3 className="text-xs font-extrabold text-texto-suave uppercase tracking-wider mb-3">{title}</h3>}
      {children}
    </div>
  );
}

function CampoEditable({ label, value, editando, onChange, placeholder, type = 'text', inputMode }) {
  return (
    <div>
      {label && <label className="text-xs font-semibold text-texto-suave block mb-1">{label}</label>}
      {editando
        ? <input type={type} inputMode={inputMode} value={value || ''} onChange={e => onChange(e.target.value)}
            placeholder={placeholder || label}
            className="w-full border border-borde rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-azul" />
        : <p className="text-sm text-texto font-medium">{value || <span className="text-texto-suave">—</span>}</p>
      }
    </div>
  );
}

function CampoEditableTextarea({ label, value, editando, onChange, placeholder }) {
  return (
    <div>
      {label && <label className="text-xs font-semibold text-texto-suave block mb-1">{label}</label>}
      {editando
        ? <textarea value={value || ''} onChange={e => onChange(e.target.value)} placeholder={placeholder}
            rows={3} className="w-full border border-borde rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-azul resize-none" />
        : <p className="text-sm text-texto whitespace-pre-wrap">{value || <span className="text-texto-suave">—</span>}</p>
      }
    </div>
  );
}

function InputField({ label, value, onChange, type = 'text', placeholder, min, max, inputMode }) {
  return (
    <div>
      <label className="text-xs font-semibold text-texto-suave mb-1 block">{label}</label>
      <input type={type} inputMode={inputMode} value={value || ''} onChange={e => onChange(e.target.value)}
        placeholder={placeholder || label} min={min} max={max}
        className="input-medico w-full text-sm" />
    </div>
  );
}

function EmptyState({ emoji, mensaje }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      <span className="text-5xl">{emoji}</span>
      <p className="text-sm text-texto-suave max-w-xs">{mensaje}</p>
    </div>
  );
}

/* ===== TABS ===== */
function TabDatos({ paciente, formPaciente, setFormPaciente, editando, setEditando, guardarPaciente, saving }) {
  const fp = formPaciente;
  const set = (k, v) => setFormPaciente(prev => ({ ...prev, [k]: v }));
  const PATOLOGIAS = ['Diabetes', 'Hipotiroidismo', 'Cardiopatía congénita', 'Síndrome de Down', 'Prematurez', 'Anemia', 'Epilepsia', 'Asma', 'Otra'];

  return (
    <div className="p-4 space-y-4">
      <div className="flex justify-end">
        {editando
          ? <div className="flex gap-2">
              <button onClick={() => setEditando(false)} className="btn-ghost text-sm px-4 py-2">Cancelar</button>
              <button onClick={guardarPaciente} disabled={saving}
                className="btn-primary text-sm px-4 py-2 disabled:opacity-60">
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          : <button onClick={() => setEditando(true)}
              className="btn-ghost text-sm px-4 py-2 border border-azul text-azul font-semibold rounded-xl flex items-center gap-1">
              ✏️ Editar
            </button>
        }
      </div>

      <SectionCard title="Datos personales">
        <div className="grid grid-cols-2 gap-3">
          <CampoEditable label="Nombre" value={fp.nombre} editando={editando} onChange={v => set('nombre', v)} />
          <CampoEditable label="Apellido" value={fp.apellido} editando={editando} onChange={v => set('apellido', v)} />
          <CampoEditable label="DNI" value={fp.dni} editando={editando} onChange={v => set('dni', v)} />
          <div>
            <label className="text-xs font-semibold text-texto-suave block mb-1">Fecha de nac.</label>
            {editando
              ? <input type="date" value={fp.fechaNacimiento || ''} onChange={e => set('fechaNacimiento', e.target.value)}
                  className="w-full border border-borde rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-azul" />
              : <p className="text-sm text-texto font-medium">{fp.fechaNacimiento || '—'}</p>
            }
          </div>
          <div className="col-span-2">
            <label className="text-xs font-semibold text-texto-suave block mb-1">Sexo</label>
            {editando
              ? <select value={fp.sexo || ''} onChange={e => set('sexo', e.target.value)}
                  className="w-full border border-borde rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-azul">
                  <option value="">Sin especificar</option>
                  <option value="M">Masculino</option>
                  <option value="F">Femenino</option>
                  <option value="X">No binario</option>
                </select>
              : <div>{sexoBadge(fp.sexo) || <span className="text-sm text-texto-suave">Sin especificar</span>}</div>
            }
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Antecedentes neonatales">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-texto">Prematurez</span>
            {editando
              ? <input type="number" placeholder="Semanas" value={fp.prematurez || ''} onChange={e => set('prematurez', e.target.value)}
                  className="w-36 border border-borde rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-lumi" min="22" max="36" />
              : <span className="text-sm text-texto">{fp.prematurez ? `${fp.prematurez} sem` : <span className="text-texto-suave">No</span>}</span>
            }
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-texto">Peso al nacer</span>
            {editando
              ? <input type="number" placeholder="Gramos" value={fp.pesoNacer || ''} onChange={e => set('pesoNacer', e.target.value)}
                  className="w-36 border border-borde rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-lumi" min="300" max="6000" />
              : <span className="text-sm text-texto">{fp.pesoNacer ? `${fp.pesoNacer} g` : <span className="text-texto-suave">No registrado</span>}</span>
            }
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Patologías sistémicas">
        {editando
          ? <div className="flex flex-wrap gap-2">
              {PATOLOGIAS.map(pat => {
                const activa = Array.isArray(fp.patologiasSistemicas) && fp.patologiasSistemicas.includes(pat);
                return (
                  <button key={pat} onClick={() => {
                    const arr = Array.isArray(fp.patologiasSistemicas) ? fp.patologiasSistemicas : [];
                    set('patologiasSistemicas', activa ? arr.filter(p => p !== pat) : [...arr, pat]);
                  }} className={`text-xs px-3 py-1.5 rounded-full font-semibold border transition-all ${activa ? 'bg-coral text-white border-coral' : 'border-borde text-texto-suave'}`}>
                    {pat}
                  </button>
                );
              })}
            </div>
          : <div className="flex flex-wrap gap-2">
              {Array.isArray(fp.patologiasSistemicas) && fp.patologiasSistemicas.length > 0
                ? fp.patologiasSistemicas.map(p => <span key={p} className="text-xs px-3 py-1.5 rounded-full bg-coral text-white font-semibold">{p}</span>)
                : <span className="text-sm text-texto-suave">Sin patologías registradas</span>
              }
            </div>
        }
      </SectionCard>

      <SectionCard title="Medicación crónica"><CampoEditableTextarea value={fp.medicacionCronica} editando={editando} onChange={v => set('medicacionCronica', v)} placeholder="Describí la medicación crónica..." /></SectionCard>
      <SectionCard title="Cirugías previas"><CampoEditableTextarea value={fp.cirugiasPrevias} editando={editando} onChange={v => set('cirugiasPrevias', v)} placeholder="Describí las cirugías previas..." /></SectionCard>
      <SectionCard title="Antecedentes familiares"><CampoEditableTextarea value={fp.antFamiliares} editando={editando} onChange={v => set('antFamiliares', v)} placeholder="Antecedentes oculares o sistémicos de la familia..." /></SectionCard>
      <SectionCard title="Médico derivante"><CampoEditable value={fp.derivante} editando={editando} onChange={v => set('derivante', v)} placeholder="Nombre del médico derivante" /></SectionCard>
      <SectionCard title="Observaciones generales"><CampoEditableTextarea value={fp.observaciones} editando={editando} onChange={v => set('observaciones', v)} placeholder="Cualquier nota relevante..." /></SectionCard>
    </div>
  );
}

function TabTutores({ tutores, onAgregar, onEliminar }) {
  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-base font-bold text-texto">Tutores / Responsables</h2>
        <button onClick={onAgregar} className="btn-primary text-sm px-4 py-2 flex items-center gap-1">+ Agregar</button>
      </div>
      {tutores.length === 0 ? <EmptyState emoji="👨‍👩‍👧" mensaje="No hay tutores registrados para este paciente." />
        : tutores.map(t => {
            const waLink = t.telefono ? `https://wa.me/549${t.telefono.replace(/\D/g, '')}` : null;
            return (
              <div key={t.id} className="card">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-lumi text-gray-700">{t.relacion}</span>
                    <p className="font-bold text-texto text-base mt-1">{t.nombre} {t.apellido}</p>
                    {t.dni && <p className="text-xs text-texto-suave mt-0.5">DNI: {t.dni}</p>}
                    {t.telefono && (
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm text-texto">📞 {t.telefono}</span>
                        {waLink && <a href={waLink} target="_blank" rel="noopener noreferrer" className="text-xs bg-verde text-white font-bold px-2 py-0.5 rounded-full">WhatsApp</a>}
                      </div>
                    )}
                    {t.email && <p className="text-sm text-texto mt-0.5">✉️ {t.email}</p>}
                  </div>
                  <button onClick={() => onEliminar(t.id)} className="ml-3 text-coral p-2 rounded-full" aria-label="Eliminar">
                    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>
                  </button>
                </div>
              </div>
            );
          })
      }
    </div>
  );
}

function TabCoberturas({ coberturas, onAgregar, onEliminar }) {
  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-base font-bold text-texto">Coberturas de salud</h2>
        <button onClick={onAgregar} className="btn-primary text-sm px-4 py-2 flex items-center gap-1">+ Agregar</button>
      </div>
      {coberturas.length === 0 ? <EmptyState emoji="🏥" mensaje="No hay coberturas registradas." />
        : coberturas.map(c => (
            <div key={c.id} className="card">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${estadoBadgeClass(c.estado)}`}>{c.estado}</span>
                    <span className="text-xs text-texto-suave uppercase font-semibold">{c.tipo}</span>
                  </div>
                  <p className="font-bold text-texto text-base">{c.osNombre || 'Sin nombre'}</p>
                  {c.plan && <p className="text-sm text-texto-suave mt-0.5">Plan: {c.plan}</p>}
                  {c.nroAfiliado && <p className="text-xs text-texto-suave mt-0.5">Afiliado: {c.nroAfiliado}</p>}
                  {c.porcentajeCobertura && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex-1 bg-gray-100 rounded-full h-2"><div className="bg-verde h-2 rounded-full" style={{ width: `${Math.min(c.porcentajeCobertura, 100)}%` }} /></div>
                      <span className="text-xs font-bold text-verde">{c.porcentajeCobertura}%</span>
                    </div>
                  )}
                </div>
                <button onClick={() => onEliminar(c.id)} className="ml-3 text-coral p-2 rounded-full" aria-label="Eliminar">
                  <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>
                </button>
              </div>
            </div>
          ))
      }
    </div>
  );
}

function TabHistoria({ consultas, pacienteId, navigate }) {
  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-base font-bold text-texto">Historia clínica</h2>
        <button onClick={() => navigate(`/consulta/nueva?pacienteId=${pacienteId}`)} className="btn-verde text-sm px-4 py-2 flex items-center gap-1">+ Nueva consulta</button>
      </div>
      {consultas.length === 0 ? <EmptyState emoji="📋" mensaje="Todavía no hay consultas registradas para este paciente." />
        : consultas.map(c => {
            const fecha = c.fecha ? new Date(c.fecha).toLocaleDateString('es-AR', { day:'2-digit', month:'short', year:'numeric' }) : '—';
            const estadoCls = c.estado === 'finalizada' ? 'bg-verde text-white' : c.estado === 'pendiente' ? 'bg-yellow-400 text-white' : 'bg-gray-200 text-gray-600';
            return (
              <button key={c.id} onClick={() => navigate(`/consulta/${c.id}`)}
                className="w-full text-left card hover:border-azul transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-semibold text-texto-suave">{fecha}</span>
                      {c.estado && <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${estadoCls}`}>{c.estado}</span>}
                    </div>
                    {c.motivo && <p className="font-bold text-texto text-sm">{c.motivo}</p>}
                    {c.diagnostico && <p className="text-xs text-texto-suave mt-0.5 line-clamp-2">{c.diagnostico}</p>}
                  </div>
                  <svg className="text-borde ml-2 mt-1" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>
                </div>
              </button>
            );
          })
      }
    </div>
  );
}

function TabAcuerdos({ consentimientos }) {
  return (
    <div className="p-4 space-y-3">
      <h2 className="text-base font-bold text-texto mb-1">Consentimientos informados</h2>
      {consentimientos.length === 0
        ? <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
            <span className="text-5xl">📄</span>
            <p className="text-sm text-texto-suave max-w-xs">Los consentimientos informados firmados aparecerán acá una vez que los generes desde una consulta.</p>
          </div>
        : consentimientos.map(co => (
            <div key={co.id} className="card">
              <p className="font-bold text-texto text-sm">{co.tipo || 'Consentimiento'}</p>
              <p className="text-xs text-texto-suave mt-1">{co.fecha ? new Date(co.fecha).toLocaleDateString('es-AR') : '—'}</p>
            </div>
          ))
      }
    </div>
  );
}

/* ===== MAIN ===== */
export default function FichaPaciente() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tabActiva, setTabActiva] = useState('datos');
  const [prevTab, setPrevTab] = useState('datos');
  const [paciente, setPaciente] = useState(null);
  const [tutores, setTutores] = useState([]);
  const [coberturas, setCoberturas] = useState([]);
  const [consultas, setConsultas] = useState([]);
  const [consentimientos, setConsentimientos] = useState([]);
  const [editando, setEditando] = useState(false);
  const [formPaciente, setFormPaciente] = useState({});
  const [showTutorSheet, setShowTutorSheet] = useState(false);
  const [showCoberturaSheet, setShowCoberturaSheet] = useState(false);
  const [formTutor, setFormTutor] = useState({ relacion: 'Madre', nombre: '', apellido: '', dni: '', telefono: '', email: '' });
  const [formCobertura, setFormCobertura] = useState({ tipo: 'OS', osNombre: '', plan: '', nroAfiliado: '', estado: 'activa', porcentajeCobertura: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const tabIndex = t => TABS.findIndex(x => x.id === t);

  useEffect(() => {
    async function cargar() {
      try {
        setLoading(true);
        const pid = parseInt(id);
        const [p, ts, cs, cons] = await Promise.all([
          db.pacientes.get(pid),
          db.tutores.where('pacienteId').equals(pid).toArray(),
          db.coberturas.where('pacienteId').equals(pid).toArray(),
          db.consultas.where('pacienteId').equals(pid).toArray(),
        ]);
        if (!p) { setError('Paciente no encontrado'); return; }
        setPaciente(p);
        setFormPaciente({ ...p });
        setTutores(ts);
        setCoberturas(cs);
        setConsultas(cons.sort((a, b) => new Date(b.fecha) - new Date(a.fecha)));
        if (db.consentimientos) {
          const co = await db.consentimientos.where('pacienteId').equals(pid).toArray();
          setConsentimientos(co);
        }
      } catch (e) {
        setError('Error al cargar el paciente');
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    cargar();
  }, [id]);

  function cambiarTab(t) { setPrevTab(tabActiva); setTabActiva(t); }

  async function guardarPaciente() {
    try {
      setSaving(true);
      await db.pacientes.update(paciente.id, formPaciente);
      setPaciente({ ...paciente, ...formPaciente });
      setEditando(false);
    } catch (e) { console.error(e); } finally { setSaving(false); }
  }

  async function guardarTutor() {
    const pid = parseInt(id);
    const nuevo = { ...formTutor, pacienteId: pid };
    const newId = await db.tutores.add(nuevo);
    setTutores([...tutores, { ...nuevo, id: newId }]);
    setShowTutorSheet(false);
    setFormTutor({ relacion: 'Madre', nombre: '', apellido: '', dni: '', telefono: '', email: '' });
  }

  async function eliminarTutor(tid) {
    if (!window.confirm('¿Eliminar este tutor?')) return;
    await db.tutores.delete(tid);
    setTutores(tutores.filter(t => t.id !== tid));
  }

  async function guardarCobertura() {
    const pid = parseInt(id);
    const nueva = { ...formCobertura, pacienteId: pid };
    const newId = await db.coberturas.add(nueva);
    setCoberturas([...coberturas, { ...nueva, id: newId }]);
    setShowCoberturaSheet(false);
    setFormCobertura({ tipo: 'OS', osNombre: '', plan: '', nroAfiliado: '', estado: 'activa', porcentajeCobertura: '' });
  }

  async function eliminarCobertura(cid) {
    if (!window.confirm('¿Eliminar esta cobertura?')) return;
    await db.coberturas.delete(cid);
    setCoberturas(coberturas.filter(c => c.id !== cid));
  }

  const initiales = paciente ? `${(paciente.nombre || '?')[0]}${(paciente.apellido || '?')[0]}`.toUpperCase() : '??';
  const nombreCompleto = paciente ? `${paciente.nombre} ${paciente.apellido}` : '';
  const direction = tabIndex(tabActiva) > tabIndex(prevTab) ? 1 : -1;

  if (loading) return (
    <div className="min-h-screen bg-fondo flex flex-col items-center justify-center gap-4">
      <Lumi size={80} estado="pensando" />
      <p className="text-texto-suave text-sm">Cargando ficha...</p>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-fondo flex flex-col items-center justify-center gap-4">
      <Lumi size={80} estado="dormido" />
      <p className="text-coral font-semibold">{error}</p>
      <button onClick={() => navigate(-1)} className="btn-ghost">Volver</button>
    </div>
  );

  return (
    <div className="min-h-screen bg-fondo flex flex-col" style={{ paddingBottom: 'calc(4rem + env(safe-area-inset-bottom))' }}>
      {/* Header */}
      <div className="bg-white border-b border-borde px-4">
        <div className="flex items-center gap-3 py-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-fondo -ml-2">
            <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="w-12 h-12 rounded-full bg-lumi flex items-center justify-center font-bold text-lg flex-shrink-0 shadow-sm">
              <span className="text-gray-700">{initiales}</span>
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-extrabold text-texto leading-tight truncate">{nombreCompleto}</h1>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs bg-azul text-white font-semibold px-2 py-0.5 rounded-full">{calcEdad(paciente?.fechaNacimiento)}</span>
                {sexoBadge(paciente?.sexo)}
              </div>
            </div>
          </div>
        </div>
        <div className="flex gap-0 border-t border-borde overflow-x-auto -mx-4 px-2">
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => cambiarTab(tab.id)}
              className={`flex-shrink-0 flex flex-col items-center gap-0.5 px-3 py-2 text-xs font-semibold transition-all border-b-2 ${tabActiva === tab.id ? 'border-azul text-azul' : 'border-transparent text-texto-suave'}`}>
              <span className="text-base">{tab.emoji}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-hidden relative">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tabActiva}
            initial={{ x: direction * 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: direction * -40, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="absolute inset-0 overflow-y-auto">
            {tabActiva === 'datos' && <TabDatos paciente={paciente} formPaciente={formPaciente} setFormPaciente={setFormPaciente} editando={editando} setEditando={setEditando} guardarPaciente={guardarPaciente} saving={saving} />}
            {tabActiva === 'tutores' && <TabTutores tutores={tutores} onAgregar={() => setShowTutorSheet(true)} onEliminar={eliminarTutor} />}
            {tabActiva === 'coberturas' && <TabCoberturas coberturas={coberturas} onAgregar={() => setShowCoberturaSheet(true)} onEliminar={eliminarCobertura} />}
            {tabActiva === 'historia' && <TabHistoria consultas={consultas} pacienteId={id} navigate={navigate} />}
            {tabActiva === 'acuerdos' && <TabAcuerdos consentimientos={consentimientos} />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Sheets */}
      <AnimatePresence>
        {showTutorSheet && (
          <BottomSheet title="Nuevo Tutor" onClose={() => setShowTutorSheet(false)} onGuardar={guardarTutor}>
            <div className="space-y-3 pt-2">
              <div>
                <label className="text-xs font-semibold text-texto-suave mb-1 block">Relación</label>
                <select value={formTutor.relacion} onChange={e => setFormTutor({...formTutor, relacion: e.target.value})} className="input-medico w-full text-sm">
                  {RELACION_OPTIONS.map(r => <option key={r}>{r}</option>)}
                </select>
              </div>
              <InputField label="Nombre" value={formTutor.nombre} onChange={v => setFormTutor({...formTutor, nombre: v})} />
              <InputField label="Apellido" value={formTutor.apellido} onChange={v => setFormTutor({...formTutor, apellido: v})} />
              <InputField label="DNI" value={formTutor.dni} onChange={v => setFormTutor({...formTutor, dni: v})} inputMode="numeric" />
              <InputField label="Teléfono" value={formTutor.telefono} onChange={v => setFormTutor({...formTutor, telefono: v})} type="tel" placeholder="Ej: 1154321234" />
              <InputField label="Email" value={formTutor.email} onChange={v => setFormTutor({...formTutor, email: v})} type="email" />
            </div>
          </BottomSheet>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCoberturaSheet && (
          <BottomSheet title="Nueva Cobertura" onClose={() => setShowCoberturaSheet(false)} onGuardar={guardarCobertura}>
            <div className="space-y-3 pt-2">
              <div>
                <label className="text-xs font-semibold text-texto-suave mb-1 block">Tipo</label>
                <select value={formCobertura.tipo} onChange={e => setFormCobertura({...formCobertura, tipo: e.target.value})} className="input-medico w-full text-sm">
                  <option value="OS">Obra Social</option>
                  <option value="prepaga">Prepaga</option>
                  <option value="particular">Particular</option>
                </select>
              </div>
              <InputField label="Nombre de la OS / Prepaga" value={formCobertura.osNombre} onChange={v => setFormCobertura({...formCobertura, osNombre: v})} />
              <InputField label="Plan" value={formCobertura.plan} onChange={v => setFormCobertura({...formCobertura, plan: v})} />
              <InputField label="Nro. de Afiliado" value={formCobertura.nroAfiliado} onChange={v => setFormCobertura({...formCobertura, nroAfiliado: v})} />
              <div>
                <label className="text-xs font-semibold text-texto-suave mb-1 block">Estado</label>
                <select value={formCobertura.estado} onChange={e => setFormCobertura({...formCobertura, estado: e.target.value})} className="input-medico w-full text-sm">
                  {ESTADO_COBERTURA.map(e => <option key={e}>{e}</option>)}
                </select>
              </div>
              <InputField label="Cobertura (%)" value={formCobertura.porcentajeCobertura} onChange={v => setFormCobertura({...formCobertura, porcentajeCobertura: v})} type="number" min="0" max="100" />
            </div>
          </BottomSheet>
        )}
      </AnimatePresence>
    </div>
  );
}
