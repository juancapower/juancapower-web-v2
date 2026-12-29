export const movie = 'https://res.cloudinary.com/ddn6qh7ve/video/upload/v1797375793/juancapower/presentacion-v4-3ebfcce2.mp4';
export const mediaKitPdf = 'Media-Kit-JuanCa-Power-2027-v06.pdf';

export const shortBio = 'Juan Carlos Cabrera Díaz, JuanCa Power, es ingeniero de Sistemas de la Universidad Nacional de Trujillo, exjefe de Operaciones TI y CEO de Power Digital. También es coach de PNL y creador del Mapa POWER 4. Como conferencista, trabaja dos líneas: tecnología, inteligencia artificial y marketing, y desarrollo humano.';

export const longBio = [
  'Juan Carlos Cabrera Díaz, conocido como JuanCa Power, es ingeniero de Sistemas por la Universidad Nacional de Trujillo. Como jefe de Operaciones TI, lideró equipos responsables de servicios críticos. Hoy, como CEO de Power Digital, aplica la inteligencia artificial a decisiones de negocio y marketing.',
  'En sus conferencias de tecnología, JuanCa lleva a la audiencia a una situación que conoce de cerca. Un servicio falla, los datos son incompletos y el equipo necesita decidir qué hacer primero. Desde ahí aborda el liderazgo tecnológico, la observabilidad y la gestión de incidentes. En sus ponencias sobre IA y marketing, propone partir de un problema del cliente antes de elegir una herramienta.',
  'Como coach de PNL y creador del Mapa POWER 4, invita a mirar cuatro dimensiones de la vida cotidiana: espiritualidad, mente, cuerpo y emociones. En experiencias como Despierta tu Power y Libera tu Propósito, propone reconocer qué frena una decisión y elegir un primer paso para convertir el propósito en acción.',
];

export const logos = [
  { file: 'principal', label: 'Logo principal', dark: true },
  { file: 'isotipo', label: 'Isotipo', dark: true },
  { file: 'horizontal-oscuro', label: 'Para fondo claro', dark: false },
  { file: 'horizontal-claro', label: 'Para fondo oscuro', dark: true },
];

export const speakerTracks = [
  {
    id: 'tecnologia',
    number: '01',
    label: 'Liderazgo tecnológico',
    photo: 'ante-el-auditorio',
    title: 'TI, IA y marketing',
    summary: '¿Qué haces cuando un servicio crítico se cae y tu equipo tiene que decidir con información incompleta?',
    credential: 'Ingeniero de Sistemas (UNT) · Exjefe de Operaciones TI · CEO de Power Digital',
    topics: [
      ['Liderar durante un incidente', 'Cómo usar la observabilidad para priorizar, coordinar al equipo y comunicar decisiones.'],
      ['Inteligencia artificial aplicada al negocio', 'Qué tareas automatizar primero y dónde mantener la decisión en manos de una persona.'],
      ['Marketing con IA', 'Del conocimiento del cliente a una campaña que el equipo pueda probar y medir.'],
    ],
    audience: 'Equipos de TI y marketing, líderes de negocio y estudiantes universitarios.',
    experience: 'Experiencia en el ISACA Student Group de la Universidad Nacional de Trujillo, CIP Lima e Inmobuild Capital.',
  },
  {
    id: 'coaching',
    number: '02',
    label: 'Coaching y desarrollo humano',
    photo: 'caja-mesa',
    title: 'Mentalidad y propósito',
    summary: '¿Qué te ayudaría a dar el primer paso hacia esa meta que llevas meses postergando?',
    credential: 'Coach de PNL · Conferencista · Creador del Mapa POWER 4',
    topics: [
      ['Propósito y espiritualidad', 'Reconocer qué da sentido a tus decisiones y cómo reflejarlo en tu agenda.'],
      ['Mentalidad y determinación', 'Cuestionar lo que te frena y elegir una acción que puedas sostener cuando falte motivación.'],
      ['Gestión emocional con el Mapa POWER 4', 'Explorar cómo se relacionan espiritualidad, mente, cuerpo y emociones en tu día a día.'],
    ],
    audience: 'Equipos de trabajo, líderes de personas, universidades y comunidades.',
    experience: 'Encuentros como Libera tu Propósito y Despierta tu Power, y talleres con equipos de Caja Arequipa.',
  },
];
