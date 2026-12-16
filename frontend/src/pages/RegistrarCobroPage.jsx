import { useState, useEffect } from 'react';
import { obtenerClientePorId } from '../services/clienteService';
import PasosVenta from '../components/PasosVenta';
import CobroVenta from '../components/CobroVenta';

const nombreDe = (c) => c?.nombreCompleto || '';

/**
 * Pantalla «Registrar cobro» para ventas ya guardadas (saldos pendientes, desde la venta o desde
 * pedidos y entregas). El formulario de cobro es el mismo que usa la ventana de nueva venta.
 */
export default function RegistrarCobroPage({ venta, vistaAnterior = 'venta', onVolver, onPagoCompletado }) {
  const [cliente, setCliente] = useState(venta?.cliente || null);

  useEffect(() => {
    if (!venta || venta.cliente || !venta.idCliente) return undefined;
    let vigente = true;
    obtenerClientePorId(venta.idCliente).then((c) => vigente && setCliente(c)).catch(() => {});
    return () => { vigente = false; };
  }, [venta]);

  if (!venta) return null;

  const tieneLunas = Boolean(venta.tieneLunas);
  const nombreVistaAnterior = vistaAnterior === 'entregas' ? 'Pedidos y entregas' : 'Ventas';
  const textoVolver = {
    venta: 'Volver a la venta',
    entregas: 'Volver a pedidos y entregas',
  }[vistaAnterior] || 'Volver a ventas';

  return (
    <div className="mx-auto max-w-7xl p-6 font-sans text-ink">
      <nav className="mb-1 text-xs text-muted">
        <span>Inicio</span>
        <span className="mx-1.5">/</span>
        <span>{nombreVistaAnterior}</span>
        <span className="mx-1.5">/</span>
        <span className="font-semibold text-ink">Registrar cobro</span>
      </nav>

      <PasosVenta actual={2} hechos={[1]} />

      <div className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold text-ink">Registrar cobro</h1>
          <p className="mt-0.5 text-sm text-muted">
            Venta {venta.numeroVenta}
            {cliente && ` · ${nombreDe(cliente)} · DNI ${cliente.dni}`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={onVolver} className="cursor-pointer text-sm text-brand underline">
            {textoVolver}
          </button>
          {tieneLunas && (
            <div className="self-start rounded-full border border-tint-line bg-tint px-3.5 py-1.5 text-xs font-bold text-brand md:self-auto">
              Venta con lunas · anticipo mínimo S/ 50.00
            </div>
          )}
        </div>
      </div>

      <CobroVenta
        venta={venta}
        textoCancelar={vistaAnterior === 'venta' ? 'Ahora no: volver a la venta' : 'Cancelar'}
        onCancelar={onVolver}
        onPagoCompletado={onPagoCompletado}
      />
    </div>
  );
}
