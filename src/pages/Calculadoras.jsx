import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

// ─── Datos de medicamentos para calculadora de dosis ───────────────────────
const MEDICAMENTOS = [
  {
    id: 'ibuprofeno',
    nombre: 'Ibuprofeno',
    dosis: 10, // mg/kg/dosis
    dosisMax: 40, // mg/kg/día
    intervalo: '6-8 h',
    concentracion: 200 / 5, // mg/mL (suspensión 200mg/5mL)
    unidad: 'mg/kg',
    presentacion: 'Susp. 200 mg/5 mL',
    advertencia: 'No usar en < 3 meses. Máximo 40 mg/kg/día.',
    colorAlerta: 'lumi',
  },
  {
    id: 'paracetamol',
    nombre: 'Paracetamol',
    dosis: 15,
    dosisMax: 75,
    intervalo: '4-6 h',
    concentracion: 150 / 5,
    unidad: 'mg/kg',
    presentacion: 'Gotas 150 mg/mL o Susp. 160 mg/5 mL',
    advertencia: 'Máximo 5 dosis en 24 h.',
    colorAlerta: null,
  },
  {
    id: 'cetirizina',
    nombre: 'Cetirizina',
    dosis: 0.25,
    dosisMax: 10,
    intervalo: '24 h',
    concentracion: 5 / 5,
    unidad: 'mg/kg',
    presentacion: 'Jarabe 5 mg/5 mL',
    advertencia: 'Dosis máxima 10 mg/día. Desde 6 meses.',
    colorAlerta: null,
  },
  {
    id: 'prednisolona',
    nombre: 'Prednisolona oral',
    dosis: 1,
    dosisMax: 40,
    intervalo: '24 h (o div. 2 dosis)',
    concentracion: 15 / 5,
    unidad: 'mg/kg',
    presentacion: 'Susp. 15 mg/5 mL',
    advertencia: 'Usar la menor dosis efectiva. Consultar con especialista.',
    colorAlerta: 'coral',
  },
  {
    id: 'amoxicilina',
    nombre: 'Amoxicilina',
    dosis: 45,
    dosisMax: 90,
    intervalo: '8-12 h',
    concentracion: 250 / 5,
    unidad: 'mg/kg',
    presentacion: 'Susp. 250 mg/5 mL',
    advertencia: null,
    colorAlerta: null,
  },
];

// ─── Calculadora de refracción ─────────────────────────────────────────────
function calcEE(esfera, cilindro) {
  const e = parseFloat(esfera);
  const c = parseFloat(cilindro);
  if (isNaN(e) || isNaN(c)) return null;
  return (e + c / 2).toFixed(2);
}

function transponerCilindro(esfera, cilindro, eje) {
  const e = parseFloat(esfera);
  const c = parseFloat(cilindro);
  const ej = parseFloat(eje);
  if (isNaN(e) || isNaN(c) || isNaN(ej)) return null;
  const nuevoEje = ej >= 90 ? ej - 90 : ej + 90;
  return {
    esfera: (e + c).toFixed(2),
    cilindro: (-c).toFixed(2),
    eje: nuevoEje,
  };
}

// ─── Datos de ejemplo para ambliopía ───────────────────────────────────────
const HISTORIAL_DEMO = [
  { semana: 'Sem 1', horas: 3 },
  { semana: 'Sem 2', horas: 4 },
  { semana: 'Sem 3', horas: 2 },
  { semana: 'Sem 4', horas: 5 },
  { semana: 'Sem 5', horas: 4.5 },
  { semana: 'Sem 6', horas: 6 },
];

const TABS = [
  { key: 'dosis', label: 'Dosis', icon: '💊' },
  { key: 'refraccion', label: 'Refracción', icon: '👓' },
  { key: 'ambliopia', label: 'Ambliopía', icon: '🩹' },
];

// ─── Campo numérico ────────────────────────────────────────────────────────
function CampoNum({ label, value, onChange, placeholder, step = '0.25', min }) {
  return (
    <div>
      <label className="block text-xs text-texto-suave mb-1">{label}</label>
      <input
        type="number"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        step={step}
        min={min}
        className="input-medico w-full text-sm"
      />
    </div>
  );
}

// ─── Tab: Dosis ────────────────────────────────────────────────────────────
function TabDosis() {
  const [medId, setMedId] = useState('ibuprofeno');
  const [peso, setPeso] = useState('');

  const med = MEDICAMENTOS.find(m => m.id === medId);

  const resultado = useMemo(() => {
    const kg = parseFloat(peso);
    if (!med || isNaN(kg) || kg <= 0) return null;
    const mgDosis = +(kg * med.dosis).toFixed(1);
    const mgDiaMax = +(kg * med.dosisMax).toFixed(1);
    const mLDosis = +(mgDosis / med.concentracion).toFixed(1);
    return { mgDosis, mgDiaMax, mLDosis };
  }, [peso, med]);

  return (
    <div className="space-y-4">
      {/* Selector de medicamento */}
      <div>
        <label className="block text-xs text-texto-suave mb-2">Medicamento</label>
        <div className="flex flex-wrap gap-2">
          {MEDICAMENTOS.map(m => (
            <button
              key={m.id}
              onClick={() => setMedId(m.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                medId === m.id
                  ? 'bg-azul text-white border-azul shadow'
                  : 'bg-white text-texto-suave border-borde hover:border-azul'
              }`}
            >
              {m.nombre}
            </button>
          ))}
        </div>
      </div>

      {/* Peso */}
      <CampoNum
        label="Peso del paciente (kg)"
        value={peso}
        onChange={setPeso}
        placeholder="ej. 18"
        step="0.5"
        min="0"
      />

      {/* Presentación */}
      {med && (
        <div className="bg-fondo rounded-xl px-4 py-3 text-xs text-texto-suave">
          <span className="font-medium text-texto">Presentación:</span> {med.presentacion}
          &nbsp;·&nbsp;Intervalo: {med.intervalo}
        </div>
      )}

      {/* Resultado */}
      <AnimatePresence>
        {resultado && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="card border-azul/30 space-y-3"
          >
            <h3 className="text-sm font-semibold text-texto-suave uppercase tracking-wide">Resultado</h3>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-azul/10 rounded-xl py-3 px-2">
                <p className="text-2xl font-extrabold text-azul">{resultado.mgDosis}</p>
                <p className="text-xs text-texto-suave mt-0.5">mg / dosis</p>
              </div>
              <div className="bg-verde/10 rounded-xl py-3 px-2">
                <p className="text-2xl font-extrabold text-verde-dark">{resultado.mLDosis}</p>
                <p className="text-xs text-texto-suave mt-0.5">mL / dosis</p>
              </div>
              <div className="bg-coral/10 rounded-xl py-3 px-2">
                <p className="text-2xl font-extrabold text-coral">{resultado.mgDiaMax}</p>
                <p className="text-xs text-texto-suave mt-0.5">mg máx/día</p>
              </div>
            </div>
            <p className="text-xs text-texto-suave">
              Dosis: <strong>{med.dosis} mg/kg</strong> · Concentración: <strong>{med.concentracion.toFixed(1)} mg/mL</strong>
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Advertencia */}
      {med?.advertencia && (
        <div className={`rounded-xl px-4 py-3 text-xs font-medium ${
          med.colorAlerta === 'coral'
            ? 'bg-coral/10 text-coral border border-coral/30'
            : med.colorAlerta === 'lumi'
            ? 'bg-lumi/20 text-yellow-800 border border-lumi/40'
            : 'bg-fondo text-texto-suave border border-borde'
        }`}>
          ⚠️ {med.advertencia}
        </div>
      )}

      <p className="text-xs text-texto-suave text-center">Cálculo orientativo. Confirmar con ficha técnica.</p>
    </div>
  );
}

// ─── Tab: Refracción ────────────────────────────────────────────────────────
function TabRefraccion() {
  const [od, setOD] = useState({ esfera: '', cilindro: '', eje: '' });
  const [oi, setOI] = useState({ esfera: '', cilindro: '', eje: '' });
  const [adicion, setAdicion] = useState('');

  const eeOD = useMemo(() => calcEE(od.esfera, od.cilindro), [od]);
  const eeOI = useMemo(() => calcEE(oi.esfera, oi.cilindro), [oi]);
  const transpOD = useMemo(() => transponerCilindro(od.esfera, od.cilindro, od.eje), [od]);
  const transpOI = useMemo(() => transponerCilindro(oi.esfera, oi.cilindro, oi.eje), [oi]);

  const anisometropia = useMemo(() => {
    if (eeOD === null || eeOI === null) return null;
    return Math.abs(parseFloat(eeOD) - parseFloat(eeOI)).toFixed(2);
  }, [eeOD, eeOI]);

  function OjoForm({ label, val, onChange }) {
    return (
      <div>
        <p className="text-sm font-semibold text-texto mb-2">{label}</p>
        <div className="grid grid-cols-3 gap-2">
          <CampoNum label="Esfera" value={val.esfera} onChange={v => onChange({ ...val, esfera: v })} placeholder="+0.00" step="0.25" />
          <CampoNum label="Cilindro" value={val.cilindro} onChange={v => onChange({ ...val, cilindro: v })} placeholder="-0.00" step="0.25" />
          <CampoNum label="Eje (°)" value={val.eje} onChange={v => onChange({ ...val, eje: v })} placeholder="90" step="5" min="0" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <OjoForm label="Ojo Derecho (OD)" val={od} onChange={setOD} />
      <OjoForm label="Ojo Izquierdo (OI)" val={oi} onChange={setOI} />

      <CampoNum label="Adición (para lentes progresivos)" value={adicion} onChange={setAdicion} placeholder="+1.50" step="0.25" />

      {(eeOD !== null || eeOI !== null) && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card space-y-4">
          <h3 className="text-sm font-semibold text-texto-suave uppercase tracking-wide">Equivalente Esférico</h3>
          <div className="grid grid-cols-2 gap-3">
            {eeOD !== null && (
              <div className="bg-azul/10 rounded-xl py-3 text-center">
                <p className="text-xs text-texto-suave mb-1">OD</p>
                <p className="text-2xl font-extrabold text-azul">{eeOD > 0 ? `+${eeOD}` : eeOD}</p>
              </div>
            )}
            {eeOI !== null && (
              <div className="bg-verde/10 rounded-xl py-3 text-center">
                <p className="text-xs text-texto-suave mb-1">OI</p>
                <p className="text-2xl font-extrabold text-verde-dark">{eeOI > 0 ? `+${eeOI}` : eeOI}</p>
              </div>
            )}
          </div>

          {anisometropia !== null && (
            <div className={`rounded-xl px-4 py-2 text-sm font-semibold text-center ${
              parseFloat(anisometropia) >= 1.5
                ? 'bg-coral/10 text-coral border border-coral/30'
                : 'bg-verde/10 text-verde-dark'
            }`}>
              Anisometropía: {anisometropia} D
              {parseFloat(anisometropia) >= 1.5 && ' · ⚠️ Riesgo ambliopía'}
            </div>
          )}

          {adicion && !isNaN(parseFloat(adicion)) && eeOD !== null && (
            <div className="bg-lumi/10 rounded-xl px-4 py-2 text-sm text-yellow-800">
              <span className="font-semibold">Visión de cerca OD:</span>{' '}
              {(parseFloat(eeOD) + parseFloat(adicion)).toFixed(2)} D
            </div>
          )}
        </motion.div>
      )}

      {(transpOD || transpOI) && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card space-y-3">
          <h3 className="text-sm font-semibold text-texto-suave uppercase tracking-wide">Transposición del Cilindro</h3>
          {transpOD && (
            <div className="text-sm text-texto">
              <span className="font-semibold">OD:</span>{' '}
              {transpOD.esfera > 0 ? `+${transpOD.esfera}` : transpOD.esfera}{' '}
              ({transpOD.cilindro}) × {transpOD.eje}°
            </div>
          )}
          {transpOI && (
            <div className="text-sm text-texto">
              <span className="font-semibold">OI:</span>{' '}
              {transpOI.esfera > 0 ? `+${transpOI.esfera}` : transpOI.esfera}{' '}
              ({transpOI.cilindro}) × {transpOI.eje}°
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}

// ─── Tab: Ambliopía ─────────────────────────────────────────────────────────
function TabAmbliopia() {
  const [horasPrescriptas, setHorasPrescriptas] = useState('');
  const [horasReales, setHorasReales] = useState('');
  const [historial, setHistorial] = useState(HISTORIAL_DEMO);
  const [nuevaHora, setNuevaHora] = useState('');

  const cumplimiento = useMemo(() => {
    const p = parseFloat(horasPrescriptas);
    const r = parseFloat(horasReales);
    if (isNaN(p) || isNaN(r) || p <= 0) return null;
    return Math.min(100, Math.round((r / p) * 100));
  }, [horasPrescriptas, horasReales]);

  const badgeColor = cumplimiento === null ? null
    : cumplimiento >= 80 ? 'verde'
    : cumplimiento >= 50 ? 'lumi'
    : 'coral';

  const badgeLabel = cumplimiento === null ? null
    : cumplimiento >= 80 ? 'Excelente adherencia'
    : cumplimiento >= 50 ? 'Adherencia moderada'
    : 'Baja adherencia';

  function agregarSemana() {
    const h = parseFloat(nuevaHora);
    if (isNaN(h) || h < 0) return;
    const sem = `Sem ${historial.length + 1}`;
    setHistorial(prev => [...prev, { semana: sem, horas: h }]);
    setNuevaHora('');
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <CampoNum label="Horas/día prescriptas" value={horasPrescriptas} onChange={setHorasPrescriptas} placeholder="6" step="0.5" min="0" />
        <CampoNum label="Horas/día reales" value={horasReales} onChange={setHorasReales} placeholder="4" step="0.5" min="0" />
      </div>

      <AnimatePresence>
        {cumplimiento !== null && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="card text-center">
            <div className="relative w-28 h-28 mx-auto mb-3">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" stroke="#f0f0f0" strokeWidth="10" />
                <circle
                  cx="50" cy="50" r="42" fill="none"
                  stroke={badgeColor === 'verde' ? '#6BCB77' : badgeColor === 'lumi' ? '#FFD93D' : '#FF6B6B'}
                  strokeWidth="10"
                  strokeDasharray={`${2 * Math.PI * 42}`}
                  strokeDashoffset={`${2 * Math.PI * 42 * (1 - cumplimiento / 100)}`}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dashoffset 0.6s ease' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-extrabold text-texto">{cumplimiento}%</span>
              </div>
            </div>
            <div className={`inline-block px-4 py-1.5 rounded-full text-sm font-semibold ${
              badgeColor === 'verde' ? 'bg-verde/15 text-verde-dark'
              : badgeColor === 'lumi' ? 'bg-lumi/20 text-yellow-800'
              : 'bg-coral/15 text-coral'
            }`}>
              {badgeLabel}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Gráfico histórico */}
      <div className="card">
        <h3 className="text-sm font-semibold text-texto mb-3">Evolución semanal (horas/día)</h3>
        <ResponsiveContainer width="100%" height={160}>
          <LineChart data={historial} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="semana" tick={{ fontSize: 10, fill: '#718096' }} />
            <YAxis tick={{ fontSize: 10, fill: '#718096' }} allowDecimals={false} />
            <Tooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }} />
            <Line type="monotone" dataKey="horas" stroke="#4D96FF" strokeWidth={2.5} dot={{ r: 4, fill: '#4D96FF' }} activeDot={{ r: 6 }} name="Horas" />
          </LineChart>
        </ResponsiveContainer>

        {/* Agregar semana */}
        <div className="flex gap-2 mt-3">
          <input
            type="number"
            value={nuevaHora}
            onChange={e => setNuevaHora(e.target.value)}
            placeholder="Horas esta semana"
            className="input-medico flex-1 text-sm"
            step="0.5"
            min="0"
          />
          <button onClick={agregarSemana} className="btn-primary px-4 text-sm">
            +
          </button>
        </div>
      </div>

      <div className="bg-azul/5 rounded-xl px-4 py-3 text-xs text-texto-suave space-y-1">
        <p>🩹 <strong>Parche:</strong> Ojo dominante (sano) — para estimular el ojo ambliope.</p>
        <p>📊 <strong>Meta:</strong> ≥80% de adherencia para resultado óptimo.</p>
        <p>🔁 Controlar AV cada 4-6 semanas para ajustar tratamiento.</p>
      </div>
    </div>
  );
}

// ─── Componente principal ──────────────────────────────────────────────────
export default function Calculadoras() {
  const navigate = useNavigate();
  const [tabActiva, setTabActiva] = useState('dosis');

  return (
    <div className="min-h-screen bg-fondo pb-24">
      {/* Header */}
      <div className="bg-white border-b border-borde px-4 pt-6 pb-4 sticky top-0 z-10">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-fondo text-texto-suave">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="text-xl font-extrabold text-texto">Calculadoras</h1>
            <p className="text-xs text-texto-suave">Herramientas clínicas</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-fondo rounded-2xl p-1">
          {TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => setTabActiva(tab.key)}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all ${
                tabActiva === tab.key
                  ? 'bg-white text-azul shadow-sm'
                  : 'text-texto-suave hover:text-texto'
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contenido */}
      <div className="px-4 pt-5 max-w-2xl mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={tabActiva}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
          >
            {tabActiva === 'dosis' && <TabDosis />}
            {tabActiva === 'refraccion' && <TabRefraccion />}
            {tabActiva === 'ambliopia' && <TabAmbliopia />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
