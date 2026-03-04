import { motion } from 'framer-motion';

/**
 * REMI — Rana que salta en "3D"
 * Módulo: Estereopsis
 */
export default function Remi({ size = 120, animado = true, saltando = false, className = '' }) {
  const saltarVariants = {
    idle: { y: 0, scaleY: 1, scaleX: 1 },
    saltar: {
      y: [0, -30, 0],
      scaleY: [1, 1.15, 0.85, 1],
      scaleX: [1, 0.9, 1.1, 1],
      transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
    },
    animate: {
      y: [0, -8, 0],
      transition: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
    }
  };

  return (
    <motion.div
      className={`inline-flex items-center justify-center select-none ${className}`}
      variants={saltarVariants}
      animate={saltando ? 'saltar' : animado ? 'animate' : 'idle'}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 70 65" width={size} height={size * 0.93}>
        {/* Sombra */}
        <motion.ellipse
          cx="35" cy="65" rx="18" ry="4"
          fill="rgba(0,0,0,0.12)"
          animate={animado ? { scaleX: [1, 0.7, 1], opacity: [0.5, 0.3, 0.5] } : undefined}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Patas traseras */}
        <ellipse cx="12" cy="50" rx="10" ry="6" fill="#5AB552" transform="rotate(-30, 12, 50)" />
        <ellipse cx="58" cy="50" rx="10" ry="6" fill="#5AB552" transform="rotate(30, 58, 50)" />
        {/* Dedos traseros */}
        {[-15, -5, 5].map((angle, i) => (
          <ellipse key={i} cx={8 + i * 4} cy={56} rx="4" ry="2.5" fill="#4A9E44"
            transform={`rotate(${angle - 30}, ${8 + i * 4}, 56)`} />
        ))}
        {[58, 62, 66].map((cx, i) => (
          <ellipse key={i} cx={cx} cy={56} rx="4" ry="2.5" fill="#4A9E44"
            transform={`rotate(${30 + (i - 1) * 10}, ${cx}, 56)`} />
        ))}
        {/* Cuerpo */}
        <ellipse cx="35" cy="42" rx="20" ry="18" fill="#6BCB77" />
        {/* Panza */}
        <ellipse cx="35" cy="46" rx="14" ry="12" fill="#C8F0CB" />
        {/* Manchas del cuerpo */}
        <circle cx="28" cy="38" r="3" fill="#5AB552" opacity="0.5" />
        <circle cx="42" cy="40" r="2.5" fill="#5AB552" opacity="0.5" />
        {/* Patas delanteras */}
        <ellipse cx="16" cy="36" rx="7" ry="5" fill="#6BCB77" transform="rotate(-20, 16, 36)" />
        <ellipse cx="54" cy="36" rx="7" ry="5" fill="#6BCB77" transform="rotate(20, 54, 36)" />
        {/* Cabeza */}
        <ellipse cx="35" cy="24" rx="18" ry="15" fill="#6BCB77" />
        {/* Ojos bulbosos — grandes */}
        <circle cx="24" cy="15" r="10" fill="#A8E6AC" />
        <circle cx="46" cy="15" r="10" fill="#A8E6AC" />
        <circle cx="24" cy="15" r="7" fill="#FFFFFF" />
        <circle cx="46" cy="15" r="7" fill="#FFFFFF" />
        <circle cx="24" cy="15" r="4.5" fill="#2D3748" />
        <circle cx="46" cy="15" r="4.5" fill="#2D3748" />
        <circle cx="25.5" cy="13.5" r="1.5" fill="white" />
        <circle cx="47.5" cy="13.5" r="1.5" fill="white" />
        {/* Boca — sonrisa de rana */}
        <path d="M 22 30 Q 35 38 48 30" fill="none" stroke="#2D3748" strokeWidth="2" strokeLinecap="round" />
        <path d="M 22 30 Q 35 36 48 30" fill="#FF8FAB" opacity="0.3" />
        {/* Narinas */}
        <circle cx="31" cy="24" r="1.5" fill="#4A9E44" opacity="0.6" />
        <circle cx="39" cy="24" r="1.5" fill="#4A9E44" opacity="0.6" />
      </svg>
    </motion.div>
  );
}
