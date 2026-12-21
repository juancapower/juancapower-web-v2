export const photographs = [
  // https://www.orlandodenegri.com/cursos/personas
  { name: 'Orlando Denegri', role: 'Entrenador en PNL y coaching', file: 'orlando-denegri', width: 585, height: 1040, focus: '50% 20%', alt: 'JuanCa Power y Orlando Denegri posan juntos frente a una proyección.' },
  // https://mujeresconexito.com/wp-content/uploads/2025/02/EVENTO-MUJERES-CON-EXITO-2025-BROCHURE_compressed-1.pdf#page=12
  { name: 'Stefanny Berdejo', role: 'Directora de Business Institute & NLP', file: 'stefanny-berdejo', width: 960, height: 1280, focus: '49% 21%', alt: 'JuanCa Power y Stefanny Berdejo sonríen frente a una pantalla oscura.' },
  // https://clinikadelexito.com/metodo-lira/
  { name: 'Wilfredo Guevara (WIGO Éxito)', role: 'Fundador de Clínika del Éxito', file: 'wilfredo-guevara', width: 960, height: 1280, focus: '52% 4%', alt: 'JuanCa Power y Wilfredo Guevara posan juntos ante una pared de madera.' },
  // https://tv.apple.com/pe/person/daniela-sarfati/umc.cpc.7oqw3z3sf01d1dyvulq9s256
  { name: 'Daniela Sarfati', role: 'Coach espiritual y actriz peruana', file: 'daniela-sarfati', width: 3000, height: 4000, focus: '50% 37%', alt: 'JuanCa Power y Daniela Sarfati posan juntos al aire libre.' },
  // https://bayternutrition.com/pages/bayter-nutrition
  { name: 'Dr. Bayter', role: 'Médico y speaker internacional', file: 'dr-bayter', width: 1086, height: 1448, focus: '50% 12%', alt: 'JuanCa Power y el Dr. Bayter posan juntos en un espacio interior.' },
  // https://lucidsapiens.automatos.ca/podcast/2012/
  { name: 'Héctor Raúl González', role: 'Cantante y compositor de música medicina', file: 'hector-raul-gonzalez', width: 1126, height: 1500, focus: '48% 21%', alt: 'JuanCa Power y Héctor Raúl González sonríen juntos en una terraza.' },
  // https://www.jorgelozadiaz.com/
  { name: 'Jorge Loza', role: 'Fundador de Ciudápolis y WakeUp Conference', file: 'jorge-loza', width: 960, height: 1280, focus: '44% 24%', alt: 'JuanCa Power y Jorge Loza posan ante el cartel «Libera tu propósito».' },
];

export const mentors = [
  // https://www.sinergeticos.com/nosotros/equipo
  { name: 'Jorge Serratos', role: 'Fundador de Sinergéticos', file: 'jorge-serratos', width: 900, height: 1599, focus: '50% 24%', alt: 'JuanCa Power junto a Jorge Serratos en el encuentro Libera tu Propósito.' },
  // https://pedrocastre.com/conoceme/
  { name: 'Pedro Castre', role: 'Coach financiero y empresario', file: 'pedro-castre', width: 960, height: 1280, focus: '50% 22%', alt: 'JuanCa Power y Pedro Castre sonríen en una sala de conferencias.' },
  // https://eltiburondaniel.com/
  { name: 'Daniel Iriarte', role: '«El Tiburón de las Ventas»', file: 'tiburon', width: 960, height: 1280, focus: '50% 20%', alt: 'JuanCa Power junto a Daniel Iriarte en una sala de eventos.' },
];

export const encounters = [
  ...mentors.map(photo => ({...photo, context: 'Mentor'})),
  ...photographs.map(photo => ({...photo, context: 'Tarima compartida'})),
];
