import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import db from '../db/database';
import useStore from '../store/useStore';
import Lumi from '../components/characters/Lumi';

function formatFecha(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('es-AR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function SeccionCard({ titulo, children, icon }) {
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-base">{icon}</span>
        <h3 className="text-sm font-semibold text-texto-suave uppercase tracking-wide">{titulo}</h3>
      </div>
      {children}
    </div>
  );
}

function FilaDato({ label, valor, mono }) {
  if (!valor) return null;
  return (
    <div className="flex flex-col gap-0.5 mb-2 last:mb-0">
      <span className="text-xs text-texto-suave">{label}</span>
      <span className={`text-sm text-texto leading-snug ${mono ? 'font-mono' : ''}`}>{valor}</span>
    </div>
  );
}

function BadgeEstado({ estado }) {
  const map = {
    en_progreso: { label: 'En progreso', cls: 'bg-lumi/20 text-yellow-800' },
    completada: { label: 'Completada', cls: 'bg-verde/15 text-verde-dark' },
    cancelada: { label: 'Cancelada', cls: 'bg-coral/10 text-coral' },
  };
  const { label, cls } = map[estado] || { label: estado, cls: 'bg-borde text-texto-suave' };
  return <span className={`px-3 py-1 rounded-full text-xs font-semibold ${cls}`}>{label}</span>;
}

export default function DetalleConsulta() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { setConsultaActiva } = useStore();

  const [consulta, setConsulta] = useState(null);
  const [paciente, setPaciente] = useState(null);
  const [tests, setTests] = useState([]);
  const [prestaciones, setPrestaciones] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [editando, setEditando] = useState(false);
  const [diagnostico, setDiagnostico] = useState('');
  const [indicaciones, setIndicaciones] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    const cargar = async () => {
      setCargando(true);
      try {
        const consultaId = parseInt(id);
        const [c, t, p, pg] = await Promise.all([
          db.consultas.get(consultaId),
          db.resultadosTests.where('consultaId').equals(consultaId).toArray(),
          db.prestaciones.where('consultaId').equals(consultaId).toArray(),
          db.pagos.where('consultaId').equals(consultaId).toArray(),
        ]);
        if (!c) { navigate(-1); return; }
        setConsulta(c);
        setDiagnostico(c.diagnostico || '');
        setIndicaciones(c.indicaciones || '');
        setTests(t);
        setPrestaciones(p);
        setPagos(pg);

        if (c.pacienteId) {
          const px = await db.pacientes.get(c.pacienteId);
          setPaciente(px || null);
        }
      } finally {
        setCargando(false);
      }
    };
    cargar();
  }, [id, navigate]);

  async function handleGuardarEdicion() {
    setGuardando(true);
    try {
      await db.consultas.update(parseInt(id), {
        diagnostico: diagnostico.trim(),
        indicaciones: indicaciones.trim(),
        estado: 'completada',
      });
      setConsulta(prev => ({ ...prev, diagnostico, indicaciones, estado: 'completada' }));
      setEditando(false);
    } finally {
      setGuardando(false);
    }
  }

  if (cargando) return (
    <div className="min-h-screen bg-fondo flex items-center justify-center">
      <Lumi size={80} estado="pensando" />
    </div>
  );

  if (!consulta) return null;

  const totalPrestaciones = prestaciones.reduce((acc, p) => acc + (p.coseguro || 0) + (p.montoParticular || 0), 0);
  const totalPagado = pagos.filter(pg => pg.estado === 'pagado').reduce((acc, pg) => acc + (pg.monto || 0), 0);

  return (
    <div className="min-h-screen bg-fondo pb-24">
      {/* Header */}
      <div className="bg-white border-b border-borde px-4 pt-6 pb-4 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-fondo text-texto-suave">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <h1 className="text-xl font-extrabold text-texto">
                {consulta.tipo === 'primera_vez' ? 'Primera Vez' : 'Control'}
              </h1>
              <p className="text-xs text-texto-suave capitalize">{formatFecha(consulta.fecha)}</p>
            </div>
          </div>
          <BadgeEstado estado={consulta.estado} />
        </div>
      </div>

      <div className="px-4 pt-5 max-w-2xl mx-auto space-y-4">
        {/* Paciente */}
        {paciente && (
          <motion.button
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => navigate(`/pacientes/${paciente.id}`)}
            className="w-full card flex items-center gap-3 hover:border-azul transition-all text-left"
          >
            <div className="w-10 h-10 rounded-full bg-azul/15 text-azul font-extrabold flex items-center justify-center text-sm">
              {paciente.nombre?.[0]}{paciente.apellido?.[0]}
            </div>
            <div>
              <p className="text-sm font-semibold text-texto">{paciente.apellido}, {paciente.nombre}</p>
              <p className="text-xs text-texto-suave">{paciente.dni && `DNI ${paciente.dni}`}</p>
            </div>
            <svg className="w-4 h-4 text-texto-suave ml-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </motion.button>
        )}

        {/* Motivo */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <SeccionCard titulo="Motivo" icon="📋">
            <p className="text-sm text-texto leading-relaxed">{consulta.motivo || 'Sin motivo registrado.'}</p>
            {consulta.observaciones && (
              <p className="text-xs text-texto-suave mt-2">{consulta.observaciones}</p>
            )}
          </SeccionCard>
        </motion.div>

        {/* Tests realizados */}
        {tests.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <SeccionCard titulo="Tests realizados" icon="🔬">
              <div className="space-y-2">
                {tests.map((t, i) => (
                  <div key={t.id ?? i} className="flex items-start justify-between gap-3 p-2 rounded-xl bg-fondo">
                    <div>
                      <p className="text-xs font-semibold text-texto">{t.tipoTest}</p>
                      {t.resultado && (
                        <p className="text-xs text-texto-suave mt-0.5 font-mono">
                          {typeof t.resultado === 'object' ? JSON.stringify(t.resultado) : t.resultado}
                        </p>
                      )}
                    </div>
                    <span className="text-xs text-texto-suave flex-shrink-0">
                      {t.fecha ? new Date(t.fecha).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' }) : ''}
                    </span>
                  </div>
                ))}
              </div>
            </SeccionCard>
          </motion.div>
        )}

        {/* Diagnóstico e indicaciones */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <div className="card space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span>🩺</span>
                <h3 className="text-sm font-semibold text-texto-suave uppercase tracking-wide">Diagnóstico e indicaciones</h3>
              </div>
              <button
                onClick={() => setEditando(e => !e)}
                className="text-xs text-azul font-medium hover:underline"
              >
                {editando ? 'Cancelar' : 'Editar'}
              </button>
            </div>

            {editando ? (
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-texto-suave block mb-1">Diagnóstico</label>
                  <textarea
                    value={diagnostico}
                    onChange={e => setDiagnostico(e.target.value)}
                    placeholder="Diagnóstico principal..."
                    rows={3}
                    className="input-medico w-full text-sm resize-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-texto-suave block mb-1">Indicaciones / Plan terapéutico</label>
                  <textarea
                    value={indicaciones}
                    onChange={e => setIndicaciones(e.target.value)}
                    placeholder="Indicaciones, recetas, derivaciones..."
                    rows={4}
                    className="input-medico w-full text-sm resize-none"
                  />
                </div>
                <button onClick={handleGuardarEdicion} disabled={guardando} className="btn-primary w-full disabled:opacity-50">
                  {guardando ? 'Guardando...' : 'Guardar y completar consulta'}
                </button>
              </div>
            ) : (
              <>
                {consulta.diagnostico ? (
                  <p className="text-sm text-texto leading-relaxed">{consulta.diagnostico}</p>
                ) : (
                  <p className="text-sm text-texto-suave italic">Sin diagnóstico aún. Editá para completar.</p>
                )}
                {consulta.indicaciones && (
                  <div className="mt-3 p-3 bg-fondo rounded-xl">
                    <p className="text-xs font-semibold text-texto-suave mb-1">Indicaciones</p>
                    <p className="text-sm text-texto leading-relaxed">{consulta.indicaciones}</p>
                  </div>
                )}
              </>
            )}
          </div>
        </motion.div>

        {/* Prestaciones y cobro */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <SeccionCard titulo="Cobro" icon="💰">
            {prestaciones.length === 0 ? (
              <p className="text-sm text-texto-suave">Sin prestaciones registradas.</p>
            ) : (
              <div className="space-y-2 mb-3">
                {prestaciones.map((p, i) => (
                  <div key={p.id ?? i} className="flex items-center justify-between text-sm">
                    <span className="text-texto">{p.descripcion}</span>
                    <span className="font-semibold text-texto">
                      ${((p.coseguro || 0) + (p.montoParticular || 0)).toLocaleString('es-AR')}
                    </span>
                  </div>
                ))}
                <div className="border-t border-borde pt-2 flex justify-between text-sm font-semibold">
                  <span>Total</span>
                  <span className="text-azul">${totalPrestaciones.toLocaleString('es-AR')}</span>
                </div>
                {totalPagado > 0 && (
                  <div className="flex justify-between text-xs text-verde-dark">
                    <span>Pagado</span>
                    <span>${totalPagado.toLocaleString('es-AR')}</span>
                  </div>
                )}
              </div>
            )}
            <button
              onClick={() => navigate(`/consulta/${id}/cobro`)}
              className="w-full py-2.5 rounded-xl border border-azul/30 text-azul font-medium text-sm hover:bg-azul/5 transition-colors"
            >
              {prestaciones.length > 0 ? 'Ver / editar cobro' : 'Registrar cobro'}
            </button>
          </SeccionCard>
        </motion.div>

        {/* Acciones */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="flex flex-col gap-3">
          <button
            onClick={() => { setConsultaActiva(consulta); navigate('/chat'); }}
            className="w-full py-3 rounded-2xl bg-lumi/20 text-yellow-800 font-semibold text-sm hover:bg-lumi/30 transition-colors"
          >
            🤖 Consultar a Lumi IA
          </button>

          {paciente?.tutores?.length > 0 && (
            <button
              onClick={() => window.open(`https://wa.me/549${paciente.tutores[0].telefono}`, '_blank')}
              className="w-full py-3 rounded-2xl bg-verde/10 text-verde-dark font-semibold text-sm hover:bg-verde/20 transition-colors"
            >
              💬 WhatsApp al tutor
            </button>
          )}
        </motion.div>
      </div>
    </div>
  );
}
