// Capa 1 de validación (React): reglas puras reutilizables por los formularios.
// Cada regla devuelve un mensaje de error o '' cuando el valor es válido.
// RF-01 / CA-01: el celular del cliente es obligatorio y tiene 9 dígitos que empiezan con 9 (RD-03)
export const celularObligatorio = (valor) =>
  String(valor ?? '').trim() === '' ? 'El celular es obligatorio.' : celularValido(valor);

export const requerido = (etiqueta) => (valor) =>
  String(valor ?? '').trim() === '' ? `${etiqueta}: campo obligatorio.` : '';

export const numeroMayorQueCero = (etiqueta) => (valor) => {
  const numero = Number(valor);
  return Number.isFinite(numero) && numero > 0 ? '' : `${etiqueta} debe ser mayor que 0.`;
};

export const numeroNoNegativo = (etiqueta) => (valor) => {
  if (String(valor ?? '').trim() === '') return '';
  const numero = Number(valor);
  return Number.isFinite(numero) && numero >= 0 ? '' : `${etiqueta} no puede ser negativo.`;
};

export const longitudMaxima = (etiqueta, maximo) => (valor) =>
  String(valor ?? '').length > maximo ? `${etiqueta} admite hasta ${maximo} caracteres.` : '';

export const validarCampo = (reglas, valor) => {
  for (const regla of reglas ?? []) {
    const mensaje = regla(valor);
    if (mensaje) return mensaje;
  }
  return '';
};

export const validarTodo = (esquema, valores) =>
  Object.fromEntries(
    Object.entries(esquema)
      .map(([campo, reglas]) => [campo, validarCampo(reglas, valores[campo])])
      .filter(([, mensaje]) => mensaje),
  );

export const correoValido = (etiqueta) => (valor) =>
  String(valor ?? '').trim() === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)
    ? '' : `${etiqueta} no tiene un formato válido.`;

export const longitudMinima = (etiqueta, minimo) => (valor) =>
  String(valor ?? '') === '' || String(valor).length >= minimo
    ? '' : `${etiqueta} debe tener al menos ${minimo} caracteres.`;

export const enteroNoNegativo = (etiqueta) => (valor) =>
  Number.isInteger(Number(valor)) && Number(valor) >= 0 ? '' : `${etiqueta} debe ser un entero mayor o igual a 0.`;

export const enteroMayorQueCero = (etiqueta) => (valor) =>
  Number.isInteger(Number(valor)) && Number(valor) > 0 ? '' : `${etiqueta} debe ser un entero mayor que 0.`;

/** CUS-09: el celular es opcional; si se ingresa, tiene 9 dígitos y empieza con 9 (igual al registrar y al editar). */
export const celularValido = (valor) =>
  !valor || /^9\d{8}$/.test(valor) ? '' : 'El celular debe tener 9 dígitos y empezar con 9.';

export const longitudExacta = (etiqueta, largo) => (valor) =>
  String(valor ?? '') === '' || String(valor).length === largo
    ? '' : `${etiqueta} debe tener exactamente ${largo} dígitos.`;
