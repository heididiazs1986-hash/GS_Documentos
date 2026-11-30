(()=>{
'use strict';
const { PDFDocument } = PDFLib;
const q=s=>document.querySelector(s);
const els={
  zipInput:q('#zipInput'),drop:q('#dropzone'),workspace:q('#workspace'),openCard:q('#openCard'),
  status:q('#statusPill'),legacy:q('#legacyBadge'),master:q('#masterGrid'),tabs:q('#docTabs'),
  fields:q('#docFields'),title:q('#docTitle'),meta:q('#docMeta'),summary:q('#summary'),packageTitle:q('#packageTitle'),
  save:q('#saveZipBtn'),toast:q('#toast')
};
const S={sourceFile:null,zip:null,entries:new Map(),docs:new Map(),manifest:null,master:{},active:null};

const DOC_ORDER=['TD','E1','E6','AR','DJ','RETIE','EC'];
const DOC_LABELS={
  TD:'Tratamiento de datos',
  E1:'Solicitud de servicio',
  E6:'Recibo técnico',
  AR:'Aceptación de requisitos',
  DJ:'Declaración juramentada',
  RETIE:'RETIE',
  EC:'Esquema constructivo'
};
const masterDefs=[
 ['proyecto','Nombre del proyecto','text','full'],
 ['orden','Orden RO','text'],
 ['nombre','Nombre del usuario','text'],
 ['cedula','Identificación','text'],
 ['telefono','Celular','text'],
 ['localidad','Localidad','text'],
 ['sector','Sector / barrio','text'],
 ['municipio','Municipio','text'],
 ['departamento','Departamento','text'],
 ['direccion','Dirección','text','full'],
 ['latitud','Latitud','text'],
 ['longitud','Longitud','text'],
 ['fecha','Fecha de solicitud','date'],
 ['tecnico','Técnico / gestor','text','full'],
 ['cedulaTecnico','Cédula del técnico','text'],
 ['profesion','Profesión','text'],
 ['consejo','Consejo','text'],
 ['matricula','Matrícula profesional','text','full'],
 ['fechaConstruccion','Fecha inicio construcción','date','full'],
 ['observaciones','Observaciones / hallazgos','textarea','full']
];
const linked=new Map();
const friendly={
 '1 Nombre o Razón Social':'Nombre o razón social','4 Número de Documento':'Número de documento','5 Dirección de quien radica':'Dirección de quien radica',
 '6 MunicipioLocalidad':'Municipio / localidad','8 Celular':'Celular','3 Localidad':'Localidad','4 Municipio':'Municipio','6 Dirección del predio':'Dirección del predio',
 'Coordenada X':'Longitud (X)','Coordenada Y':'Latitud (Y)','No de solicitud':'Número de solicitud / Orden RO','2 Fecha de solicitud de servicio':'Fecha de solicitud',
 'text_1xogj':'Nombre del proyecto','text_2gqcv':'Dirección','text_18ovuf':'Fecha del acta','textarea_22rqal':'Materiales requeridos','textarea_23tsxt':'Explicación de no aprobación',
 'text_27bpxy':'Nombre del solicitante','text_30sznp':'Técnico / gestor','text_329o6m':'Contacto',
 'text_6prgm':'Nombre del solicitante','text_7jdiv':'Identificación','text_1lojj':'Sector','text_2tgsw':'Localidad','text_3kjbx':'Municipio','text_4mqvb':'Dirección',
 'text_5yied':'Localidad / alcaldía','text_8ptdj':'Día','text_9ujpp':'Mes','text_10ipyf':'Año',
 'Nombre solicitante':'Nombre del solicitante','Identificacion':'Tipo de identificación','NumIdentificacion':'Número de identificación','Domicilio':'Domicilio',
 'Direccion':'Dirección','Descripcion':'Descripción del inmueble','Fechapropiedad':'Fecha desde la que posee el inmueble','LugarDom':'Lugar de posesión','Posesion':'Origen de la posesión',
 'LugarFirma':'Lugar de firma','FechaFirma':'Fecha de firma','Solicitante Firma':'Nombre bajo la firma',
 'retie_constructor':'Constructor / técnico','retie_const_identificacion':'Identificación del técnico','retie_matricula_const':'Matrícula profesional','retie_municipio':'Municipio',
 'retie_departamento':'Departamento','retie_fecha_construccion':'Fecha inicio construcción','retie_solicitante':'Propietario / solicitante','retie_identificacion':'Identificación propietario',
 'retie_dia':'Día','retie_mes':'Mes','retie_año':'Año','retie_ciudad':'Ciudad de firma','retie_prof_constructor':'Profesión','retie_consejo':'Consejo profesional','retie_direccion':'Dirección',
 'ec_fecha':'Fecha','ec_usuario':'Usuario','ec_identificacion':'Identificación','ec_municipio':'Municipio','ec_tecnico':'Técnico','ec_matricula':'Matrícula','ec_direccion':'Dirección',
 'ec_tecnico_1':'Técnico (cierre)','ec_identificacion_tecnico':'Identificación del técnico','ec_matricula_1':'Matrícula (cierre)',
 'orden_ro':'Orden RO','localidad':'Localidad','sector':'Sector','usuario':'Usuario','direccion':'Dirección','contacto':'Contacto','cedula':'Identificación','observaciones':'Hallazgos / observaciones',
 'text_232y0c':'Nombre titular autorización','text_245p3i':'Cédula titular autorización','text_275h9f':'Nombre bajo firma usuario','text_289o8f':'Cédula bajo firma usuario',
 'text_291t9n':'Nombre técnico / gestor','text_301t3m':'Cédula técnico / gestor','text_318x6q':'Fecha','text_331i7n':'ID interno'
};

const map={
 proyecto:{E6:['text_1xogj']},
 nombre:{E1:['1 Nombre o Razón Social'],E6:['text_27bpxy'],AR:['text_6prgm'],DJ:['Nombre solicitante','Solicitante Firma'],RETIE:['retie_solicitante'],EC:['ec_usuario'],TD:['usuario','text_232y0c','text_275h9f']},
 cedula:{E1:['4 Número de Documento'],AR:['text_7jdiv'],DJ:['NumIdentificacion'],RETIE:['retie_identificacion'],EC:['ec_identificacion'],TD:['cedula','text_245p3i','text_289o8f']},
 telefono:{E1:['8 Celular'],E6:['text_329o6m'],TD:['contacto']},
 localidad:{E1:['3 Localidad'],AR:['text_2tgsw','text_5yied'],TD:['localidad']},
 sector:{AR:['text_1lojj'],TD:['sector']},
 municipio:{E1:['6 MunicipioLocalidad','4 Municipio'],AR:['text_3kjbx'],RETIE:['retie_municipio','retie_ciudad'],EC:['ec_municipio']},
 departamento:{E1:['7 departamento','5 departamento'],RETIE:['retie_departamento']},
 direccion:{E1:['5 Dirección de quien radica','6 Dirección del predio'],E6:['text_2gqcv'],AR:['text_4mqvb'],DJ:['Direccion'],RETIE:['retie_direccion'],EC:['ec_direccion'],TD:['direccion']},
 latitud:{E1:['Coordenada Y']},longitud:{E1:['Coordenada X']},
 orden:{E1:['No de solicitud'],TD:['orden_ro']},
 tecnico:{E6:['text_30sznp'],RETIE:['retie_constructor'],EC:['ec_tecnico','ec_tecnico_1'],TD:['text_291t9n']},
 cedulaTecnico:{RETIE:['retie_const_identificacion'],EC:['ec_identificacion_tecnico'],TD:['text_301t3m']},
 profesion:{RETIE:['retie_prof_constructor']},consejo:{RETIE:['retie_consejo']},
 matricula:{RETIE:['retie_matricula_const'],EC:['ec_matricula','ec_matricula_1']},
 fechaConstruccion:{RETIE:['retie_fecha_construccion']},
 observaciones:{TD:['observaciones']}
};
Object.entries(map).forEach(([master,docs])=>Object.entries(docs).forEach(([doc,names])=>names.forEach(n=>linked.set(doc+'|'+n,master))));

// Campos derivados de "Fecha de solicitud": se muestran una sola vez en Registro general.
[
 ['E1','2 Fecha de solicitud de servicio'],
 ['E6','text_18ovuf'],
 ['AR','text_8ptdj'],['AR','text_9ujpp'],['AR','text_10ipyf'],
 ['DJ','FechaFirma'],
 ['RETIE','retie_dia'],['RETIE','retie_mes'],['RETIE','retie_año'],
 ['EC','ec_fecha'],
 ['TD','text_318x6q']
].forEach(([doc,name])=>linked.set(doc+'|'+name,'fecha'));

function toast(msg){els.toast.textContent=msg;els.toast.classList.add('show');setTimeout(()=>els.toast.classList.remove('show'),2600)}
function docType(path){
 const n=path.split('/').pop().toUpperCase();
 if(n.startsWith('TD_'))return 'TD'; if(n==='E1.PDF')return 'E1'; if(n==='E6.PDF')return 'E6';
 if(n==='AR.PDF')return 'AR'; if(n==='DJ.PDF')return 'DJ'; if(n.startsWith('RETIE'))return 'RETIE'; if(n.startsWith('EC_'))return 'EC'; return n.replace('.PDF','');
}
function isoDate(v){
 if(!v)return '';
 const s=String(v).trim();
 let m=s.match(/^(\d{4})-(\d{2})-(\d{2})/); if(m)return m[1]+'-'+m[2]+'-'+m[3];
 m=s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/); if(m)return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
 return '';
}
function dmy(v){const s=isoDate(v);if(!s)return v||'';const [y,m,d]=s.split('-');return d+'/'+m+'/'+y}
function firstValue(doc,names){
 const d=S.docs.get(doc); if(!d)return '';
 for(const n of names){const f=d.fields.get(n);if(f && f.value!==undefined && f.value!==null && String(f.value)!=='')return String(f.value)}
 return '';
}
function setDocValue(doc,name,value){
 const d=S.docs.get(doc); if(!d)return; const f=d.fields.get(name); if(!f)return; f.value=value??'';
}
function extractField(field){
 const name=field.getName();
 if(typeof field.getText==='function')return {name,type:'text',value:field.getText()||''};
 if(typeof field.isChecked==='function')return {name,type:'checkbox',value:!!field.isChecked()};
 if(typeof field.getSelected==='function'){
   let v=field.getSelected(); if(Array.isArray(v))v=v[0]||''; return {name,type:'select',value:v||'',options:typeof field.getOptions==='function'?field.getOptions():[]};
 }
 if(typeof field.getOptions==='function')return {name,type:'select',value:'',options:field.getOptions()};
 return {name,type:'other',value:''};
}
async function loadPdf(path,bytes){
 const pdf=await PDFDocument.load(bytes,{ignoreEncryption:true,updateMetadata:false});
 const form=pdf.getForm(); const fields=new Map();
 for(const field of form.getFields()){
   const x=extractField(field); fields.set(x.name,x);
 }
 return {path,type:docType(path),original:bytes,fields,pages:pdf.getPageCount()};
}
function deriveMaster(){
 const manifest=S.manifest?.master||{};
 S.master={
   proyecto:manifest.proyecto||firstValue('E6',['text_1xogj'])||'',
   orden:manifest.orden||firstValue('TD',['orden_ro'])||firstValue('E1',['No de solicitud']),
   nombre:manifest.nombre||firstValue('TD',['usuario'])||firstValue('E1',['1 Nombre o Razón Social'])||firstValue('DJ',['Nombre solicitante']),
   cedula:manifest.cedula||firstValue('TD',['cedula'])||firstValue('E1',['4 Número de Documento']),
   telefono:manifest.telefono||firstValue('TD',['contacto'])||firstValue('E1',['8 Celular']),
   localidad:manifest.localidad||firstValue('TD',['localidad'])||firstValue('E1',['3 Localidad']),
   sector:manifest.sector||firstValue('TD',['sector'])||firstValue('AR',['text_1lojj']),
   municipio:manifest.municipio||firstValue('RETIE',['retie_municipio'])||firstValue('E1',['4 Municipio']),
   departamento:manifest.departamento||firstValue('RETIE',['retie_departamento'])||firstValue('E1',['7 departamento']),
   direccion:manifest.direccion||firstValue('E1',['6 Dirección del predio'])||firstValue('TD',['direccion']),
   latitud:manifest.latitud||firstValue('E1',['Coordenada Y']),
   longitud:manifest.longitud||firstValue('E1',['Coordenada X']),
   fecha:manifest.fecha||isoDate(firstValue('TD',['text_318x6q']))||isoDate(firstValue('E1',['2 Fecha de solicitud de servicio']))||'',
   tecnico:manifest.tecnico||firstValue('TD',['text_291t9n'])||firstValue('RETIE',['retie_constructor']),
   cedulaTecnico:manifest.cedulaTecnico||firstValue('TD',['text_301t3m'])||firstValue('RETIE',['retie_const_identificacion']),
   profesion:manifest.profesion||firstValue('RETIE',['retie_prof_constructor']),
   consejo:manifest.consejo||firstValue('RETIE',['retie_consejo']),
   matricula:manifest.matricula||firstValue('RETIE',['retie_matricula_const'])||firstValue('EC',['ec_matricula']),
   fechaConstruccion:manifest.fechaConstruccion||isoDate(firstValue('RETIE',['retie_fecha_construccion']))||'',
   observaciones:manifest.observaciones||firstValue('TD',['observaciones']),
   idInterno:manifest.idInterno||firstValue('TD',['text_331i7n'])
 };
}
function applyMaster(key){
 const value=S.master[key]??''; const docs=map[key]||{};
 Object.entries(docs).forEach(([doc,names])=>names.forEach(n=>setDocValue(doc,n,value)));
 if(key==='proyecto'){
   for(const [type,d] of S.docs){
     for(const field of d.fields.values()){
       const label=friendly[field.name]||field.name;
       if(/proyecto/i.test(label))field.value=value;
     }
   }
 }
 if(key==='fecha'){
   const iso=isoDate(value), [y,m,d]=iso?iso.split('-'):['','',''];
   setDocValue('TD','text_318x6q',iso);
   setDocValue('E1','2 Fecha de solicitud de servicio',dmy(iso));
   setDocValue('E6','text_18ovuf',dmy(iso));
   setDocValue('DJ','FechaFirma',dmy(iso));
   setDocValue('EC','ec_fecha',dmy(iso));
   setDocValue('AR','text_8ptdj',d);setDocValue('AR','text_9ujpp',m);setDocValue('AR','text_10ipyf',y);
   setDocValue('RETIE','retie_dia',d);setDocValue('RETIE','retie_mes',m);setDocValue('RETIE','retie_año',y);
 }
 if(key==='fechaConstruccion')setDocValue('RETIE','retie_fecha_construccion',dmy(value));
}
function renderMaster(){
 els.master.innerHTML='';
 for(const [key,label,type,cls] of masterDefs){
   const wrap=document.createElement('div');wrap.className='master-field '+(cls||'');
   const lab=document.createElement('label');lab.textContent=label;wrap.appendChild(lab);
   const input=type==='textarea'?document.createElement('textarea'):document.createElement('input');
   if(type==='date')input.type='date';
   input.value=S.master[key]||'';input.dataset.key=key;
   if(key==='idInterno') input.setAttribute('readonly','readonly');
   else input.addEventListener('input',()=>{S.master[key]=input.value;applyMaster(key);renderActiveFields(false)});
   wrap.appendChild(input);els.master.appendChild(wrap);
 }
}
function renderTabs(){
 const docs=[...S.docs.values()].sort((a,b)=>DOC_ORDER.indexOf(a.type)-DOC_ORDER.indexOf(b.type));
 els.tabs.innerHTML='';
 docs.forEach(d=>{
   const b=document.createElement('button');
   b.className='doc-tab'+(S.active===d.type?' active':'');
   b.innerHTML=d.type+' · '+(DOC_LABELS[d.type]||d.type)+' <span class="count">'+visibleFieldCount(d)+'</span>';
   b.onclick=()=>{S.active=d.type;renderTabs();renderActiveFields(true)};
   els.tabs.appendChild(b);
 });
}
function editableLabel(doc,name){return friendly[name]||name}
function isAppField(docType,f){
  if(!f || f.type==='checkbox' || f.type==='other')return false;
  return !!friendly[f.name] || linked.has(docType+'|'+f.name);
}
function isSpecificAppField(docType,f){
  return isAppField(docType,f) && !linked.has(docType+'|'+f.name);
}
function visibleFieldCount(d){
  return [...d.fields.values()].filter(f=>isSpecificAppField(d.type,f)).length;
}
function renderActiveFields(scroll){
 const d=S.docs.get(S.active); if(!d)return;
 const visible=visibleFieldCount(d);
 els.title.textContent=d.type+' · '+(DOC_LABELS[d.type]||d.type);
 els.meta.textContent=d.path+' · '+d.pages+' pág. · '+visible+' campos específicos';
 els.fields.innerHTML='';

 const specific=[...d.fields.values()].filter(f=>isSpecificAppField(d.type,f));
 if(!specific.length){
   const empty=document.createElement('div');
   empty.className='empty-specific';
   empty.innerHTML='<strong>Sin campos adicionales</strong><span>Los datos de este documento ya se editan desde Registro general, sin repetirlos aquí.</span>';
   els.fields.appendChild(empty);
 }else{
   specific.forEach(f=>{
     const wrap=document.createElement('div');wrap.className='raw-field';
     const lab=document.createElement('label');lab.textContent=editableLabel(d.type,f.name);wrap.appendChild(lab);
     let input;
     if(f.type==='select'){
       input=document.createElement('select');
       const opts=[...new Set(['',...(f.options||[]),f.value||''])];
       opts.forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v||'—';input.appendChild(o)});
       input.value=f.value||'';
     }else{
       input=document.createElement((String(f.value).length>130)?'textarea':'input');
       input.value=f.value||'';
     }
     input.oninput=()=>{f.value=input.value};
     wrap.appendChild(input);
     els.fields.appendChild(wrap);
   });
 }
 if(scroll)els.fields.scrollIntoView({behavior:'smooth',block:'start'});
}

function renderSpecificField(docType,f){
 const wrap=document.createElement('div');wrap.className='raw-field';
 const lab=document.createElement('label');lab.textContent=editableLabel(docType,f.name);wrap.appendChild(lab);
 let input;
 if(f.type==='select'){
   input=document.createElement('select');
   const opts=[...new Set(['',...(f.options||[]),f.value||''])];
   opts.forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v||'—';input.appendChild(o)});
   input.value=f.value||'';
 }else{
   input=document.createElement((String(f.value).length>130)?'textarea':'input');
   input.value=f.value||'';
 }
 input.oninput=()=>{f.value=input.value};
 wrap.appendChild(input);
 return wrap;
}
renderTabs=function(){els.tabs.innerHTML='';};
renderActiveFields=function(scroll){
 els.fields.innerHTML='';
 for(const [type,label] of [['E6','Recibo técnico'],['DJ','Declaración juramentada']]){
   const d=S.docs.get(type); if(!d)continue;
   const section=document.createElement('section');section.className='specific-doc-section';
   const head=document.createElement('div');head.className='specific-doc-head';
   head.innerHTML='<span class="doc-code-pill">'+type+'</span><strong>'+label+'</strong>';
   section.appendChild(head);
   const grid=document.createElement('div');grid.className='specific-field-grid';
   const fields=[...d.fields.values()].filter(x=>isSpecificAppField(type,x) && x.name!=='text_331i7n');
   if(!fields.length){
     const empty=document.createElement('div');empty.className='empty-specific';
     empty.innerHTML='<strong>Sin campos adicionales</strong><span>Todos los datos se controlan desde Registro general.</span>';
     grid.appendChild(empty);
   }else{
     fields.forEach(x=>grid.appendChild(renderSpecificField(type,x)));
   }
   section.appendChild(grid);els.fields.appendChild(section);
 }
 if(scroll)els.fields.scrollIntoView({behavior:'smooth',block:'start'});
};

const isSupport=p=>/^SOPORTES?[\/_]/i.test(p);
async function openZip(file){
 try{
   els.status.textContent='Leyendo paquete…'; S.sourceFile=file;S.zip=await JSZip.loadAsync(file);S.entries.clear();S.docs.clear();S.manifest=null;
   const jobs=[];
   S.zip.forEach((path,entry)=>{if(!entry.dir)jobs.push((async()=>{
     const bytes=await entry.async('uint8array');S.entries.set(path,bytes);
     if(path.toUpperCase().endsWith('.PDF') && !isSupport(path)){
       const doc=await loadPdf(path,bytes); if(!S.docs.has(doc.type))S.docs.set(doc.type,doc);
     }
     if(path.toUpperCase().endsWith('GS_REGISTRO.JSON')){
       try{S.manifest=JSON.parse(new TextDecoder().decode(bytes))}catch(_){}
     }
   })())});
   await Promise.all(jobs);
   if(!S.docs.size)throw new Error('No se encontraron PDF editables en el ZIP');
   for(const [type,d] of S.docs){
     for(const field of d.fields.values()){
       const label=friendly[field.name]||field.name;
       if(/proyecto/i.test(label))linked.set(type+'|'+field.name,'proyecto');
     }
   }
   await captureSigs();
   deriveMaster();S.active=null;
   renderMaster();renderTabs();renderActiveFields(false);
   const supports=[...S.entries.keys()].filter(p=>isSupport(p)&&!p.endsWith('/')).length;
   els.summary.textContent='E6 y DJ · '+supports+' soportes';
   els.packageTitle.textContent='Campos específicos · E6 y DJ';
   els.legacy.textContent=S.manifest?'ZIP con ficha maestra':'ZIP legado · reconstruido desde PDF';
   els.legacy.style.display='';
   els.workspace.classList.remove('hidden');els.openCard.classList.add('hidden');els.status.textContent='Paquete listo para editar';
   toast('ZIP cargado. El original permanecerá intacto.');
   if(missingDocs().length)askDocs(true);
 }catch(e){console.error(e);els.status.textContent='No se pudo abrir';toast('No fue posible abrir el ZIP: '+e.message)}
}
async function writeField(pdf,fieldModel){
 let field; try{field=pdf.getForm().getField(fieldModel.name)}catch(_){return}
 try{
   if(typeof field.setText==='function'){field.setText(String(fieldModel.value??''));return}
   if(typeof field.check==='function'){fieldModel.value?field.check():field.uncheck();return}
   if(typeof field.select==='function' && fieldModel.value!==undefined && String(fieldModel.value)!==''){field.select(String(fieldModel.value));return}
 }catch(e){console.warn('No se pudo actualizar',fieldModel.name,e)}
}
async function saveZip(){
 try{
   els.save.disabled=true;els.save.textContent='Generando…';Object.keys(S.master).forEach(applyMaster);
   const out=new JSZip();
   for(const [path,bytes] of S.entries){
     if(path.toUpperCase().endsWith('.PDF') && !isSupport(path)){
       const type=docType(path), model=S.docs.get(type);
       if(model){
         const pdf=await PDFDocument.load(model.original,{ignoreEncryption:true,updateMetadata:false});
         for(const f of model.fields.values())await writeField(pdf,f);
         const saved=await pdf.save({updateFieldAppearances:true,useObjectStreams:false});
         out.file(path,saved);continue;
       }
     }
     if(!path.toUpperCase().endsWith('GS_REGISTRO.JSON'))out.file(path,bytes);
   }
   for(const [type,d] of S.docs){
     if(!d.added)continue;
     const pdf=await PDFDocument.load(d.original,{ignoreEncryption:true,updateMetadata:false});
     for(const f of d.fields.values())await writeField(pdf,f);
     out.file(d.path,await pdf.save({updateFieldAppearances:true,useObjectStreams:false}));
   }
   const manifest={schema:'gs-documentos-editor/1',createdAt:new Date().toISOString(),sourceFile:S.sourceFile?.name||'',master:S.master,documents:{}};
   for(const [type,d] of S.docs)manifest.documents[type]={path:d.path,fields:Object.fromEntries([...d.fields].map(([k,v])=>[k,{type:v.type,value:v.value}]))};
   out.file('GS_REGISTRO.json',JSON.stringify(manifest,null,2));
   const blob=await out.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:6}});
   const a=document.createElement('a');const url=URL.createObjectURL(blob);a.href=url;
   const base=(S.sourceFile?.name||'GS_Documentos.zip').replace(/\.zip$/i,'');a.download=base+'_CORREGIDO.zip';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
   toast('ZIP corregido generado. El paquete original no fue modificado.');
 }catch(e){console.error(e);toast('Error al generar el ZIP corregido: '+e.message)}
 finally{els.save.disabled=false;els.save.textContent='Generar ZIP corregido'}
}


const SIG_SRC={user:[['E1',0],['E6',0],['AR',2],['DJ',0]],tech:[['RETIE',0],['EC',7]]};
const SIG_POS={
 E1:[['user',0,240,427,180,40]],E6:[['user',0,120,250,180,40]],AR:[['user',2,80,435,180,40]],DJ:[['user',0,170,75,180,40]],
 RETIE:[['tech',0,230,115,180,40]],EC:[['tech',7,55,160,268,52]]
};
async function inflate(u8){const ds=new DecompressionStream('deflate');const w=ds.writable.getWriter();w.write(u8);w.close();return new Uint8Array(await new Response(ds.readable).arrayBuffer())}
async function imgKeys(bytes,pageIdx){
 const {PDFName,PDFDict,PDFRawStream}=PDFLib; const keys=new Set();
 const pdf=await PDFDocument.load(bytes,{ignoreEncryption:true,updateMetadata:false});
 const page=pdf.getPages()[pageIdx]; const xo=page?.node.Resources()?.lookupMaybe(PDFName.of('XObject'),PDFDict);
 if(xo)for(const [,ref] of xo.entries()){const st=pdf.context.lookup(ref); if(st instanceof PDFRawStream)keys.add(st.contents.length+':'+st.dict.get(PDFName.of('Width'))+'x'+st.dict.get(PDFName.of('Height')))}
 return keys;
}
async function findSig(bytes,pageIdx,type){
 let base=new Set(); try{const r=await fetch(DOC_FILES[type]);if(r.ok)base=await imgKeys(new Uint8Array(await r.arrayBuffer()),pageIdx)}catch(_){}
 try{
   const {PDFName,PDFDict,PDFRawStream}=PDFLib;
   const pdf=await PDFDocument.load(bytes,{ignoreEncryption:true,updateMetadata:false});
   const page=pdf.getPages()[pageIdx]; if(!page)return null;
   const xo=page.node.Resources()?.lookupMaybe(PDFName.of('XObject'),PDFDict); if(!xo)return null;
   const num=(d,k)=>d.get(PDFName.of(k))?.asNumber?.();
   const raw=async st=>{const f=String(st.dict.get(PDFName.of('Filter'))||'');return f.includes('FlateDecode')?await inflate(st.contents):f===''?st.contents:null};
   for(const [name,ref] of xo.entries()){
     const st=pdf.context.lookup(ref); if(!(st instanceof PDFRawStream))continue;
     if(base.has(st.contents.length+':'+st.dict.get(PDFName.of('Width'))+'x'+st.dict.get(PDFName.of('Height'))))continue;
     const w=num(st.dict,'Width'),h=num(st.dict,'Height'); const px=await raw(st); if(!w||!h||!px)continue;
     const comps=px.length/(w*h)>=3?3:1; if(px.length<w*h*comps)continue;
     let alpha=null; const sm=st.dict.get(PDFName.of('SMask'));
     if(sm){const ss=pdf.context.lookup(sm); if(ss instanceof PDFRawStream)alpha=await raw(ss)}
     const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d');const im=cx.createImageData(w,h);
     for(let i=0;i<w*h;i++){
       im.data[i*4]=px[i*comps];im.data[i*4+1]=px[i*comps+(comps>1?1:0)];im.data[i*4+2]=px[i*comps+(comps>1?2:0)];
       im.data[i*4+3]=alpha&&alpha.length>=w*h?alpha[i]:255;
     }
     cx.putImageData(im,0,0); return cv.toDataURL('image/png');
   }
 }catch(e){console.warn('firma',e)}
 return null;
}
async function captureSigs(){
 S.sigs={user:null,tech:null};
 for(const kind of ['user','tech'])for(const [t,pg] of SIG_SRC[kind]){
   const d=S.docs.get(t); if(!d||S.sigs[kind])continue;
   S.sigs[kind]=await findSig(d.original,pg,t);
 }
}
async function stampSigs(doc){
 const cfg=SIG_POS[doc.type]; if(!cfg)return;
 const pdf=await PDFDocument.load(doc.original,{ignoreEncryption:true,updateMetadata:false}); let any=false;
 for(const [kind,pg,x,y,w,h] of cfg){
   const src=S.sigs?.[kind]; const page=pdf.getPages()[pg]; if(!src||!page)continue;
   const img=await pdf.embedPng(await (await fetch(src)).arrayBuffer());
   const sc=Math.min(w/img.width,h/img.height),iw=img.width*sc,ih=img.height*sc;
   page.drawImage(img,{x:x+(w-iw)/2,y:y+(h-ih)/2,width:iw,height:ih}); any=true;
 }
 if(any){doc.original=await pdf.save({useObjectStreams:false});doc.signed=true}
}
const DOC_FILES={TD:'plantillas/TD.pdf',E1:'plantillas/E1.pdf',E6:'plantillas/E6.pdf',AR:'plantillas/AR.pdf',DJ:'plantillas/DJ.pdf',RETIE:'plantillas/RETIE.pdf',EC:'plantillas/EC.pdf'};
const ADDABLE=DOC_ORDER.filter(t=>t!=='TD');
const missingDocs=()=>ADDABLE.filter(t=>!S.docs.has(t));
function docPath(type){
 const ref=[...S.docs.values()].find(d=>!d.added);
 const dir=ref&&ref.path.includes('/')?ref.path.slice(0,ref.path.lastIndexOf('/')+1):'';
 const ced=String(S.master.cedula||'').replace(/[^\w.-]+/g,'_')||'Sin_identificacion';
 const f=isoDate(S.master.fecha)||new Date().toISOString().slice(0,10);
 return dir+(type==='TD'?'TD_'+ced+'_'+f+'.pdf':type==='EC'?'EC_Esquema_constructivo.pdf':type+'.pdf');
}
async function createDocs(types){
 const done=[],fail=[];
 for(const t of types){
   if(S.docs.has(t))continue;
   try{
     const r=await fetch(DOC_FILES[t]); if(!r.ok)throw new Error(r.status);
     const doc=await loadPdf(docPath(t),new Uint8Array(await r.arrayBuffer()));
     doc.type=t;doc.added=true;await stampSigs(doc);S.docs.set(t,doc);done.push(t);
   }catch(e){console.error(t,e);fail.push(t)}
 }
 if(done.length){
   Object.keys(S.master).forEach(applyMaster);
   renderTabs();renderActiveFields(false);
   const added=[...S.docs.values()].filter(d=>d.added).length;
   els.summary.textContent='E6 y DJ · '+[...S.entries.keys()].filter(p=>isSupport(p)).length+' soportes · '+added+' agregados';
 }
 toast((done.length?'Agregados: '+done.join(', ')+'. Se incluirán en el ZIP corregido':'')+(fail.length?(done.length?' · ':'')+'No se pudieron crear: '+fail.join(', '):''));
}
function askDocs(auto){
 const miss=missingDocs();
 if(!miss.length){toast('El paquete ya tiene todos los documentos');return}
 document.querySelector('.gs-modal')?.remove();
 const m=document.createElement('div');m.className='gs-modal';
 m.innerHTML='<div class="gs-modal-box"><h3>'+(auto?'Faltan documentos en este paquete':'Agregar documentos')+'</h3><div class="gs-modal-list"></div><div class="gs-modal-actions"><button class="btn secondary" data-a="no">'+(auto?'No crear':'Cancelar')+'</button><button class="btn primary" data-a="ok">Crear seleccionados</button></div></div>';
 const list=m.querySelector('.gs-modal-list');
 for(const t of ADDABLE){
   const has=S.docs.has(t);
   const l=document.createElement('label');l.className='gs-modal-item'+(has?' off':'');
   l.innerHTML='<input type="checkbox" value="'+t+'"'+(has?' disabled':' checked')+'><span><b>'+t+'</b> · '+DOC_LABELS[t]+'</span>'+(has?'<em>Ya incluido</em>':'');
   list.appendChild(l);
 }
 const sync=()=>{m.querySelector('[data-a=ok]').disabled=!list.querySelector('input:checked')};
 list.addEventListener('change',sync);sync();
 m.addEventListener('click',async e=>{
   const a=e.target.dataset?.a; if(!a)return;
   if(a==='ok'){const sel=[...list.querySelectorAll('input:checked')].map(i=>i.value);m.remove();await createDocs(sel)}
   else m.remove();
 });
 document.body.appendChild(m);
}
function reset(){location.reload()}
els.zipInput.onchange=()=>els.zipInput.files?.[0]&&openZip(els.zipInput.files[0]);
['dragenter','dragover'].forEach(ev=>els.drop.addEventListener(ev,e=>{e.preventDefault();els.drop.classList.add('drag')}));
['dragleave','drop'].forEach(ev=>els.drop.addEventListener(ev,e=>{e.preventDefault();els.drop.classList.remove('drag')}));
els.drop.addEventListener('drop',e=>{const f=[...e.dataTransfer.files].find(x=>/\.zip$/i.test(x.name));if(f)openZip(f);else toast('Selecciona un archivo ZIP')});
els.save.onclick=saveZip;
q('#addDocsBtn').onclick=()=>askDocs(false);
})();