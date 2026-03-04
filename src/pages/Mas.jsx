import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const ITEMS = [
  { to: '/atlas', emoji: '📚', label: 'Atlas de enfermedades' },
  { to: '/vademecum', emoji: '💊', label: 'Vademécum' },
  { to: '/calculadoras', emoji: '🧮', label: 'Calculadoras clínicas' },
  { to: '/chat', emoji: '🤖', label: 'Lumi IA — Chat clínico' },
  { to: '/reportes', emoji: '📊', label: 'Reportes y estadísticas' },
  { to: '/configuracion', emoji: '⚙️', label: 'Configuración' },
];

export default function Mas() {
  return (
    <div className="px-4 pt-6 max-w-lg mx-auto">
      <h1 className="text-2xl font-extrabold text-texto mb-5">Más opciones</h1>
      <div className="space-y-2">
        {ITEMS.map((item, i) => (
          <Link key={item.to} to={item.to}>
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              whileTap={{ scale: 0.98 }}
              className="card flex items-center gap-4"
            >
              <span className="text-3xl">{item.emoji}</span>
              <span className="font-bold text-texto">{item.label}</span>
              <svg className="ml-auto text-texto-suave" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/>
              </svg>
            </motion.div>
          </Link>
        ))}
      </div>
    </div>
  );
}
