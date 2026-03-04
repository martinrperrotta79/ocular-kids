import { motion } from 'framer-motion';
import useStore from '../../store/useStore';

const TIPO_CONFIG = {
  urgente: { bg: 'bg-coral', text: 'text-white', emoji: '🚨' },
  error: { bg: 'bg-red-500', text: 'text-white', emoji: '❌' },
  info: { bg: 'bg-azul', text: 'text-white', emoji: 'ℹ️' },
  exito: { bg: 'bg-verde', text: 'text-white', emoji: '✅' },
};

export default function AlertaGlobal({ alerta }) {
  const { clearAlerta } = useStore();
  const config = TIPO_CONFIG[alerta.tipo] ?? TIPO_CONFIG.info;

  return (
    <motion.div
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -80, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className={`fixed top-0 left-0 right-0 z-[9998] ${config.bg} ${config.text} px-4 py-3 flex items-center gap-3 shadow-lg`}
      style={{ paddingTop: 'calc(0.75rem + env(safe-area-inset-top))' }}
      onClick={clearAlerta}
    >
      <span className="text-xl">{config.emoji}</span>
      <p className="flex-1 font-bold text-sm leading-tight">{alerta.mensaje}</p>
      <button className="opacity-70 hover:opacity-100 ml-auto" onClick={clearAlerta}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
          <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
        </svg>
      </button>
    </motion.div>
  );
}
