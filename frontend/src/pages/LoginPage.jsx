import { AlertTriangle, ArrowRight, Eye, EyeOff } from 'lucide-react';
import AjustesVisuales from '../components/AjustesVisuales';
import LogoOpticasRoma from '../components/LogoOpticasRoma';
import RedParticulasLogin from '../components/RedParticulasLogin';
import { useState } from 'react';
import { login } from '../services/authService';
import './LoginPage.css';

// Mensajes de validación por campo (RV-01, RV-02, RV-05, RV-06)
const MSG_USUARIO_OBLIGATORIO = 'Ingrese su usuario.';
const MSG_CLAVE_OBLIGATORIA = 'Ingrese su contraseña.';
const MSG_CAMPOS = 'COMPLETE LOS CAMPOS OBLIGATORIOS';
const MSG_USUARIO_ES_CORREO = 'Ingrese su usuario (por ejemplo, nsantos), no su correo.';
const MSG_USUARIO_FORMATO = 'Use solo letras, números, punto, guion o guion bajo, sin espacios.';
const MSG_FORMATO = 'REVISE EL FORMATO DEL USUARIO';

// RV-03 adaptada (RF-04): el ingreso es por nombre de usuario (SRS, HU-15 CA-01; CUS-01)
const FORMATO_USUARIO = /^[A-Za-z0-9._-]{3,30}$/;

function validarUsuario(valor) {
  if (!valor) return MSG_USUARIO_OBLIGATORIO;
  if (valor.includes('@')) return MSG_USUARIO_ES_CORREO;
  if (!FORMATO_USUARIO.test(valor)) return MSG_USUARIO_FORMATO;
  return '';
}

export default function LoginPage({ onLoginSuccess }) {
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [mostrarClave, setMostrarClave] = useState(false); // RV-09: oculta por defecto (E-06)
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorTitle, setErrorTitle] = useState('');
  const [errorDescription, setErrorDescription] = useState('');
  const [errorUsuario, setErrorUsuario] = useState('');
  const [errorClave, setErrorClave] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    // RV-07: no se envía mientras existan errores de validación
    const usuarioLimpio = usuario.trim(); // RV-04: se normaliza el usuario, no la contraseña
    const errores = {
      usuario: validarUsuario(usuarioLimpio),
      clave: clave ? '' : MSG_CLAVE_OBLIGATORIA,
    };
    setErrorUsuario(errores.usuario);
    setErrorClave(errores.clave);

    if (errores.usuario || errores.clave) {
      const faltanCampos = !usuarioLimpio || !clave;
      setErrorTitle(faltanCampos ? MSG_CAMPOS : MSG_FORMATO);
      setErrorDescription('Revise los campos marcados en rojo.');
      return;
    }

    // RV-08: el botón queda deshabilitado mientras se valida
    setIsSubmitting(true);
    setErrorTitle('');
    setErrorDescription('');

    try {
      const data = await login(usuarioLimpio, clave);
      if (onLoginSuccess) {
        onLoginSuccess(data);
      }
    } catch (error) {
      console.error('Error al iniciar sesión:', error);
      const rawMsg = (error.message || '').trim().toUpperCase();

      if (rawMsg.includes('BLOQUEADO POR INTENTOS') || rawMsg.includes('ACCESO BLOQUEADO')) {
        setErrorTitle('ACCESO BLOQUEADO POR INTENTOS FALLIDOS');
        setErrorDescription(
          'Se superaron los 5 intentos permitidos. Espere 15 minutos e intente nuevamente. Si necesita ayuda, comuníquese con la administradora general.'
        );
      } else if (rawMsg.includes('INACTIVO') || rawMsg.includes('USUARIO BLOQUEADO')) {
        setErrorTitle('USUARIO BLOQUEADO O INACTIVO');
        setErrorDescription('Su cuenta no está activa. Comuníquese con la administradora general.');
      } else if (rawMsg.includes('CONEXIÓN') || rawMsg.includes('CONEXION') || rawMsg.includes('FAILED TO FETCH')) {
        setErrorTitle('ERROR DE CONEXIÓN. INTENTE MÁS TARDE');
        setErrorDescription('No se pudo establecer comunicación con el servidor.');
      } else {
        // MSG-01: CREDENCIALES INCORRECTAS (no indica si el usuario existe)
        const restantes = error.intentosRestantes !== undefined ? error.intentosRestantes : null;
        setErrorTitle('CREDENCIALES INCORRECTAS');
        setErrorDescription(
          restantes !== null
            ? `Revise su usuario y contraseña. Le quedan ${restantes} intentos antes del bloqueo temporal de 15 minutos.`
            : 'Revise su usuario y contraseña.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const claseCampo = (conError) =>
    `w-full h-11 px-3.5 border rounded-lg text-sm text-ink outline-none transition ${
      conError
        ? 'border-danger focus:ring-1 focus:ring-danger'
        : 'border-field focus:border-brand focus:ring-1 focus:ring-brand'
    }`;

  return (
    <div className="sigeo-ui sigeo-login min-h-screen flex flex-col lg:flex-row bg-page font-sans text-ink">
      {/* Encabezado institucional: arriba en móvil, columna izquierda en escritorio */}
      <div className="login-escena w-full lg:w-[58%] xl:w-[64%] 2xl:w-[68%] shrink-0">
          <a
            href="#/"
            aria-label="Ir al inicio de Ópticas Roma"
            className="login-marca"
          >
            <LogoOpticasRoma className="h-16 w-auto max-w-[260px]" />
          </a>

        <div className="login-presentacion hidden lg:block">
          <h1>
            Sistema web de gestión comercial
          </h1>
          <p>
            Clientes, recetas, ventas, cobranzas, pedidos y entregas de Ópticas Roma en un solo lugar.
          </p>
        </div>

        <div className="login-horario hidden lg:block">
          Horario de atención: lunes a domingo, 9:00 a. m. – 8:00 p. m.
        </div>
        <RedParticulasLogin />
      </div>

      {/* Formulario: abajo en móvil, columna derecha en escritorio */}
      <div className="w-full lg:min-w-0 bg-page flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8 xl:px-10">
        <div className="w-full max-w-md">
          <div className="flex flex-wrap justify-end gap-2 mb-3">
            <AjustesVisuales variante="login" />
          </div>
        <main className="login-tarjeta bg-surface border border-line p-6 sm:p-8 w-full text-left">
          <p className="sigeo-etiqueta mb-3">SIGEO · Acceso al sistema</p>
          <h2 className="text-3xl font-bold text-ink mb-1">Iniciar sesión</h2>
          <p className="text-sm text-muted mb-6">
            Ingrese con el usuario asignado por la administradora.
          </p>

          {/* Resumen de error: se anuncia a lectores de pantalla (WCAG 4.1.3) */}
          {errorTitle && (
            <div
              role="alert"
              className="rounded-lg p-4 mb-5 bg-danger-bg border border-danger-line text-danger"
            >
              <p className="flex items-center gap-1.5 font-bold text-sm">
                <AlertTriangle aria-hidden="true" className="sigeo-icono" />
                <span>{errorTitle}</span>
              </p>
              <p className="text-xs mt-1.5 leading-relaxed">{errorDescription}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* Campo 1: Usuario */}
            <div className="mb-4">
              <label htmlFor="usuario" className="block text-sm font-medium text-gray-700 mb-1.5">
                Usuario <span className="text-danger" aria-hidden="true">*</span>
              </label>
              <input
                id="usuario"
                name="usuario"
                type="text"
                autoComplete="username"
                autoFocus
                value={usuario}
                onChange={(e) => {
                  setUsuario(e.target.value);
                  if (errorUsuario) setErrorUsuario('');
                }}
                placeholder="Ej.: nsantos"
                aria-required="true"
                aria-invalid={errorUsuario ? 'true' : 'false'}
                aria-describedby={errorUsuario ? 'error-usuario' : 'ayuda-usuario'}
                className={claseCampo(!!errorUsuario)}
              />
              {errorUsuario ? (
                <p id="error-usuario" className="text-xs text-danger mt-1">{errorUsuario}</p>
              ) : (
                <p id="ayuda-usuario" className="text-xs text-muted mt-1">
                  Es el usuario que le asignó la administradora.
                </p>
              )}
            </div>

            {/* Campo 2: Contraseña con mostrar u ocultar */}
            <div className="mb-4">
              <label htmlFor="clave" className="block text-sm font-medium text-gray-700 mb-1.5">
                Contraseña <span className="text-danger" aria-hidden="true">*</span>
              </label>
              <div className="relative">
                <input
                  id="clave"
                  name="clave"
                  type={mostrarClave ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={clave}
                  onChange={(e) => {
                    setClave(e.target.value);
                    if (errorClave) setErrorClave('');
                  }}
                  placeholder="••••••••"
                  aria-required="true"
                  aria-invalid={errorClave ? 'true' : 'false'}
                  aria-describedby={errorClave ? 'error-clave' : 'ayuda-clave'}
                  className={`${claseCampo(!!errorClave)} pr-14`}
                />
                <button
                  type="button"
                  onClick={() => setMostrarClave((v) => !v)}
                  aria-pressed={mostrarClave}
                  aria-label={mostrarClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  title={mostrarClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] grid place-items-center text-muted hover:text-brand rounded-full focus-visible:ring-2 focus-visible:ring-brand"
                >
                  {mostrarClave ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
              {errorClave ? (
                <p id="error-clave" className="text-xs text-danger mt-1">{errorClave}</p>
              ) : (
                <p id="ayuda-clave" className="text-xs text-muted mt-1">
                  Distingue mayúsculas y minúsculas.
                </p>
              )}
            </div>

            {/* Botón principal: se deshabilita mientras se valida (RV-08, E-07) */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="sigeo-accion w-full min-h-[44px] py-3 bg-brand-solid hover:bg-brand-solid-hover text-on-brand flex items-center justify-center gap-2.5 mt-6 disabled:opacity-50"
            >
              <span>{isSubmitting ? 'Iniciando sesión...' : 'Iniciar sesión'}</span>
              <ArrowRight aria-hidden="true" className="sigeo-icono" />
            </button>
            <p className="sr-only" aria-live="polite">
              {isSubmitting ? 'Validando sus credenciales, espere.' : ''}
            </p>
          </form>

          {/* Ayuda sin acción: el restablecimiento lo realiza la administradora (RF-34) */}
          <p className="text-center text-xs text-muted mt-6">
            ¿Olvidó su contraseña? Comuníquese con la administradora general para que la restablezca.
          </p>
        </main>
        </div>
      </div>
    </div>
  );
}
