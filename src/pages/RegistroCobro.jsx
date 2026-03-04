import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import db from '../db/database';
import Lumi from '../components/characters/Lumi';

const METODOS_PAGO = [
  { key: 'efectivo', label: 'Efectivo', icon: '💵' },
  { key: 'transferencia', label: 'Transferencia', icon: '📲' },
  { key: 'tarjeta_debito', label: 'Débito', icon: '💳' },
  { key: 'tarjeta_credito', label: 'Crédito', icon: '💳' },
  { key: 'obra_social', label: 'OS/Prepaga', icon: '🏥' },
];

function formatMonto(n) {
  return `$${(n || 0).toLocaleString('es-AR', { minimumFractionDigits: 0 })}`;
}

export default function RegistroCobro() {
  const { id: consultaId } = useParams();
  const navigate = useNavigate();

  const [consulta, setConsulta] = useState(null);
  const [paciente, setPaciente] = useState(null);
  const [catalogo, setCatalogo] = useState([]);
  const [prestacionesConsulta, setPrestacionesConsulta] = useState([]);
  const [pagosConsulta, setPagosConsulta] = useState([]);
  const [cargando, setCargando] = useState(true);

  // Formulario de pago
  const [metodoPago, setMetodoPago] = useState('efectivo');
  const [montoPago, setMontoPago] = useState('');
  const [guardandoPago, setGuardandoPago] = useState(false);

  // Búsqueda de prestaciones
  const [busquedaPrest, setBusquedaPrest] = useState('');
  const [expandirCatalogo, setExpandirCatalogo] = useState(false);

  useEffect(() => {
    const cargar = async () => {
      setCargando(true);
      const cid = parseInt(consultaId);
      const [c, cat, prest, pagos] = await Promise.all([
        db.consultas.get(cid),
        db.prestacionesCatalogo.toArray(),
        db.prestaciones.where('consultaId').equals(cid).toArray(),
        db.pagos.where('consultaId').equals(cid).toArray(),
      ]);
      if (!c) { navigate(-1); return; }
      setConsulta(c);
      setCatalogo(cat);
      setPrestacionesConsulta(prest);
      setPagosConsulta(pagos);

      if (c.pacienteId) {
        const p = await db.pacientes.get(c.pacienteId);
        setPaciente(p || null);
      }
      setCargando(false);
    };
    cargar();
  }, [consultaId, navigate]);

  // Totales
  const totalPrestaciones = useMemo(() =>
    prestacionesConsulta.reduce((acc, p) => acc + (p.coseguro || 0) + (p.montoParticular || 0), 0),
  [prestacionesConsulta]);

  const totalPagado = useMemo(() =>
    pagosConsulta.filter(pg => pg.estado === 'pagado').reduce((acc, pg) => acc + (pg.monto || 0), 0),
  [pagosConsulta]);

  const saldo = totalPrestaciones - totalPagado;

  // Agregar prestación desde catálogo
  const agregarPrestacion = useCallback(async (item) => {
    const nueva = {
      consultaId: parseInt(consultaId),
      codigo: item.codigo,
      descripcion: item.descripcion,
      montoOs: 0,
      coseguro: 0,
      montoParticular: item.montoBase || 0,
    };
    const id = await db.prestaciones.add(nueva);
    setPrestacionesConsulta(prev => [...prev, { ...nueva, id }]);
    setExpandirCatalogo(false);
    setBusquedaPrest('');
  }, [consultaId]);

  // Eliminar prestación
  const eliminarPrestacion = useCallback(async (prest) => {
    await db.prestaciones.delete(prest.id);
    setPrestacionesConsulta(prev => prev.filter(p => p.id !== prest.id));
  }, []);

  // Actualizar monto de prestación
  const actualizarMonto = useCallback(async (prestId, campo, valor) => {
    const monto = parseFloat(valor) || 0;
    await db.prestaciones.update(prestId, { [campo]: monto });
    setPrestacionesConsulta(prev =>
      prev.map(p => p.id === prestId ? { ...p, [campo]: monto } : p)
    );
  }, []);

  // Registrar pago
  const registrarPago = useCallback(async () => {
    const monto = parseFloat(montoPago);
    if (!monto || monto <= 0) return;
    setGuardandoPago(true);
    try {
      const pago = {
        consultaId: parseInt(consultaId),
        monto,
        metodo: metodoPago,
        fecha: new Date().toISOString(),
        estado: 'pagado',
      };
      const id = await db.pagos.add(pago);
      setPagosConsulta(prev => [...prev, { ...pago, id }]);
      // Actualizar monto en la consulta
      await db.consultas.update(parseInt(consultaId), { monto });
      setMontoPago('');
    } finally {
      setGuardandoPago(false);
    }
  }, [montoPago, metodoPago, consultaId]);

  const catalogoFiltrado = useMemo(() => {
    if (!busquedaPrest.trim()) return catalogo;
    const q = busquedaPrest.toLowerCase();
    return catalogo.filter(c =>
      c.descripcion.toLowerCase().includes(q) || c.codigo.toLowerCase().includes(q)
    );
  }, [catalogo, busquedaPrest]);

  if (cargando) return (
    <div className="min-h-screen bg-fondo flex items-center justify-center">
      <Lumi size={80} estado="pensando" />
    </div>
  );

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
            <h1 className="text-xl font-extrabold text-texto">Cobro</h1>
            {paciente && (
              <p className="text-xs text-texto-suave">{paciente.apellido}, {paciente.nombre}</p>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 pt-5 max-w-2xl mx-auto space-y-5">
        {/* Resumen financiero */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-3 gap-3"
        >
          <div className="card text-center py-4">
            <p className="text-lg font-extrabold text-texto">{formatMonto(totalPrestaciones)}</p>
            <p className="text-xs text-texto-suave mt-1">Total</p>
          </div>
          <div className="card text-center py-4">
            <p className="text-lg font-extrabold text-verde-dark">{formatMonto(totalPagado)}</p>
            <p className="text-xs text-texto-suave mt-1">Pagado</p>
          </div>
          <div className={`card text-center py-4 ${saldo > 0 ? 'border-coral/30 bg-coral/5' : 'border-verde/30 bg-verde/5'}`}>
            <p className={`text-lg font-extrabold ${saldo > 0 ? 'text-coral' : 'text-verde-dark'}`}>{formatMonto(saldo)}</p>
            <p className="text-xs text-texto-suave mt-1">{saldo > 0 ? 'Saldo' : 'Saldado'}</p>
          </div>
        </motion.div>

        {/* Prestaciones */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="card">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-texto-suave uppercase tracking-wide">Prestaciones</h2>
            <button
              onClick={() => setExpandirCatalogo(e => !e)}
              className="text-xs text-azul font-medium hover:underline flex items-center gap-1"
            >
              + Agregar
            </button>
          </div>

          {/* Catálogo (colapsable) */}
          <AnimatePresence>
            {expandirCatalogo && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mb-3 overflow-hidden"
              >
                <input
                  type="text"
                  value={busquedaPrest}
                  onChange={e => setBusquedaPrest(e.target.value)}
                  placeholder="Buscar prestación..."
                  className="input-medico w-full text-sm mb-2"
                  autoFocus
                />
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {catalogoFiltrado.map(item => (
                    <button
                      key={item.id}
                      onClick={() => agregarPrestacion(item)}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-azul/5 text-sm flex items-center justify-between"
                    >
                      <div>
                        <span className="font-medium text-texto">{item.descripcion}</span>
                        <span className="text-xs text-texto-suave ml-2">{item.codigo}</span>
                      </div>
                      <svg className="w-4 h-4 text-azul" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Lista de prestaciones agregadas */}
          {prestacionesConsulta.length === 0 ? (
            <p className="text-sm text-texto-suave text-center py-4">Sin prestaciones. Agregá desde el catálogo.</p>
          ) : (
            <div className="space-y-3">
              {prestacionesConsulta.map(p => (
                <div key={p.id} className="bg-fondo rounded-xl px-3 py-3">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <p className="text-sm font-semibold text-texto">{p.descripcion}</p>
                      <p className="text-xs text-texto-suave">{p.codigo}</p>
                    </div>
                    <button
                      onClick={() => eliminarPrestacion(p)}
                      className="text-coral text-xs hover:underline flex-shrink-0"
                    >
                      Quitar
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-xs text-texto-suave block mb-1">OS ($)</label>
                      <input
                        type="number"
                        defaultValue={p.montoOs || ''}
                        onChange={e => actualizarMonto(p.id, 'montoOs', e.target.value)}
                        placeholder="0"
                        className="input-medico w-full text-sm"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-texto-suave block mb-1">Coseguro ($)</label>
                      <input
                        type="number"
                        defaultValue={p.coseguro || ''}
                        onChange={e => actualizarMonto(p.id, 'coseguro', e.target.value)}
                        placeholder="0"
                        className="input-medico w-full text-sm"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-texto-suave block mb-1">Particular ($)</label>
                      <input
                        type="number"
                        defaultValue={p.montoParticular || ''}
                        onChange={e => actualizarMonto(p.id, 'montoParticular', e.target.value)}
                        placeholder="0"
                        className="input-medico w-full text-sm"
                        min="0"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Registrar pago */}
        {totalPrestaciones > 0 && saldo > 0 && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card space-y-4">
            <h2 className="text-sm font-semibold text-texto-suave uppercase tracking-wide">Registrar pago</h2>

            {/* Método */}
            <div className="flex flex-wrap gap-2">
              {METODOS_PAGO.map(m => (
                <button
                  key={m.key}
                  onClick={() => setMetodoPago(m.key)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                    metodoPago === m.key
                      ? 'bg-azul text-white border-azul shadow'
                      : 'bg-white text-texto-suave border-borde hover:border-azul'
                  }`}
                >
                  {m.icon} {m.label}
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <div className="flex-1">
                <label className="text-xs text-texto-suave block mb-1">Monto ($)</label>
                <input
                  type="number"
                  value={montoPago}
                  onChange={e => setMontoPago(e.target.value)}
                  placeholder={`Saldo: ${saldo}`}
                  className="input-medico w-full text-sm"
                  min="0"
                />
              </div>
              <button
                onClick={() => setMontoPago(String(saldo))}
                className="self-end py-2.5 px-3 rounded-xl border border-borde text-xs text-texto-suave hover:bg-fondo"
              >
                Total
              </button>
            </div>

            <button
              onClick={registrarPago}
              disabled={!montoPago || parseFloat(montoPago) <= 0 || guardandoPago}
              className="btn-primary w-full disabled:opacity-50"
            >
              {guardandoPago ? 'Registrando...' : `Registrar pago ${montoPago ? formatMonto(parseFloat(montoPago)) : ''}`}
            </button>
          </motion.div>
        )}

        {/* Historial de pagos */}
        {pagosConsulta.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="card">
            <h2 className="text-sm font-semibold text-texto-suave uppercase tracking-wide mb-3">Historial de pagos</h2>
            <div className="space-y-2">
              {pagosConsulta.map((pg, i) => (
                <div key={pg.id ?? i} className="flex items-center justify-between p-3 bg-fondo rounded-xl">
                  <div>
                    <p className="text-sm font-semibold text-texto">{formatMonto(pg.monto)}</p>
                    <p className="text-xs text-texto-suave">
                      {METODOS_PAGO.find(m => m.key === pg.metodo)?.label || pg.metodo} ·{' '}
                      {pg.fecha ? new Date(pg.fecha).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''}
                    </p>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                    pg.estado === 'pagado' ? 'bg-verde/15 text-verde-dark' : 'bg-coral/15 text-coral'
                  }`}>
                    {pg.estado === 'pagado' ? '✓ Pagado' : pg.estado}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Saldado */}
        {saldo <= 0 && totalPrestaciones > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card border-verde/30 bg-verde/5 text-center py-6"
          >
            <Lumi size={64} estado="celebrando" />
            <p className="mt-3 text-verde-dark font-semibold text-sm">¡Consulta saldada!</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
