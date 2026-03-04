import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Lumi from '../components/characters/Lumi';
import useStore from '../store/useStore';
import db from '../db/database';

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.4, ease: 'easeOut' }
  })
};

const ACCESOS_RAPIDOS = [
  { to: '/herramientas/linterna', emoji: '🔦', label: 'Linterna', color: '#1A1A2E', textColor: 'white' },
  { to: '/herramientas/agudeza', emoji: '👁️', label: 'Agudeza', color: '#EFF6FF', textColor: '#2D3748' },
  { to: '/herramientas/colores', emoji: '🦋', label: 'Colores', color: '#F0FFF4', textColor: '#2D3748' },
  { to: '/herramientas/motilidad', emoji: '⭐', label: 'Motilidad', color: '#FFFBEB', textColor: '#2D3748' },
  { to: '/herramientas/cover-test', emoji: '🐒', label: 'Cover Test', color: '#FFF0F0', textColor: '#2D3748' },
  { to: '/herramientas/campo-visual', emoji: '🐝', label: 'Campo Visual', color: '#FFFBEB', textColor: '#2D3748' },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { medico, deferredInstallPrompt, setDeferredInstallPrompt } = useStore();
  const [turnosHoy, setTurnosHoy] = useState([]);
  const [totalPacientes, setTotalPacientes] = useState(0);
  const [lumiEstado, setLumiEstado] = useState('feliz');

  useEffect(() => {
    cargarDatos();
    // Escuchar el evento de instalación PWA
    const handler = (e) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const cargarDatos = async () => {
    try {
      const hoy = new Date().toISOString().split('T')[0];
      const turnos = await db.turnos
        .where('fecha')
        .equals(hoy)
        .toArray();
      setTurnosHoy(turnos);

      const count = await db.pacientes.count();
      setTotalPacientes(count);
    } catch (e) {
      // DB puede no estar inicializada aún
    }
  };

  const instalarApp = async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const result = await deferredInstallPrompt.userChoice;
      setDeferredInstallPrompt(null);
    }
  };

  const horaDelDia = new Date().getHours();
  const saludo = horaDelDia < 12 ? 'Buenos días' : horaDelDia < 18 ? 'Buenas tardes' : 'Buenas noches';
  const nombreMedico = medico?.nombre?.split(' ')[0] ?? 'Doctor/a';

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto">
      {/* Banner de instalación PWA */}
      {deferredInstallPrompt && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card mb-4 flex items-center gap-3 border-2 border-lumi"
        >
          <span className="text-2xl">📱</span>
          <div className="flex-1">
            <p className="font-bold text-sm text-texto">Instalá OcularKids</p>
            <p className="text-xs text-texto-suave">¡Instalala en tu Samsung como una app!</p>
          </div>
          <button onClick={instalarApp} className="btn-primary text-sm px-4 py-2">
            Instalar
          </button>
        </motion.div>
      )}

      {/* Header — saludo con Lumi */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-6"
      >
        <div>
          <p className="text-texto-suave text-sm font-semibold">{saludo},</p>
          <h1 className="text-2xl font-extrabold text-texto">Dr. {nombreMedico} 👋</h1>
        </div>
        <Lumi
          estado={lumiEstado}
          size={72}
          onClick={() => setLumiEstado(prev =>
            ['feliz', 'sorprendido', 'curioso', 'celebrando'][
              (['feliz', 'sorprendido', 'curioso', 'celebrando'].indexOf(prev) + 1) % 4
            ]
          )}
        />
      </motion.div>

      {/* Stats rápidas */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        {[
          { label: 'Turnos hoy', valor: turnosHoy.length, color: '#4D96FF', emoji: '📅' },
          { label: 'Total pacientes', valor: totalPacientes, color: '#6BCB77', emoji: '👶' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            custom={i}
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            className="card"
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xl">{stat.emoji}</span>
              <span className="text-xs font-bold text-texto-suave uppercase tracking-wide">{stat.label}</span>
            </div>
            <p className="text-3xl font-extrabold" style={{ color: stat.color }}>{stat.valor}</p>
          </motion.div>
        ))}
      </div>

      {/* Acciones rápidas */}
      <motion.div
        custom={2}
        variants={cardVariants}
        initial="hidden"
        animate="visible"
        className="mb-6"
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-extrabold text-texto">Nueva consulta</h2>
        </div>
        <motion.button
          onClick={() => navigate('/pacientes')}
          whileTap={{ scale: 0.97 }}
          className="w-full btn-verde py-4 text-base font-extrabold flex items-center justify-center gap-3"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="white">
            <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
          </svg>
          Iniciar nueva consulta
        </motion.button>
      </motion.div>

      {/* Herramientas clínicas — acceso rápido */}
      <motion.section custom={3} variants={cardVariants} initial="hidden" animate="visible" className="mb-6">
        <h2 className="text-lg font-extrabold text-texto mb-3">Herramientas clínicas</h2>
        <div className="grid grid-cols-3 gap-3">
          {ACCESOS_RAPIDOS.map((item, i) => (
            <Link key={item.to} to={item.to}>
              <motion.div
                whileTap={{ scale: 0.92 }}
                className="rounded-2xl p-3 flex flex-col items-center gap-1.5 shadow-card"
                style={{ background: item.color }}
              >
                <span className="text-2xl">{item.emoji}</span>
                <span
                  className="text-xs font-bold text-center leading-tight"
                  style={{ color: item.textColor }}
                >
                  {item.label}
                </span>
              </motion.div>
            </Link>
          ))}
        </div>
      </motion.section>

      {/* Agenda del día */}
      {turnosHoy.length > 0 && (
        <motion.section custom={4} variants={cardVariants} initial="hidden" animate="visible" className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-extrabold text-texto">Agenda de hoy</h2>
            <Link to="/agenda" className="text-azul text-sm font-bold">Ver todo</Link>
          </div>
          <div className="space-y-2">
            {turnosHoy.slice(0, 5).map((turno) => (
              <div key={turno.id} className="card flex items-center gap-3">
                <div
                  className="w-2 h-10 rounded-full flex-shrink-0"
                  style={{
                    background: turno.tipo === 'primera-vez' ? '#4D96FF'
                      : turno.tipo === 'urgencia' ? '#FF6B6B'
                      : turno.tipo === 'procedimiento' ? '#FFD93D'
                      : '#6BCB77'
                  }}
                />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-texto truncate">{turno.pacienteNombre ?? 'Paciente'}</p>
                  <p className="text-xs text-texto-suave">{turno.hora} · {turno.tipo}</p>
                </div>
                <span className={`badge ${
                  turno.estado === 'presente' ? 'badge-normal'
                  : turno.estado === 'ausente' ? 'badge-patologico'
                  : 'badge-sospechoso'
                }`}>
                  {turno.estado}
                </span>
              </div>
            ))}
          </div>
        </motion.section>
      )}

      {/* Accesos secundarios */}
      <motion.section custom={5} variants={cardVariants} initial="hidden" animate="visible">
        <h2 className="text-lg font-extrabold text-texto mb-3">Recursos</h2>
        <div className="space-y-2">
          {[
            { to: '/atlas', emoji: '📚', label: 'Atlas de enfermedades', desc: 'Referencia clínica rápida' },
            { to: '/vademecum', emoji: '💊', label: 'Vademécum', desc: 'Medicamentos oftálmicos pediátricos' },
            { to: '/chat', emoji: '🤖', label: 'Consultá con Lumi IA', desc: 'Asistente clínico con IA' },
            { to: '/reportes', emoji: '📊', label: 'Reportes', desc: 'Facturación y estadísticas' },
          ].map((item) => (
            <Link key={item.to} to={item.to}>
              <motion.div
                whileTap={{ scale: 0.98 }}
                className="card flex items-center gap-4"
              >
                <span className="text-3xl">{item.emoji}</span>
                <div>
                  <p className="font-bold text-sm text-texto">{item.label}</p>
                  <p className="text-xs text-texto-suave">{item.desc}</p>
                </div>
                <svg className="ml-auto text-texto-suave flex-shrink-0" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                  <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/>
                </svg>
              </motion.div>
            </Link>
          ))}
        </div>
      </motion.section>
    </div>
  );
}
