import assets from './map-assets.json' with { type: 'json' };

// PDF 1.4. Binary strings keep stream lengths and xref offsets byte-exact in a Worker.
// Only hex-encoded text enters content streams. No external resources or public files.
const width = 650, height = 975;
const ink='0B0D17', gold='F1E5AC', blue='4361EE', white='FFFFFF', gray='485166';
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
const art = ['Cover','House','Roof','Week','Spark','Sky'].map(key=>{
  const {width,height,data}=assets[key];
  const id=fixed.push(stream(atob(data),`/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`));
  return `/${key} ${id} 0 R`;
}).join(' ');
const fonts = { R:assets.regular.widths, B:assets.bold.widths };
function measure(s,size,face='R') {
  return [...s].reduce((sum,c)=>sum+fonts[face][c.charCodeAt(0)-32],0)*size/1000;
}
const exercises = [
  ['Espíritu', '¿Qué valor quieres cuidar al tomar una decisión?',
    'Piensa en una decisión que tengas pendiente. Completa las frases.',
    'Quiero cuidar', 'Hoy lo haré al'],
  ['Mente', '¿Qué meta merece espacio en tu agenda?',
    'Elige una acción de diez minutos y reserva un momento para hacerla.',
    'Quiero avanzar en', 'Mi primer paso será'],
  ['Cuerpo', '¿En qué momento del día necesitas una pausa?',
    'Elige una pausa que disfrutes y asóciala a algo que ya haces cada día.',
    'Después de', 'voy a'],
  ['Emoción', '¿Qué necesitas expresar y a quién?',
    'Antes de hablar con esa persona, completa la frase.',
    'Me siento', 'y me gustaría pedirte'],
];
const levels = [
  {max:25, name:'Inicio', hint:'Elige un paso pequeño.'},
  {max:50, name:'En construcción', hint:'Hazle espacio en tu rutina.'},
  {max:75, name:'En práctica', hint:'Repite lo que te ayuda.'},
  {max:100, name:'Sólido', hint:'Cuida lo que te sostiene.'},
];
const levelOf = value => levels.findIndex(level=>value<=level.max)+1;
const icons = [
  '12 21 m 6 15 6 7 12 2 c 18 7 18 15 12 21 c 12 21 m 4 21 0 16 1 8 c 5 9 7 11 8 13 c 16 13 m 17 11 19 9 23 8 c 24 16 20 21 12 21 c',
  '12 6 m 11 0 5 2 5 7 c 0 7 -1 16 5 17 c 5 23 12 23 12 18 c 12 6 l 13 0 19 2 19 7 c 24 7 25 16 19 17 c 19 23 12 23 12 18 c 5 7 m 5 10 7 11 8 11 c 19 17 m 19 14 17 13 16 13 c',
  '0 12 m 6 12 l 10 2 l 15 22 l 19 10 l 21 12 l 25 12 l',
  '12 22 m 2 12 l -4 5 5 -2 12 6 c 19 -2 28 5 22 12 c h',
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
    const annotation = link ? '/Annots [<< /Type /Annot /Subtype /Link /Rect [41 77 609 144] /Border [0 0 0] /A << /S /URI /URI (https://www.juancapower.com/agenda/) >> >>]' : '';
    pages.push(objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /R ${regular} 0 R /B ${bold} 0 R >> /XObject << ${art} >> >> /Contents ${data} 0 R ${annotation} >>`));
    content='';
  }
  function rect(x,y,w,h,c) { content += `${rgb(c)} rg ${x} ${height-y-h} ${w} ${h} re f\n`; }
  function text(s,x,y,size,c=ink,face='R',max=609-x) {
    const fit = Math.min(size, max*size/measure(s,size,face));
    const hex = [...s].map(ch=>ch.charCodeAt(0).toString(16).padStart(2,'0')).join('');
    content += `BT /${face} ${fit.toFixed(2)} Tf ${rgb(c)} rg ${x} ${height-y} Td <${hex}> Tj ET\n`;
  }
  function center(s,x,y,size,c,max,face='B') {
    const fit = Math.min(size, max*size/measure(s,size,face));
    text(s,x-measure(s,fit,face)/2,y,fit,c,face,max);
  }
  function right(s,x,y,size,c,face='B') {
    text(s,x-measure(s,size,face),y,size,c,face);
  }
  // Only fixed artwork from the supplied sheets. Keep its lettering searchable.
  function graphic(id,x,y,w,h) {
    content += `q ${w} 0 0 ${h} ${x} ${height-y-h} cm /${id} Do Q\n`;
  }
  function artwork(id,y,h,title,baseline,size) {
    graphic(id,0,y,width,h);
    content += 'q BT 3 Tr ET\n';
    text(title,41,baseline,size,white,'B');
    content += 'Q\n';
  }
  function roundBox(x,y,w,h,r,c) {
    const a=height-y,b=a-h,t=x+w,k=r*0.552285;
    content+=`${rgb(c)} rg ${x+r} ${a} m ${t-r} ${a} l ${t-r+k} ${a} ${t} ${a-r+k} ${t} ${a-r} c ${t} ${b+r} l ${t} ${b+r-k} ${t-r+k} ${b} ${t-r} ${b} c ${x+r} ${b} l ${x+r-k} ${b} ${x} ${b+r-k} ${x} ${b+r} c ${x} ${a-r} l ${x} ${a-r+k} ${x+r-k} ${a} ${x+r} ${a} c f\n`;
  }
  const night='070C1B', navy='111F3A', light='FBF9F2', muted='BECDE7';
  rect(0,0,width,height,'070A16');
  artwork('Cover',0,800,'JuanCa Power · Tu mapa POWER 4',755,54);
  text(greeting?'Para '+greeting:'Tu punto de partida',42,835,33,white,'B');
  text('Tus últimas dos semanas y un paso',43,868,23,white);
  text('concreto para la próxima.',43,896,23,white);
  text(date.toUpperCase(),44,934,14,gold,'B');
  page();

  const low=Math.min(...values), high=Math.max(...values);
  const target=values.indexOf(low), level=levelOf(low);
  const [area,question,instruction,start,end]=exercises[target];
  const strongest=exercises.filter((_,i)=>values[i]===high).map(t=>t[0]);
  rect(0,0,width,height,night);
  artwork('House',0,145,'Tu casa POWER 4',130,42);
  graphic('Sky',0,145,width,68);
  if(low===high){
    text('Tus cuatro áreas comparten el mismo nivel.',42,174,19,white);
    text('Te propongo empezar por Espíritu. Puedes elegir otra área.',42,201,18,gold,'B');
  }else{
    const names=new Intl.ListFormat('es').format(strongest);
    text((strongest.length>1?'Tus mayores puntuaciones fueron en ':'Tu mayor puntuación fue en ')+names+'.',42,174,19,white);
    text('Esta semana te propongo enfocarte en '+area+'.',42,201,19,gold,'B');
  }
  artwork('Roof',213,113,'Plenitud y abundancia',303,20);
  // Read the columns first, then the two foundations. The roof has no score.
  rect(41,326,568,252,'43516E');
  function block(i,x,y) {
    const value=values[i], n=levelOf(value);
    rect(x,y,282,125,navy);
    content+=`q 1 0 0 -1 ${x+20} ${height-y-26} cm ${rgb(gold)} RG 1.6 w 1 J 1 j ${icons[i]} S Q\n`;
    text(i<2?'BASE':'COLUMNA',x+20,y+104,11,gold,'B');
    text(exercises[i][0],x+55,y+47,23,white,'B',115);
    right(value+' %',x+262,y+51,29,white);
    right('Nivel '+n+' de 4',x+262,y+91,12,muted,'R');
    right(levels[n-1].name,x+262,y+111,15,white);
    roundBox(x+20,y+65,242,8,4,'384A6B');
    if(value)roundBox(x+20,y+65,242*value/100,8,4,'6B9BFF');
  }
  block(2,42,327);block(3,325,327);block(0,42,453);block(1,325,453);
  rect(28,579,594,2,gold);
  rect(0,613,width,362,light);
  text('Cómo leer',41,664,27,ink,'B');
  text('tus niveles',188,664,27,'203DBF','B');
  levels.forEach(({max,name,hint},i)=>{
    const y=711+39*i, min=i?levels[i-1].max+1:0;
    rect(41,y-25,568,0.7,'CDD1DD');
    roundBox(41,y-19,26,26,13,'E0E6FF');
    center(String(i+1),54,y,15,'203DBF',18);
    text(min+' a '+max+' %',83,y,15,gray,'R',106);
    text(name,199,y,15,ink,'B',158);
    text(hint,372,y,15,ink);
  });
  rect(41,843,568,0.7,'CDD1DD');
  text('Cómo se calcula.',41,873,14,ink,'B');
  text('Cada área reúne tres respuestas. Si marcas 1 en las tres, obtienes 0 %.',164,873,14,ink);
  text('Si marcas 5 en las tres, obtienes 100 %.',41,894,14,ink);
  text('Estos índices de autopercepción son orientativos y no tienen validación científica.',41,915,14,ink);
  text('No miden tu bienestar ni son un diagnóstico.',41,936,14,ink);
  page();

  rect(0,0,width,height,night);
  artwork('Week',0,248,'Una semana, una decisión.',210,29);
  graphic('Spark',365,248,285,53);
  text(area.toUpperCase()+'    /    NIVEL '+level+' DE 4    ·    '+levels[level-1].name.toUpperCase(),43,270,14,gold,'B',382);
  roundBox(41,308,568,241,11,gold);
  roundBox(41,311,568,238,10,light);
  text(question,70,359,24,ink,'B',510);
  text(instruction,70,393,16,'263757','R',510);
  for(const [i,label] of [start,end].entries()){
    const y=442+i*44,x=82+measure(label,21,'B');
    text(label,70,y,21,'203DBF','B');
    rect(x,y-1,580-x,0.8,'667BA8');
  }
  rect(70,524,510,0.8,'667BA8');
  text('Marca cada día que lo intentes.',41,592,21,white,'B');
  for(let i=0;i<7;i++){
    const x=65+i*86.6;
    if(i)rect(x-62,634,38,1,'6F83AC');
    roundBox(x-19,616,38,38,19,muted);
    roundBox(x-18,617,36,36,18,'101C37');
    center('Día '+(i+1),x,677,15,white,66,'R');
  }
  text('AL TERMINAR LA SEMANA',41,721,13,gold,'B');
  rect(228,716,381,0.7,'536384');
  text('¿Qué te ayudó?',41,762,18,white,'B');
  text('¿Qué harías distinto?',342,762,18,white,'B');
  rect(41,792,266,0.7,'7381A1');rect(342,792,267,0.7,'7381A1');
  roundBox(41,831,568,67,10,blue);
  text('Agenda una orientación POWER 4',65,873,21,white,'B');
  content += '1 1 1 RG 2 w 552 110 m 580 110 l 568 122 m 580 110 l 568 98 l S\n';
  center('www.juancapower.com/agenda/',325,936,15,gold,500);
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
