import {mapDelivery} from './capture';
import library from './library.json';

// Esta guía se sirve directamente desde la web, fuera del catálogo de envío por correo.
export const featuredGuide = {
  title: 'Crea tu 2027',
  description: 'Elige una meta para 2027, define el hábito que te acercará a ella y reserva en tu calendario el primer paso.',
  cover: 'recursos/crea-tu-2027.webp',
  pdf: 'recursos/crea-tu-2027.pdf',
  details: 'PDF · 11 páginas · 3,5 MB · Sin registro',
} as const;

export const resources = [
  {
    id: 'mapa', title:'Mapa POWER 4', kind:'Autopercepción interactiva',
    description: mapDelivery
      ? 'Doce afirmaciones y un informe personal en PDF que recibirás por correo.'
      : 'Doce afirmaciones para observar tu momento actual. Sin registro y con cálculo local.',
    route:'test-power4',
  },
  {
    id:'smart', ...library.items.smart, kind:'Guía práctica · JuanCa Power',
    description:'Elige una meta que te importe, ponle una fecha y define cómo sabrás que la alcanzaste. Sigue el ejemplo de una primera conferencia.',
    width:640, height:960,
  },
  {
    id:'abundancia', ...library.items.abundancia, kind:'Guía práctica · POWER 4',
    description:'Explora cómo se conectan espíritu, mente, cuerpo y emoción. Elige por dónde empezar con un ejercicio para cada pilar.',
    width:640, height:960,
  },
  {
    id:'kit', ...library.items.kit, kind:library.items.kit.author,
    description:'Define a quién ayudas, cuenta cómo lo aprendiste y escribe el guion de tu primer video de 30 segundos. Incluye cinco formas de empezar.',
    width:1080, height:1620,
    authorUrl:'https://powerdigital.pe/servicios/',
  },
  {
    id:'guia', ...library.items.guia, kind:library.items.guia.author,
    description:'Convierte una pregunta de tu cliente en un video que puedes grabar hoy. Sigue un ejemplo paso a paso y prepara tu respuesta con una plantilla rellenable.',
    width:1080, height:1620,
    authorUrl:'https://powerdigital.pe/servicios/',
  },
] as const;
