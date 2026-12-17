import {mapDelivery} from './capture';
import library from './library.json';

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
    id:'kit', ...library.items.kit, kind:'Biblioteca original',
    description:'Define tu mensaje, prepara tu primer video y elige entre cinco ideas para empezar a grabar.',
    width:600, height:900,
  },
  {
    id:'guia', ...library.items.guia, kind:'Recurso gratuito · Power Digital',
    description:'Convierte una situación cotidiana en un carrusel y un reel para Instagram o TikTok. Incluye un ejemplo paso a paso y un prompt de IA adaptable.',
    width:680, height:850,
    authorUrl:'https://powerdigital.pe/servicios',
  },
] as const;
