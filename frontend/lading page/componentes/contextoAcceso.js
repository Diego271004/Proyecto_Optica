import { createContext } from 'react';
export const ContextoAcceso = createContext({ cargando: false, iniciar: () => {} });
