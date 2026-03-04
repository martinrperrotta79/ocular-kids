import { motion } from 'framer-motion';

/**
 * POCHI — Panda blanco y negro
 * Módulo: Sensibilidad al contraste
 */
export default function Pochi({ size = 120, animado = true, className = '' }) {
  const floatVariants = {
    animate: {
      y: [0, -5, 0],
      transition: { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
    }
  };

  return (
    <motion.div
      className={`inline-flex items-center justify-center select-none ${className}`}
      variants={floatVariants}
      animate={animado ? 'animate' : undefined}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 70 75" width={size} height={size * 1.07}>
        {/* Cuerpo */}
        <ellipse cx="35" cy="52" rx="22" ry="20" fill="white" stroke="#E2E8F0" strokeWidth="0.5" />
        {/* Manchas del cuerpo */}
        <ellipse cx="23" cy="55" rx="9" ry="11" fill="#2D3748" opacity="0.85" />
        <ellipse cx="47" cy="55" rx="9" ry="11" fill="#2D3748" opacity="0.85" />
        {/* Cabeza */}
        <circle cx="35" cy="30" r="20" fill="white" stroke="#E2E8F0" strokeWidth="0.5" />
        {/* Orejas */}
        <circle cx="18" cy="14" r="9" fill="#2D3748" />
        <circle cx="52" cy="14" r="9" fill="#2D3748" />
        <circle cx="18" cy="14" r="5" fill="#718096" />
        <circle cx="52" cy="14" r="5" fill="#718096" />
        {/* Manchas oculares */}
        <ellipse cx="26" cy="27" rx="8" ry="9" fill="#2D3748" />
        <ellipse cx="44" cy="27" rx="8" ry="9" fill="#2D3748" />
        {/* Ojos */}
        <circle cx="26" cy="27" r="5" fill="white" />
        <circle cx="44" cy="27" r="5" fill="white" />
        <motion.circle
          cx="26" cy="27" r="3.5"
          fill="#1A1A2E"
          animate={animado ? { scaleY: [1, 0.1, 1] } : undefined}
          transition={{ duration: 3.5, repeat: Infinity, times: [0, 0.5, 1] }}
          style={{ originX: '26px', originY: '27px' }}
        />
        <motion.circle
          cx="44" cy="27" r="3.5"
          fill="#1A1A2E"
          animate={animado ? { scaleY: [1, 0.1, 1] } : undefined}
          transition={{ duration: 3.5, repeat: Infinity, times: [0, 0.5, 1], delay: 0.1 }}
          style={{ originX: '44px', originY: '27px' }}
        />
        <circle cx="27" cy="25.5" r="1.2" fill="white" />
        <circle cx="45" cy="25.5" r="1.2" fill="white" />
        {/* Nariz */}
        <ellipse cx="35" cy="35" rx="5" ry="3.5" fill="#2D3748" />
        {/* Boca */}
        <path d="M 30 38 Q 35 43 40 38" fill="none" stroke="#2D3748" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="35" y1="38" x2="35" y2="35" stroke="#2D3748" strokeWidth="1.5" />
        {/* Mejillas */}
        <circle cx="22" cy="37" r="5" fill="#FEE2E2" opacity="0.5" />
        <circle cx="48" cy="37" r="5" fill="#FEE2E2" opacity="0.5" />
        {/* Patas */}
        <ellipse cx="20" cy="70" rx="9" ry="6" fill="#2D3748" opacity="0.7" />
        <ellipse cx="50" cy="70" rx="9" ry="6" fill="#2D3748" opacity="0.7" />
        <ellipse cx="20" cy="68" rx="7" ry="4" fill="#718096" opacity="0.5" />
        <ellipse cx="50" cy="68" rx="7" ry="4" fill="#718096" opacity="0.5" />
        {/* Panza blanca */}
        <ellipse cx="35" cy="55" rx="12" ry="11" fill="white" />
      </svg>
    </motion.div>
  );
}
