import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import db from '../db/database';
import useStore from '../store/useStore';

function calcularEdad(fechaNacimiento) {
  const hoy = new Date();
  const nacimiento = new Date(fechaNacimiento);
  let años = hoy.getFullYear() - nacimiento.getFullYear();
  let meses = hoy.getMonth() - nacimiento.getMonth();
  if (meses < 0) { años--; meses += 12; }
  if (hoy.getDate() < nacimiento.getDate()) meses--;
  if (años === 0) return `${meses} mes${meses !== 1 ? 'es' : ''}`;
  if (años < 2) return `${años} año y ${meses} mes${meses !== 1 ? 'es' : ''}`;
  return `${años} años`;
}

export default function Pacientes() {
  const navigate = useNavigate();
  const { busquedaPacientes, setBusquedaPacientes, setPacienteActivo } = useStore();
  const [pacientes, setPacientes] = useState([]);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);

  useEffect(() => {
    cargarPacientes();
  }, []);

  const cargarPacientes = async () => {
    const todos = await db.pacientes.orderBy('apellido').toArray();
    setPacientes(todos);
  };

  const filtrados = pacientes.filter(p =>
    `${p.apellido} ${p.nombre} ${p.dni}`.toLowerCase().includes(busquedaPacientes.toLowerCase())
  );

  const iniciarConsulta = (paciente) => {
    setPacienteActivo(paciente);
    navigate('/consulta/nueva');
  };

  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-extrabold text-texto">Pacientes</h1>
        <motion.button
          whileTap={{ scale: 0.93 }}
          onClick={() => setMostrarFormulario(true)}
          className="btn-primary px-4 py-2 text-sm flex items-center gap-1.5"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
            <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
          </svg>
          Nuevo
        </motion.button>
      </div>

      {/* Búsqueda */}
      <div className="relative mb-5">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-texto-suave" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
          <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
        </svg>
        <input
          type="search"
          value={busquedaPacientes}
          onChange={e => setBusquedaPacientes(e.target.value)}
          placeholder="Buscar por nombre, apellido o DNI..."
          className="input-medico pl-10"
        />
      </div>

      {/* Lista de pacientes */}
      {filtrados.length === 0 ? (
        <div className="text-center py-12">
          <span className="text-5xl block mb-3">👶</span>
          <p className="text-texto font-bold mb-1">
            {busquedaPacientes ? 'No se encontraron pacientes' : 'No hay pacientes registrados'}
          </p>
          <p className="text-texto-suave text-sm">
            {!busquedaPacientes && 'Agregá tu primer paciente con el botón "Nuevo"'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence>
            {filtrados.map((paciente, i) => (
              <motion.div
                key={paciente.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className="card flex items-center gap-4"
              >
                {/* Avatar */}
                <div className="w-12 h-12 rounded-2xl bg-azul-light flex items-center justify-center flex-shrink-0">
                  <span className="text-xl font-extrabold text-azul">
                    {paciente.nombre?.[0]}{paciente.apellido?.[0]}
                  </span>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="font-extrabold text-texto truncate">
                    {paciente.apellido}, {paciente.nombre}
                  </p>
                  <p className="text-xs text-texto-suave">
                    {calcularEdad(paciente.fechaNacimiento)} · DNI {paciente.dni}
                  </p>
                </div>

                {/* Acción rápida */}
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => iniciarConsulta(paciente)}
                  className="btn-verde px-3 py-2 text-xs font-bold flex-shrink-0"
                >
                  Consulta
                </motion.button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Modal nuevo paciente (stub) */}
      <AnimatePresence>
        {mostrarFormulario && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-end"
            onClick={() => setMostrarFormulario(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 400, damping: 40 }}
              className="w-full bg-white rounded-t-3xl p-6"
              onClick={e => e.stopPropagation()}
            >
              <FormularioNuevoPaciente
                onGuardar={async (datos) => {
                  await db.pacientes.add({ ...datos, createdAt: new Date().toISOString() });
                  await cargarPacientes();
                  setMostrarFormulario(false);
                }}
                onCancelar={() => setMostrarFormulario(false)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FormularioNuevoPaciente({ onGuardar, onCancelar }) {
  const [form, setForm] = useState({
    nombre: '', apellido: '', dni: '', fechaNacimiento: '',
    sexo: '', prematuro: false, semanasGestacion: '', pesoNacer: '',
    patologiasSistemicas: '', medicacionCronica: '', observaciones: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.nombre || !form.apellido || !form.fechaNacimiento) return;
    onGuardar(form);
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2 className="text-xl font-extrabold text-texto mb-5">Nuevo paciente</h2>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-texto-suave mb-1">Nombre *</label>
            <input
              value={form.nombre}
              onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}
              className="input-medico"
              placeholder="Ej: Mateo"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-texto-suave mb-1">Apellido *</label>
            <input
              value={form.apellido}
              onChange={e => setForm(f => ({ ...f, apellido: e.target.value }))}
              className="input-medico"
              placeholder="Ej: García"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-texto-suave mb-1">DNI</label>
            <input
              value={form.dni}
              onChange={e => setForm(f => ({ ...f, dni: e.target.value }))}
              className="input-medico"
              inputMode="numeric"
              placeholder="Ej: 45.678.901"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-texto-suave mb-1">Sexo</label>
            <select
              value={form.sexo}
              onChange={e => setForm(f => ({ ...f, sexo: e.target.value }))}
              className="input-medico"
            >
              <option value="">Seleccionar</option>
              <option value="M">Masculino</option>
              <option value="F">Femenino</option>
              <option value="X">No binario</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-texto-suave mb-1">Fecha de nacimiento *</label>
          <input
            type="date"
            value={form.fechaNacimiento}
            onChange={e => setForm(f => ({ ...f, fechaNacimiento: e.target.value }))}
            className="input-medico"
            max={new Date().toISOString().split('T')[0]}
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-texto-suave mb-1">Observaciones</label>
          <textarea
            value={form.observaciones}
            onChange={e => setForm(f => ({ ...f, observaciones: e.target.value }))}
            className="input-medico"
            rows="2"
            placeholder="Notas adicionales..."
          />
        </div>
      </div>
      <div className="flex gap-3 mt-5">
        <button type="button" onClick={onCancelar} className="btn-ghost flex-1">Cancelar</button>
        <button type="submit" className="btn-verde flex-1">Guardar paciente</button>
      </div>
    </form>
  );
}
