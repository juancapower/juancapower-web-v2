// The first card also represents the site on utility and legal pages.
export const socialCards = [
  {
    route: '', photo: 'presence/stage-1066', width: 665, focus: 31,
    lines: ['No esperes', 'motivación.', 'Crea el resultado.'],
    caption: 'Coaching POWER 4 · Conferencias y talleres',
  },
  {
    route: 'coaching', photo: 'presence/coach-portrait-1280', width: 695, focus: 45,
    lines: ['Coaching', 'POWER 4'], caption: 'Sesiones personalizadas',
  },
  {
    route: 'speaker', photo: 'experience/participacion-en-vivo-1440', width: 780, focus: 40,
    lines: ['Conferencias', 'y talleres'], caption: 'Para empresas y universidades',
  },
  {
    route: 'test-power4', photo: 'experience/manos-en-alto-1440', width: 740, focus: 50,
    lines: ['Mapa', 'POWER 4'], caption: 'Test de autopercepción',
  },
  {
    route: 'agenda', photo: 'presence/juanca-perfil-1024', width: 635, focus: 25,
    lines: ['Agenda', 'tu cita'], caption: 'Conversemos por videollamada',
  },
  {
    route: 'contacto', photo: 'presence/contacto-960', width: 680, focus: 33,
    lines: ['Hablemos de', 'tu proyecto'], caption: 'Coaching · Conferencias · Talleres',
  },
  {
    route: 'comunidad', photo: 'experience/desde-el-escenario-1440', width: 880, focus: 50,
    lines: ['Comunidad', 'Power'], caption: 'Únete a nuestros grupos de WhatsApp',
  },
  {
    route: 'conversaciones-que-despiertan', photo: 'presence/juanca-dialogo-960', width: 655, focus: 40,
    lines: ['Conversaciones', 'que Despiertan'], caption: 'En vivo los miércoles',
  },
  {
    route: 'recursos', photo: 'experience/una-idea-en-escena-1440', width: 805, focus: 50,
    lines: ['Recursos', 'gratuitos'], caption: 'Mapa POWER 4 · Guías y herramientas',
  },
  {
    route: 'media-kit', photo: 'prensa/en-escena', width: 760, focus: 35,
    lines: ['Media Kit', 'oficial.'], caption: 'Biografía · Fotos · Logos · Conferencias',
  },
  {
    route: 'sobre-mi', photo: 'presence/juanca-perfil-1024', width: 635, focus: 25,
    lines: ['Hola, soy', 'JuanCa Power.'], caption: 'Ingeniero de sistemas · Speaker · Facilitador',
  },
];

export const cardFile = (route: string) => `images/social/${route === 'media-kit' ? 'galeria' : route || 'juanca-power'}-v${route === 'media-kit' ? 2 : 1}.jpg`;
