'use strict';
const KEY='aluma-fit',$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=v=>{const n=parseFloat(String(v??'').trim().replace(',','.'));return Number.isFinite(n)?n:NaN};
const fmt=(n,d=0)=>(+n||0).toLocaleString('es-AR',{maximumFractionDigits:d,useGrouping:'always'});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const MOM=['Desayuno','Almuerzo','Merienda','Cena','Picoteo'];
const ACTI=['Caminata','Trote','Gimnasio','Correr','Bicicleta','Natación','Fútbol','Pádel','Yoga','Otra'];
const BASE={agua:2500,sueno:7.5,corte:5};
/* los campos que ya no se usan (alimentos, recientes) se conservan por si vuelven las calorías */
const nuevo=()=>({v:1,perfil:{...BASE},dias:{},pesos:{},medidas:{},alimentos:[],habitos:[],recientes:[],backup:null,nombre:''});
let S,roto=false;
try{const t=localStorage.getItem(KEY);S=t?{...nuevo(),...JSON.parse(t)}:nuevo()}catch(e){S=nuevo();roto=true}
S.perfil={...BASE,...S.perfil};
const inicialDe=()=>{if(!S.inicial){const k=Object.keys(S.pesos).sort()[0];if(k)S.inicial={kg:S.pesos[k],d:k}}};inicialDe();
let tab='inicio',off=0,semOff=0;
function save(solo){try{localStorage.setItem(KEY,JSON.stringify(S));if(!solo)programar();return true}catch(e){toast('No se pudo guardar. Revisá que no estés en modo privado.');return false}}
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,3200);const d=$('#dlg');(d.open?d:document.body).append(t)}

/* fotos: van en IndexedDB, porque localStorage es muy chico */
let dbp;const db=()=>dbp||=new Promise((ok,no)=>{const r=indexedDB.open('aluma-fit',1);r.onupgradeneeded=()=>r.result.createObjectStore('fotos');r.onsuccess=()=>ok(r.result);r.onerror=()=>{dbp=null;no(r.error)}});
const tx=async(modo,f)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('fotos',modo),r=f(t.objectStore('fotos'));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)})};
const ponerFoto=(id,buf)=>tx('readwrite',s=>s.put(buf,id)),leerFoto=id=>tx('readonly',s=>s.get(id)),sacarFoto=id=>tx('readwrite',s=>s.delete(id)),idsFotos=()=>tx('readonly',s=>s.getAllKeys());
const urls=new Map();
async function urlFoto(id){if(!urls.has(id)){const b=await obtenerFoto(id);if(!b)return null;if(!urls.has(id))urls.set(id,URL.createObjectURL(new Blob([b],{type:'image/jpeg'})))}return urls.get(id)}
function cargarFotos(){const v=$$('img[data-foto]');if(urls.size>90){const u=new Set(v.map(i=>i.dataset.foto));for(const[k,x]of urls)if(!u.has(k)){URL.revokeObjectURL(x);urls.delete(k)}}
 v.forEach(async i=>{if(i.src)return;const u=await urlFoto(i.dataset.foto).catch(()=>null);if(u)i.src=u;else i.alt='Foto no disponible'})}
async function achicar(file){const u=URL.createObjectURL(file);try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,1280/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.78));if(!b)throw 0;return await b.arrayBuffer()}finally{URL.revokeObjectURL(u)}}

/* fechas: el día cambia a la hora de corte, no a medianoche */
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const pd=k=>{const[a,b,c]=k.split('-');return new Date(+a,b-1,+c,12)};
const mas=(k,n)=>{const d=pd(k);d.setDate(d.getDate()+n);return ymd(d)};
const hoy=()=>{const d=new Date();d.setHours(d.getHours()-S.perfil.corte);return ymd(d)};
const dk=()=>mas(hoy(),off);
const lunes=k=>mas(k,-((pd(k).getDay()+6)%7));
const semana=l=>[...Array(7)].map((_,i)=>mas(l,i));
const corta=k=>{const d=pd(k);return d.getDate()+'/'+(d.getMonth()+1)};
const larga=k=>{const s=pd(k).toLocaleDateString('es-AR',{weekday:'long',day:'numeric',month:'long'});return s[0].toUpperCase()+s.slice(1)};
const ver=k=>({com:[],ej:[],agua:0,sueno:null,hab:[],...S.dias[k]});
const dia=k=>S.dias[k]=ver(k);
const hay=k=>{const d=ver(k);return!!(d.com.length||d.ej.length||d.sueno||d.centrum||d.wegovy||d.alcohol)};
const minutos=k=>ver(k).ej.reduce((t,e)=>t+(e.min||0),0);
const tiempo=m=>m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'');

/* pantallas */
const IC={inicio:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',dia:'<path d="M5 5h14v15H5zM5 10h14M9 3v4M15 3v4"/>',plan:'<path d="M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14"/>',prog:'<path d="M4 4v16h16M8 15l4-5 3 3 5-7"/>',aj:'<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>'};
const PIC={cafe:'<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 5h-2.200M8 3v2.500M12 3v2.500"/>',plato:'<circle cx="13" cy="12" r="6.500"/><circle cx="13" cy="12" r="3"/><path d="M3.500 5v4a1.500 1.500 0 0 0 3 0V5M5 10.500V19"/>',luna:'<path d="M4 15a8 8 0 0 1 16 0c-1.500 1-3 .500-3.500-1a4.700 4.700 0 0 0-9 0C7 15.500 5.500 16 4 15zM9 8l1.200 3M15 8l-1.200 3"/>',olla:'<path d="M4 11h16M5 11v5a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-5M9 7.500c0-1.500 1.500-1.500 1.500-3M13.500 7.500c0-1.500 1.500-1.500 1.500-3"/>',oliva:'<ellipse cx="9.500" cy="13.500" rx="4.500" ry="5.500" transform="rotate(35 9.500 13.500)"/><path d="M13 9c1-3 3.500-5 7-5 0 3-2 5-5 5.500"/>',copa:'<path d="M7 4h10l-.700 5.500a4.300 4.300 0 0 1-8.600 0zM12 14v6M8.500 20h7M7.300 8h9.400"/>',past:'<rect x="3" y="8.500" width="18" height="7" rx="3.500" transform="rotate(-40 12 12)"/><path d="M9.700 9.500l4.500 5.300"/>',jer:'<path d="M14 4l6 6M17 7l-2.500 2.500M9 7l8 8-6 5-7-7zM7.500 16.500L3.500 20.500M12 10l-2 2M14.500 12.500l-2 2"/>',cal:'<rect x="4" y="5.500" width="16" height="14.500" rx="3"/><path d="M4 10h16M8.500 3.500v3.500M15.500 3.500v3.500M12 12.500v4.500M9.700 14.700h4.600"/>',cama:'<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>',gota:'<path d="M12 3.500c3.500 4.300 5.500 7 5.500 10a5.500 5.500 0 0 1-11 0c0-3 2-5.700 5.500-10z"/>',zap:'<path d="M3.500 8.500v8h16.500c0-3-2-3.500-4.500-4L11.500 8.500 9.500 10c-1.500 1-4 0-6-1.500zM12.500 12l1.500-1.500"/>'};
const ico=(n,c)=>`<span class="ic ${c||''}" aria-hidden="true"><svg viewBox="0 0 24 24">${PIC[n]}</svg></span>`;
const MIC=['cafe','plato','luna','olla','oliva'];
/* rodaja de limón del encabezado */
const RODAJA='<svg class="rod" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="98" fill="#f6d55c"/><circle cx="100" cy="100" r="88" fill="#fff8dc"/>'+[...Array(9)].map((_,i)=>`<path d="M100 84L83.500 27a75 75 0 0 1 33 0z" fill="#f7d95f" stroke="#f7d95f" stroke-width="7" stroke-linejoin="round" transform="rotate(${i*40+8} 100 100)"/>`).join('')+'</svg>';
const CAM='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg>';
function render(){
 if(!adentro()){$('#app').innerHTML=vEntrar();return}
 const V={inicio:vInicio,dia:vDia,plan:vPlan,prog:vProg,aj:vAj};
 $('#app').innerHTML='<main>'+V[tab]()+'</main><nav aria-label="Secciones"><div>'+[['inicio','Inicio'],['dia','Día'],['plan','Planilla'],['prog','Progreso'],['aj','Ajustes']].map(([k,n])=>`<button data-a="tab" data-v="${k}" ${tab===k?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>${n}</button>`).join('')+'</div></nav>';
 cargarFotos()}
const nav2=(a,t,fin)=>`<div class="dia"><button data-a="${a}" data-v="-1" aria-label="Anterior">‹</button><h1>${t}</h1><button data-a="${a}" data-v="1" aria-label="Siguiente" ${fin?'disabled':''}>›</button></div>`;
const inp=(n,l,v,ex='')=>`<label class="f">${l}<input name="${n}" inputmode="decimal" autocomplete="off" value="${v===undefined||v===null||v===''?'':esc(String(v).replace('.',','))}" ${ex}></label>`;
const foto=(id,alt)=>`<img data-foto="${esc(id)}" alt="${esc(alt)}">`;

function avisos(){
 const ios=/iPhone|iPad/.test(navigator.userAgent),app=navigator.standalone||matchMedia('(display-mode:standalone)').matches;let h='';
 if(roto)h+='<p class="aviso">Los datos guardados no se pudieron leer. Si tenés una copia, entrá y recuperala desde Ajustes.</p>';
 if(ios&&!app)h+='<p class="aviso"><b>Primero instalala.</b> En Safari tocá Compartir y después “Agregar a inicio”. Después entrá desde ese ícono.</p>';
 return h}
const mayus=t=>t[0].toUpperCase()+t.slice(1);
const fechaLarga=k=>pd(k).toLocaleDateString('es-AR',{day:'numeric',month:'long',year:'numeric'});
function vTurno(){const t=S.turno,h=ymd(new Date()),n=t?Math.round((pd(t.d)-pd(h))/864e5):0;
 return `<div class="fic agu">${ico('cal')}<h2>Turno con el médico</h2>${t?`<b>${larga(t.d)}</b>${t.h?`<p>${esc(t.h)} h</p>`:''}${t.n?`<p>${esc(t.n)}</p>`:''}<p class="mini">${n<0?'Ya pasó':n===0?'Es hoy':n===1?'Es mañana':`Faltan ${n} días`}</p>`:'<b>Sin fecha</b>'}<div class="pie"><button class="lk" data-a="turno">${!t?'Cargar turno':n<0?'Cargar otro':'Cambiar'}</button></div></div>`}
/* medicación semanal: por ahora solo la usa el administrador */
const semanal=()=>S.semanal||(C.admin?{n:'Wegovy',dia:3}:null);
const aplicadas=()=>Object.keys(S.dias).filter(k=>S.dias[k].wegovy).sort();
function estadoSem(){const w=semanal(),h=hoy(),u=aplicadas().filter(k=>k<=h).at(-1),ant=mas(h,-((pd(h).getDay()-w.dia+7)%7)),px=mas(ant,7),ok=f=>!!u&&u>=mas(f,-2);
 if(ant===h&&!ok(h))return{e:'hoy',f:h,u};if(u&&!ok(ant))return{e:'falta',f:ant,u};return{e:'espera',f:ok(px)?mas(px,7):px,u}}
function vSemanal(){const w=semanal();if(!w)return'';const x=estadoSem(),n=Math.round((pd(x.f)-pd(hoy()))/864e5);
 return `<div class="fic lim">${ico('jer')}<h2>${esc(w.n)}</h2>${x.e==='hoy'?'<b>Hoy te toca</b><p>Una vez por semana</p><button class="ya" data-a="wegovy" data-v="'+x.f+'">Ya me la puse</button>':x.e==='falta'?`<b>¿Te la pusiste?</b><p>Era el ${larga(x.f).toLowerCase()}</p><button class="ya" data-a="hojaSem">Marcar</button>`:`<b>${larga(x.f)}</b><p class="mini">${n===1?'Es mañana':`Faltan ${n} días`}</p>${x.u?`<p class="mini">Última: ${corta(x.u)}</p>`:''}`}<div class="pie"><button class="lk" data-a="hojaSem">${x.u?'Ver aplicadas':'Marcar la última'}</button></div></div>`}
function vInicio(){const p=S.inicial,u=pesosDe().at(-1),nv=p&&u&&u[0]>p.d;
 return `<header><div>${RODAJA}<div class="hd"><div><h1>Hola, ${esc(mayus(S.nombre||C.nombre))}</h1><p>${larga(hoy())}</p></div><button class="act" data-a="actualizar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-.7 4.5M20 4v7h-7"/></svg><span>Actualizar</span></button></div>
 ${p?`<p class="kg">${fmt(nv?u[1]:p.kg,1)} <small>kg</small></p>${nv?`<p class="dif">${difPeso(u[1]-p.kg)}</p>`:''}<p style="margin-top:8px;max-width:62%">Peso inicial: ${fmt(p.kg,1)} kg, ${fechaLarga(p.d)}</p><button class="lk" data-a="inicial">Cambiar</button>`:'<p style="margin-top:18px">Empezá por tu peso de hoy.</p><button class="lk" data-a="inicial">Cargar peso inicial</button>'}
 <p class="est" data-solo="mal" style="color:#fff;max-width:62%" ${est==='red'||est==='mal'?'':'hidden'}>${TX[est]||''}</p></div></header>${avisos()}
 <section><div class="${semanal()?'duo':''}">${vTurno()}${vSemanal()}</div></section>
 <section><button class="btn cargar" data-a="hoy">Cargar día</button></section>`}
function vDia(){
 const k=dk(),d=ver(k),m=S.perfil,h0=hoy();
 let h=`<header><div>${nav2('dia',off===0?'Hoy, '+pd(k).toLocaleDateString('es-AR',{day:'numeric',month:'long'}):larga(k),off>=0)}<div class="sem">${semana(lunes(k)).map(x=>`<button data-a="ir" data-v="${x}" class="${hay(x)?'con':''}" ${x===k?'aria-current="date"':''} ${x>h0?'disabled':''} aria-label="${larga(x)}${hay(x)?', con registro':''}">${'DLMMJVS'[pd(x).getDay()]}<b>${pd(x).getDate()}</b><i></i></button>`).join('')}</div></div></header>`;
 const w=semanal(),paso=(a,v1,v2,txt,q)=>`<div class="step"><button class="mas" data-a="${a}" data-v="-${v1}" aria-label="${q[0]}" ${v2?'':'disabled'}>−</button><b>${txt}</b><button class="mas" data-a="${a}" data-v="${v1}" aria-label="${q[1]}">+</button></div>`;
 const toma=(a,c,i,n,on,t)=>`<button class="med ${c}" data-a="${a}" data-v="${k}" aria-pressed="${!!on}">${ico(i)}<span>${n}<small>${t}</small></span><span class="chk" aria-hidden="true">✓</span></button>`;
 h+=`<section>${toma('centrum','lim','past','Centrum',d.centrum,d.centrum?'Tomada':'No olvidar tomarla')}${w&&(pd(k).getDay()===w.dia||d.wegovy)?toma('wegovy','alb','jer',esc(w.n),d.wegovy,d.wegovy?'Aplicada':'Hoy te toca'):''}
 <div class="duo"><div class="fic ber">${ico('cama')}<h2>Horas de sueño</h2>${paso('sueno',.5,d.sueno,d.sueno?fmt(d.sueno,1)+' h':'—',['Media hora menos','Media hora más'])}</div><div class="fic agu">${ico('gota')}<h2>Agua</h2>${paso('agua',250,d.agua,fmt(d.agua/1000,2)+' l',['Sacar un vaso','Sumar un vaso de 250 ml'])}</div></div></section>`;
 h+='<section class="blo"><h2>Qué comiste</h2>'+MOM.map((n,i)=>`<div class="com"><div class="hd">${ico(MIC[i],'toz')}<h3>${n}</h3><button class="mas" data-a="comida" data-v="${i}" aria-label="Agregar ${n}">+</button></div>${d.com.filter(x=>x.m===i).map(x=>`<button class="plato" data-a="verCom" data-v="${esc(x.id)}" aria-label="Editar ${esc(x.n||n)}">${x.n?`<p>${esc(x.n)}</p>`:''}${x.fotos?.length?`<span class="fotos">${x.fotos.map(f=>foto(f,x.n||n)).join('')}</span>`:''}</button>`).join('')}</div>`).join('')+`<div class="com"><div class="hd">${ico('copa','ber')}<h3>Alcohol<span class="mini" style="display:block;font-weight:400">Vasos o copas</span></h3>${paso('alcohol',1,d.alcohol,d.alcohol||0,['Un vaso menos','Un vaso o copa más'])}</div></div></section>`;
 h+=`<section class="blo"><div class="hd">${ico('zap','alb')}<h2 style="flex:1">Actividad física</h2><button class="mas" data-a="act" aria-label="Agregar actividad">+</button></div>${d.ej.map(e=>`<button class="row" data-a="verAct" data-v="${esc(e.id)}"><span>${esc(e.n)}${detAct(e)?`<small>${esc(detAct(e))}</small>`:''}</span>${e.min?`<b>${tiempo(e.min)}</b>`:''}</button>`).join('')||'<p class="vac">Sin actividad cargada.</p>'}</section>
 <section><button class="btn cargar ${d.fin?'s':''}" data-a="finalizar">${d.fin?'✓ Día finalizado':'Finalizar día'}</button><p class="mini est" style="text-align:center;margin-top:10px">${TX[est]||''}</p></section>`;
 return h}
const detAct=e=>e.ser?e.ser.map(s=>`${s[0]}${s[1]?' × '+fmt(s[1],1)+' kg':' reps'}`).join(', '):e.nota||'';

const copas=n=>n+(n===1?' vaso o copa':' vasos o copas');
function vPlan(){
 const l=mas(lunes(hoy()),semOff*7),ds=semana(l).filter(x=>x<=hoy()),su=ds.map(x=>ver(x).sueno).filter(Boolean),mi=ds.reduce((t,x)=>t+minutos(x),0);
 return `<header><div>${nav2('sem',semOff===0?'Esta semana':'Del '+corta(l)+' al '+corta(mas(l,6)),semOff>=0)}<p>${tiempo(mi)} de actividad${su.length?` y ${fmt(su.reduce((a,b)=>a+b,0)/su.length,1)} h de sueño por noche`:''}</p></div></header><section><button class="btn" data-a="informe">PDF para el médico</button></section><section>${ds.reverse().map(x=>{const d=ver(x),fs=d.com.slice().sort((a,b)=>a.m-b.m).flatMap(c=>c.fotos||[]);
  return`<button class="fila" data-a="ir" data-v="${x}"><h3>${larga(x)}</h3>${fs.length?`<span class="tira">${fs.slice(0,10).map(f=>foto(f,'Comida')).join('')}</span>`:''}${hay(x)?MOM.map((n,i)=>{const t=d.com.filter(c=>c.m===i);return t.length?`<p><span class="mini">${n}:</span> ${esc(t.map(c=>c.n||'con foto').join(', '))}</p>`:''}).join('')+(d.ej.length?`<p><span class="mini">Actividad:</span> ${esc(d.ej.map(e=>e.n+(e.min?' '+tiempo(e.min):'')).join(', '))}</p>`:'')+(d.sueno?`<p><span class="mini">Sueño:</span> ${fmt(d.sueno,1)} h</p>`:'')+(d.centrum?'<p><span class="mini">Centrum:</span> tomada</p>':'')+(d.wegovy?`<p><span class="mini">Wegovy:</span> aplicada</p>`:'')+(d.alcohol?`<p><span class="mini">Alcohol:</span> ${copas(d.alcohol)}</p>`:''):'<p class="mini">Sin registro. Tocá para completarlo.</p>'}</button>`}).join('')}</section>`}

const pesosDe=()=>Object.entries(S.pesos).sort((a,b)=>a[0]<b[0]?-1:1);
const difPeso=d=>Math.abs(d)<.05?'Igual que el peso inicial':`${fmt(Math.abs(d),1)} kg ${d<0?'menos':'más'} que el inicial`;
/* peso de hoy contra el inicial: lo usan Inicio y Progreso */
function vProg(){const p=S.inicial,u=pesosDe().at(-1),nv=p&&u&&u[0]>p.d,l=pesosDe().filter(x=>!p||x[0]!==p.d).reverse();
 return `<header><div><h1>Progreso</h1></div></header>
 <section><div class="fic alb" style="padding:16px"><h2>Tu peso</h2>${p?`<p class="kg" style="font-size:38px">${fmt(nv?u[1]:p.kg,1)} <small>kg</small></p>${nv?`<p class="dif" style="font-size:14px;margin-top:8px">${difPeso(u[1]-p.kg)}</p>`:''}<p style="margin-top:8px">Peso inicial: ${fmt(p.kg,1)} kg, ${fechaLarga(p.d)}</p><button class="lk" data-a="inicial">Cambiar el inicial</button><button class="btn" data-a="peso">Agregar peso</button>`:'<p style="margin-bottom:10px">Todavía no lo cargaste.</p><button class="btn" data-a="inicial">Cargar peso inicial</button>'}</div></section>
 <section>${vTurno()}</section>
 ${l.length?`<section class="blo"><h2>Pesos cargados</h2>${l.map(([k,v])=>`<button class="row" data-a="peso" data-v="${k}"><span>${fmt(v,1)} kg<small>${fechaLarga(k)}</small></span>${p?`<span class="mini">${v-p.kg>.05?'+':''}${fmt(v-p.kg,1)} kg</span>`:''}</button>`).join('')}</section>`:''}`}
function vAj(){const f=(a,t,c='')=>`<button class="row aj ${c}" data-a="${a}"><span>${t}</span><b aria-hidden="true">›</b></button>`;
 return `<header><div><h1>Ajustes</h1></div></header><section class="blo">${f('miClave','Cambiar contraseña')}${C.admin?f('usuarios','Usuarios'):''}${f('copias','Copia de seguridad')}${f('salir','Cerrar sesión','sal')}<p class="mini est" style="margin-top:14px">${TX[est]||''}</p></section>`}

/* hojas */
const dlg=$('#dlg');
function hoja(t,b){const q=$('#toast');document.body.append(q);dlg.innerHTML=`<div class="sh"><div class="top"><h2 id="dt">${esc(t)}</h2><button class="x" data-a="cerrar" aria-label="Cerrar">✕</button></div>${b}</div>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
const cerrar=()=>{if(dlg.open)dlg.close()};
dlg.addEventListener('close',()=>{document.body.append($('#toast'));(ctx.fotos||[]).forEach(f=>f.url&&URL.revokeObjectURL(f.url));ctx={};if(pintarLuego)repintar()});
dlg.addEventListener('click',e=>{if(e.target===dlg)cerrar()});
let ctx={};
const btnEl=(e,a)=>e?`<button type="button" class="btn d" data-a="${a}">Eliminar</button>`:'';
function hojaCom(m,e){ctx={m,e,k:dk(),fotos:(e?.fotos||[]).map(id=>({id})),n:0};
 hoja(e?'Editar '+MOM[m].toLowerCase():MOM[m],`<form data-f="comida"><button type="button" class="btn s sac" data-a="sacar">${CAM}<span>Sacar o elegir foto</span></button><div class="edi" id="edi"></div><label class="f">Qué comiste<textarea name="n" maxlength="500" placeholder="Milanesa con ensalada">${esc(e?.n||'')}</textarea></label><p class="err"></p><div class="btns"><button class="btn">Guardar</button>${btnEl(e,'borrarCom')}</div></form>`);pintarFotos()}
function pintarFotos(){const h=$('#edi');if(!h)return;h.innerHTML=ctx.fotos.map((f,i)=>`<div><img ${f.url?`src="${f.url}"`:`data-foto="${esc(f.id)}"`} alt="Foto ${i+1}"><button type="button" class="x" data-a="quitarFoto" data-v="${i}" aria-label="Quitar foto ${i+1}">✕</button></div>`).join('');cargarFotos()}
function hojaAct(e){const otra=e&&!ACTI.slice(0,-1).includes(e.n);ctx={e,k:dk(),tipo:e?(otra?'Otra':e.n):null};
 hoja(e?'Editar actividad':'Actividad física',`<form data-f="act"><p style="font-weight:500">Qué hiciste</p><div class="chips" id="tipos">${ACTI.map(t=>`<button type="button" data-a="tipo" data-v="${t}" aria-pressed="${ctx.tipo===t}">${t}</button>`).join('')}</div><label class="f" id="cual" ${otra?'':'hidden'}>Cuál<input name="cual" maxlength="60" autocomplete="off" value="${otra?esc(e.n):''}"></label><p style="font-weight:500;margin-top:18px">Cuánto tiempo</p><div class="chips">${[15,30,45,60,90].map(x=>`<button type="button" data-a="min" data-v="${x}" aria-pressed="${e?.min===x}">${tiempo(x)}</button>`).join('')}</div>${inp('min','Minutos',e?.min)}<label class="f">Nota <small>(opcional)</small><input name="nota" maxlength="200" autocomplete="off" placeholder="Piernas, 5 km, en la costa" value="${esc(e?detAct(e):'')}"></label><p class="err"></p><div class="btns"><button class="btn">Guardar</button>${btnEl(e,'borrarAct')}</div></form>`)}
const minSel=()=>{const v=num($('[name=min]',dlg)?.value);$$('[data-a=min]',dlg).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===v))};

/* copia: primera línea los datos, después una foto por línea */
const a64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.onerror=no;r.readAsDataURL(new Blob([b]))});
const de64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)).buffer;
const usadas=s=>new Set(Object.values(s.dias).flatMap(d=>(d.com||[]).flatMap(c=>c.fotos||[])));
let copia;
async function restaurar(file){
 const rd=file.stream().getReader(),td=new TextDecoder();let buf='',d=null;
 const linea=async l=>{if(!l.trim())return true;const o=JSON.parse(l);
  if(!d){if(o.v!==1||!o.dias||typeof o.dias!=='object'||!Array.isArray(o.habitos))throw 0;
   if(Object.keys(S.dias).length&&!confirm(`Se reemplaza todo lo que hay ahora por la copia, que tiene ${Object.keys(o.dias).length} días cargados. ¿Seguimos?`))return false;d=o;toast('Recuperando…')}
  else await ponerFoto(String(o.id),de64(o.d));return true};
 for(;;){const{done,value}=await rd.read();buf+=done?td.decode():td.decode(value,{stream:true});const p=buf.split('\n');buf=done?'':p.pop();for(const l of p)if(!await linea(l))return false;if(done)break}
 if(!d)throw 0;const antes=usadas(S);S={...nuevo(),...d};S.perfil={...BASE,...S.perfil};inicialDe();if(!save())return false;roto=false;
 const u=usadas(S);for(const id of antes)if(!u.has(id))tirarFoto(id);return true}

/* acciones */
const A={
 cerrar,tab(v){tab=v;off=0;semOff=0;render();scrollTo(0,0)},
 dia(v){off=Math.min(0,off+ +v);render();scrollTo(0,0)},
 sem(v){semOff=Math.min(0,semOff+ +v);render();scrollTo(0,0)},
 ir(v){off=Math.min(0,Math.round((pd(v)-pd(hoy()))/864e5));tab='dia';render();scrollTo(0,0)},
 agua(v){const d=dia(dk());d.agua=Math.max(0,d.agua+ +v);save();render()},
 sueno(v){const d=dia(dk());d.sueno=d.sueno?Math.min(16,Math.max(0,d.sueno+ +v))||null:S.perfil.sueno;save();render()},
 comida(v){hojaCom(+v)},hoy(){off=0;tab='dia';render();scrollTo(0,0)},verCom(v){const e=ver(dk()).com.find(c=>c.id===v);if(e)hojaCom(e.m,e)},
 sacar(){const c=ctx,i=document.createElement('input');i.type='file';i.hidden=true;$$('body>input[type=file]').forEach(x=>x.remove());document.body.append(i);i.accept='image/*';i.multiple=true;i.onchange=async()=>{
  const fs=[...i.files].slice(0,6-c.fotos.length);if(!fs.length){if(i.files.length)toast('Hasta 6 fotos por comida.');return}
  c.n++;const s=$('.sac span',dlg);if(s)s.textContent='Preparando foto…';
  for(const f of fs)try{const buf=await achicar(f);if(c!==ctx)return;c.fotos.push({id:uid(),buf,url:URL.createObjectURL(new Blob([buf],{type:'image/jpeg'}))})}catch(e){if(c===ctx)toast('Esa foto no se pudo leer. Probá con otra.')}
  c.n--;if(c!==ctx)return;if(!c.n){const s=$('.sac span',dlg);if(s)s.textContent='Sumar otra foto'}pintarFotos()};i.click()},
 quitarFoto(v){const[f]=ctx.fotos.splice(+v,1);if(f?.url)URL.revokeObjectURL(f.url);pintarFotos()},
 borrarCom(){if(!confirm('¿Eliminar esta comida y sus fotos?'))return;const{e,k}=ctx,d=dia(k);d.com=d.com.filter(x=>x.id!==e.id);if(save())(e.fotos||[]).forEach(tirarFoto);cerrar();render();toast('Eliminado')},
 act(){hojaAct()},verAct(v){const e=ver(dk()).ej.find(x=>x.id===v);if(e)hojaAct(e)},
 tipo(v){ctx.tipo=v;$$('#tipos button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));$('#cual').hidden=v!=='Otra'},
 min(v){$('[name=min]',dlg).value=v;minSel()},
 borrarAct(){const{e,k}=ctx,d=dia(k);d.ej=d.ej.filter(x=>x.id!==e.id);save();cerrar();render();toast('Eliminado')},
 peso(v){ctx={k:v};hoja(v?'Editar peso':'Agregar peso',`<form data-f="peso"><div class="g2">${inp('kg','Peso en kg',v?S.pesos[v]:'')}<label class="f">Fecha<input type="date" name="d" max="${hoy()}" value="${v||hoy()}"></label></div><p class="err"></p><div class="btns"><button class="btn">Guardar</button>${btnEl(v,'borrarPeso')}</div></form>`)},
 borrarPeso(){delete S.pesos[ctx.k];save();cerrar();render();toast('Eliminado')},
 async actualizar(v,b){b.disabled=true;$('span',b).textContent='Buscando…';
  try{const x=await fetch('./',{cache:'reload'});if(!x.ok)throw 0;for(const js of(await x.text()).match(/\w+\.js\?v=\d+/g))if(!(await fetch(js,{cache:'reload'})).ok)throw 0;const w=await navigator.serviceWorker?.getRegistration();w?.update().catch(()=>{});
   try{sessionStorage.setItem('act','1')}catch(e){}location.reload()}
  catch(e){b.disabled=false;$('span',b).textContent='Actualizar';toast('No se pudo actualizar. Fijate si tenés internet.')}},
 alcohol(v){const d=dia(dk());d.alcohol=Math.min(40,Math.max(0,(d.alcohol||0)+ +v));save();render()},
 wegovy(v){const d=dia(v);d.wegovy=!d.wegovy;save();render();if(dlg.open)A.hojaSem();toast(d.wegovy?'Aplicación marcada':'Marca quitada')},
 hojaSem(){const w=semanal(),x=estadoSem(),l=aplicadas().reverse().slice(0,12);hoja(w.n,`<p class="mini">Una vez por semana, los ${pd(mas('2026-12-27',w.dia)).toLocaleDateString('es-AR',{weekday:'long'}).replace(/([^s])$/,'$1s')}.</p><form data-f="semanal"><label class="f">Qué día te la pusiste<input type="date" name="d" max="${hoy()}" value="${x.e==='espera'?mas(x.f,-7)>hoy()?hoy():mas(x.f,-7):x.f}"></label><p class="err"></p><div class="btns"><button class="btn">Marcar aplicada</button></div></form>${l.length?`<h2 style="font-size:15px;margin-top:18px">Aplicadas</h2>${l.map(k=>`<div class="row"><span>${larga(k)}</span><button class="x" data-a="wegovy" data-v="${k}" aria-label="Quitar la del ${larga(k)}">✕</button></div>`).join('')}`:''}<p class="mini" style="margin-top:12px">Si te salteaste una, preguntale a tu médico cuándo ponértela.</p>`)},
 centrum(v){const d=dia(v);d.centrum=!d.centrum;save();render()},
 turno(){const t=S.turno&&S.turno.d>=ymd(new Date())?S.turno:null;hoja('Turno con el médico',`<form data-f="turno"><div class="g2"><label class="f">Día<input type="date" name="d" min="${ymd(new Date())}" value="${t?.d||''}"></label><label class="f">Hora<input type="time" name="h" value="${esc(t?.h||'')}"></label></div><label class="f">Médico o lugar <small>(opcional)</small><input name="n" maxlength="80" autocomplete="off" value="${esc(t?.n||'')}"></label><p class="err"></p><div class="btns"><button class="btn">Guardar</button>${btnEl(t,'borrarTurno')}</div></form>`)},
 borrarTurno(){S.turno=null;save();cerrar();render();toast('Eliminado')},
 inicial(){const p=S.inicial;hoja('Peso inicial',`<form data-f="inicial"><div class="g2">${inp('kg','Peso en kg',p?.kg)}<label class="f">Qué día te pesaste<input type="date" name="d" max="${hoy()}" value="${p?.d||hoy()}"></label></div><p class="err"></p><div class="btns"><button class="btn">Guardar</button></div></form>`)},
 inicio(){cerrar();A.tab('inicio')},
 copias(){hoja('Copia de seguridad','<p>Tus datos ya quedan guardados en tu cuenta. Si querés, además podés bajarte un archivo con todo.</p><div class="btns"><button class="btn" data-a="exportar">Guardar copia</button><button class="btn s" data-a="importar">Recuperar copia</button></div>')},
 async exportar(){toast('Preparando la copia…');try{const p=[JSON.stringify(S)+'\n'];for(const id of usadas(S)){const b=await obtenerFoto(id);if(b)p.push(new Blob([JSON.stringify({id,d:await a64(b)})+'\n']))}
   copia=new File(p,`aluma-fit-${hoy()}.json`,{type:'application/json'})}catch(e){return toast('No se pudo preparar la copia. Probá de nuevo.')}
  hoja('Copia lista',`<p>Incluye ${Object.keys(S.dias).length} días y ${usadas(S).size} fotos (${fmt(Math.max(.1,copia.size/1e6),1)} MB).</p><div class="btns"><button class="btn" data-a="bajar">Guardar archivo</button></div>`)},
 async bajar(){try{if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[copia]}))await navigator.share({files:[copia]});else{const a=document.createElement('a');a.href=URL.createObjectURL(copia);a.download=copia.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}}catch(e){if(e.name!=='AbortError')toast('No se pudo guardar la copia. Probá de nuevo.');return}
  S.backup=Date.now();save();cerrar();render();toast('Copia guardada')},
 importar(){const i=document.createElement('input');i.type='file';i.hidden=true;$$('body>input[type=file]').forEach(x=>x.remove());document.body.append(i);i.accept='.json,application/json';i.onchange=async()=>{if(!i.files[0])return;try{if(await restaurar(i.files[0])){cerrar();render();toast('Datos recuperados')}}catch(e){render();toast('Esa copia no se pudo leer completa. Tus datos de ahora siguen igual.')}};i.click()}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)A[b.dataset.a]?.(b.dataset.v,b)});
document.addEventListener('input',e=>{if(e.target.name==='min')minSel()});

const r=(v,a,b)=>v>=a&&v<=b;
const F={
 async comida(f){const c=ctx,n=f.n.value.trim();if(c.n)return'Esperá un segundo, se está preparando la foto.';if(!n&&!c.fotos.length)return'Poné una foto o escribí qué comiste.';
  try{for(const x of c.fotos)if(x.buf){await ponerFoto(x.id,x.buf);delete x.buf}}catch(e){return'No se pudo guardar la foto. Fijate si el teléfono tiene espacio y probá de nuevo.'}
  const d=dia(c.k),ids=c.fotos.map(x=>x.id);if(c.e){const v=c.e.fotos||[];d.com=d.com.map(x=>x.id===c.e.id?{...x,n,fotos:ids}:x);if(save())v.filter(x=>!ids.includes(x)).forEach(tirarFoto)}else d.com.push({id:uid(),m:c.m,n,fotos:ids});navigator.storage?.persist?.()},
 act(f){const n=ctx.tipo==='Otra'?f.cual.value.trim():ctx.tipo,min=Math.round(num(f.min.value));if(!ctx.tipo)return'Elegí qué hiciste.';if(!n)return'Escribí cuál fue la actividad.';if(!r(min,1,900))return'Poné cuántos minutos.';
  const x={id:ctx.e?.id||uid(),t:'c',n,min,nota:f.nota.value.trim()},d=dia(ctx.k);if(ctx.e)d.ej=d.ej.map(y=>y.id===x.id?x:y);else d.ej.push(x)},
 peso(f){const v=num(f.kg.value),d=f.d.value;if(!r(v,35,300))return'Revisá el peso: va en kilos.';if(!d||d>hoy())return'Elegí una fecha hasta hoy.';if(S.inicial?.d===d)return'Ese día ya está tu peso inicial. Para corregirlo, usá Cambiar.';if(ctx.k&&ctx.k!==d)delete S.pesos[ctx.k];S.pesos[d]=v;inicialDe()},
 semanal(f){const d=f.d.value;if(!d||d>hoy())return'Elegí una fecha hasta hoy.';if(S.dias[d]?.wegovy)return'Ese día ya está marcado.';dia(d).wegovy=true},
 turno(f){const d=f.d.value;if(!d||d<ymd(new Date()))return'Elegí el día del turno, de hoy en adelante.';S.turno={d,h:f.h.value,n:f.n.value.trim()}},
 inicial(f){const v=num(f.kg.value),d=f.d.value,p=S.inicial;if(!r(v,35,300))return'Revisá el peso: va en kilos.';if(!d||d>hoy())return'Elegí una fecha hasta hoy.';if(p&&S.pesos[p.d]===p.kg)delete S.pesos[p.d];S.pesos[d]=v;S.inicial={kg:v,d}},
};
let ocupado=false;
document.addEventListener('submit',async e=>{e.preventDefault();if(ocupado)return;ocupado=true;try{const f=e.target,m=await F[f.dataset.f](f);if(m){$('.err',f).textContent=m;return}if(m===false)return;const ok=save();cerrar();render();if(ok)toast(/^(entrar|alta)$/.test(f.dataset.f)?'¡Listo, '+mayus(S.nombre||C.nombre)+'!':'Guardado')}finally{ocupado=false}});
let ult=hoy();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ult!==hoy()){ult=hoy();if(!dlg.open){off=0;semOff=0;render()}}});
