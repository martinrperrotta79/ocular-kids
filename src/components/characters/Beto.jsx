import { motion } from 'framer-motion';

/**
 * BETO — Búho con ojos grandes
 * Módulo: Agudeza Visual
 * Lore: "¡Perdió sus anteojos, ayudalo a ver!"
 */
export default function Beto({ size = 120, animado = true, className = '' }) {
  const floatVariants = {
    animate: {
      y: [0, -5, 0],
      transition: { duration: 3, repeat: Infinity, ease: 'easeInOut' }
    }
  };

  const parpadeoVariants = {
    animate: {
      scaleY: [1, 0.1, 1, 1, 0.1, 1],
      transition: { duration: 4, repeat: Infinity, times: [0, 0.1, 0.2, 0.8, 0.9, 1] }
    }
  };

  return (
    <motion.div
      className={`inline-flex items-center justify-center select-none ${className}`}
      variants={floatVariants}
      animate={animado ? 'animate' : undefined}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 60 70" width={size} height={size * 1.17}>
        {/* Cuerpo */}
        <ellipse cx="30" cy="45" rx="18" ry="22" fill="#C8A96E" />
        {/* Cabeza */}
        <circle cx="30" cy="24" r="18" fill="#D4B896" />
        {/* Orejas/plumas */}
        <polygon points="16,10 12,2 22,8" fill="#9B7E4E" />
        <polygon points="44,10 48,2 38,8" fill="#9B7E4E" />
        {/* Pecho */}
        <ellipse cx="30" cy="48" rx="12" ry="14" fill="#F0E6D3" />
        {/* Marco de anteojos — marco vacío (se los perdió) */}
        <circle cx="22" cy="24" r="9" fill="none" stroke="#7B5C2E" strokeWidth="1.5" strokeDasharray="3 2" opacity="0.5" />
        <circle cx="38" cy="24" r="9" fill="none" stroke="#7B5C2E" strokeWidth="1.5" strokeDasharray="3 2" opacity="0.5" />
        <line x1="31" y1="24" x2="29" y2="24" stroke="#7B5C2E" strokeWidth="1.5" strokeDasharray="2 1" opacity="0.5" />
        {/* Ojos grandes */}
        <motion.g
          style={{ originX: '22px', originY: '24px' }}
          variants={parpadeoVariants}
          animate={animado ? 'animate' : undefined}
        >
          <circle cx="22" cy="24" r="7" fill="#FFFFF0" />
          <circle cx="22" cy="24" r="4.5" fill="#4A3728" />
          <circle cx="24" cy="22" r="1.5" fill="white" />
          <circle cx="24" cy="22" r="0.8" fill="white" opacity="0.9" />
        </motion.g>
        <motion.g
          style={{ originX: '38px', originY: '24px' }}
          variants={parpadeoVariants}
          animate={animado ? 'animate' : undefined}
        >
          <circle cx="38" cy="24" r="7" fill="#FFFFF0" />
          <circle cx="38" cy="24" r="4.5" fill="#4A3728" />
          <circle cx="40" cy="22" r="1.5" fill="white" />
          <circle cx="40" cy="22" r="0.8" fill="white" opacity="0.9" />
        </motion.g>
        {/* Pico */}
        <polygon points="28,30 32,30 30,35" fill="#E8A840" />
        {/* Alas */}
        <ellipse cx="14" cy="46" rx="7" ry="13" fill="#B8966A" transform="rotate(-10, 14, 46)" />
        <ellipse cx="46" cy="46" rx="7" ry="13" fill="#B8966A" transform="rotate(10, 46, 46)" />
        {/* Patas */}
        <line x1="24" y1="64" x2="20" y2="70" stroke="#E8A840" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="36" y1="64" x2="40" y2="70" stroke="#E8A840" strokeWidth="2.5" strokeLinecap="round" />
        {/* Rayitas de cuerpo */}
        <path d="M 22 38 Q 30 42 38 38" fill="none" stroke="#B8966A" strokeWidth="1" opacity="0.5" />
        <path d="M 20 44 Q 30 48 40 44" fill="none" stroke="#B8966A" strokeWidth="1" opacity="0.5" />
      </svg>
    </motion.div>
  );
}
