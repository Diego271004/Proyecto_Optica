// Medidas oftálmicas (receta) de las lunas: campos, reglas y formato compartidos entre
// Nueva venta y el pedido al laboratorio, para que se capturen y validen de una sola forma.

export const TIPOS_LUNA = [
  { valor: 'MONOFOCAL', etiqueta: 'Monofocal' },
  { valor: 'BIFOCAL', etiqueta: 'Bifocal' },
  { valor: 'MULTIFOCAL', etiqueta: 'Multifocal (progresiva)' },
  { valor: 'OCUPACIONAL', etiqueta: 'Ocupacional' },
];

// Los tipos que corrigen visión de cerca y de lejos a la vez necesitan la adición (ADD)
const TIPOS_CON_ADICION = ['BIFOCAL', 'MULTIFOCAL', 'OCUPACIONAL'];

const sinTildes = (texto) => String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/**
 * El tipo de luna se escribe libre («Poli blue antirreflejo», «Resina monofocal»…). Si el texto
 * menciona un diseño (monofocal, bifocal, multifocal/progresivo u ocupacional) se reconoce, para
 * pedir la adición (ADD) cuando corresponde. Devuelve '' si no menciona ninguno.
 */
export function tipoLunaDesdeTexto(texto) {
  const palabras = sinTildes(texto).split(/[^a-z]+/);
  const menciona = (raiz) => palabras.some((palabra) => palabra.startsWith(raiz));
  if (menciona('progresiv') || menciona('multifocal')) return 'MULTIFOCAL';
  if (menciona('bifocal')) return 'BIFOCAL';
  if (menciona('ocupacional')) return 'OCUPACIONAL';
  if (menciona('monofocal')) return 'MONOFOCAL';
  return '';
}

export const etiquetaTipoLuna = (valor) =>
  TIPOS_LUNA.find((tipo) => tipo.valor === valor)?.etiqueta || valor || 'Sin tipo registrado';

export const MEDIDAS_VACIAS = {
  odEsfera: '', odCilindro: '', odEje: '',
  oiEsfera: '', oiCilindro: '', oiEje: '',
  adicion: '', distanciaPupilar: '', observaciones: '',
};

// [campo, etiqueta, mínimo, máximo, paso, obligatorio, ayuda]
export const CAMPOS_MEDIDAS = [
  ['odEsfera', 'OD · Esfera', -20, 20, '0.25', true, 'De −20.00 a +20.00. Ej.: −1.50'],
  ['odCilindro', 'OD · Cilindro', -6, 6, '0.25', false, 'De −6.00 a +6.00. Si no figura, déjalo vacío.'],
  ['odEje', 'OD · Eje (°)', 0, 180, '1', false, 'De 0° a 180°; requerido si hay cilindro.'],
  ['oiEsfera', 'OI · Esfera', -20, 20, '0.25', true, 'De −20.00 a +20.00. Ej.: −1.50'],
  ['oiCilindro', 'OI · Cilindro', -6, 6, '0.25', false, 'De −6.00 a +6.00. Si no figura, déjalo vacío.'],
  ['oiEje', 'OI · Eje (°)', 0, 180, '1', false, 'De 0° a 180°; requerido si hay cilindro.'],
  ['adicion', 'Adición (ADD)', 0.75, 3.5, '0.25', false, 'De +0.75 a +3.50. Obligatoria en bifocal, multifocal y ocupacional.'],
  ['distanciaPupilar', 'Distancia pupilar (mm)', 50, 80, '0.5', false, 'De 50 a 80 mm; déjala vacía si no está indicada.'],
];

const rangoValido = (valor, minimo, maximo) => {
  if (valor === '' || valor === null || valor === undefined) return true;
  const numero = Number(valor);
  return Number.isFinite(numero) && numero >= minimo && numero <= maximo;
};

/** Devuelve el primer problema de las medidas, o '' si son válidas. */
export function validarMedidas(medidas, tipoLuna = '') {
  if (medidas.odEsfera === '' || medidas.oiEsfera === '') {
    return 'Ingrese la esfera de ambos ojos (OD y OI).';
  }
  if (!rangoValido(medidas.odEsfera, -20, 20) || !rangoValido(medidas.oiEsfera, -20, 20)) {
    return 'La esfera de OD y OI debe estar entre -20.00 y +20.00.';
  }
  if (!rangoValido(medidas.odCilindro, -6, 6) || !rangoValido(medidas.oiCilindro, -6, 6)) {
    return 'El cilindro de OD y OI debe estar entre -6.00 y +6.00.';
  }
  if (
    (Number(medidas.odCilindro || 0) !== 0 && medidas.odEje === '') ||
    (Number(medidas.oiCilindro || 0) !== 0 && medidas.oiEje === '')
  ) {
    return 'Ingrese el eje de cada ojo que tenga cilindro distinto de 0.';
  }
  if (!rangoValido(medidas.odEje, 0, 180) || !rangoValido(medidas.oiEje, 0, 180)) {
    return 'El eje debe estar entre 0° y 180°.';
  }
  if (TIPOS_CON_ADICION.includes(tipoLuna) && medidas.adicion === '') {
    return `La luna ${etiquetaTipoLuna(tipoLuna).toLowerCase()} necesita la adición (ADD).`;
  }
  if (!rangoValido(medidas.adicion, 0.75, 3.5)) {
    return 'La adición (ADD), si está indicada, debe estar entre +0.75 y +3.50.';
  }
  if (!rangoValido(medidas.distanciaPupilar, 50, 80)) {
    return 'La distancia pupilar debe estar entre 50 y 80 mm.';
  }
  // RD-04: esfera, cilindro y adición van en pasos de 0.25; la distancia pupilar, en pasos de 0.5
  const fueraDePaso = (valor, paso) => valor !== '' && valor != null && Math.abs(Math.round(Number(valor) / paso) * paso - Number(valor)) > 1e-9;
  if (['odEsfera', 'oiEsfera', 'odCilindro', 'oiCilindro', 'adicion'].some((c) => fueraDePaso(medidas[c], 0.25))) {
    return 'La esfera, el cilindro y la adición van en pasos de 0.25 (por ejemplo, −1.25 o +2.50).';
  }
  if (fueraDePaso(medidas.distanciaPupilar, 0.5)) {
    return 'La distancia pupilar va en pasos de 0.5 mm (por ejemplo, 62 o 62.5).';
  }
  return '';
}

/** Arma el cuerpo para registrar la receta en el backend. */
export function medidasAPayload(medidas, idCliente) {
  return {
    idCliente: Number(idCliente),
    ...Object.fromEntries(
      Object.entries(medidas).map(([campo, valor]) => [
        campo,
        campo === 'observaciones' ? (String(valor || '').trim() || null) : (valor === '' ? null : Number(valor)),
      ])
    ),
  };
}

/** Pasa una receta guardada al formato del formulario, para corregirla sin volver a escribirla. */
export function recetaAMedidas(receta) {
  if (!receta) return { ...MEDIDAS_VACIAS };
  return Object.fromEntries(
    Object.keys(MEDIDAS_VACIAS).map((campo) => [campo, receta[campo] ?? ''])
  );
}

const conSigno = (valor) => {
  const numero = Number(valor);
  return numero > 0 ? `+${numero.toFixed(2)}` : numero.toFixed(2);
};
const presente = (valor) => valor !== null && valor !== undefined && valor !== '';

function ojo(nombre, esfera, cilindro, eje) {
  const partes = [];
  if (presente(esfera)) partes.push(conSigno(esfera));
  if (presente(cilindro)) partes.push(conSigno(cilindro));
  if (presente(eje)) partes.push(`× ${eje}°`);
  return partes.length ? `${nombre} ${partes.join(' ')}` : '';
}

/** Resumen de una receta en una línea: «OD −1.50 −0.50 × 90° · OI … · ADD +2.00 · DP 62». */
export function resumirMedidas(receta) {
  if (!receta) return '';
  return [
    ojo('OD', receta.odEsfera, receta.odCilindro, receta.odEje),
    ojo('OI', receta.oiEsfera, receta.oiCilindro, receta.oiEje),
    presente(receta.adicion) ? `ADD ${conSigno(receta.adicion)}` : '',
    presente(receta.distanciaPupilar) ? `DP ${Number(receta.distanciaPupilar)} mm` : '',
  ].filter(Boolean).join(' · ');
}

/** Receta con su fecha, para listas de selección. */
export function formatearReceta(receta) {
  if (!receta) return '';
  const fecha = receta.fechaPrescripcion
    ? new Date(receta.fechaPrescripcion).toLocaleDateString('es-PE', { timeZone: 'America/Lima' })
    : '';
  return `${fecha ? `Receta del ${fecha}` : 'Receta'} · ${resumirMedidas(receta)}`;
}
