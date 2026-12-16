const logo = 'https://res.cloudinary.com/ddn6qh7ve/image/upload/c_limit,w_360,f_png/v1783016356/LogoPrinicipal_LightVariacion_qqxizl.png';
const font = "'Plus Jakarta Sans',Arial,sans-serif";
const table = 'role="presentation" cellspacing="0" cellpadding="0" border="0"';
const escape = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replaceAll('{','&#123;').replaceAll('}','&#125;');

export function libraryReader(name, book) {
  const hello = 'Hola, ' + name.split(/\s+/)[0] + '.';
  const info = 'PDF adjunto · ' + book.pages + ' páginas · ' + book.author;
  const foot = 'Recibes este correo porque se solicitó este recurso con tu dirección. Si no lo pediste, puedes eliminarlo. No estás suscrito a publicidad por esta solicitud.';
  return {
    subject: 'Tu PDF · ' + book.title,
    textContent: [hello, book.title, info, book.file, 'Para empezar', book.exercise, 'JuanCa Power', foot].join('\n\n'),
    htmlContent: `<!doctype html><html lang="es"><head><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <title>${book.title}</title>
      <style>@media(max-width:520px){.shell{padding:0!important}.pad{padding:24px!important}.heading{font-size:30px!important;line-height:34px!important}.art{width:94px!important}.poster{width:84px!important}}</style>
      </head><body style="margin:0;background:#eef0f6">
      <div style="display:none;max-height:0;overflow:hidden">${info}. Una práctica para comenzar hoy.</div>
      <table ${table} width="100%" bgcolor="#eef0f6"><tr><td align="center" class="shell" style="padding:32px 10px">
      <table ${table} width="100%" style="max-width:600px;background:#0b0d17" bgcolor="#0b0d17">
      <tr><td class="pad" style="padding:34px 38px">
        <img src="${logo}" width="130" alt="JuanCa Power" style="display:block;color:white;border:0">
        <table ${table} width="100%" style="margin-top:32px"><tr>
          <td valign="middle" style="padding-right:10px">
            <p style="font:700 11px/17px ${font};letter-spacing:2px;color:#f1e5ac;margin:0 0 16px">BIBLIOTECA POWER</p>
            <h1 class="heading" style="font:700 41px/46px ${font};letter-spacing:-1.4px;color:white;margin:0 0 18px">${book.title}</h1>
            <p style="font:600 14px/22px ${font};color:#f1e5ac;margin:0">PDF adjunto · ${book.pages} páginas<br>${book.author}</p>
          </td>
          <td class="art" width="150" align="right"><img class="poster" src="https://www.juancapower.com/${book.cover}" width="144" alt="" style="display:block;border-radius:6px"></td>
        </tr></table>
      </td></tr>
      <tr><td class="pad" bgcolor="#ffffff" style="padding:34px 38px;border-top:4px solid #4361ee;color:#20283d;font:16px/25px ${font}">
        <p style="margin:0 0 12px;font-size:22px"><strong>${escape(hello)}</strong></p>
        <p style="margin:0 0 22px">Te dejo el PDF adjunto a este correo. Puedes guardarlo y volver a él cuando quieras.</p>
        <table ${table} width="100%" bgcolor="#f1f4fc"><tr><td style="padding:20px 22px;border-left:3px solid #4361ee;font:16px/24px ${font};color:#20283d">
        <strong style="color:#2845c7">Para empezar</strong><br>${book.exercise}</td></tr></table>
        <p style="margin:24px 0 0">Un abrazo,<br><strong>JuanCa Power</strong></p>
      </td></tr><tr><td class="pad" style="padding:22px 38px;color:#c6cce0;font:13px/20px ${font}">${foot}</td></tr>
      </table></td></tr></table></body></html>`
  };
}

export function libraryOwner(name, email, book, id) {
  const subject = 'Nueva solicitud · ' + book.title;
  const details = [book.title, 'Nombre: ' + name, 'Correo: ' + email, 'Referencia: ' + id,
    'Solicitud de PDF sin suscripción comercial. El correo fue introducido sin verificación.'];
  return {
    subject, replyTo: {email}, textContent: details.join('\n'),
    htmlContent: `<div lang="es" style="font:16px/25px ${font};color:#0b0d17"><h1>Nueva solicitud de recurso</h1>${details.map(line=>'<p>'+escape(line)+'</p>').join('')}</div>`
  };
}
