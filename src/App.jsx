import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import Lumi from './components/characters/Lumi';

// ─── Páginas base ──────────────────────────────────────────────────────────
const Dashboard    = lazy(() => import('./pages/Dashboard'));
const Pacientes    = lazy(() => import('./pages/Pacientes'));
const Herramientas = lazy(() => import('./pages/Herramientas'));
const Mas          = lazy(() => import('./pages/Mas'));

// ─── Sprint 2 — Herramientas clínicas con hardware ────────────────────────
const Linterna     = lazy(() => import('./modules/clinicos/Linterna'));
const Hirschberg   = lazy(() => import('./modules/clinicos/Hirschberg'));
const CoverTest    = lazy(() => import('./modules/clinicos/CoverTest'));
const RAPD         = lazy(() => import('./modules/clinicos/RAPD'));

// ─── Sprint 3 — Suite de evaluación visual ────────────────────────────────
const AgudezaVisual = lazy(() => import('./modules/clinicos/AgudezaVisual'));
const VisionColor   = lazy(() => import('./modules/clinicos/VisionColor'));
const Motilidad     = lazy(() => import('./modules/clinicos/Motilidad'));
const Estereopsis   = lazy(() => import('./modules/clinicos/Estereopsis'));
const Contraste     = lazy(() => import('./modules/clinicos/Contraste'));
const CampoVisual   = lazy(() => import('./modules/clinicos/CampoVisual'));
const Amsler        = lazy(() => import('./modules/clinicos/Amsler'));
const ReflejoRojo   = lazy(() => import('./modules/clinicos/ReflejoRojo'));

// ─── Sprint 4 — Gestión de pacientes y consultas ──────────────────────────
const FichaPaciente    = lazy(() => import('./pages/FichaPaciente'));
const NuevaConsulta    = lazy(() => import('./pages/NuevaConsulta'));
const DetalleConsulta  = lazy(() => import('./pages/DetalleConsulta'));

// ─── Sprint 5 — Agenda y cobros ───────────────────────────────────────────
const Agenda        = lazy(() => import('./pages/Agenda'));
const RegistroCobro = lazy(() => import('./pages/RegistroCobro'));

// ─── Sprint 6 — Recursos clínicos ─────────────────────────────────────────
const Vademecum    = lazy(() => import('./pages/Vademecum'));
const Calculadoras = lazy(() => import('./pages/Calculadoras'));
const Atlas        = lazy(() => import('./pages/Atlas'));

// ─── Sprint 7 — Chat IA ───────────────────────────────────────────────────
const Chat = lazy(() => import('./pages/Chat'));

// ─── Sprint 8 — Reportes y configuración ─────────────────────────────────
const Reportes      = lazy(() => import('./pages/Reportes'));
const Configuracion = lazy(() => import('./pages/Configuracion'));

// ─── Loading fallback con Lumi ────────────────────────────────────────────
function LoadingLumi() {
  return (
    <div className="flex flex-col items-center justify-center min-h-dvh gap-4 bg-fondo">
      <Lumi estado="pensando" size={80} />
      <p className="text-texto-suave font-bold text-sm">Cargando...</p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingLumi />}>
        <Routes>
          <Route element={<AppLayout />}>
            {/* Dashboard */}
            <Route index element={<Dashboard />} />

            {/* Pacientes */}
            <Route path="pacientes" element={<Pacientes />} />
            <Route path="pacientes/:id" element={<FichaPaciente />} />

            {/* Agenda */}
            <Route path="agenda" element={<Agenda />} />

            {/* Herramientas clínicas */}
            <Route path="herramientas" element={<Herramientas />} />
            <Route path="herramientas/linterna" element={<Linterna />} />
            <Route path="herramientas/hirschberg" element={<Hirschberg />} />
            <Route path="herramientas/cover-test" element={<CoverTest />} />
            <Route path="herramientas/pupilar" element={<RAPD />} />
            <Route path="herramientas/agudeza" element={<AgudezaVisual />} />
            <Route path="herramientas/colores" element={<VisionColor />} />
            <Route path="herramientas/estereopsis" element={<Estereopsis />} />
            <Route path="herramientas/motilidad" element={<Motilidad />} />
            <Route path="herramientas/contraste" element={<Contraste />} />
            <Route path="herramientas/campo-visual" element={<CampoVisual />} />
            <Route path="herramientas/amsler" element={<Amsler />} />
            <Route path="herramientas/reflejo-rojo" element={<ReflejoRojo />} />

            {/* Consultas */}
            <Route path="consulta/nueva" element={<NuevaConsulta />} />
            <Route path="consulta/:id" element={<DetalleConsulta />} />
            <Route path="consulta/:id/cobro" element={<RegistroCobro />} />

            {/* Recursos */}
            <Route path="vademecum" element={<Vademecum />} />
            <Route path="calculadoras" element={<Calculadoras />} />
            <Route path="atlas" element={<Atlas />} />

            {/* Chat IA */}
            <Route path="chat" element={<Chat />} />

            {/* Analytics */}
            <Route path="reportes" element={<Reportes />} />

            {/* Configuración */}
            <Route path="configuracion" element={<Configuracion />} />

            {/* Más */}
            <Route path="mas" element={<Mas />} />

            {/* 404 */}
            <Route path="*" element={<Dashboard />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
