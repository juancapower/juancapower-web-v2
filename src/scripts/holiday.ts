// El navegador determina la temporada sin tener que reconstruir las páginas estáticas.
const today = new Date();
export const holidaySeason = today >= new Date(2026, 11, 1) && today < new Date(2027, 0, 7);
const home = import.meta.env.BASE_URL.replace(/\/$/, '');
export const holidayInterior = holidaySeason && location.pathname.replace(/\/$/, '') !== home;
