import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * useCamera — Hook para acceso a cámara y linterna en Android Chrome
 *
 * Características:
 * - Solicita permisos correctamente en respuesta a gesto del usuario
 * - Maneja torch via ImageCapture API (Chrome Android 59+)
 * - Verifica capacidades antes de intentar usarlas
 * - Limpia recursos al desmontar
 */
export function useCamera({ facingMode = 'environment', audio = false } = {}) {
  const [estado, setEstado] = useState('idle'); // 'idle' | 'solicitando' | 'activo' | 'error' | 'denegado'
  const [errorMsg, setErrorMsg] = useState(null);
  const [capacidades, setCapacidades] = useState(null); // { torch, zoom, focusMode, ... }
  const streamRef = useRef(null);
  const videoTrackRef = useRef(null);
  const imageCaptureRef = useRef(null);
  const videoElRef = useRef(null); // ref al elemento <video> del componente

  const iniciar = useCallback(async () => {
    if (estado === 'activo') return;
    setEstado('solicitando');
    setErrorMsg(null);

    try {
      // Constraints específicas para Samsung/Android Chrome
      const constraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      const tracks = stream.getVideoTracks();
      if (tracks.length === 0) throw new Error('No se encontró pista de video');
      videoTrackRef.current = tracks[0];

      // Obtener capacidades del dispositivo
      const caps = videoTrackRef.current.getCapabilities?.() ?? {};
      setCapacidades(caps);

      // Inicializar ImageCapture (para torch y captura de foto)
      if (typeof ImageCapture !== 'undefined') {
        imageCaptureRef.current = new ImageCapture(videoTrackRef.current);
      }

      // Conectar al elemento <video> si ya hay referencia
      if (videoElRef.current) {
        videoElRef.current.srcObject = stream;
        await videoElRef.current.play().catch(() => {});
      }

      setEstado('activo');
    } catch (err) {
      const msg = err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'
        ? 'Permiso de cámara denegado. Habilitalo en la configuración del navegador.'
        : err.name === 'NotFoundError'
        ? 'No se encontró cámara en este dispositivo.'
        : `Error al acceder a la cámara: ${err.message}`;
      setErrorMsg(msg);
      setEstado(err.name === 'NotAllowedError' ? 'denegado' : 'error');
    }
  }, [facingMode, audio, estado]);

  const detener = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    videoTrackRef.current = null;
    imageCaptureRef.current = null;
    if (videoElRef.current) {
      videoElRef.current.srcObject = null;
    }
    setEstado('idle');
    setCapacidades(null);
  }, []);

  // ---- TORCH ----
  const setTorch = useCallback(async (activo, intensidad = 1.0) => {
    if (!videoTrackRef.current) return false;
    const caps = videoTrackRef.current.getCapabilities?.() ?? {};
    if (!caps.torch) return false;

    try {
      const constraint = { advanced: [{ torch: activo }] };
      // Algunos Samsung permiten ajustar torchIntensity
      if (caps.torchIntensity && activo) {
        constraint.advanced[0].torchIntensity = Math.max(0, Math.min(1, intensidad));
      }
      await videoTrackRef.current.applyConstraints(constraint);
      return true;
    } catch {
      return false;
    }
  }, []);

  // ---- CAPTURA DE FOTO ----
  const tomarFoto = useCallback(async () => {
    if (!imageCaptureRef.current) return null;
    try {
      const blob = await imageCaptureRef.current.takePhoto({
        fillLightMode: 'off',
      });
      return blob;
    } catch {
      // Fallback: capturar desde canvas + video
      if (videoElRef.current) {
        const canvas = document.createElement('canvas');
        canvas.width = videoElRef.current.videoWidth;
        canvas.height = videoElRef.current.videoHeight;
        canvas.getContext('2d').drawImage(videoElRef.current, 0, 0);
        return await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.9));
      }
      return null;
    }
  }, []);

  // Limpiar al desmontar
  useEffect(() => {
    return () => {
      detener();
    };
  }, [detener]);

  return {
    estado,
    errorMsg,
    capacidades,
    streamRef,
    videoElRef,
    imageCaptureRef,
    videoTrackRef,
    iniciar,
    detener,
    setTorch,
    tomarFoto,
    tieneTorch: capacidades?.torch === true,
    tieneCamera: estado === 'activo',
  };
}
