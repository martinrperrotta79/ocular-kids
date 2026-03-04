# 👁️ OcularKids

**PWA de oftalmología pediátrica** para uso clínico en consultorio. Diseñada para funcionar en dispositivos Android (Samsung mid-range) sin conexión a internet.

> Desarrollada en Argentina · Uso clínico pediátrico · Offline-first

---

## ✨ Características

### 🔬 Herramientas clínicas (Sprints 2–3)
| Módulo | Descripción |
|---|---|
| **Linterna** | Torch + estroboscópico 1–10 Hz + personaje Milu |
| **Hirschberg** | Cámara + overlay SVG concéntrico + captura + anotación |
| **Cover Test** | DualMode médico/paciente + Kiko + timer + checklist ET/XT/HT |
| **RAPD** | Protocolo 3 ciclos OD/OI + torch + registro 0/1+/2+/3+/4+ |
| **Agudeza Visual** | 4 optotipos (LEA/HOTV/E/Snellen), calibración DPI, 3/5/6m |
| **Visión Color** | Placas pseudoisocromáticas + D-15 drag & drop |
| **Motilidad** | Lumi animado en 9 posiciones + nistagmo |
| **Estereopsis** | Puntos pseudoaleatorios + Remi saltando |
| **Contraste** | Letras/figuras en 4 niveles + protocolo 4 resp/nivel |
| **Campo Visual** | Zuri aparece en cuadrantes, mapa binocular |
| **Amsler** | Grilla SVG 20×20, touch drawing, fondo oscuro |
| **Reflejo Rojo** | Guía 5 pasos + cámara + alerta URGENTE leucocoria |

### 🏥 Gestión clínica (Sprints 4–5)
- **Ficha del paciente** — 5 tabs (Datos, Tutores, Coberturas, Historia, Acuerdos)
- **Nueva consulta** — búsqueda de paciente + tipo + motivo rápido
- **Detalle de consulta** — diagnóstico, indicaciones, tests, cobro
- **Firma digital** — canvas touch/mouse, exporta PNG
- **Agenda** — strip semanal 7 días, modal de turno, marcar atendidos
- **Registro de cobro** — catálogo de prestaciones, OS + coseguro + particular, múltiples pagos

### 📚 Recursos (Sprint 6)
- **Vademécum** — 16 medicamentos oftálmicos pediátricos + favoritos + grupos
- **Calculadoras** — dosis (mg/kg → mL), refracción (EE + transposición), ambliopía (adherencia)
- **Atlas de enfermedades** — 20 entidades + Wikipedia API + cache offline

### 🤖 Lumi IA (Sprint 7)
- Chat con **Claude claude-opus-4-5** (Anthropic)
- Setup de API key cifrada localmente
- Historial persistente en IndexedDB
- Prompts rápidos de oftalmología pediátrica

### 📊 Reportes y configuración (Sprint 8)
- **Reportes** — recharts (Line, Pie, Bar), filtro por período
- **Configuración** — datos del médico, CBU/alias, API key, dark mode, danger zone

---

## 🎨 Personajes

| Personaje | Módulo |
|---|---|
| 🌞 **Lumi** (sol) | Mascota principal + Motilidad + Chat IA |
| 🦉 **Beto** (búho) | Agudeza Visual |
| 🦋 **Copi** (mariposa) | Visión Color |
| 🐸 **Remi** (rana) | Estereopsis |
| 🌙 **Milu** (luna) | Linterna + RAPD |
| 🐝 **Zuri** (abeja) | Campo Visual |
| 🐼 **Pochi** (panda) | Contraste |
| 🐒 **Kiko** (mono) | Cover Test |

---

## 🛠️ Stack técnico

```
React 19 + Vite 7 + Tailwind CSS v4
Framer Motion 12     → animaciones + DualMode
Dexie.js 4           → IndexedDB (15 tablas, offline-first)
Zustand 5            → estado global persistido
React Router 7       → lazy routes
recharts             → gráficos estadísticos
vite-plugin-pwa      → Service Worker + manifest
@anthropic-ai/sdk    → Chat IA (browser directo)
```

---

## 🚀 Inicio rápido

```bash
# Instalar dependencias
npm install

# Servidor de desarrollo (puerto 5173)
npm run dev

# Build de producción + PWA
npm run build

# Preview del build
npm run preview
```

---

## 📂 Estructura del proyecto

```
src/
├── components/
│   ├── characters/      # 8 SVG animados (Lumi, Beto, Copi, Remi, Milu, Zuri, Pochi, Kiko)
│   ├── firma/           # FirmaDigital (canvas touch)
│   └── layout/          # AppLayout, BottomNav
├── db/
│   └── database.js      # Dexie — 15 tablas + datos iniciales
├── hooks/
│   └── useCamera.js     # Permisos, torch, ImageCapture, WakeLock
├── modules/
│   └── clinicos/        # 12 herramientas clínicas (Sprint 2 y 3)
├── pages/               # 13 páginas (Sprints 1, 4–8)
└── store/
    └── useStore.js      # Zustand — estado global
```

---

## 🏗️ Base de datos (IndexedDB)

15 tablas vía Dexie.js:

`pacientes` · `tutores` · `coberturas` · `consultas` · `resultadosTests` · `prestaciones` · `pagos` · `autorizaciones` · `turnos` · `medicamentos` · `obrasSociales` · `prestacionesCatalogo` · `atlasEnfermedades` · `chatHistorial` · `consentimientos`

Datos precargados:
- **36 obras sociales** argentinas (nacionales + provinciales)
- **16 medicamentos** oftálmicos pediátricos con dosis
- **15 prestaciones** del nomenclador AMFa/FEMECA
- **20 enfermedades** del atlas con código CIE-10

---

## 🔐 Privacidad y seguridad

- Todos los datos se almacenan **localmente en el dispositivo** (IndexedDB)
- La API key de Anthropic se guarda cifrada con `btoa` en localStorage
- Sin backend propio — funciona 100% offline excepto el Chat IA y el Atlas
- Compatible con normativa de confidencialidad médica argentina

---

## 📱 PWA — instalación en Android

1. Abrir la app en Chrome
2. Menú → "Agregar a pantalla de inicio"
3. La app funciona offline con Service Worker

---

## 📄 Licencia

Uso clínico privado. No distribuir sin autorización.
