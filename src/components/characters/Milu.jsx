import { motion } from 'framer-motion';

/**
 * MILU — Luna suave (modo noche)
 * Módulo: Linterna / Pupilar / RAPD
 */
export default function Milu({ size = 120, animado = true, className = '' }) {
  const brilloVariants = {
    animate: {
      filter: [
        'drop-shadow(0 0 6px rgba(147, 197, 253, 0.4))',
        'drop-shadow(0 0 18px rgba(147, 197, 253, 0.8))',
        'drop-shadow(0 0 6px rgba(147, 197, 253, 0.4))'
      ],
      transition: { duration: 2.5, repeat: Infinity, ease: 'easeInOut' }
    }
  };

  const floatVariants = {
    animate: {
      y: [0, -6, 0],
      transition: { duration: 3, repeat: Infinity, ease: 'easeInOut' }
    }
  };

  const estrellasVariants = (delay) => ({
    animate: {
      opacity: [0, 1, 0],
      scale: [0.5, 1, 0.5],
      transition: { duration: 2, repeat: Infinity, delay, ease: 'easeInOut' }
    }
  });

  return (
    <motion.div
      className={`inline-flex items-center justify-center select-none ${className}`}
      variants={floatVariants}
      animate={animado ? 'animate' : undefined}
      style={{ width: size, height: size }}
    >
      <motion.svg
        viewBox="0 0 70 70"
        width={size}
        height={size}
        variants={brilloVariants}
        animate={animado ? 'animate' : undefined}
      >
        {/* Estrellas decorativas */}
        {animado && [
          { x: 5, y: 10, delay: 0 },
          { x: 62, y: 8, delay: 0.7 },
          { x: 8, y: 55, delay: 1.2 },
          { x: 60, y: 55, delay: 0.4 },
          { x: 35, y: 5, delay: 0.9 },
        ].map((star, i) => (
          <motion.text
            key={i}
            x={star.x}
            y={star.y}
            fontSize="8"
            textAnchor="middle"
            fill="#93C5FD"
            variants={estrellasVariants(star.delay)}
            animate="animate"
          >
            ✦
          </motion.text>
        ))}

        {/* Luna creciente — cuerpo principal */}
        <path
          d="M 35 10 A 25 25 0 1 1 35 60 A 15 15 0 1 0 35 10"
          fill="#DBEAFE"
        />
        {/* Superficie lunar suave */}
        <path
          d="M 35 10 A 25 25 0 1 1 35 60 A 15 15 0 1 0 35 10"
          fill="url(#lunaGrad)"
        />
        <defs>
          <radialGradient id="lunaGrad" cx="40%" cy="35%">
            <stop offset="0%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#BFDBFE" />
          </radialGradient>
        </defs>

        {/* Ojos soñolientos y tiernos */}
        <motion.g
          animate={animado ? { scaleY: [1, 0.1, 1] } : undefined}
          transition={{ duration: 4, repeat: Infinity, times: [0, 0.5, 1] }}
          style={{ originX: '28px', originY: '30px' }}
        >
          <circle cx="28" cy="30" r="4" fill="#1E3A5F" />
          <circle cx="29.5" cy="28.5" r="1.3" fill="white" />
        </motion.g>
        <motion.g
          animate={animado ? { scaleY: [1, 0.1, 1] } : undefined}
          transition={{ duration: 4, repeat: Infinity, times: [0, 0.5, 1], delay: 0.1 }}
          style={{ originX: '42px', originY: '30px' }}
        >
          <circle cx="42" cy="30" r="4" fill="#1E3A5F" />
          <circle cx="43.5" cy="28.5" r="1.3" fill="white" />
        </motion.g>

        {/* Sonrisa dormida y tranquila */}
        <path d="M 26 40 Q 35 45 44 40" fill="none" stroke="#1E3A5F" strokeWidth="1.8" strokeLinecap="round" />

        {/* Mejillas de dormida */}
        <circle cx="24" cy="37" r="4" fill="#FBCFE8" opacity="0.4" />
        <circle cx="46" cy="37" r="4" fill="#FBCFE8" opacity="0.4" />

        {/* Lunares de la luna */}
        <circle cx="48" cy="22" r="3" fill="#93C5FD" opacity="0.35" />
        <circle cx="52" cy="35" r="2" fill="#93C5FD" opacity="0.35" />
        <circle cx="45" cy="48" r="4" fill="#93C5FD" opacity="0.3" />

        {/* Gorrito de dormir */}
        <path d="M 20 18 L 35 5 L 42 25" fill="#93C5FD" opacity="0.6" />
        <circle cx="35" cy="5" r="3" fill="#DBEAFE" />
        <path d="M 18 22 Q 35 15 44 24" fill="#93C5FD" opacity="0.6" />
      </motion.svg>
    </motion.div>
  );
}
