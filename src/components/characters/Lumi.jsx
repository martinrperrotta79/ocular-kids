import { motion, useAnimation } from 'framer-motion';
import { useEffect } from 'react';

/**
 * LUMI — Pequeño sol animado con ojos expresivos
 * Módulos: Motilidad ocular / Mascota principal
 *
 * Estados: 'curioso' | 'dormido' | 'sorprendido' | 'feliz' | 'celebrando' | 'pensando'
 */

const estadoOjos = {
  curioso: { scaleY: 1, y: 0 },
  dormido: { scaleY: 0.15, y: 2 },
  sorprendido: { scaleY: 1.4, y: -2 },
  feliz: { scaleY: 0.7, y: 1 },
  celebrando: { scaleY: 1.2, y: -1 },
  pensando: { scaleY: 1, y: -1 },
};

const estadoBoca = {
  curioso: 'M 14 26 Q 20 30 26 26',
  dormido: 'M 16 26 Q 20 25 24 26',
  sorprendido: 'M 16 24 Q 20 32 24 24',
  feliz: 'M 13 25 Q 20 32 27 25',
  celebrando: 'M 12 24 Q 20 34 28 24',
  pensando: 'M 15 26 Q 20 28 25 25',
};

export default function Lumi({ estado = 'feliz', size = 120, onClick, className = '' }) {
  const controls = useAnimation();

  useEffect(() => {
    if (estado === 'celebrando') {
      controls.start({
        rotate: [0, -10, 10, -10, 10, 0],
        scale: [1, 1.15, 1.1, 1.15, 1.1, 1],
        transition: { duration: 0.6, ease: 'easeInOut' }
      });
    } else if (estado === 'sorprendido') {
      controls.start({
        scale: [1, 1.2, 1],
        transition: { duration: 0.3, ease: 'backOut' }
      });
    } else {
      controls.start({ rotate: 0, scale: 1, transition: { duration: 0.3 } });
    }
  }, [estado, controls]);

  const rayVariants = {
    animate: {
      rotate: [0, 360],
      transition: {
        duration: 8,
        repeat: Infinity,
        ease: 'linear'
      }
    }
  };

  const floatVariants = {
    animate: {
      y: [0, -6, 0],
      transition: {
        duration: 2.5,
        repeat: Infinity,
        ease: 'easeInOut'
      }
    }
  };

  return (
    <motion.div
      className={`inline-flex items-center justify-center cursor-pointer select-none ${className}`}
      animate={controls}
      onClick={onClick}
      whileTap={{ scale: 0.92 }}
      style={{ width: size, height: size }}
    >
      <motion.svg
        viewBox="0 0 40 40"
        width={size}
        height={size}
        overflow="visible"
        variants={floatVariants}
        animate="animate"
      >
        {/* Sombra suave */}
        <ellipse cx="20" cy="43" rx="10" ry="3" fill="rgba(0,0,0,0.1)" />

        {/* Rayos del sol — rotan lentamente */}
        <motion.g
          style={{ originX: '20px', originY: '20px' }}
          variants={rayVariants}
          animate="animate"
        >
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle, i) => (
            <line
              key={i}
              x1="20"
              y1="20"
              x2={20 + Math.cos((angle * Math.PI) / 180) * 22}
              y2={20 + Math.sin((angle * Math.PI) / 180) * 22}
              stroke="#FFD93D"
              strokeWidth={i % 2 === 0 ? 2.5 : 1.8}
              strokeLinecap="round"
              opacity={i % 2 === 0 ? 0.9 : 0.6}
            />
          ))}
        </motion.g>

        {/* Cuerpo principal — círculo amarillo cálido */}
        <motion.circle
          cx="20"
          cy="20"
          r="12"
          fill="#FFD93D"
          animate={{
            filter: estado === 'celebrando'
              ? ['drop-shadow(0 0 6px #FFD93D)', 'drop-shadow(0 0 14px #FFD93D)', 'drop-shadow(0 0 6px #FFD93D)']
              : 'drop-shadow(0 2px 4px rgba(0,0,0,0.15))'
          }}
          transition={{ duration: 0.8, repeat: estado === 'celebrando' ? Infinity : 0 }}
        />

        {/* Mejillas rosadas */}
        <circle cx="14.5" cy="23" r="3" fill="#FF8FAB" opacity="0.45" />
        <circle cx="25.5" cy="23" r="3" fill="#FF8FAB" opacity="0.45" />

        {/* Ojo izquierdo */}
        <motion.g
          animate={estadoOjos[estado]}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          style={{ originX: '16px', originY: '18px' }}
        >
          <circle cx="16" cy="18" r="2.5" fill="#2D3748" />
          <circle cx="16.8" cy="17.2" r="0.8" fill="white" />
          {/* Brillo */}
          <circle cx="16.8" cy="17.2" r="0.5" fill="white" opacity="0.8" />
        </motion.g>

        {/* Ojo derecho */}
        <motion.g
          animate={estadoOjos[estado]}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          style={{ originX: '24px', originY: '18px' }}
        >
          <circle cx="24" cy="18" r="2.5" fill="#2D3748" />
          <circle cx="24.8" cy="17.2" r="0.8" fill="white" />
          <circle cx="24.8" cy="17.2" r="0.5" fill="white" opacity="0.8" />
        </motion.g>

        {/* Párpados (solo en modo dormido) */}
        {estado === 'dormido' && (
          <>
            <rect x="13.5" y="16.5" width="5" height="2" rx="1" fill="#2D3748" />
            <rect x="21.5" y="16.5" width="5" height="2" rx="1" fill="#2D3748" />
            {/* Zzz */}
            <text x="27" y="13" fontSize="4" fill="#718096" fontWeight="bold">z</text>
            <text x="29" y="10" fontSize="5" fill="#718096" fontWeight="bold">z</text>
          </>
        )}

        {/* Boca animada */}
        <motion.path
          d={estadoBoca[estado]}
          fill="none"
          stroke="#2D3748"
          strokeWidth="1.8"
          strokeLinecap="round"
          animate={{ d: estadoBoca[estado] }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        />

        {/* Estrellitas para celebrar */}
        {estado === 'celebrando' && (
          <>
            {[
              { x: 5, y: 5, delay: 0 },
              { x: 35, y: 5, delay: 0.2 },
              { x: 5, y: 35, delay: 0.1 },
              { x: 35, y: 35, delay: 0.3 },
            ].map((star, i) => (
              <motion.text
                key={i}
                x={star.x}
                y={star.y}
                fontSize="6"
                textAnchor="middle"
                animate={{
                  opacity: [0, 1, 0],
                  scale: [0.5, 1.2, 0.5],
                  y: [star.y, star.y - 6, star.y]
                }}
                transition={{
                  duration: 1,
                  repeat: Infinity,
                  delay: star.delay,
                  ease: 'easeInOut'
                }}
              >
                ⭐
              </motion.text>
            ))}
          </>
        )}

        {/* Indicador de pensando */}
        {estado === 'pensando' && (
          <motion.g
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.2, repeat: Infinity }}
          >
            <circle cx="28" cy="10" r="1.5" fill="#4D96FF" />
            <circle cx="31" cy="7" r="2" fill="#4D96FF" />
            <circle cx="34" cy="4" r="2.5" fill="#4D96FF" />
          </motion.g>
        )}
      </motion.svg>
    </motion.div>
  );
}
