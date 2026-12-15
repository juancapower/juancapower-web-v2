const logo = 'https://res.cloudinary.com/ddn6qh7ve/image/upload/c_limit,w_360,f_png/v1783016356/LogoPrinicipal_LightVariacion_qqxizl.png';
const stage = 'https://res.cloudinary.com/ddn6qh7ve/image/upload/c_crop,x_0,y_450,w_2400,h_560/c_scale,w_1200,f_jpg,q_auto/v1793855717/juanca-power-conferencista-frente-al-publico-desde-escenario_h0dtix.webp';
const agenda = 'https://www.juancapower.com/agenda/';
const table = 'role="presentation" border="0" cellspacing="0" cellpadding="0"';
const font = "'Plus Jakarta Sans',Arial,sans-serif";

function escapeText(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;').replaceAll('}', '&#125;');
}

function compose({ label, preheader, title, accent, content, action, footer }) {
  const htmlContent = `<!doctype html>
<html lang="es"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} ${accent}</title>
<style>
  @media only screen and (max-width:520px) {
    .shell {padding:0!important}
    .pad {padding-left:22px!important;padding-right:22px!important}
    .headline {font-size:36px!important;line-height:40px!important;letter-spacing:-1px!important}
    .mark {width:116px!important}
    .label {font-size:10px!important;letter-spacing:1px!important}
  }
  @media only screen and (max-width:365px) {
    .headline {font-size:30px!important;line-height:34px!important}
  }
</style></head>
<body style="margin:0;padding:0;background:#edf0f6">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${preheader}</div>
<table ${table} width="100%" bgcolor="#edf0f6"><tr><td class="shell" align="center" style="padding:28px 10px">
<!--[if mso]><table role="presentation" width="600"><tr><td><![endif]-->
<table ${table} width="100%" bgcolor="#0B0D17" style="max-width:600px;background:#0B0D17">
  <tr><td class="pad" style="padding:28px 40px 0">
    <table ${table} width="100%"><tr>
      <td><img src="${logo}" width="136" class="mark" alt="JuanCa Power" style="display:block;border:0;height:auto;color:#fff;font: bold 16px Arial,sans-serif"></td>
      <td align="right" class="label" style="color:#F1E5AC;font:700 11px/16px ${font};letter-spacing:2px">${label}</td>
    </tr></table>
  </td></tr>
  <tr><td class="pad" style="padding:32px 40px 30px">
    <h1 class="headline" style="margin:0;color:#fff;font:700 48px/51px ${font};letter-spacing:-1.8px">${title}<br><span style="color:#F1E5AC">${accent}</span></h1>
  </td></tr>
  ${action ? `<tr><td><img src="${stage}" alt="" width="600" style="display:block;width:100%;height:auto;border:0"></td></tr>` : ''}
  <tr><td bgcolor="#FFFFFF" class="pad" style="padding:30px 40px 34px;color:#252b41;font:16px/25px ${font};border-top:4px solid #4361EE;overflow-wrap:anywhere;word-break:break-word">
    ${content}
    <table ${table} width="100%" bgcolor="#f1f4fb" style="margin-top:20px;border-radius:10px"><tr>
      <td width="42" style="padding:16px 12px 16px 16px">
        <table ${table} width="42"><tr><td align="center" bgcolor="#0B0D17" style="border-radius:5px;color:#F1E5AC;font:700 11px/46px ${font};letter-spacing:1px">PDF</td></tr></table>
      </td>
      <td style="padding:14px 10px 14px 0;color:#0B0D17;font:700 15px/22px ${font}">Mapa-POWER-4.pdf<br>
        <span style="color:#525c74;font:400 13px/20px ${font}">Archivo adjunto · 3 páginas</span></td>
    </tr></table>
    ${action || ''}
  </td></tr>
  <tr><td class="pad" style="padding:22px 40px 26px;color:#bcc4da;font:13px/20px ${font}">
    <strong style="color:#F1E5AC">JuanCa Power</strong> &nbsp;·&nbsp; Mapa POWER 4<br>${footer}
  </td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
  return htmlContent;
}

export function readerEmail(name) {
  const greeting = 'Hola, ' + name.split(/\s+/)[0] + '.';
  const message = 'Abre el PDF adjunto y mira tus cuatro pilares en la segunda página. ¿Cuál te gustaría cuidar más esta semana?';
  const practice = 'En la última página te propongo una práctica para los próximos siete días. Empieza hoy y marca cada día que lo intentes.';
  const invitation = 'Si quieres que revisemos tu mapa juntos, puedes agendar una orientación conmigo.';
  const footer = 'Recibes este informe porque se solicitó con tu correo. Si no lo pediste, elimina el mensaje y el adjunto.';
  return {
    htmlContent: compose({
      label:'INFORME PERSONAL', preheader:'Tu informe de tres páginas y una práctica para los próximos siete días.',
      title:'Tu Mapa POWER 4', accent:'está listo.',
      content:`<p style="margin:0 0 12px;font-size:20px;color:#0B0D17"><strong>${escapeText(greeting)}</strong></p>
        <p style="margin:0 0 12px">${message}</p><p style="margin:0">${practice}</p>`,
      action:`<p style="margin:24px 0 16px">${invitation}</p>
        <table ${table}><tr><td bgcolor="#4361EE" align="center" style="border-radius:8px;mso-padding-alt:15px 22px">
          <a href="${agenda}" style="display:inline-block;padding:15px 22px;color:#fff;font:700 16px/22px ${font};text-decoration:none">Agendar orientación &nbsp;↗</a>
        </td></tr></table>`,
      footer
    }),
    textContent:[greeting, 'Tu Mapa POWER 4 está listo. Adjunto: Mapa-POWER-4.pdf', message, practice, invitation, agenda, 'JuanCa Power', footer].join('\n\n')
  };
}

export function ownerEmail(name, email) {
  const notice = 'El correo se ingresó sin verificación. La persona autorizó esta copia privada. La solicitud no incluye una suscripción comercial.';
  const footer = 'Uso interno. El informe adjunto contiene información personal.';
  return {
    htmlContent:compose({
      label:'COPIA PRIVADA', preheader:'Solicitud del Mapa POWER 4. Copia para uso interno.',
      title:'Nuevo informe', accent:'POWER 4',
      content:`<p style="margin:0 0 18px;word-break:break-all"><strong>${escapeText(name)}</strong><br>${escapeText(email)}</p>
        <p style="margin:0">${notice}</p>`,
      footer
    }),
    textContent:['Copia privada · Mapa POWER 4',name,email,notice,'Adjunto: Mapa-POWER-4.pdf',footer].join('\n\n')
  };
}
