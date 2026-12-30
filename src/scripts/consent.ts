import {analytics} from './analytics';
type Choice={version:string;at:number;analytics:boolean;advertising:boolean};
type Pixel=((...args:unknown[])=>void)&{queue:unknown[][];loaded:boolean;version:string;push:unknown;callMethod?:(...args:unknown[])=>void};
declare global {interface Window {fbq?:Pixel;_fbq?:Pixel;beTracker?:{t:(data:{hash:string})=>void}}}
const root=document.querySelector<HTMLElement>('#consent-root');
if(root){
 const key='juancapower.consent.v1';const version=root.dataset.version!;const days=Number(root.dataset.days);const preview=root.dataset.preview==='true'&&['127.0.0.1','localhost'].includes(location.hostname);
 const enabled=preview||(root.dataset.enabled==='true'&&location.origin==='https://www.juancapower.com');
 const storage=()=>days>0?localStorage:sessionStorage;
 const banner=document.querySelector<HTMLElement>('#consent-banner')!;const dialog=document.querySelector<HTMLDialogElement>('#consent-dialog')!;const form=document.querySelector<HTMLFormElement>('#consent-form')!;const status=document.querySelector<HTMLElement>('#consent-status')!;
 const field=(n:string)=>form.elements.namedItem(n) as HTMLInputElement;
 const read=():Choice|undefined=>{
   if(location.search==='?privacy=off')return;
   try{
     const raw=storage().getItem(key);
     if(!raw)return;
     const v=JSON.parse(raw);
     const age=Date.now()-v?.at;
     if(v?.version===version && typeof v.analytics==='boolean' &&
         typeof v.advertising==='boolean' && Number.isFinite(v.at) &&
         age>=0 && (days===0||age<days*86400000))return v;
     storage().removeItem(key);
   }catch{/* Unavailable or invalid storage never grants permission. */}
 };
 let choice=read();let analyticsLoaded=false;let advertisingLoaded=false;
 const base=root.dataset.base!;
 const measuredPaths=new Set(['','coaching/','comunidad/','conversaciones-que-despiertan/','sobre-mi/'].map(route=>base+route));
 // Third-party scripts can read document.referrer even with no-referrer on the script tag.
 const safeReferrer=()=>{
  if(!document.referrer)return true;
  try{
   const from=new URL(document.referrer);
   return !/[?#]/.test(from.href) && !from.username && !from.password
    && (from.origin===location.origin ? measuredPaths.has(from.pathname) : from.pathname==='/');
  }catch{return false}
 };
 const safe=()=>{
  return measuredPaths.has(location.pathname)
    // The Home video dialogs use button-only forms to close the player.
    && !document.querySelector('main input, main textarea, main select, main [contenteditable], main iframe')
    && !location.search && !location.hash && safeReferrer();
 };
 const script=(src:string,onload:()=>void)=>{const el=document.createElement('script');el.src=preview ? '/__test/providers/'+src.slice('https://'.length) : src;el.async=true;el.referrerPolicy='no-referrer';el.onload=onload;document.head.append(el)};
 const ga=analytics(base,()=>enabled && choice?.analytics===true && read()?.analytics===true);
 const canAsk=()=>ga.eligible && !location.hash && location.pathname!==base+'test-power4/';
 const load=()=>{
  if(!enabled)return;
  if(choice?.analytics) ga.start(); else ga.stop();
  if(!safe()||!choice)return;
  if(choice.analytics&&!analyticsLoaded){analyticsLoaded=true;script('https://tracker.metricool.com/resources/be.js',()=>{if(choice?.analytics&&safe()&&read()?.analytics)window.beTracker?.t({hash:'1869759eb0570e8f4999143cf4d7caf2'})})}
  if(choice.advertising&&!advertisingLoaded){advertisingLoaded=true;const q=function(...args:unknown[]){if(q.callMethod)q.callMethod(...args);else q.queue.push(args)} as Pixel;q.queue=[];q.loaded=true;q.version='2.0';q.push=q;window.fbq=q;window._fbq=q;q('set','autoConfig',false,'949820287954925');q('consent','grant');q('init','949820287954925');q('track','PageView');script('https://connect.facebook.net/en_US/fbevents.js',()=>{})}
 };
 const clearMeta=()=>{for(const name of ['_fbp','_fbc']){document.cookie=name+'=; Max-Age=0; Path=/; SameSite=Lax';const parts=location.hostname.split('.');for(let i=0;i<parts.length-1;i++)document.cookie=name+'=; Max-Age=0; Path=/; Domain=.'+parts.slice(i).join('.')+'; SameSite=Lax'}};
 let expiryTimer:number|undefined;
 const scheduleExpiry=()=>{
   clearTimeout(expiryTimer);
   if(!enabled||!choice||days<=0)return;
   // Browser timers cannot span 90 days in one call.
   const left=choice.at+days*86400000-Date.now();
   expiryTimer=window.setTimeout(()=>{
     syncChoice();
   },Math.min(Math.max(left,1),2_000_000_000));
 };
 const save=(analytics:boolean,advertising:boolean)=>{const next={version,at:Date.now(),analytics,advertising};try{storage().setItem(key,JSON.stringify(next))}catch{choice=undefined;ga.stop();window.fbq?.('consent','revoke');clearMeta();try{storage().removeItem(key)}catch{}if(analyticsLoaded||advertisingLoaded){location.replace(location.pathname+'?privacy=off');return}status.textContent='No pudimos guardar tu elección. Los proveedores opcionales permanecen bloqueados.';return}const reload=(analyticsLoaded&&!analytics)||(advertisingLoaded&&!advertising);choice=next;if(!analytics)ga.stop();scheduleExpiry();banner.hidden=true;dialog.close();if(!advertising){window.fbq?.('consent','revoke');clearMeta()}if(reload){location.replace(location.pathname);return}status.textContent=enabled?'Preferencias guardadas. Puedes cambiarlas en Configurar cookies.':'Preferencias guardadas. Los proveedores siguen desactivados en esta versión de staging.';load()};
 document.querySelectorAll<HTMLButtonElement>('[data-cookie-settings]').forEach(button=>button.addEventListener('click',()=>{field('analytics').checked=choice?.analytics||false;field('advertising').checked=choice?.advertising||false;document.querySelector('#consent-environment')!.textContent=enabled?'Elige qué permitir durante 90 días. Rechazar es igual de válido que aceptar.':'Proveedores desactivados en staging hasta aprobar la revisión legal y técnica.';dialog.showModal()}));
 document.querySelectorAll<HTMLButtonElement>('[data-consent]').forEach(button=>button.addEventListener('click',()=>save(button.dataset.consent==='all',button.dataset.consent==='all')));
 form.addEventListener('submit',e=>{e.preventDefault();save(field('analytics').checked,field('advertising').checked)});document.querySelector('#consent-close')!.addEventListener('click',()=>dialog.close());
 // Recheck shared preferences after another tab changes them, including storage.clear().
 // Never discard the current URL's privacy guard or fragment on reload.
 const syncChoice=()=>{
  if(!enabled)return;
  const current=read();
  if(!current?.analytics)ga.stop();
  if(current?.analytics===choice?.analytics && current?.advertising===choice?.advertising){
   choice=current;scheduleExpiry();
   return;
  }
  if(!analyticsLoaded && !advertisingLoaded){
   choice=current;scheduleExpiry();
   if(!current?.advertising)clearMeta();
   banner.hidden=!!choice||!canAsk();
   if(dialog.open)dialog.close();
   load();
   return;
  }
  choice=undefined;
  window.fbq?.('consent','revoke');
  if(!current?.advertising)clearMeta();
  location.reload();
 };
 addEventListener('storage',event=>{if(event.key===key||event.key===null)syncChoice()});
 addEventListener('pageshow',event=>{if(event.persisted)syncChoice()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncChoice()});
 if(enabled && !choice?.advertising)clearMeta();
 banner.hidden=!enabled||!!choice||!canAsk();
 scheduleExpiry();
 load();
}
export {};
