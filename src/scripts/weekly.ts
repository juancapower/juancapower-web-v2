export function weeklyMessage(state?:string) {
  if (state === 'requested') return ' Para recibir mis correos semanales, confirma la suscripción desde el enlace que te llegará por separado.';
  if (state === 'unavailable') return ' No pudimos confirmar la solicitud de suscripción semanal. Si te interesa, escríbeme a hola@juancapower.com.';
  return '';
}
