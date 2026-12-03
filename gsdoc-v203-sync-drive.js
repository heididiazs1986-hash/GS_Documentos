/* GS Documentos v203 · Sync - Drive: guarda cada ZIP generado y lo sube a Google Drive */
(()=>{
  'use strict';
  // URL /exec de la aplicación web de Apps Script (drive/Code.gs).
  const URL_NUBE=globalThis.GS_NUBE_URL||'https://script.google.com/macros/s/AKfycbwfG8a88j-wyRn6IaMcA6F7rTjvqTQidJY9UWVDGAQUjry8apZQQKw2SgyaYOIyX3Kc/exec';
  if(!URL_NUBE)return;

  const DB='GS_DOCS_NUBE',ST='zips';
  let enviando=false,pendientes=0;

  function db(){return new Promise((ok,no)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(ST,{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
  async function tx(modo,fn){const d=await db();return new Promise((ok,no)=>{const t=d.transaction(ST,modo),r=fn(t.objectStore(ST));t.oncomplete=()=>{d.close();ok(r.result)};t.onerror=t.onabort=()=>{d.close();no(t.error)}})}
  const todos=()=>tx('readonly',s=>s.getAll());

  const fechaLocal=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
  const tecnico=()=>{try{return String(state.jornada?.tecnico_nombre||state.techProfile?.nombre||'').trim()||'SIN NOMBRE'}catch(_){return 'SIN NOMBRE'}};

  async function guardar(blob,nombre){
    const fecha=fechaLocal(),tec=tecnico();
    // Regenerar el mismo paquete en el día reemplaza el anterior.
    await tx('readwrite',s=>s.put({id:fecha+'|'+tec+'|'+nombre,fecha,tecnico:tec,nombre,blob,version:Date.now()+Math.random()}));
    await pintar();
  }

  const base64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=()=>no(r.error);r.readAsDataURL(blob)});

  async function subir(z){
    const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),180000);
    try{
      // text/plain evita la consulta previa CORS, que Apps Script no atiende.
      const r=await fetch(URL_NUBE,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},signal:ctl.signal,
        body:JSON.stringify({tecnico:z.tecnico,fecha:z.fecha,nombre:z.nombre,datos:await base64(z.blob)})});
      const j=await r.json();
      if(!j.ok)throw new Error(j.error||'Drive rechazó el archivo');
    }finally{clearTimeout(t)}
  }

  async function enviar(){
    if(enviando)return;
    if(!navigator.onLine){toast('Sin conexión. Los ZIP quedan guardados.',5000);return}
    enviando=true;
    let bien=0,mal=0;
    try{
      const lista=await todos();
      if(!lista.length){toast('No hay ZIP por enviar');return}
      for(let i=0;i<lista.length;i++){
        const z=lista[i];
        boton('⏳ Enviando '+(i+1)+' de '+lista.length);
        try{
          await subir(z);bien++;
          // Solo se borra si no se regeneró mientras subía.
          const actual=await tx('readonly',s=>s.get(z.id));
          if(actual&&actual.version===z.version)await tx('readwrite',s=>s.delete(z.id));
        }catch(e){mal++;console.warn('GS nube',z.nombre,e)}
      }
      toast(mal?'⚠️ Enviados '+bien+' · Pendientes '+mal:'✅ Enviados a Drive: '+bien,7000);
    }catch(e){console.warn('GS nube',e);toast('No fue posible enviar',5000)}
    finally{enviando=false;await pintar()}
  }

  function boton(texto){const b=document.getElementById('gsSyncDrive');if(b){b.textContent=texto;b.disabled=enviando||!pendientes}}
  async function pintar(){
    try{pendientes=(await todos()).length}catch(_){return}
    if(!enviando)boton('☁️ Sync - Drive'+(pendientes?' ('+pendientes+')':''));
  }
  function colocar(){
    const barra=document.querySelector('.records-toolbar');
    if(!barra||document.getElementById('gsSyncDrive'))return;
    const b=document.createElement('button');
    b.type='button';b.id='gsSyncDrive';b.className='btn';
    b.style.cssText='background:#FF6600;border-color:#FF6600;color:#fff';
    b.onclick=enviar;
    barra.appendChild(b);
    if(enviando){b.textContent='⏳ Enviando';b.disabled=true}else{b.textContent='☁️ Sync - Drive';b.disabled=!pendientes;pintar()}
  }

  globalThis.GSNube={guardar,enviar};
  new MutationObserver(colocar).observe(document.body,{childList:true,subtree:true});
  colocar();
})();
