export default function MensajeCampo({ campo, errores }) {
  if (!errores[campo]) return null;
  return (
    <p id={`error-${campo}`} role="alert" className="mt-1 text-[0.6875rem] text-danger">
      {errores[campo]}
    </p>
  );
}
