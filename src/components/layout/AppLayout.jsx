import { Outlet } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import BottomNav from './BottomNav';
import useStore from '../../store/useStore';
import AlertaGlobal from '../ui/AlertaGlobal';

export default function AppLayout() {
  const { modo, alerta } = useStore();

  // En modo paciente no se muestra el layout normal
  if (modo === 'paciente') {
    return (
      <div className="w-full min-h-dvh bg-fondo-oscuro">
        <Outlet />
      </div>
    );
  }

  return (
    <div className="w-full min-h-dvh bg-fondo flex flex-col font-nunito">
      {/* Alerta global */}
      <AnimatePresence>
        {alerta && <AlertaGlobal alerta={alerta} />}
      </AnimatePresence>

      {/* Contenido principal */}
      <main
        className="flex-1 overflow-y-auto scroll-smooth"
        style={{ paddingBottom: 'calc(4rem + env(safe-area-inset-bottom))' }}
      >
        <Outlet />
      </main>

      {/* Navegación inferior */}
      <BottomNav />
    </div>
  );
}
