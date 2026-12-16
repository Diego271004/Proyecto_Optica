/**
 * Ajustes visuales y de accesibilidad de SIGEO: modo oscuro, tamaño de texto, cursor grande,
 * reducir animaciones, lectura en voz alta y comandos por voz.
 *
 * - Modo por defecto: el del sistema operativo (prefers-color-scheme). Cuando la
 *   persona usa el interruptor, su elección manda y se recuerda en este navegador.
 * - Tamaño de texto: normal (100 %), grande (125 %) o reducido (87,5 %). Toda la
 *   interfaz escala porque Tailwind trabaja en rem (WCAG 1.4.4 y 1.4.10).
 * - La preferencia se guarda en localStorage dentro de try/catch: si el navegador lo
 *   bloquea (ventana privada, datos bloqueados), la interfaz sigue funcionando con los
 *   valores por defecto y el ajuste dura mientras la pestaña esté abierta.
 */
import { useSyncExternalStore } from 'react';

const CLAVE_MODO = 'sigeo_modo';          // 'claro' | 'oscuro' (ausente = seguir al sistema)
const CLAVE_TEXTO = 'sigeo_texto';        // 'reducido' | 'normal' | 'grande'

const TEXTOS = ['reducido', 'normal', 'grande'];

function leer(clave, validos) {
  try {
    const valor = window.localStorage.getItem(clave);
    return validos.includes(valor) ? valor : null;
  } catch {
    return null;
  }
}

function guardar(clave, valor) {
  try {
    window.localStorage.setItem(clave, valor);
  } catch {
    /* almacenamiento no disponible: el ajuste vale solo para esta sesión */
  }
}

const consultaOscuro =
  typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

let modo = leer(CLAVE_MODO, ['claro', 'oscuro']) || 'sistema';
let texto = leer(CLAVE_TEXTO, TEXTOS) || 'normal';

// Interruptores de accesibilidad (sí/no). Cada uno se guarda en este navegador.
const INTERRUPTORES = {
  cursorGrande: 'sigeo_cursor_grande',
  reducirMovimiento: 'sigeo_reducir_movimiento',
  vozActiva: 'sigeo_voz',
  comandosVoz: 'sigeo_comandos_voz',
};
const interruptores = Object.fromEntries(
  Object.entries(INTERRUPTORES).map(([nombre, clave]) => [nombre, leer(clave, ['si']) === 'si']),
);
const oyentes = new Set();

function oscuroActivo() {
  return modo === 'oscuro' || (modo === 'sistema' && !!consultaOscuro && consultaOscuro.matches);
}

function aplicar() {
  const raiz = document.documentElement;
  raiz.classList.toggle('dark', oscuroActivo());
  if (texto === 'normal') {
    delete raiz.dataset.texto;
  } else {
    raiz.dataset.texto = texto;
  }
  delete raiz.dataset.contraste; // el alto contraste se retiró: limpia el atributo si quedó de antes
  raiz.toggleAttribute('data-cursor-grande', interruptores.cursorGrande);
  raiz.toggleAttribute('data-reducir-movimiento', interruptores.reducirMovimiento);
}

function crearInstantanea() {
  return {
    oscuro: oscuroActivo(),
    textoGrande: texto === 'grande',
    nivelTexto: texto,
    sigueAlSistema: modo === 'sistema',
    ...interruptores,
  };
}

let instantanea = crearInstantanea();

function notificar() {
  aplicar();
  instantanea = crearInstantanea();
  oyentes.forEach((f) => f());
}

if (consultaOscuro && consultaOscuro.addEventListener) {
  consultaOscuro.addEventListener('change', () => {
    if (modo === 'sistema') notificar();
  });
}

export function alternarModoOscuro() {
  modo = oscuroActivo() ? 'claro' : 'oscuro';
  guardar(CLAVE_MODO, modo);
  notificar();
}

function fijarTexto(nivel) {
  texto = nivel;
  guardar(CLAVE_TEXTO, texto);
  notificar();
}

/** Aumenta el texto un paso: reducido → normal → grande. */
export function aumentarTexto() {
  const i = TEXTOS.indexOf(texto);
  if (i < TEXTOS.length - 1) fijarTexto(TEXTOS[i + 1]);
}

/** Reduce el texto un paso: grande → normal → reducido. */
export function reducirTexto() {
  const i = TEXTOS.indexOf(texto);
  if (i > 0) fijarTexto(TEXTOS[i - 1]);
}

/** Restablece el tamaño normal (lo usa el botón "Normal"). */
export function restablecerTexto() {
  if (texto !== 'normal') fijarTexto('normal');
}

/** Mantiene la API anterior para las pantallas que ya la usaban (grande ↔ normal). */
export function alternarTextoGrande() {
  fijarTexto(texto === 'grande' ? 'normal' : 'grande');
}

/** Activa o desactiva un interruptor de accesibilidad: 'cursorGrande', 'reducirMovimiento', 'vozActiva' o 'comandosVoz'. */
export function alternarInterruptor(nombre) {
  if (!(nombre in INTERRUPTORES)) return;
  interruptores[nombre] = !interruptores[nombre];
  guardar(INTERRUPTORES[nombre], interruptores[nombre] ? 'si' : 'no');
  notificar();
}

/** Lectura directa (fuera de React), p. ej. para que el módulo de voz sepa si debe hablar. */
export function interruptorActivo(nombre) {
  return Boolean(interruptores[nombre]);
}

function suscribir(f) {
  oyentes.add(f);
  return () => oyentes.delete(f);
}

export function useAjustesVisuales() {
  return useSyncExternalStore(suscribir, () => instantanea, () => instantanea);
}

// Se aplica al importar el módulo, antes del primer render de React.
if (typeof document !== 'undefined') aplicar();
