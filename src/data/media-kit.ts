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

// Media Kit 2027 v06, pp. 12–13. Shared by the booking and press pages.
export const speakerTracks = [
  {
    id: 'tecnologia',
    number: '01',
    label: 'Tecnología y negocio',
    photo: 'ante-el-auditorio',
    title: 'TI, IA y marketing',
    summary: '¿Qué haces cuando un servicio crítico se cae y tu equipo tiene que decidir con información incompleta?',
    credential: 'Ingeniero de Sistemas (UNT) · Exjefe de Operaciones TI · CEO de Power Digital',
    topics: [
      ['¿La IA me reemplazará?', 'Cada participante elige una tarea de su puesto, prueba cómo delegarla en la IA y decide qué debe revisar personalmente.'],
      ['Incidentes críticos, decisiones inteligentes', 'El poder de la observabilidad, la gestión de riesgos y la gestión emocional en entornos de TI.'],
      ['De la IA al resultado', 'Con un caso de negocio, el equipo diseña una prueba y define cómo medirá el ahorro de tiempo y los errores.'],
      ['Marketing con IA para iniciar conversaciones', 'Partimos de una pregunta real de un cliente para crear una publicación y definir cómo darle seguimiento en el CRM.'],
    ],
    audience: 'Líderes de negocio y equipos de TI, marketing y ventas.',
    experience: 'En el ISACA Student Group de la Universidad Nacional de Trujillo presenté «Incidentes críticos, decisiones inteligentes».',
  },
  {
    id: 'coaching',
    number: '02',
    label: 'Desarrollo humano',
    photo: 'caja-mesa',
    title: 'Propósito y determinación',
    summary: '¿Qué te ayudaría a dar el primer paso hacia esa meta que llevas meses postergando?',
    credential: 'Coach de PNL · Conferencista · Creador del Mapa POWER 4',
    topics: [
      ['La ingeniería del éxito', '¿Qué harías si tuvieras más tiempo? Lo convertimos en una meta con fecha y un hábito que cabe en tu agenda.'],
      ['Construir una vida POWER depende de ti', 'Usamos el Mapa POWER 4 para elegir qué cuidar primero y acordar una acción para los próximos siete días.'],
      ['Comunicación bajo presión', 'Ensayamos cómo responder a un «lo necesito urgente», precisar el pedido y llegar a un acuerdo que ambas partes puedan cumplir.'],
    ],
    audience: 'Líderes, equipos de trabajo y comunidades universitarias.',
    experience: 'Presenté «Comunicación bajo presión» en el CIP Lima y «Crea tu Resultado 2027» en Inmobuild Capital.',
  },
] as const;
