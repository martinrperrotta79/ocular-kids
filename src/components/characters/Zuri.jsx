import { motion } from 'framer-motion';

/**
 * ZURI — Abeja que aparece en los bordes
 * Módulo: Campo visual por confrontación
 */
export default function Zuri({ size = 80, animado = true, posicion = 'centro', className = '' }) {
  const alaVariants = {
    animate: {
      scaleY: [1, 0.2, 1],
      rotate: [0, 5, -5, 0],
      transition: { duration: 0.4, repeat: Infinity, ease: 'easeInOut' }
    }
  };

  const volarVariants = {
    animate: {
      x: [0, 3, -3, 0],
      y: [0, -4, 0],
      transition: { duration: 1.2, repeat: Infinity, ease: 'easeInOut' }
    }
  };

  return (
    <motion.div
      className={`inline-flex items-center justify-center select-none ${className}`}
      variants={volarVariants}
      animate={animado ? 'animate' : undefined}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 50 55" width={size} height={size * 1.1}>
        {/* Alas superiores */}
        <motion.ellipse
          cx="18" cy="18" rx="12" ry="7"
          fill="#BFDBFE" opacity="0.8" stroke="#93C5FD" strokeWidth="0.5"
          variants={alaVariants}
          animate={animado ? 'animate' : undefined}
          style={{ originX: '25px', originY: '22px' }}
        />
        <motion.ellipse
          cx="32" cy="18" rx="12" ry="7"
          fill="#BFDBFE" opacity="0.8" stroke="#93C5FD" strokeWidth="0.5"
          animate={animado ? {
            scaleY: [1, 0.2, 1],
            rotate: [0, -5, 5, 0],
            transition: { duration: 0.4, repeat: Infinity, ease: 'easeInOut' }
          } : undefined}
          style={{ originX: '25px', originY: '22px' }}
        />
        {/* Cuerpo — rayas de abeja */}
        <ellipse cx="25" cy="34" rx="10" ry="15" fill="#FFD93D" />
        {/* Rayas negras */}
        <rect x="15" y="27" width="20" height="5" rx="2" fill="#2D3748" opacity="0.8" />
        <rect x="15" y="36" width="20" height="5" rx="2" fill="#2D3748" opacity="0.8" />
        <rect x="15" y="45" width="20" height="5" rx="2" fill="#2D3748" opacity="0.5" />
        {/* Cabeza */}
        <circle cx="25" cy="20" r="10" fill="#FFD93D" />
        {/* Ojos */}
        <circle cx="21" cy="18" r="3" fill="white" />
        <circle cx="29" cy="18" r="3" fill="white" />
        <circle cx="21.5" cy="18" r="1.8" fill="#1A1A2E" />
        <circle cx="29.5" cy="18" r="1.8" fill="#1A1A2E" />
        <circle cx="22" cy="17" r="0.6" fill="white" />
        <circle cx="30" cy="17" r="0.6" fill="white" />
        {/* Antenas */}
        <line x1="22" y1="11" x2="17" y2="4" stroke="#2D3748" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="17" cy="4" r="2" fill="#2D3748" />
        <line x1="28" y1="11" x2="33" y2="4" stroke="#2D3748" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="33" cy="4" r="2" fill="#2D3748" />
        {/* Sonrisa */}
        <path d="M 21 24 Q 25 27 29 24" fill="none" stroke="#2D3748" strokeWidth="1.2" strokeLinecap="round" />
        {/* Aguijón */}
        <polygon points="25,48 23,52 27,52" fill="#2D3748" opacity="0.6" />
      </svg>
    </motion.div>
  );
}
