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
  ['Mente','dirección','¿Qué meta merece un lugar en tu agenda?',
    'Elige una meta pendiente. Define una primera acción de diez minutos y reserva un momento para hacerla.',
    'Recuerda una ocasión en que ajustaste tu plan y seguiste adelante. ¿Qué puedes repetir esta semana?'],
  ['Cuerpo','energía','¿En qué momento del día necesitas una pausa?',
    'Elige una pausa breve que disfrutes. Vincúlala a una rutina que ya tengas, como terminar de almorzar.',
    'Identifica el hábito que más te ayuda a recuperar energía. Hazle espacio también en un día ocupado.'],
  ['Emoción','vínculos','¿Qué necesitas expresar y a quién?',
    'Completa esta frase antes de una conversación importante. «Me siento... y me gustaría pedirte...»',
    'Piensa en una conversación en la que te sentiste escuchado. Prueba a ofrecer esa misma atención a alguien.'],
];

// Reading guide only. Keep the original three-question totals and normalization.
const levels = [
  {max:25, name:'Inicio', hint:'Elige un primer paso pequeño.'},
  {max:50, name:'En construcción', hint:'Dale un lugar en tu rutina.'},
  {max:75, name:'En práctica', hint:'Repite lo que te está ayudando.'},
  {max:100, name:'Sólido', hint:'Cuida lo que ya te sostiene.'},
];
const levelOf = value => levels.findIndex(level=>value<=level.max)+1;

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
  function center(s,x,y,size,color,max) {
    const fitted=Math.min(size,max*size/measure(s,size,'B'));
    text(s,x-measure(s,fitted,'B')/2,y,fitted,color,'B',max);
  }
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
  text('Tu casa POWER 4',34,104,34,ink,'B');
  text('El azul refleja tus respuestas sobre las últimas dos semanas.',36,130,14,gray);
  // Roof and ridge. The roof is an aspiration, never a fifth score.
  content += `${rgb(ink)} rg 30 514 m 250 600 l 470 514 l h f\n`;
  content += `${rgb(gold)} RG 1.2 w 79 524 m 250 590 l 421 524 l S\n`;
  center('PLENITUD',250,202,13,gold,145);
  center('y Abundancia',250,224,19,white,185);
  function block(i,x,y,w,h,isBase) {
    const value=values[i], mid=x+w/2, fill=h*value/100;
    rect(x,y,w,h,'1A223C');
    if(fill)rect(x,y+h-fill,w,fill,'3652D8');
    center(isBase?'BASE':'COLUMNA',mid,y+17,9,gold,w-18);
    center(themes[i][0],mid,y+39,19,white,w-16);
    center(value+' %',mid,y+(isBase?71:82),isBase?28:37,white,w-16);
    center('Nivel '+levelOf(value)+' de 4',mid,y+h-12,12,white,w-10);
  }
  for(const side of [0,1]) {
    const x=54+side*232;
    rect(x,240,160,6,ink);
    block(2+side,x+7,248,146,113,false);
    rect(x,363,160,6,ink);
    block(side,36+side*216,373,212,100,true);
  }
  rect(30,477,440,4,ink);
  text('Cómo leer tus niveles',36,517,22,ink,'B');
  levels.forEach(({max,name,hint},i)=>{
    const y=547+31*i, min=i?levels[i-1].max+1:0;
    rect(36,y-19,428,0.65,'CDD1DD');
    rect(36,y-13,18,18,'3652D8');
    center(String(i+1),45,y+0.5,11,white,15);
    text(min+' a '+max+' %',64,y,12,gray,'B',80);
    text(name,150,y,12,ink,'B',109);
    text(hint,267,y,12,gray);
  });
  rect(36,653,428,0.7,'CDD1DD');
  paragraph('Cada área reúne tres respuestas. Si marcas 1 en las tres, obtienes 0 %. Si marcas 5, obtienes 100 %. Estos índices de autopercepción son orientativos, sin validación científica. No miden tu bienestar ni son un diagnóstico.',674,11.8);
  page();
  rect(0,0,width,height,ink);
  header(3,true);
  const high=Math.max(...values), low=Math.min(...values);
  const areas=n=>new Intl.ListFormat('es').format(themes.filter((_,i)=>values[i]===n).map(t=>t[0]));
  const target=themes[values.indexOf(low)];
  text('Una semana,',34,118,39,white,'B');
  text('una decisión.',34,165,39,gold,'B');
  const note=low===high?'Las cuatro áreas están en el nivel '+levelOf(low)+' de 4. Te propongo empezar por Espíritu, aunque puedes elegir el área que más te importe hoy.':
    'Tu puntuación más alta está en '+areas(high)+'. Esta semana te propongo explorar el área de '+target[0]+'. '+levels[levelOf(low)-1].hint;
  paragraph(note,202,15,'DEE2F0');
  rect(36,284,428,1,'434960');
  text('PRÁCTICA SUGERIDA     /     '+target[0].toUpperCase()+'     ·     NIVEL '+levelOf(low)+' DE 4',36,317,11,gold,'B');
  text(target[2],36,359,21,white,'B');
  paragraph(target[levelOf(low)===4?4:3],391,15,'DEE2F0');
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
