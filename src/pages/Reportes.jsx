import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import db from '../db/database';
import Lumi from '../components/characters/Lumi';

const COLORES = { azul: '#4D96FF', verde: '#6BCB77', lumi: '#FFD93D', coral: '#FF6B6B' };

const PERIODOS = [
  { key: 'semana',    label: 'Semana'    },
  { key: 'mes',       label: 'Mes'       },
  { key: 'trimestre', label: 'Trimestre' },
  { key: 'año',       label: 'Año'       },
];

function filtrarPorPeriodo(consultas, periodo) {
  const ahora = new Date();
  const inicio = new Date();
  if (periodo === 'semana') inicio.setDate(ahora.getDate() - 7);
  else if (periodo === 'mes') inicio.setMonth(ahora.getMonth() - 1);
  else if (periodo === 'trimestre') inicio.setMonth(ahora.getMonth() - 3);
  else inicio.setFullYear(ahora.getFullYear() - 1);
  return consultas.filter(c => new Date(c.fecha) >= inicio);
}

function SummaryCard({ titulo, valor, color, textColor, icon }) {
  return (
    <div className={`rounded-2xl border p-4 ${color}`}>
      <span className="text-lg">{icon}</span>
      <p className={`text-2xl font-bold mt-1 ${textColor}`}>{valor}</p>
      <p className="text-xs text-texto-suave mt-1">{titulo}</p>
    </div>
  );
}

export default function Reportes() {
  const navigate = useNavigate();
  const [consultas, setConsultas]   = useState([]);
  const [tests, setTests]           = useState([]);
  const [periodo, setPeriodo]       = useState('mes');
  const [pacientes, setPacientes]   = useState([]);
  const [cargando, setCargando]     = useState(true);

  useEffect(() => {
    const cargar = async () => {
      setCargando(true);
      const [consultasArr, testsArr, pacientesArr] = await Promise.all([
        db.consultas.toArray(),
        db.resultadosTests.toArray(),
        db.pacientes.toArray(),
      ]);
      setConsultas(consultasArr);
      setTests(testsArr);
      setPacientes(pacientesArr);
      setCargando(false);
    };
    cargar();
  }, []);

  const consultasPeriodo = useMemo(() => filtrarPorPeriodo(consultas, periodo), [consultas, periodo]);

  const datosSemanales = useMemo(() => {
    const semanas = {};
    consultas.forEach(c => {
      const fecha = new Date(c.fecha);
      const sem = `${fecha.getDate().toString().padStart(2,'0')}/${(fecha.getMonth()+1).toString().padStart(2,'0')}`;
      semanas[sem] = (semanas[sem] || 0) + 1;
    });
    return Object.entries(semanas).slice(-8).map(([sem, total]) => ({ semana: sem, consultas: total }));
  }, [consultas]);

  const distribucionTipo = useMemo(() => {
    const primeraVez = consultasPeriodo.filter(c => c.tipo === 'primera_vez').length;
    const control    = consultasPeriodo.filter(c => c.tipo === 'control').length;
    const resultado  = [];
    if (primeraVez > 0) resultado.push({ name: 'Primera vez', value: primeraVez });
    if (control > 0)    resultado.push({ name: 'Control',     value: control    });
    return resultado;
  }, [consultasPeriodo]);

  const testsMasRealizados = useMemo(() => {
    const conteo = {};
    tests.forEach(t => {
      const tipo = t.tipoTest || 'Desconocido';
      conteo[tipo] = (conteo[tipo] || 0) + 1;
    });
    return Object.entries(conteo).sort((a, b) => b[1] - a[1]).slice(0, 6)
      .map(([tipo, cantidad]) => ({ tipo, cantidad }));
  }, [tests]);

  const pacientesUnicos  = useMemo(() => new Set(consultasPeriodo.map(c => c.pacienteId)).size, [consultasPeriodo]);
  const pacientesNuevos  = useMemo(() => consultasPeriodo.filter(c => c.tipo === 'primera_vez').length, [consultasPeriodo]);
  const ingresosEstimados = useMemo(() => consultasPeriodo.reduce((acc, c) => acc + (c.monto || 0), 0), [consultasPeriodo]);

  const consultasRecientes = useMemo(() =>
    [...consultas].sort((a, b) => new Date(b.fecha) - new Date(a.fecha)).slice(0, 5)
      .map(c => {
        const p = pacientes.find(px => px.id === c.pacienteId);
        return { ...c, nombrePaciente: p ? `${p.nombre} ${p.apellido}` : 'Paciente' };
      }),
    [consultas, pacientes]
  );

  if (cargando) return (
    <div className="min-h-screen bg-fondo flex items-center justify-center">
      <Lumi size={80} estado="pensando" />
    </div>
  );

  if (consultas.length === 0) return (
    <div className="min-h-screen bg-fondo flex flex-col items-center justify-center gap-6 px-6">
      <Lumi size={120} estado="dormido" />
      <h2 className="text-xl font-semibold text-texto">Sin datos aún</h2>
      <p className="text-texto-suave max-w-xs text-center">Las consultas que registres aparecerán acá.</p>
      <button onClick={() => navigate('/consulta/nueva')} className="btn-primary">Registrar primera consulta</button>
    </div>
  );

  return (
    <div className="min-h-screen bg-fondo pb-24">
      {/* Header */}
      <div className="bg-white px-4 pt-12 pb-4 border-b border-borde sticky top-0 z-10">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="p-2 text-texto-suave">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
          </button>
          <h1 className="text-2xl font-extrabold text-texto">Reportes</h1>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {PERIODOS.map(p => (
            <button key={p.key} onClick={() => setPeriodo(p.key)}
              className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all ${periodo === p.key ? 'bg-azul text-white shadow-md' : 'bg-borde text-texto-suave'}`}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-5">
        {/* Cards */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="grid grid-cols-2 gap-3">
          <SummaryCard titulo="Total consultas" valor={consultasPeriodo.length} color="bg-azul/10 border-azul/20" textColor="text-azul" icon="📋" />
          <SummaryCard titulo="Pacientes atendidos" valor={pacientesUnicos} color="bg-verde/10 border-verde/20" textColor="text-verde-dark" icon="👤" />
          <SummaryCard titulo="Nuevos / Controles" valor={`${pacientesNuevos} / ${consultasPeriodo.length - pacientesNuevos}`} color="bg-lumi/10 border-lumi/20" textColor="text-yellow-700" icon="🆚" />
          <SummaryCard titulo="Ingresos estimados" valor={`$${ingresosEstimados.toLocaleString('es-AR')}`} color="bg-coral/10 border-coral/20" textColor="text-coral" icon="💰" />
        </motion.div>

        {/* Line chart */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card">
          <h2 className="text-base font-semibold text-texto mb-3">Consultas recientes</h2>
          {datosSemanales.length > 1 ? (
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={datosSemanales} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="semana" tick={{ fontSize: 10, fill: '#718096' }} />
                <YAxis tick={{ fontSize: 10, fill: '#718096' }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.1)' }} />
                <Line type="monotone" dataKey="consultas" stroke={COLORES.azul} strokeWidth={2.5} dot={{ r: 4, fill: COLORES.azul }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-texto-suave text-center py-8">Sin datos suficientes</p>}
        </motion.div>

        {/* Pie chart */}
        {distribucionTipo.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="card">
            <h2 className="text-base font-semibold text-texto mb-3">Distribución por tipo</h2>
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="55%" height={160}>
                <PieChart>
                  <Pie data={distribucionTipo} cx="50%" cy="50%" innerRadius={40} outerRadius={68} paddingAngle={3} dataKey="value">
                    {distribucionTipo.map((_, i) => <Cell key={i} fill={[COLORES.azul, COLORES.verde][i % 2]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, border: 'none' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-col gap-3">
                {distribucionTipo.map((entry, i) => (
                  <div key={entry.name} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: [COLORES.azul, COLORES.verde][i % 2] }} />
                    <div>
                      <p className="text-xs text-texto-suave">{entry.name}</p>
                      <p className="text-sm font-bold text-texto">{entry.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* Bar chart */}
        {testsMasRealizados.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="card">
            <h2 className="text-base font-semibold text-texto mb-3">Tests más realizados</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={testsMasRealizados} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10 }} allowDecimals={false} />
                <YAxis type="category" dataKey="tipo" tick={{ fontSize: 10 }} width={90} />
                <Tooltip contentStyle={{ borderRadius: 12, border: 'none' }} />
                <Bar dataKey="cantidad" fill={COLORES.lumi} radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        )}

        {/* Recientes */}
        {consultasRecientes.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="card">
            <h2 className="text-base font-semibold text-texto mb-3">Últimas consultas</h2>
            <div className="space-y-3">
              {consultasRecientes.map((c, i) => (
                <div key={c.id ?? i} className="flex items-center gap-3 p-3 rounded-xl bg-fondo">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0" style={{ backgroundColor: COLORES.azul }}>
                    {(c.nombrePaciente?.[0] ?? '?').toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-texto truncate">{c.nombrePaciente}</p>
                    <p className="text-xs text-texto-suave truncate">{c.motivo || 'Sin motivo registrado'}</p>
                  </div>
                  <span className="text-xs text-texto-suave flex-shrink-0">
                    {c.fecha ? new Date(c.fecha).toLocaleDateString('es-AR', { day:'2-digit', month:'short' }) : '—'}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
