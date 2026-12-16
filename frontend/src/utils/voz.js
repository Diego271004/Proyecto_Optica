/**
 * Voz de SIGEO, con la Web Speech API del navegador (sin servidor ni costo):
 *  - hablar(): lee un texto en voz alta en español (speechSynthesis; funciona sin internet).
 *  - escuchar(): toma una frase del micrófono (SpeechRecognition; Chrome y Edge, con internet y HTTPS).
 *  - Lectura automática: cuando la voz está activa, se leen solos los avisos que aparecen en
 *    pantalla (role="alert", role="alertdialog" y los marcados con data-hablar). Así cualquier
 *    mensaje nuevo del sistema se escucha sin tocar cada pantalla.
 */
import { interruptorActivo } from './ajustesVisuales';

const sintesis = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
const Reconocimiento =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : undefined;

export const vozDisponible = Boolean(sintesis);
export const reconocimientoDisponible = Boolean(Reconocimiento);

// Prefiere una voz de Perú o Latinoamérica; si no hay, cualquier voz en español.
function elegirVoz() {
  const voces = sintesis?.getVoices?.() || [];
  const espanol = voces.filter((v) => v.lang?.toLowerCase().startsWith('es'));
  const preferidas = ['es-pe', 'es-419', 'es-us', 'es-mx', 'es-co', 'es-es'];
  for (const idioma of preferidas) {
    const voz = espanol.find((v) => v.lang.toLowerCase() === idioma);
    if (voz) return voz;
  }
  return espanol[0] || null;
}

// Los montos "S/ 250.00" se leen como "250 soles"; "S/ 12.50" como "12 soles con 50 céntimos".
export function textoParaVoz(texto) {
  return String(texto || '')
    .replace(/S\/\s?([\d,]+)\.(\d{2})/g, (_, enteros, cent) => {
      const soles = `${enteros.replace(/,/g, '')} soles`;
      return cent === '00' ? soles : `${soles} con ${Number(cent)} céntimos`;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Lee un texto en voz alta. Solo habla si la usuaria activó la voz, salvo `forzar`
 * (botones "Escuchar" y "Probar voz", que la persona pulsa a propósito).
 */
export function hablar(texto, { forzar = false } = {}) {
  if (!sintesis || (!forzar && !interruptorActivo('vozActiva'))) return;
  const frase = textoParaVoz(texto);
  if (!frase) return;
  sintesis.cancel();
  const enunciado = new SpeechSynthesisUtterance(frase);
  const voz = elegirVoz();
  if (voz) enunciado.voice = voz;
  enunciado.lang = voz?.lang || 'es-PE';
  enunciado.rate = 0.95;
  sintesis.speak(enunciado);
}

export function callar() {
  sintesis?.cancel();
}

/**
 * Escucha una sola frase. Devuelve una función para detener la escucha.
 * onTexto(frase) recibe lo reconocido; onError(mensaje) un motivo entendible.
 */
export function escuchar({ onTexto, onError, onFin }) {
  if (!Reconocimiento) {
    onError?.('Este navegador no reconoce la voz. Use Google Chrome o Microsoft Edge.');
    onFin?.();
    return () => {};
  }
  const rec = new Reconocimiento();
  rec.lang = 'es-PE';
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.onresult = (e) => onTexto?.(e.results[0][0].transcript);
  rec.onerror = (e) => {
    const motivos = {
      'not-allowed': 'El micrófono está bloqueado. Permita el micrófono en el candado de la barra de direcciones.',
      'service-not-allowed': 'El micrófono está bloqueado. Permita el micrófono en el candado de la barra de direcciones.',
      'no-speech': 'No se escuchó nada. Pulse el micrófono y hable otra vez.',
      'audio-capture': 'No se encontró un micrófono conectado.',
      network: 'Sin conexión a internet: los comandos por voz necesitan internet.',
      aborted: '',
    };
    const mensaje = motivos[e.error] ?? 'No se pudo reconocer la voz. Intente de nuevo.';
    if (mensaje) onError?.(mensaje);
  };
  rec.onend = () => onFin?.();
  try {
    rec.start();
  } catch {
    onFin?.();
  }
  return () => {
    try { rec.abort(); } catch { /* ya terminó */ }
  };
}

// ---- Lectura automática de avisos ----
const SELECTOR_AVISOS = '[role="alert"], [role="alertdialog"], [data-hablar]';
let ultimoTexto = '';
let ultimoMomento = 0;

function textoDeAviso(el) {
  if (el.getAttribute('role') === 'alertdialog') {
    const id = el.getAttribute('aria-describedby');
    const detalle = id ? document.getElementById(id)?.textContent : el.textContent;
    return `${detalle || ''}. Pulse Confirmar o Cancelar.`;
  }
  return el.textContent || '';
}

function leerAviso(el) {
  if (!interruptorActivo('vozActiva')) return;
  const texto = textoDeAviso(el).trim();
  const ahora = Date.now();
  if (!texto || (texto === ultimoTexto && ahora - ultimoMomento < 3000)) return;
  ultimoTexto = texto;
  ultimoMomento = ahora;
  hablar(texto);
}

if (typeof window !== 'undefined' && typeof MutationObserver !== 'undefined') {
  const observador = new MutationObserver((cambios) => {
    for (const cambio of cambios) {
      const objetivo = cambio.target instanceof Element ? cambio.target : cambio.target.parentElement;
      // Un aviso que ya estaba y cambió su texto
      const avisoExistente = objetivo?.closest?.(SELECTOR_AVISOS);
      if (cambio.type === 'characterData' || (avisoExistente && cambio.type === 'childList' && cambio.addedNodes.length)) {
        if (avisoExistente) leerAviso(avisoExistente);
        continue;
      }
      // Avisos nuevos que aparecieron en pantalla
      cambio.addedNodes.forEach((nodo) => {
        if (!(nodo instanceof Element)) return;
        if (nodo.matches(SELECTOR_AVISOS)) leerAviso(nodo);
        else nodo.querySelectorAll?.(SELECTOR_AVISOS).forEach(leerAviso);
      });
    }
  });
  const iniciar = () => observador.observe(document.body, { childList: true, subtree: true, characterData: true });
  if (document.body) iniciar();
  else window.addEventListener('DOMContentLoaded', iniciar, { once: true });
  // Algunas computadoras cargan las voces después; se piden para tenerlas listas.
  sintesis?.addEventListener?.('voiceschanged', () => sintesis.getVoices());
}
