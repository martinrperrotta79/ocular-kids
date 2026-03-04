import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ============================================================
// STORE PRINCIPAL — OcularKids
// ============================================================

const useStore = create(
  persist(
    (set, get) => ({
      // ---- MÉDICO / CONFIGURACIÓN ----
      medico: null,
      setMedico: (medico) => set({ medico }),

      // ---- PACIENTE ACTIVO ----
      pacienteActivo: null,
      setPacienteActivo: (paciente) => set({ pacienteActivo: paciente }),

      // ---- CONSULTA ACTIVA ----
      consultaActiva: null,
      setConsultaActiva: (consulta) => set({ consultaActiva: consulta }),

      // ---- MODO DE PANTALLA ----
      // 'medico' | 'paciente'
      modo: 'medico',
      setModo: (modo) => set({ modo }),
      toggleModo: () => set((state) => ({
        modo: state.modo === 'medico' ? 'paciente' : 'medico'
      })),

      // ---- MODO OSCURO ----
      modoOscuro: false,
      toggleModoOscuro: () => set((state) => ({ modoOscuro: !state.modoOscuro })),

      // ---- AUDIO ----
      audioActivado: false,
      toggleAudio: () => set((state) => ({ audioActivado: !state.audioActivado })),

      // ---- RESULTADO DE TEST ACTIVO ----
      testActivo: null, // { tipo, ojo, datos }
      setTestActivo: (test) => set({ testActivo: test }),
      clearTestActivo: () => set({ testActivo: null }),

      // ---- RESULTADOS DE LA CONSULTA ACTUAL ----
      resultadosConsulta: {
        agudezaVisual: { od: null, oi: null, ao: null, conCorreccion: false },
        refraccion: { od: { esfera: null, cilindro: null, eje: null }, oi: { esfera: null, cilindro: null, eje: null } },
        motilidad: null,
        alineacion: null,
        visionColor: null,
        estereopsis: null,
        campoVisual: { od: null, oi: null },
        pio: { od: null, oi: null },
        reflejoRojo: null,
        hirschberg: null,
      },
      setResultadoTest: (tipo, datos) => set((state) => ({
        resultadosConsulta: { ...state.resultadosConsulta, [tipo]: datos }
      })),
      clearResultadosConsulta: () => set({
        resultadosConsulta: {
          agudezaVisual: { od: null, oi: null, ao: null, conCorreccion: false },
          refraccion: { od: { esfera: null, cilindro: null, eje: null }, oi: { esfera: null, cilindro: null, eje: null } },
          motilidad: null,
          alineacion: null,
          visionColor: null,
          estereopsis: null,
          campoVisual: { od: null, oi: null },
          pio: { od: null, oi: null },
          reflejoRojo: null,
          hirschberg: null,
        }
      }),

      // ---- CHAT IA ----
      chatMensajes: [],
      addMensajeChat: (mensaje) => set((state) => ({
        chatMensajes: [...state.chatMensajes, mensaje]
      })),
      clearChatMensajes: () => set({ chatMensajes: [] }),

      // ---- API KEY ANTHROPIC (solo en memoria, se persiste cifrada en DB) ----
      anthropicApiKey: null,
      setAnthropicApiKey: (key) => set({ anthropicApiKey: key }),

      // ---- NOTIFICACIÓN / ALERTA GLOBAL ----
      alerta: null, // { tipo: 'urgente'|'info'|'exito'|'error', mensaje, duracion }
      setAlerta: (alerta) => {
        set({ alerta });
        if (alerta?.duracion) {
          setTimeout(() => set({ alerta: null }), alerta.duracion);
        }
      },
      clearAlerta: () => set({ alerta: null }),

      // ---- BANNER PWA INSTALACIÓN ----
      deferredInstallPrompt: null,
      setDeferredInstallPrompt: (prompt) => set({ deferredInstallPrompt: prompt }),

      // ---- FILTROS Y BÚSQUEDA ----
      busquedaPacientes: '',
      setBusquedaPacientes: (q) => set({ busquedaPacientes: q }),
    }),
    {
      name: 'ocular-kids-store',
      // No persistir datos sensibles ni estados temporales
      partialize: (state) => ({
        medico: state.medico,
        modoOscuro: state.modoOscuro,
        audioActivado: state.audioActivado,
      }),
    }
  )
);

export default useStore;
