import { motion } from 'framer-motion';

/**
 * COPI — Mariposa de colores
 * Módulo: Visión del color / Daltonismo
 */
export default function Copi({ size = 120, animado = true, className = '' }) {
  const alaVariants = {
    animate: {
      scaleX: [1, 0.3, 1],
      transition: { duration: 0.8, repeat: Infinity, ease: 'easeInOut' }
    }
  };

  const floatVariants = {
    animate: {
      y: [0, -8, 0],
      x: [0, 3, 0, -3, 0],
      transition: { duration: 3, repeat: Infinity, ease: 'easeInOut' }
    }
  };

  return (
    <motion.div
      className={`inline-flex items-center justify-center select-none ${className}`}
      variants={floatVariants}
      animate={animado ? 'animate' : undefined}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 80 70" width={size} height={size * 0.875}>
        {/* Ala superior izquierda */}
        <motion.ellipse
          cx="22" cy="22" rx="20" ry="16"
          fill="#FF6B6B" opacity="0.85"
          style={{ originX: '40px', originY: '35px' }}
          variants={alaVariants}
          animate={animado ? 'animate' : undefined}
        />
        {/* Ala superior derecha */}
        <motion.ellipse
          cx="58" cy="22" rx="20" ry="16"
          fill="#4D96FF" opacity="0.85"
          style={{ originX: '40px', originY: '35px' }}
          animate={animado ? {
            scaleX: [1, 0.3, 1],
            transition: { duration: 0.8, repeat: Infinity, ease: 'easeInOut', delay: 0.05 }
          } : undefined}
        />
        {/* Ala inferior izquierda */}
        <motion.ellipse
          cx="24" cy="48" rx="16" ry="12"
          fill="#6BCB77" opacity="0.85"
          style={{ originX: '40px', originY: '35px' }}
          variants={alaVariants}
          animate={animado ? 'animate' : undefined}
        />
        {/* Ala inferior derecha */}
        <motion.ellipse
          cx="56" cy="48" rx="16" ry="12"
          fill="#FFD93D" opacity="0.85"
          style={{ originX: '40px', originY: '35px' }}
          animate={animado ? {
            scaleX: [1, 0.3, 1],
            transition: { duration: 0.8, repeat: Infinity, ease: 'easeInOut', delay: 0.05 }
          } : undefined}
        />
        {/* Manchas de colores en alas */}
        <circle cx="18" cy="20" r="4" fill="#FFD93D" opacity="0.6" />
        <circle cx="62" cy="20" r="4" fill="#FF6B6B" opacity="0.6" />
        <circle cx="20" cy="50" r="3" fill="#4D96FF" opacity="0.6" />
        <circle cx="60" cy="50" r="3" fill="#6BCB77" opacity="0.6" />
        {/* Cuerpo */}
        <ellipse cx="40" cy="35" rx="5" ry="22" fill="#2D3748" />
        {/* Cabeza */}
        <circle cx="40" cy="14" r="7" fill="#2D3748" />
        {/* Ojos */}
        <circle cx="37" cy="12" r="2" fill="white" />
        <circle cx="43" cy="12" r="2" fill="white" />
        <circle cx="37.5" cy="12" r="1" fill="#1A1A2E" />
        <circle cx="43.5" cy="12" r="1" fill="#1A1A2E" />
        {/* Antenas */}
        <line x1="37" y1="8" x2="30" y2="2" stroke="#2D3748" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="30" cy="2" r="2" fill="#FF6B6B" />
        <line x1="43" y1="8" x2="50" y2="2" stroke="#2D3748" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="50" cy="2" r="2" fill="#4D96FF" />
        {/* Sonrisa */}
        <path d="M 37 17 Q 40 20 43 17" fill="none" stroke="white" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    </motion.div>
  );
}
