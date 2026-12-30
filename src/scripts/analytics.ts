// Only static route keys, fixed actions and enum values cross the frame boundary.
const pages = ['', 'coaching/', 'comunidad/', 'conversaciones-que-despiertan/', 'sobre-mi/',
  'speaker/', 'recursos/', 'test-power4/', 'contacto/', 'agenda/', 'media-kit/'];
export function analytics(base:string, granted:()=>boolean) {
  const route = location.pathname.slice(base.length);
  const eligible = location.pathname.startsWith(base) && pages.includes(route) && !location.search;
  const pageLine = route === 'test-power4/' || route === 'coaching/' ? 'desarrollo_humano'
    : route === 'speaker/' ? 'conferencias' : route === 'recursos/' ? 'recursos'
    : route.startsWith('comunidad') || route.startsWith('conversaciones') ? 'comunidad' : 'general';
  let frame: HTMLIFrameElement | undefined;
  let port: MessagePort | undefined;
  let business:string = pageLine;
  const stop = () => {
    port?.close();
    port = undefined;
    frame?.remove();
    frame = undefined;
    for (const name of ['jcp_ga','jcp_ga_MD90SVMK2K']) {
      try { document.cookie = name+'=; Max-Age=0; Path='+base+'medicion/; SameSite=Lax'; } catch { /* blocked */ }
    }
  };
  const send = (name:string, line:string = pageLine, resource?:string) => {
    if (!port || !granted() || location.search || location.pathname !== base+route) return;
    port.postMessage({ name, line, resource });
  };
  const start = () => {
    if (!eligible || frame || !granted()) return;
    const child = document.createElement('iframe');
    child.hidden = true;
    child.style.display = 'none';
    child.title = 'Analítica de visitas';
    child.referrerPolicy = 'no-referrer';
    // GA needs first-party storage. Load it in a dedicated, empty document.
    child.src = base+'medicion/';
    const channel = new MessageChannel();
    port = channel.port1;
    frame = child;
    child.addEventListener('load', () => {
      if (child === frame && granted()) {
        child.contentWindow?.postMessage({route}, location.origin, [channel.port2]);
      }
    }, {once:true});
    document.body.append(child);
    send('page_view');
    if (route === 'coaching/') send('coaching_view');
    if (route === 'speaker/') send('conference_view');
    if (route === 'comunidad/') send('community_view');
    if (route === 'recursos/') send('resources_view');
  };
  document.addEventListener('click', e => {
    if (!port || !(e.target instanceof Element)) return;
    const a = e.target.closest('a[href]');
    if (!(a instanceof HTMLAnchorElement)) return;
    const tech = a.closest('#tecnologia, [aria-labelledby="tech-title"]');
    const human = a.closest('#coaching, [aria-labelledby="human-title"]');
    const local = a.origin === location.origin;
    const line = tech || (local && a.hash === '#tecnologia') ? 'tecnologia'
      : human || (local && a.hash === '#coaching') ? 'desarrollo_humano' : pageLine;
    if (a.hostname === 'chat.whatsapp.com') send('community_join_click', 'comunidad');
    else if (a.hostname === 'wa.me') send('whatsapp_click', line);
    else if (a.hostname === 'calendar.google.com') send('calendar_open', line);
    else if (local && a.pathname === base+'agenda/' && a.hash !== '#horarios') send('booking_start', line);
    else if (local && route === 'agenda/' && a.hash === '#horarios') send('booking_slots', line);
    else if (local && a.pathname === base+'speaker/' && a.hash !== '#solicitud') send('conference_click', line);
    else if (local && a.pathname === base+'coaching/') send('coaching_click', 'desarrollo_humano');
    else if (local && a.hash === '#solicitud' && a.pathname === location.pathname) {
      business = line;
      send(route === 'speaker/' ? 'conference_start' : 'contact_start', line);
    } else if (local && a.pathname.startsWith(base+'media/juancapower/') && /\.pdf$/i.test(a.pathname)) {
      send('resource_download','conferencias','media_kit');
    }
  }, true);
  document.addEventListener('jc:action', e => {
    if (!port || !(e instanceof CustomEvent)) return;
    const name = e.detail;
    if (route === 'test-power4/' && (name === 'power4_start' || name === 'power4_complete')) send(name);
    if (route === 'contacto/' && name === 'contact_sent') send(name, business);
    if (route === 'speaker/' && name === 'conference_sent') send(name, business);
    if (route === 'recursos/' && e.target instanceof HTMLDialogElement &&
        (name === 'resource_start' || name === 'resource_requested')) {
      const id = e.target.id.slice(4);
      if (!['crea2027','smart','abundancia','kit','guia'].includes(id)) return;
      const requestLine = ['kit','guia'].includes(id) ? 'tecnologia' : 'desarrollo_humano';
      send(name,requestLine,id);
    }
    if (route === 'recursos/' && name === 'resource_download') send(name,'desarrollo_humano','crea2027');
  });
  return {start, stop, eligible};
}
