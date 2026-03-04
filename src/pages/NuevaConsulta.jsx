import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import db from '../db/database';
import useStore from '../store/useStore';
import Lumi from '../components/characters/Lumi';

const TIPOS_CONSULTA = [
  { key: 'primera_vez', label: 'Primera Vez', icon: '🆕', desc: 'Paciente nuevo o patología nueva' },
  { key: 'control', label: 'Control', icon: '🔁', desc: 'Seguimiento de consulta anterior' },
];

const MOTIVOS_RAPIDOS = [
  'Control de ambliopía',
  'Control de estrabismo',
  'Refracción bajo cicloplejia',
  'Fondo de ojo con dilatación',
  'Control de glaucoma',
  'Conjuntivitis',
  'Obstrucción lagrimal',
  'Traumatismo ocular',
];

function formatFecha(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const hoy = new Date();
  const diff = Math.floor((hoy - d) / (1000 * 60 * 60 * 24));
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Ayer';
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

function calcEdad(fechaNacimiento) {
  if (!fechaNacimiento) return null;
  const diff = Date.now() - new Date(fechaNacimiento).getTime();
  const años = Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
  if (años === 0) {
    const meses = Math.floor(diff / (30 * 24 * 60 * 60 * 1000));
    return `${meses}m`;
  }
  return `${años}a`;
}

export default function NuevaConsulta() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const pacienteIdParam = searchParams.get('pacienteId');
  const { setConsultaActiva, clearResultadosConsulta } = useStore();

  const [paso, setPaso] = useState(pacienteIdParam ? 2 : 1);
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState(null);
  const [busqueda, setBusqueda] = useState('');
  const [pacientes, setPacientes] = useState([]);
  const [tipo, setTipo] = useState('primera_vez');
  const [motivo, setMotivo] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [fechaHora, setFechaHora] = useState(() => {
    const now = new Date();
    return now.toISOString().slice(0, 16);
  });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  // Cargar pacientes
  useEffect(() => {
    db.pacientes.orderBy('apellido').toArray().then(lista => setPacientes(lista));
  }, []);

  // Si viene con pacienteId en params, cargarlo
  useEffect(() => {
    if (pacienteIdParam) {
      db.pacientes.get(parseInt(pacienteIdParam)).then(p => {
        if (p) setPacienteSeleccionado(p);
      });
    }
  }, [pacienteIdParam]);

  const pacientesFiltrados = pacientes.filter(p => {
    const q = busqueda.toLowerCase();
    return (
      `${p.nombre} ${p.apellido}`.toLowerCase().includes(q) ||
      (p.dni && p.dni.includes(q))
    );
  });

  const handleSeleccionarPaciente = useCallback((p) => {
    setPacienteSeleccionado(p);
    setPaso(2);
    setBusqueda('');
  }, []);

  const handleGuardar = useCallback(async () => {
    if (!pacienteSeleccionado) return;
    if (!motivo.trim()) { setError('Ingresá el motivo de consulta.'); return; }
    setError('');
    setGuardando(true);

    try {
      const medico = await db.medico.toCollection().first();
      const nuevaConsulta = {
        pacienteId: pacienteSeleccionado.id,
        medicoId: medico?.id ?? null,
        fecha: new Date(fechaHora).toISOString(),
        tipo,
        motivo: motivo.trim(),
        observaciones: observaciones.trim(),
        diagnostico: '',
        indicaciones: '',
        estado: 'en_progreso',
        monto: 0,
      };
      const consultaId = await db.consultas.add(nuevaConsulta);
      const consultaCreada = { ...nuevaConsulta, id: consultaId };
      setConsultaActiva(consultaCreada);
      clearResultadosConsulta();
      navigate(`/consulta/${consultaId}`);
    } catch {
      setError('Error al guardar la consulta. Intentá de nuevo.');
    } finally {
      setGuardando(false);
    }
  }, [pacienteSeleccionado, tipo, motivo, observaciones, fechaHora, navigate, setConsultaActiva, clearResultadosConsulta]);

  return (
    <div className="min-h-screen bg-fondo pb-24">
      {/* Header */}
      <div className="bg-white border-b border-borde px-4 pt-6 pb-4 sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-fondo text-texto-suave">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="text-xl font-extrabold text-texto">Nueva Consulta</h1>
            <div className="flex gap-1 mt-1">
              {[1, 2].map(n => (
                <div key={n} className={`h-1 rounded-full transition-all ${paso >= n ? 'bg-azul w-6' : 'bg-borde w-4'}`} />
              ))}
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* Paso 1: Seleccionar paciente */}
        {paso === 1 && (
          <motion.div key="paso1" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} className="px-4 pt-5 max-w-2xl mx-auto">
            <p className="text-sm text-texto-suave mb-4">Buscá al paciente o creá uno nuevo.</p>

            <div className="relative mb-4">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-texto-suave" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
              </svg>
              <input
                type="text"
                value={busqueda}
                onChange={e => setBusqueda(e.target.value)}
                placeholder="Nombre, apellido o DNI..."
                className="input-medico pl-9 w-full text-sm"
                autoFocus
              />
            </div>

            {pacientesFiltrados.length === 0 && busqueda && (
              <div className="flex flex-col items-center gap-3 py-10">
                <Lumi size={64} estado="dormido" />
                <p className="text-sm text-texto-suave">Sin resultados para "{busqueda}"</p>
                <button
                  onClick={() => navigate('/pacientes?nuevo=1')}
                  className="btn-primary text-sm"
                >
                  + Crear paciente nuevo
                </button>
              </div>
            )}

            <div className="space-y-2">
              {pacientesFiltrados.map(p => (
                <motion.button
                  key={p.id}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleSeleccionarPaciente(p)}
                  className="w-full text-left card hover:border-azul transition-all flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-full bg-azul/15 text-azul font-extrabold flex items-center justify-center text-sm flex-shrink-0">
                    {p.nombre?.[0]?.toUpperCase()}{p.apellido?.[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-texto">{p.apellido}, {p.nombre}</p>
                    <p className="text-xs text-texto-suave">
                      {p.dni && `DNI ${p.dni} · `}
                      {calcEdad(p.fechaNacimiento) && `${calcEdad(p.fechaNacimiento)} · `}
                      Última: {formatFecha(p.updatedAt || p.createdAt)}
                    </p>
                  </div>
                  <svg className="w-4 h-4 text-texto-suave flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </motion.button>
              ))}
            </div>

            {pacientesFiltrados.length > 0 && (
              <div className="mt-4 flex justify-center">
                <button
                  onClick={() => navigate('/pacientes?nuevo=1')}
                  className="btn-ghost text-sm"
                >
                  + Crear paciente nuevo
                </button>
              </div>
            )}
          </motion.div>
        )}

        {/* Paso 2: Datos de la consulta */}
        {paso === 2 && (
          <motion.div key="paso2" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} className="px-4 pt-5 max-w-2xl mx-auto space-y-5">
            {/* Paciente seleccionado */}
            {pacienteSeleccionado && (
              <div className="card flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-azul/15 text-azul font-extrabold flex items-center justify-center text-sm flex-shrink-0">
                  {pacienteSeleccionado.nombre?.[0]?.toUpperCase()}{pacienteSeleccionado.apellido?.[0]?.toUpperCase()}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-texto">
                    {pacienteSeleccionado.apellido}, {pacienteSeleccionado.nombre}
                  </p>
                  <p className="text-xs text-texto-suave">
                    {calcEdad(pacienteSeleccionado.fechaNacimiento) && `${calcEdad(pacienteSeleccionado.fechaNacimiento)} · `}
                    {pacienteSeleccionado.dni && `DNI ${pacienteSeleccionado.dni}`}
                  </p>
                </div>
                {!pacienteIdParam && (
                  <button onClick={() => { setPaso(1); setPacienteSeleccionado(null); }} className="text-xs text-azul hover:underline">
                    Cambiar
                  </button>
                )}
              </div>
            )}

            {/* Tipo de consulta */}
            <div>
              <label className="block text-sm font-semibold text-texto mb-2">Tipo de consulta</label>
              <div className="grid grid-cols-2 gap-3">
                {TIPOS_CONSULTA.map(t => (
                  <button
                    key={t.key}
                    onClick={() => setTipo(t.key)}
                    className={`p-4 rounded-2xl border-2 text-left transition-all ${
                      tipo === t.key
                        ? 'border-azul bg-azul/5'
                        : 'border-borde bg-white hover:border-azul/40'
                    }`}
                  >
                    <span className="text-2xl">{t.icon}</span>
                    <p className="text-sm font-semibold text-texto mt-1">{t.label}</p>
                    <p className="text-xs text-texto-suave mt-0.5">{t.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Fecha y hora */}
            <div>
              <label className="block text-sm font-semibold text-texto mb-2">Fecha y hora</label>
              <input
                type="datetime-local"
                value={fechaHora}
                onChange={e => setFechaHora(e.target.value)}
                className="input-medico w-full text-sm"
              />
            </div>

            {/* Motivo */}
            <div>
              <label className="block text-sm font-semibold text-texto mb-2">Motivo de consulta *</label>
              <div className="flex flex-wrap gap-2 mb-2">
                {MOTIVOS_RAPIDOS.map(m => (
                  <button
                    key={m}
                    onClick={() => setMotivo(m)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      motivo === m
                        ? 'bg-azul text-white border-azul'
                        : 'bg-white text-texto-suave border-borde hover:border-azul'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <textarea
                value={motivo}
                onChange={e => { setMotivo(e.target.value); setError(''); }}
                placeholder="Describí el motivo de consulta..."
                rows={3}
                className="input-medico w-full text-sm resize-none"
              />
            </div>

            {/* Observaciones */}
            <div>
              <label className="block text-sm font-semibold text-texto mb-2">Observaciones previas (opcional)</label>
              <textarea
                value={observaciones}
                onChange={e => setObservaciones(e.target.value)}
                placeholder="Antecedentes relevantes, medicación actual..."
                rows={2}
                className="input-medico w-full text-sm resize-none"
              />
            </div>

            {error && (
              <div className="bg-coral/10 border border-coral/30 rounded-xl px-4 py-3 text-sm text-coral">
                {error}
              </div>
            )}

            <button
              onClick={handleGuardar}
              disabled={guardando}
              className="btn-primary w-full py-4 text-base disabled:opacity-50"
            >
              {guardando ? 'Guardando...' : 'Iniciar consulta →'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
