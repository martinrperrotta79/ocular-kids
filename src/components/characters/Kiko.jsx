import { motion } from 'framer-motion';

/**
 * KIKO — Mono que se tapa un ojo
 * Módulo: Cover Test
 */
export default function Kiko({ size = 120, ojoCubierto = null, animado = true, className = '' }) {
  // ojoCubierto: null | 'od' | 'oi'

  const floatVariants = {
    animate: {
      y: [0, -5, 0],
      rotate: [0, 2, -2, 0],
      transition: { duration: 2.5, repeat: Infinity, ease: 'easeInOut' }
    }
  };

  const manoTaparVariants = {
    visible: { opacity: 1, x: 0, transition: { duration: 0.3 } },
    hidden: { opacity: 0, x: -10, transition: { duration: 0.3 } }
  };

  return (
    <motion.div
      className={`inline-flex items-center justify-center select-none ${className}`}
      variants={floatVariants}
      animate={animado ? 'animate' : undefined}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 70 80" width={size} height={size * 1.14}>
        {/* Cola */}
        <path d="M 55 65 Q 70 50 65 35 Q 62 25 68 20" fill="none" stroke="#B8855A" strokeWidth="5" strokeLinecap="round" />
        {/* Cuerpo */}
        <ellipse cx="35" cy="58" rx="18" ry="18" fill="#C8875A" />
        {/* Panza */}
        <ellipse cx="35" cy="60" rx="12" ry="12" fill="#E8B88A" />
        {/* Brazo izquierdo */}
        <ellipse cx="16" cy="52" rx="6" ry="10" fill="#C8875A" transform="rotate(-15, 16, 52)" />
        {/* Brazo derecho */}
        <ellipse cx="54" cy="52" rx="6" ry="10" fill="#C8875A" transform="rotate(15, 54, 52)" />
        {/* Cabeza */}
        <circle cx="35" cy="30" r="20" fill="#C8875A" />
        {/* Orejas */}
        <circle cx="16" cy="24" r="9" fill="#C8875A" />
        <circle cx="54" cy="24" r="9" fill="#C8875A" />
        <circle cx="16" cy="24" r="5" fill="#E8B88A" />
        <circle cx="54" cy="24" r="5" fill="#E8B88A" />
        {/* Cara */}
        <ellipse cx="35" cy="34" rx="14" ry="12" fill="#E8B88A" />
        {/* Ojo izquierdo (OI) */}
        {ojoCubierto === 'oi' ? (
          <motion.g
            variants={manoTaparVariants}
            animate="visible"
          >
            {/* Mano tapando ojo izquierdo */}
            <ellipse cx="26" cy="27" rx="9" ry="7" fill="#C8875A" />
            <path d="M 20 24 Q 26 20 32 24" fill="#C8875A" />
            <line x1="20" y1="24" x2="20" y2="32" stroke="#B8755A" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="32" y1="24" x2="32" y2="32" stroke="#B8755A" strokeWidth="1.5" strokeLinecap="round" />
            <text x="26" y="30" textAnchor="middle" fontSize="10">✋</text>
          </motion.g>
        ) : (
          <g>
            <circle cx="26" cy="27" r="5" fill="white" />
            <motion.circle
              cx="26" cy="27" r="3.5" fill="#2D3748"
              animate={animado ? { scaleY: [1, 0.1, 1] } : undefined}
              transition={{ duration: 4, repeat: Infinity }}
              style={{ originX: '26px', originY: '27px' }}
            />
            <circle cx="27.5" cy="25.5" r="1.2" fill="white" />
          </g>
        )}
        {/* Ojo derecho (OD) */}
        {ojoCubierto === 'od' ? (
          <motion.g variants={manoTaparVariants} animate="visible">
            <ellipse cx="44" cy="27" rx="9" ry="7" fill="#C8875A" />
            <text x="44" y="30" textAnchor="middle" fontSize="10">✋</text>
          </motion.g>
        ) : (
          <g>
            <circle cx="44" cy="27" r="5" fill="white" />
            <motion.circle
              cx="44" cy="27" r="3.5" fill="#2D3748"
              animate={animado ? { scaleY: [1, 0.1, 1] } : undefined}
              transition={{ duration: 4, repeat: Infinity, delay: 0.1 }}
              style={{ originX: '44px', originY: '27px' }}
            />
            <circle cx="45.5" cy="25.5" r="1.2" fill="white" />
          </g>
        )}
        {/* Nariz */}
        <ellipse cx="35" cy="36" rx="4" ry="2.5" fill="#A06040" />
        {/* Boca */}
        <path d="M 29 40 Q 35 44 41 40" fill="none" stroke="#A06040" strokeWidth="1.8" strokeLinecap="round" />
        {/* Líneas de expresión */}
        <path d="M 21 18 Q 26 14 31 18" fill="none" stroke="#A06040" strokeWidth="1" opacity="0.5" />
        <path d="M 39 18 Q 44 14 49 18" fill="none" stroke="#A06040" strokeWidth="1" opacity="0.5" />
        {/* Pies */}
        <ellipse cx="25" cy="74" rx="8" ry="5" fill="#B8755A" />
        <ellipse cx="45" cy="74" rx="8" ry="5" fill="#B8755A" />
      </svg>
    </motion.div>
  );
}
