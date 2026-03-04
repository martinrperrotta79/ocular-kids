import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import db from '../db/database';
import Lumi from '../components/characters/Lumi';

const PROVINCIAS_AR = [
  'Buenos Aires', 'CABA', 'Catamarca', 'Chaco', 'Chubut',
  'Córdoba', 'Corrientes', 'Entre Ríos', 'Formosa', 'Jujuy',
  'La Pampa', 'La Rioja', 'Mendoza', 'Misiones', 'Neuquén',
  'Río Negro', 'Salta', 'San Juan', 'San Luis', 'Santa Cruz',
  'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán',
];

const CONDICIONES_AFIP = ['Monotributista', 'Responsable Inscripto', 'Exento'];

const FORM_INITIAL = {
  nombre: '', matriculaNacional: '', matriculaProvincial: '',
  provinciaMP: '', cuit: '', direccion: '', telefono: '', email: '',
  honorarioPrimeraVez: '', honorarioControl: '',
  cbu: '', aliasCbu: '', condicionAfip: 'Monotributista',
};

function Toggle({ activo, onToggle, label }) {
  return (
    <div className="flex items-center justify-between py-3">
      <span className="text-sm text-texto">{label}</span>
      <motion.div onClick={onToggle}
        className={`relative w-12 h-6 rounded-full cursor-pointer transition-colors duration-200 ${activo ? 'bg-azul' : 'bg-gray-200'}`}>
        <motion.div layout transition={{ type: 'spring', stiffness: 500, damping: 35 }}
          className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-md"
          style={{ left: activo ? '1.625rem' : '0.25rem' }} />
      </motion.div>
    </div>
  );
}

function SectionCard({ titulo, children }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl shadow-sm border border-borde overflow-hidden">
      <div className="px-4 pt-4 pb-2 border-b border-borde/50">
        <h2 className="text-base font-extrabold text-texto">{titulo}</h2>
      </div>
      <div className="px-4 py-4 space-y-4">{children}</div>
    </motion.div>
  );
}

function InputField({ label, value, onChange, type = 'text', placeholder = '', ...rest }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-texto-suave mb-1 uppercase tracking-wide">{label}</label>
      <input type={type} value={value} onChange={onChange} placeholder={placeholder}
        className="input-medico w-full text-sm" {...rest} />
    </div>
  );
}

function CopyInput({ label, value, onChange }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch { /* silently ignore */ }
  };
  return (
    <div>
      <label className="block text-xs font-semibold text-texto-suave mb-1 uppercase tracking-wide">{label}</label>
      <div className="flex gap-2">
        <input type="text" value={value} onChange={onChange} className="input-medico flex-1 text-sm" />
        <motion.button whileTap={{ scale: 0.92 }} onClick={copiar}
          className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${copiado ? 'bg-verde/20 text-verde' : 'bg-fondo text-texto-suave'}`}>
          {copiado ? 'Copiado' : 'Copiar'}
        </motion.button>
      </div>
    </div>
  );
}

function AlertaToast({ alerta, onClose }) {
  return (
    <AnimatePresence>
      {alerta && (
        <motion.div key="alerta"
          initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.25 }}
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl shadow-lg text-sm font-semibold text-white ${alerta.tipo === 'exito' ? 'bg-verde' : 'bg-coral'}`}
          onClick={onClose}>
          {alerta.mensaje}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Configuracion() {
  const navigate = useNavigate();
  const {
    modoOscuro, toggleModoOscuro,
    audioActivado, toggleAudio,
    anthropicApiKey, setAnthropicApiKey,
    setMedico,
  } = useStore();

  const [form, setForm]                   = useState(FORM_INITIAL);
  const [apiKey, setApiKey]               = useState('');
  const [apiKeyVisible, setApiKeyVisible] = useState(false);
  const [alerta, setAlerta]               = useState(null);
  const [confirmBorrar, setConfirmBorrar] = useState(false);
  const [guardandoMedico, setGuardandoMedico] = useState(false);
  const [guardandoHon, setGuardandoHon]       = useState(false);

  useEffect(() => {
    db.medico?.toArray().then(arr => { if (arr[0]) setForm(prev => ({ ...prev, ...arr[0] })); }).catch(() => {});
  }, []);

  useEffect(() => {
    if (anthropicApiKey) {
      try { setApiKey(atob(anthropicApiKey)); } catch { setApiKey(''); }
    }
  }, [anthropicApiKey]);

  useEffect(() => {
    if (alerta?.duracion) {
      const t = setTimeout(() => setAlerta(null), alerta.duracion);
      return () => clearTimeout(t);
    }
  }, [alerta]);

  const mostrarAlerta = (tipo, mensaje, duracion = 2500) => setAlerta({ tipo, mensaje, duracion });
  const setField = useCallback((campo, valor) => setForm(prev => ({ ...prev, [campo]: valor })), []);

  const guardarMedico = async () => {
    setGuardandoMedico(true);
    try {
      const datos = { nombre: form.nombre, matriculaNacional: form.matriculaNacional, matriculaProvincial: form.matriculaProvincial, provinciaMP: form.provinciaMP, cuit: form.cuit, direccion: form.direccion, telefono: form.telefono, email: form.email };
      const existing = await db.medico?.toArray() ?? [];
      if (existing[0]?.id) await db.medico.update(existing[0].id, datos);
      else await db.medico?.add(datos);
      setMedico(datos);
      mostrarAlerta('exito', 'Datos guardados ✓', 2000);
    } catch { mostrarAlerta('error', 'Error al guardar. Intenta de nuevo.'); }
    finally { setGuardandoMedico(false); }
  };

  const guardarHonorarios = async () => {
    setGuardandoHon(true);
    try {
      const datos = { honorarioPrimeraVez: form.honorarioPrimeraVez, honorarioControl: form.honorarioControl, cbu: form.cbu, aliasCbu: form.aliasCbu, condicionAfip: form.condicionAfip };
      const existing = await db.medico?.toArray() ?? [];
      if (existing[0]?.id) await db.medico.update(existing[0].id, datos);
      else await db.medico?.add(datos);
      mostrarAlerta('exito', 'Honorarios guardados ✓', 2000);
    } catch { mostrarAlerta('error', 'Error al guardar honorarios.'); }
    finally { setGuardandoHon(false); }
  };

  const guardarApiKey = () => {
    if (!apiKey.trim()) { mostrarAlerta('error', 'Ingresá una API key válida.'); return; }
    const encoded = btoa(apiKey.trim());
    setAnthropicApiKey(encoded);
    localStorage.setItem('ok_ak', encoded);
    mostrarAlerta('exito', 'API key guardada ✓', 2000);
  };

  const borrarDatos = async () => {
    try {
      await Promise.all([db.consultas.clear(), db.pacientes.clear()]);
      setConfirmBorrar(false);
      mostrarAlerta('exito', 'Datos de prueba eliminados ✓', 2500);
    } catch { mostrarAlerta('error', 'Error al borrar datos.'); }
  };

  return (
    <div className="min-h-screen bg-fondo pb-28">
      <AlertaToast alerta={alerta} onClose={() => setAlerta(null)} />

      <div className="bg-white px-4 pt-12 pb-4 border-b border-borde sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 text-texto-suave">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
          </button>
          <h1 className="text-2xl font-extrabold text-texto">Configuración</h1>
        </div>
      </div>

      <div className="px-4 py-4 space-y-4">
        {/* 1. Médico */}
        <SectionCard titulo="Datos del médico">
          <InputField label="Nombre completo" value={form.nombre} onChange={e => setField('nombre', e.target.value)} placeholder="Dra. María González" />
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Matrícula Nacional (MN)" value={form.matriculaNacional} onChange={e => setField('matriculaNacional', e.target.value)} placeholder="12345" />
            <InputField label="Matrícula Provincial (MP)" value={form.matriculaProvincial} onChange={e => setField('matriculaProvincial', e.target.value)} placeholder="98765" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-texto-suave mb-1 uppercase tracking-wide">Provincia (MP)</label>
            <select value={form.provinciaMP} onChange={e => setField('provinciaMP', e.target.value)} className="input-medico w-full text-sm">
              <option value="">Seleccionar provincia</option>
              {PROVINCIAS_AR.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <InputField label="CUIT" value={form.cuit} onChange={e => setField('cuit', e.target.value)} placeholder="20-12345678-9" />
          <InputField label="Dirección del consultorio" value={form.direccion} onChange={e => setField('direccion', e.target.value)} placeholder="Av. Corrientes 1234, CABA" />
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Teléfono" value={form.telefono} type="tel" onChange={e => setField('telefono', e.target.value)} placeholder="+54 11 1234-5678" />
            <InputField label="Email" value={form.email} type="email" onChange={e => setField('email', e.target.value)} placeholder="medico@mail.com" />
          </div>
          <motion.button whileTap={{ scale: 0.96 }} onClick={guardarMedico} disabled={guardandoMedico} className="btn-primary w-full disabled:opacity-60">
            {guardandoMedico ? 'Guardando...' : 'Guardar datos'}
          </motion.button>
        </SectionCard>

        {/* 2. Honorarios */}
        <SectionCard titulo="Honorarios y facturación">
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Primera vez (ARS)" value={form.honorarioPrimeraVez} type="number" onChange={e => setField('honorarioPrimeraVez', e.target.value)} placeholder="15000" />
            <InputField label="Control (ARS)" value={form.honorarioControl} type="number" onChange={e => setField('honorarioControl', e.target.value)} placeholder="10000" />
          </div>
          <CopyInput label="CBU" value={form.cbu} onChange={e => setField('cbu', e.target.value)} />
          <CopyInput label="Alias CBU" value={form.aliasCbu} onChange={e => setField('aliasCbu', e.target.value)} />
          <div>
            <label className="block text-xs font-semibold text-texto-suave mb-1 uppercase tracking-wide">Condición AFIP</label>
            <select value={form.condicionAfip} onChange={e => setField('condicionAfip', e.target.value)} className="input-medico w-full text-sm">
              {CONDICIONES_AFIP.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <motion.button whileTap={{ scale: 0.96 }} onClick={guardarHonorarios} disabled={guardandoHon} className="btn-primary w-full disabled:opacity-60">
            {guardandoHon ? 'Guardando...' : 'Guardar honorarios'}
          </motion.button>
        </SectionCard>

        {/* 3. API Key */}
        <SectionCard titulo="Lumi IA — API Key">
          <div className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full ${anthropicApiKey ? 'bg-verde' : 'bg-coral'}`} />
            <span className={`text-sm font-semibold ${anthropicApiKey ? 'text-verde' : 'text-coral'}`}>
              {anthropicApiKey ? 'Configurada ✓' : 'No configurada'}
            </span>
          </div>
          <div>
            <label className="block text-xs font-semibold text-texto-suave mb-1 uppercase tracking-wide">API Key de Anthropic</label>
            <div className="flex gap-2">
              <input type={apiKeyVisible ? 'text' : 'password'} value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="sk-ant-api03-..."
                className="input-medico flex-1 text-sm font-mono" />
              <button onClick={() => setApiKeyVisible(v => !v)} className="px-3 py-2 rounded-xl bg-fondo text-texto-suave text-xs font-medium border border-borde">
                {apiKeyVisible ? 'Ocultar' : 'Ver'}
              </button>
            </div>
          </div>
          <motion.button whileTap={{ scale: 0.96 }} onClick={guardarApiKey} className="btn-verde w-full">
            Guardar API key
          </motion.button>
          <a href="https://console.anthropic.com" target="_blank" rel="noopener noreferrer" className="block text-center text-sm text-azul underline">
            Cómo obtener tu API key en console.anthropic.com
          </a>
          <p className="text-xs text-texto-suave text-center leading-relaxed">
            Tu API key se almacena únicamente en este dispositivo y nunca se envía a servidores externos.
          </p>
        </SectionCard>

        {/* 4. Preferencias */}
        <SectionCard titulo="Preferencias de la app">
          <Toggle activo={modoOscuro}    onToggle={toggleModoOscuro} label="Modo oscuro" />
          <div className="border-t border-borde" />
          <Toggle activo={audioActivado} onToggle={toggleAudio}      label="Audio habilitado" />
          <div className="border-t border-borde pt-2">
            <motion.button whileTap={{ scale: 0.96 }} onClick={() => setConfirmBorrar(true)}
              className="w-full py-3 rounded-xl border border-coral/30 text-coral font-semibold text-sm bg-coral/5 hover:bg-coral/10 transition-colors">
              Borrar datos de prueba
            </motion.button>
          </div>
        </SectionCard>

        {/* 5. Acerca de */}
        <SectionCard titulo="Acerca de OcularKids">
          <div className="flex flex-col items-center gap-4 py-2">
            <Lumi estado="celebrando" size={100} />
            <div className="text-center space-y-1.5">
              <p className="text-sm font-extrabold text-texto">OcularKids v1.0.0</p>
              <p className="text-xs text-texto-suave">Desarrollado para oftalmología pediátrica argentina</p>
              <p className="text-xs text-texto-suave">Los datos se almacenan localmente en tu dispositivo</p>
            </div>
          </div>
        </SectionCard>
      </div>

      {/* Modal borrar */}
      <AnimatePresence>
        {confirmBorrar && (
          <motion.div key="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-end justify-center pb-8 px-4"
            onClick={() => setConfirmBorrar(false)}>
            <motion.div key="dialog"
              initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl">
              <h3 className="text-lg font-extrabold text-texto mb-2">Borrar datos de prueba</h3>
              <p className="text-sm text-texto-suave mb-6">Se eliminarán todos los pacientes y consultas registradas. Esta acción no se puede deshacer.</p>
              <div className="flex gap-3">
                <motion.button whileTap={{ scale: 0.96 }} onClick={() => setConfirmBorrar(false)}
                  className="flex-1 py-3 rounded-xl bg-fondo text-texto font-semibold text-sm border border-borde">Cancelar</motion.button>
                <motion.button whileTap={{ scale: 0.96 }} onClick={borrarDatos}
                  className="flex-1 py-3 rounded-xl bg-coral text-white font-semibold text-sm">Borrar todo</motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
