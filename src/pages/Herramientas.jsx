import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Lumi from '../components/characters/Lumi';
import Beto from '../components/characters/Beto';
import Copi from '../components/characters/Copi';
import Remi from '../components/characters/Remi';
import Milu from '../components/characters/Milu';
import Zuri from '../components/characters/Zuri';
import Pochi from '../components/characters/Pochi';
import Kiko from '../components/characters/Kiko';

const MODULOS = [
  {
    to: '/herramientas/linterna',
    personaje: <Milu size={56} />,
    titulo: 'Linterna',
    desc: 'Torch + estroboscópico',
    color: '#1A1A2E',
    textColor: 'white',
  },
  {
    to: '/herramientas/hirschberg',
    personaje: <Lumi size={56} estado="curioso" />,
    titulo: 'Hirschberg',
    desc: 'Reflejo corneal con cámara',
    color: '#EFF6FF',
    textColor: '#2D3748',
  },
  {
    to: '/herramientas/cover-test',
    personaje: <Kiko size={56} />,
    titulo: 'Cover Test',
    desc: 'Test de alineación guiado',
    color: '#FFF0F0',
    textColor: '#2D3748',
  },
  {
    to: '/herramientas/pupilar',
    personaje: <Milu size={56} />,
    titulo: 'RAPD',
    desc: 'Reflejo pupilar alternante',
    color: '#1A1A2E',
    textColor: 'white',
  },
  {
    to: '/herramientas/agudeza',
    personaje: <Beto size={56} />,
    titulo: 'Agudeza Visual',
    desc: 'LEA, HOTV, E girada, Snellen',
    color: '#EFF6FF',
    textColor: '#2D3748',
  },
  {
    to: '/herramientas/colores',
    personaje: <Copi size={56} />,
    titulo: 'Visión del Color',
    desc: 'Ishihara, HRR, D-15',
    color: '#F0FFF4',
    textColor: '#2D3748',
  },
  {
    to: '/herramientas/estereopsis',
    personaje: <Remi size={56} />,
    titulo: 'Estereopsis',
    desc: 'Test de profundidad',
    color: '#F0FFF4',
    textColor: '#2D3748',
  },
  {
    to: '/herramientas/motilidad',
    personaje: <Lumi size={56} estado="feliz" />,
    titulo: 'Motilidad',
    desc: '9 posiciones de mirada',
    color: '#FFFBEB',
    textColor: '#2D3748',
  },
  {
    to: '/herramientas/contraste',
    personaje: <Pochi size={56} />,
    titulo: 'Contraste',
    desc: 'Pelli-Robson simplificado',
    color: '#F8FAFC',
    textColor: '#2D3748',
  },
  {
    to: '/herramientas/campo-visual',
    personaje: <Zuri size={56} />,
    titulo: 'Campo Visual',
    desc: 'Confrontación con Zuri',
    color: '#FFFBEB',
    textColor: '#2D3748',
  },
  {
    to: '/herramientas/amsler',
    personaje: <Lumi size={56} estado="curioso" />,
    titulo: 'Test de Amsler',
    desc: 'Grilla de distorsión macular',
    color: '#1A1A2E',
    textColor: 'white',
  },
  {
    to: '/herramientas/reflejo-rojo',
    personaje: <Lumi size={56} estado="sorprendido" />,
    titulo: 'Reflejo Rojo',
    desc: '⚠️ Leucocoria — alertas urgentes',
    color: '#FFF0F0',
    textColor: '#2D3748',
  },
];

export default function Herramientas() {
  return (
    <div className="px-4 pt-6 pb-4 max-w-lg mx-auto">
      <h1 className="text-2xl font-extrabold text-texto mb-1">Herramientas clínicas</h1>
      <p className="text-texto-suave text-sm mb-5">Tocá una herramienta para comenzar</p>

      <div className="grid grid-cols-2 gap-3">
        {MODULOS.map((mod, i) => (
          <Link key={mod.to} to={mod.to}>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              whileTap={{ scale: 0.94 }}
              className="rounded-3xl p-4 flex flex-col items-center gap-2 text-center shadow-card"
              style={{ background: mod.color, minHeight: 130 }}
            >
              {mod.personaje}
              <div>
                <p className="font-extrabold text-sm leading-tight" style={{ color: mod.textColor }}>
                  {mod.titulo}
                </p>
                <p className="text-xs mt-0.5 opacity-70 leading-tight" style={{ color: mod.textColor }}>
                  {mod.desc}
                </p>
              </div>
            </motion.div>
          </Link>
        ))}
      </div>
    </div>
  );
}
