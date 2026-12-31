'use strict';
/* Cuenta y sincronización. Todo se guarda primero en el dispositivo y después sube a la cuenta. */
const API=location.hostname==='localhost'?'http://localhost:8787':'https://fit-datos.marasocialclub.workers.dev',KC='aluma-fit-cuenta';
let C=null;try{C=JSON.parse(localStorage.getItem(KC))}catch(e){}
const guardarC=()=>{try{C?localStorage.setItem(KC,JSON.stringify(C)):localStorage.removeItem(KC)}catch(e){}};
const adentro=()=>!!(C&&C.token);
async function api(m,p,b){
 const crudo=b instanceof ArrayBuffer,h={};if(C?.token)h.authorization='Bearer '+C.token;if(b)h['content-type']=crudo?'image/jpeg':'application/json';
 let x;try{x=await fetch(API+p,{method:m,headers:h,body:b?(crudo?b:JSON.stringify(b)):undefined,signal:AbortSignal.timeout?.(30000)})}catch(e){throw Object.assign(new Error('No hay conexión. Fijate si tenés internet.'),{red:1})}
 if((x.headers.get('content-type')||'').startsWith('image/'))return x.arrayBuffer();
 const j=await x.json().catch(()=>({}));if(!x.ok)throw Object.assign(new Error(j.error||'Algo falló. Probá de nuevo.'),{st:x.status});return j}
/* la contraseña nunca sale del dispositivo: viaja una clave derivada */
async function derivar(user,clave){const e=new TextEncoder(),k=await crypto.subtle.importKey('raw',e.encode(clave.normalize('NFC')),'PBKDF2',false,['deriveBits']);
 return[...new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:e.encode('aluma-fit|'+user),iterations:600000},k,256))].map(x=>x.toString(16).padStart(2,'0')).join('')}

const canon=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(x=>[x,v[x]])):v);
const huella=t=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)};
function docsDe(){const{dias,backup,...base}=S,o={base:canon(base)};for(const k in dias)o['dia:'+k]=canon(dias[k]);return o}
function pendientes(){const d=docsDe();for(const k in C.syn)if(!(k in d))d[k]='{}';return Object.entries(d).filter(([k,v])=>C.syn[k]!==huella(v)&&!(v==='{}'&&!(k in C.syn)))}
const lleno=v=>v!==null&&v!==undefined&&v!==''&&!(Array.isArray(v)&&!v.length);
const unir=(a=[],b=[])=>{const ids=new Set(b.map(x=>x.id));return[...a.filter(x=>!ids.has(x.id)),...b]};
const unirDia=(l,r)=>({...r,...l,com:unir(r.com,l.com),ej:unir(r.ej,l.ej),agua:Math.max(l.agua||0,r.agua||0),sueno:l.sueno??r.sueno??null,centrum:!!(l.centrum||r.centrum),wegovy:!!(l.wegovy||r.wegovy),alcohol:Math.max(l.alcohol||0,r.alcohol||0)});
/* primera vez en este dispositivo: manda lo que ya tiene la cuenta */
function unirBase(l,r,primera){const[a,b]=primera?[l,r]:[r,l],o={...a};for(const k in b)if(lleno(b[k]))o[k]=b[k];o.pesos={...a.pesos,...b.pesos};o.medidas={...a.medidas,...b.medidas};return o}
function aplicar(k,t){const v=JSON.parse(t),l=docsDe()[k],sucio=l!==undefined&&C.syn[k]!==huella(l);
 if(k==='base'){const{dias,backup,...b}=S,n=sucio?unirBase(b,v,!(k in C.syn)):v;S={...nuevo(),...n,dias,backup};S.perfil={...BASE,...S.perfil}}
 else{const f=k.slice(4);if(sucio&&t!=='{}')S.dias[f]=unirDia(S.dias[f],v);else if(!sucio){if(t==='{}')delete S.dias[f];else S.dias[f]=v}}
 (v.com||[]).forEach(c=>(c.fotos||[]).forEach(f=>C.sub.includes(f)||C.sub.push(f)));C.syn[k]=huella(canon(v))}
async function bajar(){const r=await api('GET','/docs?desde='+C.desde);for(const d of r.docs)aplicar(d.k,d.v);C.desde=Math.max(C.desde,r.n);if(r.docs.length){save(true);guardarC()}return r.docs.length}
async function subir(){
 for(const f of usadas(S))if(!C.sub.includes(f)){const b=await leerFoto(f);if(b){await api('PUT','/fotos/'+f,b);C.sub.push(f);guardarC()}}
 for(let i=0;i<30;i++){const p=pendientes().slice(0,60);if(!p.length)break;
  try{const r=await api('PUT','/docs',{desde:C.desde,docs:p.map(([k,v])=>({k,v}))});C.desde=r.n;p.forEach(([k,v])=>C.syn[k]=huella(v));guardarC()}catch(e){if(e.st!==409)throw e;await bajar()}}
 const u=usadas(S);while(C.borrar.length){const f=C.borrar[0];if(!u.has(f))await api('DELETE','/fotos/'+f);C.borrar.shift();C.sub=C.sub.filter(x=>x!==f);guardarC()}}
let est='',corriendo=null,otra=false,tmr,pintarLuego=false;
const TX={ok:'Todo guardado en tu cuenta.',sube:'Guardando…',red:'Sin conexión. Se guarda solo cuando vuelva internet.',mal:'No se pudo guardar en tu cuenta. Se vuelve a intentar solo.'};
function poner(e){est=e;$$('.est').forEach(x=>{x.textContent=TX[e]||'';x.hidden=x.dataset.solo==='mal'&&(e==='ok'||e==='sube')})}
const programar=()=>{if(adentro()){clearTimeout(tmr);tmr=setTimeout(sync,900)}};
function sync(){if(!adentro())return Promise.resolve();if(corriendo){otra=true;return corriendo}
 const token=C.token;corriendo=(async()=>{try{poner('sube');const n=await bajar();if(n)repintar();await subir();poner('ok');limpiar()}
  catch(e){if(C?.token!==token)return;if(e.st===401){C.token=null;guardarC();cerrar();render();toast('Tu sesión terminó. Entrá de nuevo: tus datos siguen acá.')}else poner(e.red?'red':'mal')}
  finally{corriendo=null;if(otra){otra=false;programar()}}})();return corriendo}
function repintar(){if(dlg.open||document.activeElement?.matches('input,textarea,select'))pintarLuego=true;else{pintarLuego=false;render()}}
async function limpiar(){try{const l=await idsFotos();if(dlg.open)return;const u=usadas(S);for(const f of l)if(!u.has(f))await sacarFoto(f)}catch(e){}}
async function obtenerFoto(f){let b=await leerFoto(f);if(!b&&adentro()){b=await api('GET','/fotos/'+f);await ponerFoto(f,b).catch(()=>{})}return b}
const tirarFoto=f=>{sacarFoto(f).catch(()=>{});if(C&&C.sub.includes(f)&&!C.borrar.includes(f)){C.borrar.push(f);guardarC()}};
const hayAlgo=()=>Object.keys(S.dias).length+Object.keys(S.pesos).length>0||!!S.turno;
async function borrarLocal(){S=nuevo();C=null;guardarC();try{localStorage.removeItem(KEY)}catch(e){}urls.forEach(u=>URL.revokeObjectURL(u));urls.clear();await tx('readwrite',s=>s.clear()).catch(()=>{})}
async function ingresar(r){
 if(C&&C.id!==r.id){if(pendientes().length&&!confirm('En este dispositivo hay datos de otro usuario que no llegaron a guardarse. Si entrás, se pierden. ¿Seguimos?'))return false;await borrarLocal()}
 if(C)Object.assign(C,r);else{const suma=hayAlgo();C={...r,desde:0,syn:{},sub:[],borrar:[]};if(!suma)C.syn.base=huella(docsDe().base)}
 guardarC();tab='inicio';off=0;navigator.storage?.persist?.();
 await sync();if(C&&!S.nombre){S.nombre=C.nombre;save()}return true}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});addEventListener('online',()=>sync());setInterval(()=>{if(!document.hidden)sync()},60000);

/* pantallas */
const campo=(n,l,tipo,ac,ex='')=>`<label class="f">${l}<input name="${n}" type="${tipo}" autocomplete="${ac}" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="100" ${ex}></label>`;
const alta=()=>location.hash.match(/^#alta=([\w-]{20,})$/)?.[1];
function vEntrar(){const n=Object.keys(S.dias).length,a=alta();
 const nota=n&&!C?`<p class="aviso">${n===1?'El día que ya cargaste':'Los '+n+' días que ya cargaste'} en este dispositivo se ${n===1?'suma':'suman'} a tu usuario al entrar.</p>`:'';
 return `<header><div><h1>Aluma Fit</h1><p>Tu registro de cada día: qué comés, cuánto te movés y cuánto dormís.</p></div></header><main>${avisos()}${nota}${a?`<form class="pad" data-f="alta"><h2 style="margin-top:24px">Creá tu usuario</h2><p class="mini">Vas a ser el administrador: después podés crear usuarios para otros.</p><label class="f">Tu nombre<input name="n" maxlength="30" autocomplete="given-name" value="${esc(S.nombre||'')}"></label>${campo('user','Usuario','text','username')}${campo('c1','Contraseña <small>(8 o más caracteres)</small>','password','new-password')}${campo('c2','Repetí la contraseña','password','new-password')}<p class="err"></p><div class="btns"><button class="btn">Crear y entrar</button></div></form>`
 :`<form class="pad" data-f="entrar">${campo('user','Usuario','text','username',`value="${esc(C?.user||'')}"`)}${campo('c1','Contraseña','password','current-password')}<p class="err"></p><div class="btns"><button class="btn">Entrar</button></div><p class="mini" style="margin-top:16px">¿No tenés usuario o te olvidaste la contraseña? Pedísela al administrador.</p></form>`}</main>`}
const malaClave=(a,b)=>a.length<8?'La contraseña tiene que tener 8 caracteres o más.':a!==b?'Las dos contraseñas no coinciden.':'';
const usuarioDe=v=>v.trim().toLowerCase();
let lista=[];
Object.assign(A,{
 async finalizar(v,b){const k=dk(),d=dia(k);if(!hay(k)&&!d.agua)return toast('Todavía no cargaste nada en este día.');
  d.fin=true;if(!save(true))return;b.disabled=true;b.textContent='Guardando…';await sync();if(adentro()&&est==='ok'&&pendientes().length)await sync();if(!adentro())return;
  const ok=est==='ok'&&!pendientes().length,n=d.com.length,fila=(t,x)=>`<div class="linea"><p>${t}</p><p style="font-weight:400;text-align:right">${x||'<span class="mini">Sin cargar</span>'}</p></div>`;
  render();hoja(ok?'✓ Día cargado':'Día guardado en este dispositivo',`<p>${ok?'Quedó todo guardado en tu cuenta.':'Ahora no hay conexión con tu cuenta. Se sube solo cuando vuelva internet, no hace falta que lo cargues de nuevo.'}</p><p class="mini" style="margin:4px 0 8px">${larga(k)}</p>${fila('Comidas',n?esc([...new Set(d.com.map(c=>c.m))].sort().map(m=>MOM[m]).join(', ')):'')}${fila('Actividad',d.ej.length?esc(d.ej.map(e=>e.n+(e.min?' '+tiempo(e.min):'')).join(', ')):'')}${fila('Sueño',d.sueno?fmt(d.sueno,1)+' h':'')}${fila('Agua',d.agua?fmt(d.agua/1000,2)+' l':'')}${fila('Alcohol',d.alcohol?copas(d.alcohol):'Nada')}${fila('Centrum',d.centrum?'Tomada':'')}${d.wegovy?fila('Wegovy','Aplicada'):''}<div class="btns"><button class="btn" data-a="inicio">Listo</button><button class="btn s" data-a="cerrar">Seguir cargando</button></div>`)},
 miClave(){hoja('Cambiar contraseña',`<form data-f="miClave"><input type="text" autocomplete="username" value="${esc(C.user)}" hidden>${campo('v','Contraseña actual','password','current-password')}${campo('c1','Contraseña nueva <small>(8 o más caracteres)</small>','password','new-password')}${campo('c2','Repetí la nueva','password','new-password')}<p class="err"></p><div class="btns"><button class="btn">Guardar</button></div></form>`)},
 async salir(){await sync();if(!C)return;const p=pendientes().length;if(!confirm(p?'Hay cambios que todavía no se guardaron en tu cuenta, porque no hay conexión. Si salís ahora, se pierden. ¿Salir igual?':'¿Cerrar sesión en este dispositivo? Tus datos quedan guardados en tu cuenta.'))return;await api('POST','/salir',{}).catch(()=>{});await borrarLocal();render();scrollTo(0,0)},
 async usuarios(){hoja('Usuarios','<p class="vac">Cargando…</p>');try{lista=(await api('GET','/usuarios')).usuarios}catch(e){return hoja('Usuarios',`<p class="err">${esc(e.message)}</p>`)}
  if(dlg.open)hoja('Usuarios',`<p class="mini">Cada uno entra con su contraseña y ve solo lo suyo.</p>${lista.map(u=>`<button class="row" ${u.id===C.id?'disabled':`data-a="unUsuario" data-v="${esc(u.id)}"`}><span>${esc(u.nombre)}<small>${esc(u.user)}</small></span>${u.admin?'<span class="mini">Administrador</span>':'<b aria-hidden="true">›</b>'}</button>`).join('')}<div class="btns"><button class="btn" data-a="nuevoUsuario">Nuevo usuario</button></div>`)},
 nuevoUsuario(){hoja('Nuevo usuario',`<form data-f="nuevoUsuario" autocomplete="off"><label class="f">Nombre<input name="n" maxlength="30" autocomplete="off"></label>${campo('user','Usuario <small>(sin espacios ni acentos)</small>','text','off')}${campo('c1','Contraseña <small>(8 o más caracteres)</small>','text','off')}<p class="mini" style="margin-top:8px">Pasásela a esa persona. Después la puede cambiar desde Ajustes.</p><p class="err"></p><div class="btns"><button class="btn">Crear usuario</button></div></form>`)},
 unUsuario(v){const u=lista.find(x=>x.id===v);if(!u)return;ctx={u};hoja(u.nombre,`<p class="mini">Usuario: ${esc(u.user)}</p><form data-f="resetClave" autocomplete="off">${campo('c1','Contraseña nueva <small>(8 o más caracteres)</small>','text','off')}<p class="err"></p><div class="btns"><button class="btn">Cambiar contraseña</button><button type="button" class="btn d" data-a="borrarUsuario">Eliminar usuario</button></div></form>`)},
 async borrarUsuario(){const u=ctx.u;if(!confirm(`¿Eliminar a ${u.nombre}? Se borran también todos sus datos y fotos, y no se pueden recuperar.`))return;try{await api('DELETE','/usuarios/'+u.id);toast('Usuario eliminado');A.usuarios()}catch(e){toast(e.message)}}
});
const probar=async(f,fn)=>{const b=$('.btn',f),t=b.textContent;b.disabled=true;b.textContent='Un momento…';try{return await fn()}catch(e){return e.message}finally{b.disabled=false;b.textContent=t}};
Object.assign(F,{
 entrar:f=>probar(f,async()=>{const user=usuarioDe(f.user.value),c=f.c1.value;if(!user||!c)return'Completá usuario y contraseña.';if(!await ingresar(await api('POST','/entrar',{user,clave:await derivar(user,c)})))return'No entraste, y los datos siguen acá.'}),
 alta:f=>probar(f,async()=>{const user=usuarioDe(f.user.value),nombre=f.n.value.trim();if(!nombre)return'Falta tu nombre.';if(!/^[a-z0-9._-]{3,30}$/.test(user))return'El usuario va de 3 a 30 letras o números, sin espacios ni acentos.';const m=malaClave(f.c1.value,f.c2.value);if(m)return m;
  const r=await api('POST','/alta',{codigo:alta(),user,nombre,clave:await derivar(user,f.c1.value)});history.replaceState(null,'',location.pathname);S.nombre=nombre;await ingresar(r)}),
 miClave:f=>probar(f,async()=>{const m=malaClave(f.c1.value,f.c2.value);if(m)return m;await api('POST','/mi-clave',{vieja:await derivar(C.user,f.v.value),nueva:await derivar(C.user,f.c1.value)})}),
 nuevoUsuario:f=>probar(f,async()=>{const user=usuarioDe(f.user.value),nombre=f.n.value.trim();if(!nombre)return'Falta el nombre.';if(!/^[a-z0-9._-]{3,30}$/.test(user))return'El usuario va de 3 a 30 letras o números, sin espacios ni acentos.';if(f.c1.value.length<8)return'La contraseña tiene que tener 8 caracteres o más.';
  await api('POST','/usuarios',{user,nombre,clave:await derivar(user,f.c1.value)});
  hoja('Usuario creado',`<p><b>${esc(nombre)}</b> ya puede entrar en fit.alumapp.com.ar con el usuario <b>${esc(user)}</b> y la contraseña que le pusiste.</p><div class="btns"><a class="btn" style="display:grid;place-items:center;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`Hola ${nombre}, ya tenés usuario en Aluma Fit. Entrá en https://fit.alumapp.com.ar con el usuario ${user}. La contraseña te la paso aparte.`)}">Avisarle por WhatsApp</a><button class="btn s" data-a="usuarios">Ver usuarios</button></div>`);return false}),
 resetClave:f=>probar(f,async()=>{const u=ctx.u;if(f.c1.value.length<8)return'La contraseña tiene que tener 8 caracteres o más.';await api('PUT','/usuarios/'+u.id,{clave:await derivar(u.user,f.c1.value)})})
});
render();sync();
try{if(sessionStorage.getItem('act')){sessionStorage.removeItem('act');toast('App actualizada')}}catch(e){}
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
