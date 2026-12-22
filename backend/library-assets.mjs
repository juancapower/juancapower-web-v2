// The Worker always handles public requests first. Never proxy the visitor's URL
// or headers to LIBRARY, and never serve its response directly to the browser.
const fingerprints = {
  crea2027: '69dfbb6e541acbdd900158c2b750fb3f252886b62777810a7ec834a90275287d',
  kit: 'bc2ba0fec1c7934574a19e63a992f0a5a026b8e30564de5e6b954dfe4bae7d90',
  guia: '3b3051bace9bba3f9c69df0f39803a371611d5e73d9981145d4f6f4b95dc01e9',
  smart: '74b98885148480962628dae93acbd88b8f1089fee972fd5b1f8b568a5a612bef',
  abundancia: '98e14f4e163b97cedf974cb41e75b5e9a4a11ff2b780a74d7b2db9908f4f3cae'
};

export async function readDocument(env, key) {
  if (!Object.hasOwn(fingerprints, key)) return null;
  // Local simulation only. Production uses the private asset binding.
  if (!env.LIBRARY) {
    const fixture=env.RESOURCE_FILES?.[key];
    return fixture?.startsWith('JVBERi0') ? Uint8Array.from(atob(fixture),c=>c.charCodeAt(0)) : null;
  }
  const response=await env.LIBRARY.fetch('https://library.invalid/'+key+'.pdf');
  if (response.status!==200) return null;
  const bytes=new Uint8Array(await response.arrayBuffer());
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  if (Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')!==fingerprints[key]) return null;
  return bytes;
}

export async function readAttachment(env, key) {
  const bytes=await readDocument(env,key);
  if (!bytes) return null;
  if (bytes.toBase64) return bytes.toBase64();
  let content='';
  for (let i=0;i<bytes.length;i+=12288) {
    content+=btoa(String.fromCharCode(...bytes.subarray(i,i+12288)));
  }
  return content;
}
