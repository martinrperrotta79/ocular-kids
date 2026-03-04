import { useRef, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * FirmaDigital — Componente de firma con canvas táctil/mouse.
 *
 * Props:
 *   onGuardar(blob: Blob) — callback cuando se confirma la firma
 *   onCancelar()          — callback para cerrar sin guardar
 *   titulo                — texto opcional sobre el canvas
 */
export default function FirmaDigital({ onGuardar, onCancelar, titulo = 'Firme en el recuadro' }) {
  const canvasRef = useRef(null);
  const [dibujando, setDibujando] = useState(false);
  const [tieneFirma, setTieneFirma] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const ultimoPunto = useRef({ x: 0, y: 0 });

  // Resize canvas al montar
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    const ctx = canvas.getContext('2d');
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1a202c';
    ctx.lineWidth = 2.5;
  }, []);

  function getPos(canvas, e) {
    const rect = canvas.getBoundingClientRect();
    const src = e.touches ? e.touches[0] : e;
    return {
      x: src.clientX - rect.left,
      y: src.clientY - rect.top,
    };
  }

  const iniciarTrazo = useCallback((e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pos = getPos(canvas, e);
    ultimoPunto.current = pos;
    setDibujando(true);
    setTieneFirma(true);

    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 1, 0, Math.PI * 2);
    ctx.fillStyle = '#1a202c';
    ctx.fill();
  }, []);

  const dibujar = useCallback((e) => {
    e.preventDefault();
    if (!dibujando) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pos = getPos(canvas, e);
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(ultimoPunto.current.x, ultimoPunto.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    ultimoPunto.current = pos;
  }, [dibujando]);

  const finTrazo = useCallback((e) => {
    e?.preventDefault();
    setDibujando(false);
  }, []);

  const limpiar = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width / window.devicePixelRatio, canvas.height / window.devicePixelRatio);
    setTieneFirma(false);
  }, []);

  const confirmar = useCallback(async () => {
    if (!tieneFirma) return;
    setGuardando(true);
    const canvas = canvasRef.current;
    canvas.toBlob(async (blob) => {
      if (blob && onGuardar) await onGuardar(blob);
      setGuardando(false);
    }, 'image/png');
  }, [tieneFirma, onGuardar]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col gap-4"
    >
      <p className="text-sm text-texto-suave text-center">{titulo}</p>

      {/* Canvas */}
      <div className="relative rounded-2xl border-2 border-dashed border-borde bg-white overflow-hidden"
           style={{ height: 200, touchAction: 'none' }}>
        <canvas
          ref={canvasRef}
          className="w-full h-full"
          onMouseDown={iniciarTrazo}
          onMouseMove={dibujar}
          onMouseUp={finTrazo}
          onMouseLeave={finTrazo}
          onTouchStart={iniciarTrazo}
          onTouchMove={dibujar}
          onTouchEnd={finTrazo}
          style={{ cursor: 'crosshair', touchAction: 'none' }}
        />
        {!tieneFirma && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-texto-suave text-sm opacity-50">Dibujá tu firma acá</p>
          </div>
        )}
      </div>

      {/* Acciones */}
      <div className="flex gap-2">
        <button
          onClick={limpiar}
          disabled={!tieneFirma}
          className="flex-1 py-2.5 rounded-xl border border-borde text-texto-suave text-sm font-medium hover:bg-fondo disabled:opacity-40 transition-colors"
        >
          Limpiar
        </button>
        {onCancelar && (
          <button
            onClick={onCancelar}
            className="flex-1 py-2.5 rounded-xl border border-borde text-texto-suave text-sm font-medium hover:bg-fondo transition-colors"
          >
            Cancelar
          </button>
        )}
        <button
          onClick={confirmar}
          disabled={!tieneFirma || guardando}
          className="flex-1 py-2.5 rounded-xl bg-azul text-white text-sm font-semibold disabled:opacity-40 transition-colors hover:bg-azul/90"
        >
          {guardando ? 'Guardando...' : 'Confirmar'}
        </button>
      </div>
    </motion.div>
  );
}
