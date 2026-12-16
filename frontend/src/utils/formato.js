// Formato de importes y fechas en hora de Lima
export function formatearSoles(valor) {
  const n = Number(valor) || 0;
  return `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatearFechaCorta(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', timeZone: 'America/Lima' });
}

export function formatearFechaHora(iso) {
  const fecha = iso ? new Date(iso) : new Date();
  const dia = fecha.toLocaleDateString('es-PE', {
    weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Lima',
  });
  const hora = fecha.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Lima' });
  return `${dia}, ${hora}`;
}

export function formatearFechaLarga(iso) {
  const fecha = iso ? new Date(iso) : new Date();
  return fecha.toLocaleDateString('es-PE', {
    weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Lima',
  });
}

// Iniciales del avatar: primer nombre y primer apellido (p. ej., «Lidia Mónica Pérez Vásquez» → LP)
export function iniciales(nombreCompleto) {
  const palabras = (nombreCompleto || '').trim().split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return '?';
  const apellido = palabras[Math.min(2, palabras.length - 1)];
  return (palabras[0][0] + apellido[0]).toUpperCase();
}

// Importe corto para escalas de gráficos: «S/ 1.2 mil», «S/ 850»
export function formatearSolesCorto(valor) {
  const n = Number(valor) || 0;
  return `S/ ${n.toLocaleString('es-PE', { notation: 'compact', maximumFractionDigits: 1 })}`;
}

// Etiqueta de un día «yyyy-MM-dd» para gráficos: «lun 30», o «lun 30 nov» con `conMes`
// (sin desfase de zona horaria). Un mes «yyyy-MM» se muestra como «dic 26».
export function etiquetaDia(fechaIso, conMes = false) {
  const [anio, mes, dia] = fechaIso.split('-').map(Number);
  const fecha = new Date(anio, mes - 1, dia || 1);
  if (!dia) return fecha.toLocaleDateString('es-PE', { month: 'short', year: '2-digit' });
  return fecha.toLocaleDateString('es-PE', conMes
    ? { weekday: 'short', day: 'numeric', month: 'short' }
    : { weekday: 'short', day: 'numeric' });
}
