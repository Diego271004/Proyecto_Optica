/**
 * Campo para montos en soles (precios, pagos, descuentos, egresos). Acepta decimales de 10 en
 * 10 céntimos, que es lo que existe en soles: 10, 10.5 o 10.60 sí; 10.61 o 10.68 no (la tecla
 * se ignora, no se redondea nada). No tiene flechas para subir o bajar. La coma se toma como punto.
 *
 * `onChange` recibe directamente el texto (por ejemplo «10.60»), no el evento.
 */
export const MONTO_EN_SOLES = /^\d*(\.\d?0?)?$/;

/** true si el monto no tiene céntimos sueltos (múltiplo de S/ 0.10). */
export const esMontoEnSoles = (valor) => MONTO_EN_SOLES.test(String(valor ?? '').trim());

export default function CampoMonto({ value, onChange, maxLength = 10, className = '', ...props }) {
  const cambiar = (evento) => {
    const texto = evento.target.value.replace(',', '.').trim();
    if (MONTO_EN_SOLES.test(texto)) onChange(texto);
  };

  return (
    <input
      {...props}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      maxLength={maxLength}
      value={value ?? ''}
      onChange={cambiar}
      className={`text-right tabular-nums ${className}`}
    />
  );
}
