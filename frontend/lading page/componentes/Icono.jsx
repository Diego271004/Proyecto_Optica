const trazos = {
  flecha: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
  arriba: <><path d="M12 19V5M6 11l6-6 6 6" /></>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  cerrar: <><path d="m6 6 12 12M18 6 6 18" /></>,
  ajustes: <><path d="M4 7h16M4 17h16" /><circle cx="9" cy="7" r="3" /><circle cx="15" cy="17" r="3" /></>,
  venta: <><path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3ZM9 8h6M9 12h6" /></>,
  cobro: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M7 15h4" /></>,
  laboratorio: <><path d="m3 7 9-4 9 4v10l-9 4-9-4V7ZM3 7l9 4 9-4M12 11v10M7.5 5l9 4" /></>,
  saldo: <><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" /></>,
  stock: <><path d="M4 5h16v15H4V5ZM8 5V3h8v2M4 10h16M10 14h4" /></>,
  reporte: <><path d="M4 3v18h17M8 16v-5M13 16V7M18 16v-8" /></>,
  clientes: <><circle cx="9" cy="8" r="3.2" /><path d="M3 20v-1.6A5.4 5.4 0 0 1 8.4 13h1.2A5.4 5.4 0 0 1 15 18.4V20M16 5.2a3.2 3.2 0 0 1 0 6M18 20v-1.6a5.4 5.4 0 0 0-2-4.2" /></>,
  administradora: <><circle cx="12" cy="7" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2M9 15l3 3 3-3" /></>,
  tienda: <><path d="M3 10h18L19 3H5l-2 7ZM4 10v11h16V10M9 21v-7h6v7M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" /></>,
  candado: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
  reloj: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5h4" /></>,
  confirmar: <><path d="m4 12 5 5L20 6" /><path d="M20 13v7H3V3h12" /></>,
  sede: <><path d="M4 21V5l8-2 8 2v16M9 21v-5h6v5M8 8h1M15 8h1M8 12h1M15 12h1" /></>,
  correo: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 9 7 9-7" /></>,
  telefono: <><path d="M7 3H4c-2 8 9 19 17 17v-3l-5-3-2 2-6-6 2-2-3-5Z" /></>,
  ubicacion: <><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  pantalla: <><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4M8 10h8" /></>,
  teclado: <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M18 13h.01M9 15h6" /></>,
  instagram: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></>,
  facebook: <><path d="M15 3h-2.5A4.5 4.5 0 0 0 8 7.5V10H5v4h3v7h4v-7h3l1-4h-4V7.5A.5.5 0 0 1 12.5 7H15Z" /></>,
  destello: <><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.5 2.5M16.5 16.5 19 19M19 5l-2.5 2.5M7.5 16.5 5 19" /></>,
};

export default function Icono({ nombre, className = '' }) {
  return (
    <svg
      className={`lp-icono ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {trazos[nombre] || trazos.pantalla}
    </svg>
  );
}
