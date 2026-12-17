// The Worker always handles public requests first. Never proxy the visitor's URL
// or headers to LIBRARY, and never serve its response directly to the browser.
const fingerprints = {
  kit: '498df3b2c4d207256fedbc987f42125e4756b65772e334b42c46d1d5f1f865b5',
  guia: 'e21066c260f060f32c4f1178b1c718f3112296da587e9cfd0cb1b202830b572f',
  smart: '74b98885148480962628dae93acbd88b8f1089fee972fd5b1f8b568a5a612bef',
  abundancia: '98e14f4e163b97cedf974cb41e75b5e9a4a11ff2b780a74d7b2db9908f4f3cae'
};

export async function readAttachment(env, key) {
  if (!Object.hasOwn(fingerprints, key)) return null;
  // Local simulation only. Production uses the private asset binding.
  if (!env.LIBRARY) {
    const fixture=env.RESOURCE_FILES?.[key];
    return fixture?.startsWith('JVBERi0') ? fixture : null;
  }
  const response=await env.LIBRARY.fetch('https://library.invalid/'+key+'.pdf');
  if (response.status!==200) return null;
  const bytes=new Uint8Array(await response.arrayBuffer());
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  if (Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')!==fingerprints[key]) return null;
  if (bytes.toBase64) return bytes.toBase64();
  let content='';
  for (let i=0;i<bytes.length;i+=12288) {
    content+=btoa(String.fromCharCode(...bytes.subarray(i,i+12288)));
  }
  return content;
}
