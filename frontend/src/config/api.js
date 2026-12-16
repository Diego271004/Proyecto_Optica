// Dirección de la API en un solo lugar (antes estaba escrita en cada servicio).
// Se puede cambiar sin tocar el código con las variables VITE_API_URL y VITE_API_URL_B (archivo .env).
// API_URL es la instancia A (principal); API_URL_B, la instancia de respaldo (HU-20). Sin B no hay conmutación.
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5282';
export const API_URL_B = import.meta.env.VITE_API_URL_B || '';
