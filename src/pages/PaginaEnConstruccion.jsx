import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Lumi from '../components/characters/Lumi';

export default function PaginaEnConstruccion({ titulo = 'Módulo', emoji = '🔧', sprint }) {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] px-6 text-center">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="flex flex-col items-center gap-4"
      >
        <Lumi estado="curioso" size={90} />
        <span className="text-5xl">{emoji}</span>
        <h1 className="text-2xl font-extrabold text-texto">{titulo}</h1>
        {sprint && (
          <div className="badge badge-sospechoso">
            Sprint {sprint} — En desarrollo
          </div>
        )}
        <p className="text-texto-suave text-sm max-w-xs leading-relaxed">
          Este módulo está siendo construido. ¡Lumi está trabajando muy duro en ello!
        </p>
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => navigate(-1)}
          className="btn-primary mt-2"
        >
          Volver
        </motion.button>
      </motion.div>
    </div>
  );
}
