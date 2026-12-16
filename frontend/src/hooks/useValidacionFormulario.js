import { useCallback, useState } from 'react';
import { validarCampo, validarTodo } from '../utils/validaciones';

// Validación al salir del campo (onBlur) + validación completa al enviar.
export default function useValidacionFormulario(esquema) {
  const [errores, setErrores] = useState({});

  const validarUno = useCallback(
    (campo, valor) =>
      setErrores((actual) => ({ ...actual, [campo]: validarCampo(esquema[campo], valor) })),
    [esquema],
  );

  const validarFormulario = useCallback(
    (valores) => {
      const nuevos = validarTodo(esquema, valores);
      setErrores(nuevos);
      return Object.keys(nuevos).length === 0;
    },
    [esquema],
  );

  const limpiar = useCallback(() => setErrores({}), []);

  // Atributos para el input: aria + onBlur. Mensaje aparte con <MensajeCampo>.
  const propsCampo = (campo, valor) => ({
    'aria-invalid': errores[campo] ? 'true' : undefined,
    'aria-describedby': errores[campo] ? `error-${campo}` : undefined,
    onBlur: () => validarUno(campo, valor),
  });

  return { errores, validarFormulario, limpiar, propsCampo };
}
