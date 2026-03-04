import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import db from '../db/database';
import Lumi from '../components/characters/Lumi';

// ── Helpers de fecha ──────────────────────────────────────────────────────
function isoFecha(date) {
  return date.toISOString().slice(0, 10);
}

function addDias(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function nombreDia(date) {
  return date.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '');
}

function labelFecha(date) {
  const hoy = new Date();
  if (isoFecha(date) === isoFecha(hoy)) return 'Hoy';
  if (isoFecha(date) === isoFecha(addDias(hoy, 1))) return 'Mañana';
  if (isoFecha(date) === isoFecha(addDias(hoy, -1))) return 'Ayer';
  return date.toLocaleDateString('es-AR', { weekday: 'long', day: '2-digit', month: 'long' });
}

const TIPOS_TURNO = {
  primera_vez: { label: 'Primera vez', color: 'bg-azul/15 text-azul border-azul/30' },
  control: { label: 'Control', color: 'bg-verde/15 text-verde-dark border-verde/30' },
  urgencia: { label: 'Urgencia', color: 'bg-coral/15 text-coral border-coral/30' },
  procedimiento: { label: 'Procedimiento', color: 'bg-lumi/20 text-yellow-800 border-lumi/40' },
};

const HORAS_DIA = Array.from({ length: 11 }, (_, i) => `${(8 + i).toString().padStart(2, '0')}:00`);

// ── Modal nuevo turno ─────────────────────────────────────────────────────
function ModalNuevoTurno({ fecha, horaInicial, onGuardar, onCerrar }) {
  const [pacientes, setPacientes] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [pacSeleccionado, setPacSeleccionado] = useState(null);
  const [tipo, setTipo] = useState('primera_vez');
  const [hora, setHora] = useState(horaInicial || '09:00');
  const [duracion, setDuracion] = useState(30);
  const [nota, setNota] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    db.pacientes.orderBy('apellido').toArray().then(setPacientes);
  }, []);

  const filtrados = useMemo(() => {
    if (!busqueda.trim()) return pacientes.slice(0, 6);
    const q = busqueda.toLowerCase();
    return pacientes.filter(p =>
      `${p.nombre} ${p.apellido}`.toLowerCase().includes(q) || (p.dni && p.dni.includes(q))
    ).slice(0, 6);
  }, [pacientes, busqueda]);

  async function handleGuardar() {
    if (!pacSeleccionado) return;
    setGuardando(true);
    try {
      const fechaHora = `${fecha}T${hora}:00`;
      const id = await db.turnos.add({
        pacienteId: pacSeleccionado.id,
        fecha: fechaHora,
        hora,
        tipo,
        duracion,
        estado: 'programado',
        nota: nota.trim(),
      });
      onGuardar({
        id,
        pacienteId: pacSeleccionado.id,
        fecha: fechaHora,
        hora,
        tipo,
        duracion,
        estado: 'programado',
        nota: nota.trim(),
        _paciente: pacSeleccionado,
      });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40"
      onClick={e => { if (e.target === e.currentTarget) onCerrar(); }}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        className="w-full max-w-lg bg-white rounded-t-3xl p-6 pb-[env(safe-area-inset-bottom,24px)] space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-texto">Nuevo turno</h2>
          <button onClick={onCerrar} className="p-2 rounded-full hover:bg-fondo text-texto-suave">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Búsqueda paciente */}
        {!pacSeleccionado ? (
          <div>
            <label className="text-xs text-texto-suave block mb-1">Paciente *</label>
            <input
              type="text"
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre o DNI..."
              className="input-medico w-full text-sm"
              autoFocus
            />
            <div className="mt-2 space-y-1 max-h-48 overflow-y-auto">
              {filtrados.map(p => (
                <button
                  key={p.id}
                  onClick={() => { setPacSeleccionado(p); setBusqueda(''); }}
                  className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-azul/5 text-sm flex items-center gap-2"
                >
                  <div className="w-7 h-7 rounded-full bg-azul/10 text-azul font-bold flex items-center justify-center text-xs flex-shrink-0">
                    {p.nombre?.[0]}{p.apellido?.[0]}
                  </div>
                  <div>
                    <span className="font-semibold text-texto">{p.apellido}, {p.nombre}</span>
                    {p.dni && <span className="text-texto-suave ml-2 text-xs">DNI {p.dni}</span>}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-azul/5 rounded-xl px-3 py-2.5">
            <div className="w-8 h-8 rounded-full bg-azul/15 text-azul font-bold flex items-center justify-center text-xs flex-shrink-0">
              {pacSeleccionado.nombre?.[0]}{pacSeleccionado.apellido?.[0]}
            </div>
            <p className="flex-1 text-sm font-semibold text-texto">{pacSeleccionado.apellido}, {pacSeleccionado.nombre}</p>
            <button onClick={() => setPacSeleccionado(null)} className="text-xs text-azul hover:underline">Cambiar</button>
          </div>
        )}

        {/* Hora y duración */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-texto-suave block mb-1">Hora</label>
            <input type="time" value={hora} onChange={e => setHora(e.target.value)} className="input-medico w-full text-sm" />
          </div>
          <div>
            <label className="text-xs text-texto-suave block mb-1">Duración: {duracion} min</label>
            <input type="range" min="15" max="90" step="15" value={duracion} onChange={e => setDuracion(Number(e.target.value))} className="w-full mt-2" />
          </div>
        </div>

        {/* Tipo */}
        <div>
          <label className="text-xs text-texto-suave block mb-2">Tipo</label>
          <div className="flex flex-wrap gap-2">
            {Object.entries(TIPOS_TURNO).map(([k, v]) => (
              <button
                key={k}
                onClick={() => setTipo(k)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${tipo === k ? v.color : 'bg-white text-texto-suave border-borde'}`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        {/* Nota */}
        <div>
          <label className="text-xs text-texto-suave block mb-1">Nota (opcional)</label>
          <input type="text" value={nota} onChange={e => setNota(e.target.value)} placeholder="Ej: viene con mamá" className="input-medico w-full text-sm" />
        </div>

        <button onClick={handleGuardar} disabled={!pacSeleccionado || guardando} className="btn-primary w-full disabled:opacity-50">
          {guardando ? 'Guardando...' : 'Guardar turno'}
        </button>
      </motion.div>
    </motion.div>
  );
}

// ── Tarjeta de turno ────────────────────────────────────────────────────────
function TarjetaTurno({ turno, paciente, onMarcarAtendido, onNavegar }) {
  const config = TIPOS_TURNO[turno.tipo] || TIPOS_TURNO.control;
  const atendido = turno.estado === 'atendido';
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`w-full p-3 rounded-xl border ${atendido ? 'opacity-60' : ''} ${config.color}`}
    >
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <span className="text-xs font-bold">{turno.hora}</span>
            <span className="text-xs opacity-60">· {turno.duracion}min</span>
          </div>
          <button
            onClick={onNavegar}
            className="text-sm font-semibold mt-0.5 truncate block hover:underline text-left w-full"
          >
            {paciente ? `${paciente.apellido}, ${paciente.nombre}` : 'Paciente'}
          </button>
          {turno.nota && <p className="text-xs opacity-70 mt-0.5 truncate">{turno.nota}</p>}
        </div>
        <button
          onClick={onMarcarAtendido}
          className={`flex-shrink-0 w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all ${
            atendido ? 'bg-current border-current text-white' : 'border-current bg-transparent'
          }`}
        >
          {atendido && (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          )}
        </button>
      </div>
    </motion.div>
  );
}

// ── Componente principal ────────────────────────────────────────────────────
export default function AgendaPage() {
  const navigate = useNavigate();
  const [fechaActiva, setFechaActiva] = useState(new Date());
  const [turnos, setTurnos] = useState([]);
  const [pacientes, setPacientes] = useState({});
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [horaModal, setHoraModal] = useState(null);

  // Semana visible: 7 días desde el lunes de la semana actual
  const semana = useMemo(() => {
    const lunes = new Date(fechaActiva);
    const dia = lunes.getDay() || 7;
    lunes.setDate(lunes.getDate() - dia + 1);
    lunes.setHours(0, 0, 0, 0);
    return Array.from({ length: 7 }, (_, i) => addDias(lunes, i));
  }, [fechaActiva]);

  useEffect(() => {
    const cargar = async () => {
      setCargando(true);
      const inicio = isoFecha(semana[0]);
      const fin = isoFecha(addDias(semana[6], 1));
      const todos = await db.turnos.toArray();
      const rango = todos.filter(t => {
        const f = isoFecha(new Date(t.fecha));
        return f >= inicio && f < fin;
      });
      setTurnos(rango);

      const ids = [...new Set(rango.map(t => t.pacienteId).filter(Boolean))];
      const pacs = await db.pacientes.bulkGet(ids);
      const mapa = {};
      pacs.forEach(p => { if (p) mapa[p.id] = p; });
      setPacientes(mapa);
      setCargando(false);
    };
    cargar();
  }, [semana]);

  const turnosDia = useMemo(() => {
    const f = isoFecha(fechaActiva);
    return turnos
      .filter(t => isoFecha(new Date(t.fecha)) === f)
      .sort((a, b) => a.hora.localeCompare(b.hora));
  }, [turnos, fechaActiva]);

  const conteoSemana = useMemo(() => {
    const c = {};
    semana.forEach(d => {
      const f = isoFecha(d);
      c[f] = turnos.filter(t => isoFecha(new Date(t.fecha)) === f).length;
    });
    return c;
  }, [semana, turnos]);

  const handleNuevoTurno = useCallback((turnoCreado) => {
    setTurnos(prev => [...prev, turnoCreado]);
    if (turnoCreado._paciente) {
      setPacientes(prev => ({ ...prev, [turnoCreado._paciente.id]: turnoCreado._paciente }));
    }
    setModalAbierto(false);
    setHoraModal(null);
  }, []);

  const marcarAtendido = useCallback(async (turno) => {
    const nuevoEstado = turno.estado === 'atendido' ? 'programado' : 'atendido';
    await db.turnos.update(turno.id, { estado: nuevoEstado });
    setTurnos(prev => prev.map(t => t.id === turno.id ? { ...t, estado: nuevoEstado } : t));
  }, []);

  return (
    <div className="min-h-screen bg-fondo pb-24">
      {/* Header */}
      <div className="bg-white border-b border-borde px-4 pt-10 pb-3 sticky top-0 z-10">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-xl font-extrabold text-texto">Agenda</h1>
          <button onClick={() => setModalAbierto(true)} className="btn-primary text-sm px-4 py-2">
            + Turno
          </button>
        </div>

        {/* Navegación de semana */}
        <div className="flex items-center justify-between mb-2">
          <button onClick={() => setFechaActiva(d => addDias(d, -7))} className="p-2 rounded-full hover:bg-fondo text-texto-suave">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button onClick={() => setFechaActiva(new Date())} className="text-xs font-semibold text-texto-suave px-3 py-1 rounded-full border border-borde hover:bg-fondo">
            {semana[0].toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })} – {semana[6].toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })}
          </button>
          <button onClick={() => setFechaActiva(d => addDias(d, 7))} className="p-2 rounded-full hover:bg-fondo text-texto-suave">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Strip de días */}
        <div className="grid grid-cols-7 gap-1">
          {semana.map(dia => {
            const f = isoFecha(dia);
            const esActivo = f === isoFecha(fechaActiva);
            const esHoy = f === isoFecha(new Date());
            const cnt = conteoSemana[f] || 0;
            return (
              <button
                key={f}
                onClick={() => setFechaActiva(dia)}
                className={`flex flex-col items-center py-1.5 rounded-xl transition-all ${
                  esActivo ? 'bg-azul text-white' : 'hover:bg-fondo'
                }`}
              >
                <span className={`text-[10px] font-medium uppercase ${esActivo ? 'text-white/70' : 'text-texto-suave'}`}>
                  {nombreDia(dia)}
                </span>
                <span className={`text-sm font-extrabold mt-0.5 ${!esActivo && esHoy ? 'text-azul' : esActivo ? 'text-white' : 'text-texto'}`}>
                  {dia.getDate()}
                </span>
                {cnt > 0 && (
                  <span className={`text-[9px] font-bold mt-0.5 ${esActivo ? 'text-white/80' : 'text-azul'}`}>
                    {cnt}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Contenido del día */}
      <div className="px-4 pt-4 max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-texto capitalize">{labelFecha(fechaActiva)}</h2>
          {turnosDia.length > 0 && (
            <span className="text-xs text-texto-suave">
              {turnosDia.filter(t => t.estado === 'atendido').length}/{turnosDia.length} atendidos
            </span>
          )}
        </div>

        {cargando ? (
          <div className="flex justify-center py-12">
            <Lumi size={60} estado="pensando" />
          </div>
        ) : turnosDia.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-14">
            <Lumi size={80} estado="dormido" />
            <p className="text-sm text-texto-suave">Sin turnos para este día.</p>
            <button onClick={() => setModalAbierto(true)} className="btn-ghost text-sm">
              + Agregar turno
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {HORAS_DIA.map(hora => {
              const turnosHora = turnosDia.filter(t => t.hora === hora);
              return (
                <div key={hora} className="flex gap-3 items-start">
                  <span className="text-xs text-texto-suave w-10 pt-3.5 flex-shrink-0">{hora}</span>
                  <div className="flex-1 space-y-1">
                    {turnosHora.length > 0 ? (
                      turnosHora.map(t => (
                        <TarjetaTurno
                          key={t.id}
                          turno={t}
                          paciente={pacientes[t.pacienteId]}
                          onMarcarAtendido={() => marcarAtendido(t)}
                          onNavegar={() => {
                            if (t.pacienteId) navigate(`/pacientes/${t.pacienteId}`);
                          }}
                        />
                      ))
                    ) : (
                      <button
                        onClick={() => { setHoraModal(hora); setModalAbierto(true); }}
                        className="w-full h-9 rounded-lg border border-dashed border-borde hover:border-azul/40 hover:bg-azul/3 transition-all"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal nuevo turno */}
      <AnimatePresence>
        {modalAbierto && (
          <ModalNuevoTurno
            fecha={isoFecha(fechaActiva)}
            horaInicial={horaModal}
            onGuardar={handleNuevoTurno}
            onCerrar={() => { setModalAbierto(false); setHoraModal(null); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
