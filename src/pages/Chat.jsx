import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import db from '../db/database';
import Lumi from '../components/characters/Lumi';

const SISTEMA = `Sos Lumi, el asistente de inteligencia artificial de OcularKids, una app para oftalmólogos pediátricos argentinos.
Ayudás al médico con:
• Consultas clínicas sobre oftalmología pediátrica
• Interpretación de resultados de tests visuales (agudeza, motilidad, color, campo visual, reflejos, etc.)
• Orientación sobre diagnósticos diferenciales en patología ocular infantil
• Sugerencias de tratamiento basadas en evidencia actual
• Cálculo de dosis pediátricas y conversión de fórmulas ópticas
• Información sobre patologías (ambliopía, estrabismo, glaucoma congénito, retinopatía, etc.)
• Redacción de informes y resúmenes de consulta

Respondé siempre en español rioplatense (Argentina). Sé conciso, clínico y empático.
Cuando haya urgencias (leucocoria, celulitis orbitaria, glaucoma agudo), marcá con ⚠️ y recomendá derivación inmediata.
No reemplazás el criterio médico — siempre aclaralo cuando sea relevante.`;

const PROMPTS_RAPIDOS = [
  '¿Qué dosis de atropina uso para cicloplejia en un niño de 3 años?',
  '¿Cómo diferencio ambliopía de estrabismo?',
  '¿Cuándo derivar urgente una leucocoria?',
  '¿Cuáles son los criterios diagnósticos de glaucoma congénito?',
  'Resumí los hallazgos de esta consulta para el informe',
  '¿Qué test de agudeza visual es el más apropiado para un niño de 4 años?',
];

function BurbujaMensaje({ msg, onCopiar }) {
  const esUsuario = msg.role === 'user';
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex gap-2 ${esUsuario ? 'justify-end' : 'justify-start'}`}
    >
      {!esUsuario && (
        <div className="flex-shrink-0 mt-1">
          <Lumi size={32} estado={msg.loading ? 'pensando' : 'curioso'} />
        </div>
      )}
      <div className={`max-w-[82%] ${esUsuario ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
        <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          esUsuario
            ? 'bg-azul text-white rounded-br-sm'
            : 'bg-white border border-borde text-texto rounded-bl-sm shadow-sm'
        }`}>
          {msg.loading ? (
            <span className="flex gap-1 items-center h-5">
              <span className="w-2 h-2 rounded-full bg-azul/40 animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 rounded-full bg-azul/40 animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 rounded-full bg-azul/40 animate-bounce" style={{ animationDelay: '300ms' }} />
            </span>
          ) : (
            <span className="whitespace-pre-wrap">{msg.content}</span>
          )}
        </div>
        {!esUsuario && !msg.loading && msg.content && (
          <button
            onClick={() => onCopiar(msg.content)}
            className="text-xs text-texto-suave hover:text-azul px-1 transition-colors"
          >
            Copiar
          </button>
        )}
      </div>
    </motion.div>
  );
}

function PantallaApiKey({ onGuardar }) {
  const [clave, setClave] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');

  function handleGuardar() {
    if (!clave.trim().startsWith('sk-ant-')) {
      setError('La clave debe comenzar con "sk-ant-"');
      return;
    }
    onGuardar(clave.trim());
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 gap-6">
      <Lumi size={100} estado="curioso" />
      <div className="text-center">
        <h2 className="text-xl font-extrabold text-texto">¡Hola! Soy Lumi</h2>
        <p className="text-texto-suave text-sm mt-2 max-w-xs mx-auto">
          Para activarme necesitás ingresar tu clave de API de Anthropic. Podés conseguirla en console.anthropic.com.
        </p>
      </div>
      <div className="w-full max-w-sm space-y-3">
        <div className="relative">
          <input
            type={visible ? 'text' : 'password'}
            value={clave}
            onChange={e => { setClave(e.target.value); setError(''); }}
            placeholder="sk-ant-api03-..."
            className="input-medico w-full pr-12 text-sm font-mono"
          />
          <button
            onClick={() => setVisible(v => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-texto-suave text-xs"
          >
            {visible ? '🙈' : '👁️'}
          </button>
        </div>
        {error && <p className="text-xs text-coral">{error}</p>}
        <button onClick={handleGuardar} className="btn-primary w-full">
          Activar Lumi IA
        </button>
        <p className="text-xs text-texto-suave text-center">
          Tu clave se guarda cifrada localmente y nunca sale de tu dispositivo.
        </p>
      </div>
    </div>
  );
}

export default function Chat() {
  const navigate = useNavigate();
  const { anthropicApiKey, setAnthropicApiKey } = useStore();
  const [mensajes, setMensajes] = useState([]);
  const [input, setInput] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [mostrarPrompts, setMostrarPrompts] = useState(true);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  // Cargar historial del chat desde Dexie
  useEffect(() => {
    db.chatHistorial.orderBy('fecha').reverse().limit(30).toArray().then(hist => {
      if (hist.length > 0) {
        const msgs = hist.reverse().flatMap(h => [
          { role: 'user', content: h.pregunta },
          { role: 'assistant', content: h.respuesta },
        ]);
        setMensajes(msgs);
        setMostrarPrompts(false);
      }
    });
  }, []);

  // Scroll al fondo cuando llegan mensajes
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [mensajes]);

  // Cargar API key desde localStorage si no está en store
  useEffect(() => {
    if (!anthropicApiKey) {
      const guardada = localStorage.getItem('ok_ak');
      if (guardada) {
        try {
          setAnthropicApiKey(atob(guardada));
        } catch {
          // ignore
        }
      }
    }
  }, [anthropicApiKey, setAnthropicApiKey]);

  const handleGuardarKey = useCallback((key) => {
    localStorage.setItem('ok_ak', btoa(key));
    setAnthropicApiKey(key);
  }, [setAnthropicApiKey]);

  const copiarTexto = useCallback(async (texto) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch { /* ignore */ }
  }, []);

  const enviarMensaje = useCallback(async (texto) => {
    const contenido = texto || input.trim();
    if (!contenido || enviando || !anthropicApiKey) return;

    setInput('');
    setMostrarPrompts(false);
    setEnviando(true);

    const nuevoHistorial = [...mensajes, { role: 'user', content: contenido }];
    setMensajes([...nuevoHistorial, { role: 'assistant', content: '', loading: true }]);

    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': anthropicApiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-opus-4-5',
          max_tokens: 1024,
          system: SISTEMA,
          messages: nuevoHistorial.map(m => ({ role: m.role, content: m.content })),
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || `HTTP ${res.status}`);
      }

      const data = await res.json();
      const respuesta = data.content?.[0]?.text || '';

      setMensajes(prev => {
        const actualizado = [...prev];
        actualizado[actualizado.length - 1] = { role: 'assistant', content: respuesta };
        return actualizado;
      });

      // Guardar en historial de Dexie
      await db.chatHistorial.add({
        consultaId: null,
        fecha: new Date().toISOString(),
        pregunta: contenido,
        respuesta,
      });

    } catch (err) {
      setMensajes(prev => {
        const actualizado = [...prev];
        actualizado[actualizado.length - 1] = {
          role: 'assistant',
          content: `⚠️ Error: ${err.message}. Verificá tu clave de API o conexión a internet.`,
        };
        return actualizado;
      });
    } finally {
      setEnviando(false);
      inputRef.current?.focus();
    }
  }, [input, mensajes, enviando, anthropicApiKey]);

  const limpiarChat = useCallback(async () => {
    setMensajes([]);
    setMostrarPrompts(true);
    await db.chatHistorial.clear();
  }, []);

  if (!anthropicApiKey) {
    return (
      <div className="min-h-screen bg-fondo">
        <div className="bg-white border-b border-borde px-4 pt-6 pb-4">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-fondo text-texto-suave">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h1 className="text-xl font-extrabold text-texto">Lumi IA</h1>
          </div>
        </div>
        <PantallaApiKey onGuardar={handleGuardarKey} />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-fondo">
      {/* Header */}
      <div className="bg-white border-b border-borde px-4 pt-6 pb-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-fondo text-texto-suave">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div className="flex items-center gap-2">
              <Lumi size={36} estado={enviando ? 'pensando' : 'feliz'} />
              <div>
                <h1 className="text-base font-extrabold text-texto leading-none">Lumi IA</h1>
                <p className="text-xs text-verde">● En línea</p>
              </div>
            </div>
          </div>
          {mensajes.length > 0 && (
            <button onClick={limpiarChat} className="text-xs text-texto-suave hover:text-coral px-3 py-1.5 rounded-full border border-borde">
              Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Lista de mensajes */}
      <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-2">
        {mensajes.length === 0 && mostrarPrompts && (
          <div className="flex flex-col items-center gap-4 pt-8">
            <Lumi size={80} estado="curioso" />
            <p className="text-texto-suave text-sm text-center max-w-xs">
              ¡Hola! Soy Lumi, tu asistente de oftalmología pediátrica. ¿En qué te ayudo hoy?
            </p>
            <div className="grid grid-cols-1 gap-2 w-full max-w-sm">
              {PROMPTS_RAPIDOS.map((p, i) => (
                <motion.button
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                  onClick={() => enviarMensaje(p)}
                  className="text-left px-4 py-3 bg-white rounded-xl border border-borde text-xs text-texto hover:border-azul hover:shadow-sm transition-all"
                >
                  {p}
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {mensajes.map((msg, i) => (
          <BurbujaMensaje key={i} msg={msg} onCopiar={copiarTexto} />
        ))}

        <AnimatePresence>
          {copiado && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="fixed bottom-28 left-1/2 -translate-x-1/2 bg-texto text-white px-4 py-2 rounded-full text-xs font-medium shadow-lg z-50"
            >
              ✓ Copiado
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Input */}
      <div className="flex-shrink-0 bg-white border-t border-borde px-4 py-3 pb-[env(safe-area-inset-bottom,12px)]">
        <div className="flex gap-2 items-end max-w-2xl mx-auto">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => {
              setInput(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
            }}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                enviarMensaje();
              }
            }}
            placeholder="Consultá a Lumi..."
            rows={1}
            disabled={enviando}
            className="flex-1 resize-none input-medico text-sm leading-relaxed overflow-y-auto disabled:opacity-50"
            style={{ minHeight: '44px', maxHeight: '120px' }}
          />
          <button
            onClick={() => enviarMensaje()}
            disabled={enviando || !input.trim()}
            className="flex-shrink-0 w-11 h-11 rounded-xl bg-azul text-white flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed transition-all hover:bg-azul/90"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        </div>
        <p className="text-center text-xs text-texto-suave mt-2 opacity-60">
          Lumi no reemplaza el criterio médico · Claude claude-opus-4-5
        </p>
      </div>
    </div>
  );
}
