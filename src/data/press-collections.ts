// Each event key matches a category in press-photos.json and its shared URL fragment.
const personal = { retratos:'Retratos', encuentros:'Mentores y tarima', 'retratos-ia':'Retratos con IA' };
export const events = {
  'libera-tu-proposito':'Libera tu Propósito',
  'despierta-tu-power':'Despierta tu Power',
  'caja-arequipa':'Taller Caja Arequipa',
  'trascendiendo-el-duelo':'Trascendiendo el Duelo',
};
export const collections = [
  { initial:'retratos', label:'JuanCa Power', filters:personal },
  { initial:'eventos', label:'Eventos y talleres', filters:{eventos:'Todos los eventos', ...events} },
];
export const groups: Record<string,string> = {...personal,...events};
