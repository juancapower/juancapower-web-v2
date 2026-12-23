export class BrevoAdapter {
 constructor(env,fetcher=fetch){
  this.env=env;
  // Cloudflare Workers rejects a native fetch called with the adapter as "this".
  this.fetcher=(url,options)=>fetcher(url,options);
 }
 async post(path,body,timeout=8000){
  const r=await this.fetcher('https://api.brevo.com/v3/'+path,{method:'POST',headers:{'api-key':this.env.BREVO_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(timeout)});
  if(!r.ok)throw Object.assign(new Error('PROVIDER_REJECTED'),{providerStatus:r.status,retryAfter:r.headers?.get('Retry-After')});
  return r.status===204?null:r.json();
 }
 async contact(data,id,at){return this.post('contacts',{email:data.contact.email,attributes:{POWER4_NAME:data.contact.name,...(data.contact.phone?{POWER4_PHONE:data.contact.phone}:{}),POWER4_SOURCE:'POWER4_WEB',POWER4_REQUEST_ID:id,POWER4_CONTACT_CONSENT:true,POWER4_PRIVACY_VERSION:data.consent.version,POWER4_CONTACT_AT:at},listIds:[Number(this.env.BREVO_LIST_ID)],updateEnabled:true,forceMerge:false});}
 async marketing(data){if(!data.consent.marketing)return;return this.post('contacts/doubleOptinConfirmation',{email:data.contact.email,includeListIds:[Number(this.env.BREVO_MARKETING_LIST_ID)],templateId:Number(this.env.BREVO_DOI_TEMPLATE_ID),redirectionUrl:this.env.DOI_REDIRECT_URL});}
 async notify(data,id,at){const lines=['Solicitud POWER 4',`Referencia: ${id}`,`Fecha: ${at}`,`Nombre: ${data.contact.name}`,`Correo: ${data.contact.email}`,...(data.contact.phone?[`Teléfono autorizado: ${data.contact.phone}`]:[]),`Aviso: ${data.consent.version}`,`Autorización de contacto: sí`,`Compartir puntajes: ${data.consent.shareScores?'sí':'no'}`];if(data.consent.shareScores)for(const [key,value] of Object.entries(data.scores))lines.push(`${key}: ${value}/20`);lines.push('Autopercepción no diagnóstica. No incluye respuestas individuales.');return this.post('smtp/email',{sender:{name:'JuanCa Power',email:'hola@juancapower.com'},to:[{email:'hola@juancapower.com'}],subject:'Solicitud de orientación POWER 4',textContent:lines.join('\n')});}
}
