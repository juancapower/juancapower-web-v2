import assets from './map-assets.json' with { type: 'json' };

// PDF 1.4. Binary strings keep stream lengths and xref offsets byte-exact in a Worker.
// Only hex-encoded text enters content streams. No external resources or public files.
const width = 500, height = 750;
const ink='0B0D17', gold='F1E5AC', blue='4361EE', paper='F9F8F4', white='FFFFFF', gray='485166';
const rgb = hex => hex.match(/../g).map(c => (parseInt(c,16)/255).toFixed(3)).join(' ');
const stream = (s, meta='') => '<< '+meta+' /Length '+s.length+' >>\nstream\n'+s+'\nendstream';
const fixed = [null, null];
const addFont = (font, weight) => {
  const name = '/PlusJakartaSans-'+weight;
  const bin = fixed.push(stream(atob(font.data), '/Filter /FlateDecode /Length1 '+font.length));
  const descriptor = fixed.push(`<< /Type /FontDescriptor /FontName ${name} /Flags 32 /FontBBox [-300 -350 1500 1150] /ItalicAngle 0 /Ascent 1030 /Descent -250 /CapHeight 740 /StemV 100 /FontFile2 ${bin} 0 R >>`);
  return fixed.push(`<< /Type /Font /Subtype /TrueType /BaseFont ${name} /FirstChar 32 /LastChar 255 /Widths [${font.widths.join(' ')}] /Encoding /WinAnsiEncoding /FontDescriptor ${descriptor} 0 R >>`);
};
const regular = addFont(assets.regular,'Medium'), bold = addFont(assets.bold,'ExtraBold');
const photo = fixed.push(stream(atob(assets.photo),'/Type /XObject /Subtype /Image /Width 1000 /Height 1500 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode'));
const fonts = { R:assets.regular.widths, B:assets.bold.widths };
function measure(s,size,face='R') {
  return [...s].reduce((sum,c)=>sum+fonts[face][c.charCodeAt(0)-32],0)*size/1000;
}
const themes = [
  ['Espíritu','sentido','¿Qué decisión quieres tomar de acuerdo con tus valores?',
    'Escribe un valor que quieras cuidar. Antes de decidir hoy, pregúntate qué opción se acerca más a ese valor.',
    'Anota una decisión reciente que respetó tus prioridades. Identifica qué te ayudó a tomarla.'],
  ['Mentalidad','dirección','¿Qué meta merece un lugar en tu agenda?',
    'Elige una meta pendiente. Define una primera acción de diez minutos y reserva un momento para hacerla.',
    'Recuerda una ocasión en que ajustaste tu plan y seguiste adelante. ¿Qué puedes repetir esta semana?'],
  ['Cuerpo','energía','¿En qué momento del día necesitas una pausa?',
    'Elige una pausa breve que disfrutes. Vincúlala a una rutina que ya tengas, como terminar de almorzar.',
    'Identifica el hábito que más te ayuda a recuperar energía. Hazle espacio también en un día ocupado.'],
  ['Emoción','vínculos','¿Qué necesitas expresar y a quién?',
    'Completa esta frase antes de una conversación importante. «Me siento... y me gustaría pedirte...»',
    'Piensa en una conversación en la que te sentiste escuchado. Prueba a ofrecer esa misma atención a alguien.'],
];

export function mapPdf(name, totals, now=Date.now()) {
  if (!Array.isArray(totals) || totals.length!==4 || !totals.every(x=>Number.isInteger(x)&&x>=3&&x<=15)) throw Error('Invalid map');
  const values = totals.map(n=>Math.round((n-3)*100/12));
  const first = name.trim().split(/\s+/)[0].normalize('NFC').replaceAll('’',"'");
  const greeting = /^[a-zA-ZÀ-ÖØ-öø-ÿ'\-]{1,28}$/.test(first) ? first : '';
  const date = new Intl.DateTimeFormat('es-PE',{day:'numeric',month:'long',year:'numeric',timeZone:'America/Lima'}).format(now);
  const objects = [...fixed], pages=[];
  let content = '';
  function page(link=false) {
    const data = objects.push(stream(content));
    const annotation = link ? '/Annots [<< /Type /Annot /Subtype /Link /Rect [36 76 464 138] /Border [0 0 0] /A << /S /URI /URI (https://www.juancapower.com/agenda/) >> >>]' : '';
    pages.push(objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /R ${regular} 0 R /B ${bold} 0 R >> /XObject << /Photo ${photo} 0 R >> >> /Contents ${data} 0 R ${annotation} >>`));
    content='';
  }
  function rect(x,y,w,h,c) { content += `${rgb(c)} rg ${x} ${height-y-h} ${w} ${h} re f\n`; }
  function text(s,x,y,size,c=ink,face='R',max=464-x) {
    const fit = Math.min(size, max*size/measure(s,size,face));
    const hex = [...s].map(ch=>ch.charCodeAt(0).toString(16).padStart(2,'0')).join('');
    content += `BT /${face} ${fit.toFixed(2)} Tf ${rgb(c)} rg ${x} ${height-y} Td <${hex}> Tj ET\n`;
  }
  function paragraph(s,y,size=14,c=gray,x=36,w=428) {
    let line='';
    for(const word of s.split(' ')) {
      if(line && measure(line+' '+word,size)>w){ text(line,x,y,size,c); line=''; y+=size*1.48; }
      line += (line?' ':'')+word;
    }
    text(line,x,y,size,c);
  }
  function header(n,dark=false){
    const tone = dark?gold:blue;
    text('JUANCA POWER',36,42,11,tone,'B');
    text('MAPA POWER 4     /     0'+n,338,42,10,dark?white:ink,'B');
    rect(36,60,428,0.7,dark?'434960':'CED1DA');
  }
  content += 'q 500 0 0 750 0 0 cm /Photo Do Q\n';
  text('JuanCa Power',92,66,19,white,'B');
  text('INFORME PERSONAL     /     '+date.toUpperCase(),36,397,11,gold,'B');
  text('Tu mapa',33,470,66,white,'B');
  text('POWER 4',32,548,82,gold,'B');
  rect(36,583,54,4,blue);
  text(greeting?'Para '+greeting:'Tu punto de partida',36,632,27,white,'B');
  paragraph('Una mirada a tus últimas dos semanas y un paso concreto para la próxima.',666,16,'D9DEED',36,364);
  page();
  rect(0,0,width,height,paper);
  header(2);
  text('Tu punto de partida.',34,116,35,ink,'B');
  paragraph('Cada barra resume tres respuestas. El 0 % corresponde a elegir siempre 1 y el 100 % a elegir siempre 5.',148);
  themes.forEach(([title,topic],i)=>{
    const y=221+i*105;
    text('0'+(i+1),36,y,11,blue,'B');
    text(title,66,y,21,ink,'B');
    text(values[i]+' %',392,y,22,blue,'B');
    rect(36,y+16,428,6,'DFE2EC');
    if(values[i])rect(36,y+16,428*values[i]/100,6,blue);
    const label=values[i]<40?'Por fortalecer':values[i]<70?'En construcción':'Base sólida';
    text(label+'   /   '+topic+'   ·   '+totals[i]+' de 15 puntos',36,y+46,13,gray);
  });
  rect(36,618,428,1,'CED1DA');
  paragraph('Tu mapa refleja cómo te percibes hoy. Estos índices de autopercepción no tienen validación científica, no miden un porcentaje de bienestar ni constituyen un diagnóstico.',650,13);
  page();
  rect(0,0,width,height,ink);
  header(3,true);
  const high=Math.max(...values), low=Math.min(...values);
  const areas=n=>new Intl.ListFormat('es').format(themes.filter((_,i)=>values[i]===n).map(t=>t[0]));
  const target=themes[values.indexOf(low)];
  text('Una semana,',34,118,39,white,'B');
  text('una decisión.',34,165,39,gold,'B');
  const note=low===high?'Las cuatro áreas tienen el mismo índice. Puedes empezar por la que más te importe hoy.': 'Tu mayor puntuación está en '+areas(high)+'. Si quieres explorar dónde hay más margen de cambio, mira '+areas(low)+'.';
  paragraph(note,202,15,'DEE2F0');
  rect(36,284,428,1,'434960');
  text('PRÁCTICA SUGERIDA     /     '+target[0].toUpperCase(),36,317,11,gold,'B');
  text(target[2],36,359,21,white,'B');
  paragraph(target[low>=70?4:3],391,15,'DEE2F0');
  text('Marca cada día que lo intentes.',36,479,14,white,'B');
  for(let i=0;i<7;i++){
    const x=36+i*62;
    rect(x,500,51,38,'414960');rect(x+1,501,49,36,ink);
    text('DÍA '+(i+1),x+10,524,10,white,'B');
  }
  text('Al terminar, anota qué te ayudó y qué harías distinto.',36,569,13,'DEE2F0');
  rect(36,612,428,62,blue);
  text('Agenda una orientación POWER 4',55,650,17,white,'B');
  content += '1 1 1 RG 2 w 417 107 m 442 107 l 433 116 m 442 107 l 433 98 l S\n';
  text('www.juancapower.com/agenda/',36,701,12,gold);
  page(true);
  objects[0]='<< /Type /Catalog /Pages 2 0 R /Lang (es-PE) >>';
  objects[1]='<< /Type /Pages /Kids ['+pages.map(id=>id+' 0 R').join(' ')+'] /Count '+pages.length+' >>';
  let file='%PDF-1.4\n%\xff\xff\xff\xff\n', xref='0000000000 65535 f \n';
  objects.forEach((obj,i)=>{
    xref+=String(file.length).padStart(10,'0')+' 00000 n \n';
    file+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';
  });
  const count=objects.length+1;
  return btoa(file+'xref\n0 '+count+'\n'+xref+'trailer\n<< /Size '+count+' /Root 1 0 R >>\nstartxref\n'+file.length+'\n%%EOF\n');
}
