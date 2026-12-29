'use strict';
const KEY='aluma-fit',$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=v=>{const n=parseFloat(String(v??'').trim().replace(',','.'));return Number.isFinite(n)?n:NaN};
const fmt=(n,d=0)=>(+n||0).toLocaleString('es-AR',{maximumFractionDigits:d,useGrouping:'always'});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const MOM=['Desayuno','Almuerzo','Merienda','Cena','Picoteo'];
const ACTI=['Caminata','Trote','Gimnasio','Correr','Bicicleta','Natación','Fútbol','Pádel','Yoga','Otra'];
const MED=[['cintura','Cintura'],['cadera','Cadera'],['pecho','Pecho'],['brazo','Brazo'],['pierna','Pierna']];
const BASE={agua:2500,sueno:7.5,corte:5};
/* los campos que ya no se usan (alimentos, recientes) se conservan por si vuelven las calorías */
const nuevo=()=>({v:1,perfil:{...BASE},dias:{},pesos:{},medidas:{},alimentos:[],habitos:['Caminar 30 minutos','Verduras en almuerzo y cena','Comer sentado, sin picar en la cocina','Estirar 10 minutos'].map(n=>({id:uid(),n})),recientes:[],backup:null,nombre:''});
let S,roto=false;
try{const t=localStorage.getItem(KEY);S=t?{...nuevo(),...JSON.parse(t)}:nuevo()}catch(e){S=nuevo();roto=true}
S.perfil={...BASE,...S.perfil};
const inicialDe=()=>{if(!S.inicial){const k=Object.keys(S.pesos).sort()[0];if(k)S.inicial={kg:S.pesos[k],d:k}}};inicialDe();
let tab='inicio',off=0,semOff=0;
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch(e){toast('No se pudo guardar. Revisá que no estés en modo privado.');return false}}
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,3200);const d=$('#dlg');(d.open?d:document.body).append(t)}

/* fotos: van en IndexedDB, porque localStorage es muy chico */
let dbp;const db=()=>dbp||=new Promise((ok,no)=>{const r=indexedDB.open('aluma-fit',1);r.onupgradeneeded=()=>r.result.createObjectStore('fotos');r.onsuccess=()=>ok(r.result);r.onerror=()=>{dbp=null;no(r.error)}});
const tx=async(modo,f)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('fotos',modo),r=f(t.objectStore('fotos'));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)})};
const ponerFoto=(id,buf)=>tx('readwrite',s=>s.put(buf,id)),leerFoto=id=>tx('readonly',s=>s.get(id)),sacarFoto=id=>tx('readwrite',s=>s.delete(id)),idsFotos=()=>tx('readonly',s=>s.getAllKeys());
const urls=new Map();
async function urlFoto(id){if(!urls.has(id)){const b=await leerFoto(id);if(!b)return null;if(!urls.has(id))urls.set(id,URL.createObjectURL(new Blob([b],{type:'image/jpeg'})))}return urls.get(id)}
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
const hay=k=>{const d=ver(k);return!!(d.com.length||d.ej.length||d.sueno||d.centrum)};
const minutos=k=>ver(k).ej.reduce((t,e)=>t+(e.min||0),0);
const ultPeso=()=>{const k=Object.keys(S.pesos).sort().pop();return k?S.pesos[k]:S.perfil.peso||''};
const tiempo=m=>m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'');
function racha(id){let k=hoy(),n=0;if(!ver(k).hab.includes(id))k=mas(k,-1);while(ver(k).hab.includes(id)){n++;k=mas(k,-1)}return n}

/* pantallas */
const IC={inicio:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',dia:'<path d="M5 5h14v15H5zM5 10h14M9 3v4M15 3v4"/>',plan:'<path d="M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14"/>',prog:'<path d="M4 4v16h16M8 15l4-5 3 3 5-7"/>',aj:'<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>'};
const CAM='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg>';
function render(){
 if(!S.nombre){$('#app').innerHTML=vEntrar();return}
 const V={inicio:vInicio,dia:vDia,plan:vPlan,prog:vProg,aj:vAj};
 $('#app').innerHTML='<main>'+V[tab]()+'</main><nav aria-label="Secciones"><div>'+[['inicio','Inicio'],['dia','Día'],['plan','Planilla'],['prog','Progreso'],['aj','Ajustes']].map(([k,n])=>`<button data-a="tab" data-v="${k}" ${tab===k?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>${n}</button>`).join('')+'</div></nav>';
 engancharGraficos();cargarFotos()}
const nav2=(a,t,fin)=>`<div class="dia"><button data-a="${a}" data-v="-1" aria-label="Anterior">‹</button><h1>${t}</h1><button data-a="${a}" data-v="1" aria-label="Siguiente" ${fin?'disabled':''}>›</button></div>`;
const inp=(n,l,v,ex='')=>`<label class="f">${l}<input name="${n}" inputmode="decimal" autocomplete="off" value="${v===undefined||v===null||v===''?'':esc(String(v).replace('.',','))}" ${ex}></label>`;
const foto=(id,alt)=>`<img data-foto="${esc(id)}" alt="${esc(alt)}">`;

function avisos(){
 const ios=/iPhone|iPad/.test(navigator.userAgent),app=navigator.standalone||matchMedia('(display-mode:standalone)').matches;let h='';
 if(roto)h+='<p class="aviso">Los datos guardados no se pudieron leer. Si tenés una copia, recuperala desde Ajustes antes de cargar algo.</p>';
 if(ios&&!app)h+='<p class="aviso"><b>Primero instalala.</b> En Safari tocá Compartir y después “Agregar a inicio”. Cargá todo desde ese ícono: lo que anotes en Safari no pasa solo a la app instalada.</p>';
 const dc=S.backup?(Date.now()-S.backup)/864e5:Object.keys(S.dias).length>=7?99:0;
 if(off===0&&dc>14)h+=`<div class="aviso">${S.backup?'Hace más de dos semanas que no guardás una copia de tus datos.':'Todavía no guardaste una copia de tus datos.'}<br><button class="lk" data-a="exportar">Guardar copia ahora</button></div>`;
 return h}
function vEntrar(){return `<header><div><h1>Aluma Fit</h1><p>Tu registro de cada día: qué comés, cuánto te movés y cuánto dormís.</p></div></header><main>${avisos()}<form class="pad" data-f="entrar"><label class="f" style="margin-top:24px;font-size:19px">¿Cómo te llamás?<input name="n" maxlength="30" autocomplete="given-name" autocapitalize="words" placeholder="Tu nombre"></label><p class="err"></p><div class="btns"><button class="btn">Entrar</button><button type="button" class="btn s" data-a="importar">Tengo una copia guardada</button></div></form></main>`}
const mayus=t=>t[0].toUpperCase()+t.slice(1);
const fechaLarga=k=>pd(k).toLocaleDateString('es-AR',{day:'numeric',month:'long',year:'numeric'});
const vCentrum=k=>{const on=!!ver(k).centrum;return`<button class="hab" data-a="centrum" data-v="${k}" aria-pressed="${on}"><span class="chk" aria-hidden="true">✓</span><span><b style="font-weight:600">${on?'Centrum tomada':'No olvidar tomar la Centrum'}</b><span class="mini" style="display:block">Complejo vitamínico</span></span></button>`};
function vTurno(){const t=S.turno,h=ymd(new Date()),n=t?Math.round((pd(t.d)-pd(h))/864e5):0;
 return `<section><div class="hd"><h2>Próximo turno con el médico</h2>${t?`<button class="lk" data-a="turno">${n<0?'Cargar otro':'Cambiar'}</button>`:''}</div>${!t?'<p class="vac">Todavía no lo cargaste.</p><button class="btn s" data-a="turno">Cargar turno</button>':`<p style="font-size:22px;font-weight:600;line-height:1.3">${larga(t.d)}${t.h?', '+esc(t.h)+' h':''}</p>${t.n?`<p style="overflow-wrap:anywhere">${esc(t.n)}</p>`:''}<p class="mini" style="margin-top:4px;font-size:16px">${n<0?'Este turno ya pasó.':n===0?'Es hoy.':n===1?'Es mañana.':`Faltan ${n} días.`}</p>`}</section>`}
function vInicio(){const p=S.inicial;
 return `<header><div><div class="hd"><h1 style="font-size:40px;overflow-wrap:anywhere">${esc(mayus(S.nombre))}</h1><button class="act" data-a="actualizar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-.7 4.5M20 4v7h-7"/></svg><span>Actualizar</span></button></div><p style="margin-top:4px">${larga(hoy())}</p></div></header>${avisos()}
 <section><div class="hd"><h2>Peso inicial</h2>${p?'<button class="lk" data-a="inicial">Cambiar</button>':''}</div>${p?`<p class="big">${fmt(p.kg,1)} kg</p><p class="mini" style="margin-top:6px;font-size:16px">${fechaLarga(p.d)}</p>`:'<p class="vac">Todavía no lo cargaste.</p><button class="btn s" data-a="inicial">Cargar peso inicial</button>'}</section>
 ${vTurno()}<section>${vCentrum(hoy())}</section>
 <section><button class="btn cargar" data-a="hoy">Cargar día</button></section>`}
function vDia(){
 const k=dk(),d=ver(k),m=S.perfil,h0=hoy();
 let h=`<header><div>${nav2('dia',off===0?'Hoy, '+pd(k).toLocaleDateString('es-AR',{day:'numeric',month:'long'}):larga(k),off>=0)}<div class="sem">${semana(lunes(k)).map(x=>`<button data-a="ir" data-v="${x}" class="${hay(x)?'con':''}" ${x===k?'aria-current="date"':''} ${x>h0?'disabled':''} aria-label="${larga(x)}${hay(x)?', con registro':''}">${'DLMMJVS'[pd(x).getDay()]}<b>${pd(x).getDate()}</b><i></i></button>`).join('')}</div></div></header>`;
 h+='<section><h2>Qué comiste</h2>'+MOM.map((n,i)=>`<div class="com"><div class="hd"><h3 style="font-size:17px;font-weight:600">${n}</h3><button class="mas" data-a="comida" data-v="${i}" aria-label="Agregar ${n}">+</button></div>${d.com.filter(x=>x.m===i).map(x=>`<button class="plato" data-a="verCom" data-v="${esc(x.id)}">${x.fotos?.length?`<span class="fotos">${x.fotos.map(f=>foto(f,x.n||n)).join('')}</span>`:''}${x.n?`<p>${esc(x.n)}</p>`:''}</button>`).join('')}</div>`).join('')+'</section>';
 h+=`<section><div class="hd"><h2>Actividad física</h2><button class="mas" data-a="act" aria-label="Agregar actividad">+</button></div>${d.ej.map(e=>`<button class="row" data-a="verAct" data-v="${esc(e.id)}"><span>${esc(e.n)}${detAct(e)?`<small>${esc(detAct(e))}</small>`:''}</span>${e.min?`<b>${tiempo(e.min)}</b>`:''}</button>`).join('')||'<p class="vac">Sin actividad cargada.</p>'}</section>
 <section>${vCentrum(k)}</section>
 <section><h2>Sueño y agua</h2>
 <div class="linea"><div><p>Horas de sueño</p><p class="mini">La noche anterior</p></div><div class="step"><button class="mas" data-a="sueno" data-v="-0.5" aria-label="Media hora menos" ${d.sueno?'':'disabled'}>−</button><b>${d.sueno?fmt(d.sueno,1)+' h':'Cargar'}</b><button class="mas" data-a="sueno" data-v="0.5" aria-label="Media hora más">+</button></div></div>
 <div class="linea"><div><p>Agua</p><p class="mini">De a un vaso</p></div><div class="step"><button class="mas" data-a="agua" data-v="-250" aria-label="Sacar un vaso" ${d.agua?'':'disabled'}>−</button><b>${fmt(d.agua/1000,2)} l</b><button class="mas" data-a="agua" data-v="250" aria-label="Sumar un vaso de 250 ml">+</button></div></div></section>
 <section><div class="hd"><h2>Hábitos</h2><button class="lk" data-a="habitos">Editar</button></div>${S.habitos.map(x=>{const on=d.hab.includes(x.id),n=racha(x.id);return`<button class="hab" data-a="hab" data-v="${esc(x.id)}" aria-pressed="${on}"><span class="chk" aria-hidden="true">✓</span><span>${esc(x.n)}</span>${n>1?`<span class="mini">${n} días seguidos</span>`:''}</button>`}).join('')||'<p class="vac">Agregá el primero desde Editar.</p>'}</section>`;
 return h}
const detAct=e=>e.ser?e.ser.map(s=>`${s[0]}${s[1]?' × '+fmt(s[1],1)+' kg':' reps'}`).join(', '):e.nota||'';

function vPlan(){
 const l=mas(lunes(hoy()),semOff*7),ds=semana(l).filter(x=>x<=hoy()),su=ds.map(x=>ver(x).sueno).filter(Boolean),mi=ds.reduce((t,x)=>t+minutos(x),0);
 return `<header><div>${nav2('sem',semOff===0?'Esta semana':'Del '+corta(l)+' al '+corta(mas(l,6)),semOff>=0)}<p>${tiempo(mi)} de actividad${su.length?` y ${fmt(su.reduce((a,b)=>a+b,0)/su.length,1)} h de sueño por noche`:''}</p></div></header><section>${ds.reverse().map(x=>{const d=ver(x),fs=d.com.slice().sort((a,b)=>a.m-b.m).flatMap(c=>c.fotos||[]);
  return`<button class="fila" data-a="ir" data-v="${x}"><h3>${larga(x)}</h3>${fs.length?`<span class="tira">${fs.slice(0,10).map(f=>foto(f,'Comida')).join('')}</span>`:''}${hay(x)?MOM.map((n,i)=>{const t=d.com.filter(c=>c.m===i);return t.length?`<p><span class="mini">${n}:</span> ${esc(t.map(c=>c.n||'con foto').join(', '))}</p>`:''}).join('')+(d.ej.length?`<p><span class="mini">Actividad:</span> ${esc(d.ej.map(e=>e.n+(e.min?' '+tiempo(e.min):'')).join(', '))}</p>`:'')+(d.sueno?`<p><span class="mini">Sueño:</span> ${fmt(d.sueno,1)} h</p>`:'')+(d.centrum?'<p><span class="mini">Centrum:</span> tomada</p>':''):'<p class="mini">Sin registro. Tocá para completarlo.</p>'}</button>`}).join('')}</section>`}

/* gráficos: una sola serie por gráfico */
let G=[];
function linea(pts,u,d){const W=340,H=170,L=38,R=10,T=26,B=24,vs=pts.map(p=>p[1]);let a=Math.min(...vs),b=Math.max(...vs);const pdg=Math.max((b-a)*.2,.5);a-=pdg;b+=pdg;
 const t0=+pd(pts[0][0]),t1=+pd(pts.at(-1)[0]),X=k=>t1===t0?(L+W-R)/2:L+(pd(k)-t0)/(t1-t0)*(W-L-R),Y=v=>T+(b-v)/(b-a)*(H-T-B),id=G.length;
 G.push(pts.map(p=>({x:X(p[0]),t:`${corta(p[0])}: ${fmt(p[1],1)} ${u}`,cu:1})));
 return `<figure data-g="${id}"><svg class="gr" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(d)}">${[a+(b-a)*.1,(a+b)/2,b-(b-a)*.1].map(v=>`<line class="ax" x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end">${fmt(v,1)}</text>`).join('')}
 <path class="ln" d="${pts.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join('')}"/>${pts.length<25?pts.map(p=>`<circle class="pt" r="4.5" cx="${X(p[0])}" cy="${Y(p[1])}"/>`).join(''):''}
 ${t1===t0?`<text x="${X(pts[0][0])}" y="${H-6}" text-anchor="middle">${corta(pts[0][0])}</text>`:`<text x="${L}" y="${H-6}">${corta(pts[0][0])}</text><text x="${W-R}" y="${H-6}" text-anchor="end">${corta(pts.at(-1)[0])}</text>`}</svg></figure>${tabla(pts.slice().reverse(),u)}`}
function barras(pts,meta,u,d){const W=340,H=170,L=38,R=10,T=26,B=24,mx=Math.max(meta,...pts.map(p=>p[1]))*1.05||1,tope=meta||Math.max(...pts.map(p=>p[1])),Y=v=>H-B-v/mx*(H-T-B),w=(W-L-R)/pts.length,bw=Math.min(24,w-4);
 G.push(pts.map((p,i)=>({x:L+w*(i+.5),t:`${corta(p[0])}: ${p[1]?fmt(p[1],1)+' '+u:'sin datos'}`})));
 const br=(p,i)=>{if(!p[1])return'';const x=L+w*(i+.5)-bw/2,y=Y(p[1]),h=H-B-y,r=Math.min(4,h);return`<path class="ba" d="M${x} ${H-B}v${-(h-r)}q0 ${-r} ${r} ${-r}h${bw-2*r}q${r} 0 ${r} ${r}v${h-r}z"/>`};
 return `<figure data-g="${G.length-1}"><svg class="gr" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(d)}"><line class="ax" x1="${L}" x2="${W-R}" y1="${H-B}" y2="${H-B}"/>${pts.map(br).join('')}<line class="${meta?'ob':'ax'}" x1="${L}" x2="${W-R}" y1="${Y(tope)}" y2="${Y(tope)}"/><text x="${L-6}" y="${Y(tope)+4}" text-anchor="end">${fmt(tope,1)}</text><text x="${L-6}" y="${H-B+4}" text-anchor="end">0</text>
 ${pts.map((p,i)=>(pts.length-1-i)%3?'':`<text x="${L+w*(i+.5)}" y="${H-6}" text-anchor="middle">${corta(p[0])}</text>`).join('')}</svg></figure>${meta?'<p class="mini">La línea punteada es tu meta.</p>':''}${tabla(pts.filter(p=>p[1]).reverse(),u)}`}
const tabla=(pts,u)=>`<details><summary>Ver los números</summary><table><tr><th>Fecha</th><th>Valor</th></tr>${pts.map(p=>`<tr><td>${corta(p[0])}</td><td>${fmt(p[1],1)} ${u}</td></tr>`).join('')}</table></details>`;
function engancharGraficos(){$$('figure[data-g]').forEach(f=>{const pts=G[+f.dataset.g],s=$('svg',f);if(!pts)return;
 const go=e=>{const r=s.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*340,p=pts.reduce((a,b)=>Math.abs(b.x-x)<Math.abs(a.x-x)?b:a);fin();const t=document.createElement('div');t.className='tip';t.textContent=p.t;f.append(t);const h=t.offsetWidth/2;t.style.left=Math.max(h,Math.min(r.width-h,p.x/340*r.width))+'px';
  if(p.cu){const l=document.createElementNS('http://www.w3.org/2000/svg','line');l.setAttribute('class','cu');for(const[a,b]of[['x1',p.x],['x2',p.x],['y1',26],['y2',146]])l.setAttribute(a,b);s.prepend(l)}},
 fin=()=>{$('.tip',f)?.remove();$('.cu',s)?.remove()};
 s.addEventListener('pointerdown',go);s.addEventListener('pointermove',go);s.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')fin()})})}
let medSel='cintura';
function vProg(){
 G=[];const ps=Object.entries(S.pesos).sort((a,b)=>a[0]<b[0]?-1:1),u14=[...Array(14)].map((_,i)=>mas(hoy(),i-13)),act=ps.at(-1)?.[1],dif=ps.length>1?act-ps[0][1]:0;
 const mi=u14.map(k=>[k,minutos(k)]),su=u14.map(k=>[k,ver(k).sueno||0]),cs=su.filter(x=>x[1]),me=Object.entries(S.medidas).filter(x=>x[1][medSel]).map(x=>[x[0],x[1][medSel]]).sort((a,b)=>a[0]<b[0]?-1:1);
 return `<header><div><h1>Progreso</h1>${act?`<p class="big" style="margin-top:14px">${fmt(act,1)} kg</p><p style="margin-bottom:0">${ps.length>1?(Math.abs(dif)<.05?'Igual que':fmt(Math.abs(dif),1)+' kg '+(dif<0?'menos':'más')+' que')+' el '+corta(ps[0][0]):'Peso actual'}</p>`:'<p>Actividad, sueño, peso y medidas.</p>'}</div></header>
 <section><h2>Actividad, últimos 14 días</h2>${mi.some(x=>x[1])?`<p class="mini">${mi.filter(x=>x[1]).length} días con actividad, ${tiempo(mi.reduce((t,x)=>t+x[1],0))} en total.</p>${barras(mi,0,'min','Minutos de actividad por día')}`:'<p class="vac">Aparece cuando cargues actividad.</p>'}</section>
 <section><h2>Sueño, últimos 14 días</h2>${cs.length?`<p class="mini">Promedio: ${fmt(cs.reduce((t,x)=>t+x[1],0)/cs.length,1)} horas.</p>${barras(su,S.perfil.sueno,'h','Horas de sueño por día')}`:'<p class="vac">Aparece cuando cargues las horas.</p>'}</section>
 <section><div class="hd"><h2>Peso</h2><button class="lk" data-a="peso">Cargar peso</button></div>${ps.length?linea(ps,'kg','Evolución del peso'):'<p class="vac">Es opcional. Con una vez por semana alcanza.</p>'}</section>
 <section><div class="hd"><h2>Medidas</h2><button class="lk" data-a="medidas">Cargar medidas</button></div><div class="chips">${MED.map(([k,n])=>`<button data-a="med" data-v="${k}" aria-pressed="${medSel===k}">${n}</button>`).join('')}</div>${me.length?linea(me,'cm','Evolución de '+medSel):'<p class="vac">Sin datos todavía.</p>'}</section>`}
function vAj(){const p=S.perfil;
 return `<header><div><h1>Ajustes</h1></div></header>
 <section><h2>Copia de seguridad</h2><p class="mini">Tus datos y tus fotos están solo en este teléfono. Guardá una copia de vez en cuando, en Archivos o iCloud, por si lo cambiás. ${S.backup?'Última copia: '+new Date(S.backup).toLocaleDateString('es-AR')+'.':''}</p><div class="btns" style="grid-template-columns:1fr 1fr"><button class="btn" data-a="exportar">Guardar copia</button><button class="btn s" data-a="importar">Recuperar copia</button></div></section>
 <section><h2>Usuario y horarios</h2><form data-f="ajustes"><label class="f">Tu nombre<input name="n" maxlength="30" value="${esc(S.nombre)}"></label><label class="f">A qué hora termina tu día<select name="corte">${[0,1,2,3,4,5,6,7,8].map(h=>`<option value="${h}" ${h===p.corte?'selected':''}>${h?h+' de la mañana':'Medianoche'}</option>`).join('')}</select></label><p class="mini" style="margin-top:6px">Lo que cargues antes de esa hora cuenta para el día anterior. Sirve para las noches de trabajo.</p>${inp('sueno','Horas de sueño que buscás',p.sueno)}<p class="err"></p><div class="btns"><button class="btn s">Guardar ajustes</button></div></form></section>`}

/* hojas */
const dlg=$('#dlg');
function hoja(t,b){const q=$('#toast');document.body.append(q);dlg.innerHTML=`<div class="sh"><div class="top"><h2 id="dt">${esc(t)}</h2><button class="x" data-a="cerrar" aria-label="Cerrar">✕</button></div>${b}</div>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
const cerrar=()=>{if(dlg.open)dlg.close()};
dlg.addEventListener('close',()=>{document.body.append($('#toast'));(ctx.fotos||[]).forEach(f=>f.url&&URL.revokeObjectURL(f.url));ctx={}});
dlg.addEventListener('click',e=>{if(e.target===dlg)cerrar()});
let ctx={};
const btnEl=(e,a)=>e?`<button type="button" class="btn d" data-a="${a}">Eliminar</button>`:'';
function hojaCom(m,e){ctx={m,e,k:dk(),fotos:(e?.fotos||[]).map(id=>({id})),n:0};
 hoja(e?'Editar '+MOM[m].toLowerCase():MOM[m],`<form data-f="comida"><button type="button" class="btn s sac" data-a="sacar">${CAM}<span>Sacar o elegir foto</span></button><div class="edi" id="edi"></div><label class="f">Qué comiste<textarea name="n" maxlength="500" placeholder="Milanesa con ensalada">${esc(e?.n||'')}</textarea></label><p class="err"></p><div class="btns"><button class="btn">Guardar</button>${btnEl(e,'borrarCom')}</div></form>`);pintarFotos()}
function pintarFotos(){const h=$('#edi');if(!h)return;h.innerHTML=ctx.fotos.map((f,i)=>`<div><img ${f.url?`src="${f.url}"`:`data-foto="${esc(f.id)}"`} alt="Foto ${i+1}"><button type="button" class="x" data-a="quitarFoto" data-v="${i}" aria-label="Quitar foto ${i+1}">✕</button></div>`).join('');cargarFotos()}
function hojaAct(e){const otra=e&&!ACTI.slice(0,-1).includes(e.n);ctx={e,k:dk(),tipo:e?(otra?'Otra':e.n):null};
 hoja(e?'Editar actividad':'Actividad física',`<form data-f="act"><p style="font-weight:500">Qué hiciste</p><div class="chips" id="tipos">${ACTI.map(t=>`<button type="button" data-a="tipo" data-v="${t}" aria-pressed="${ctx.tipo===t}">${t}</button>`).join('')}</div><label class="f" id="cual" ${otra?'':'hidden'}>Cuál<input name="cual" maxlength="60" autocomplete="off" value="${otra?esc(e.n):''}"></label><p style="font-weight:500;margin-top:18px">Cuánto tiempo</p><div class="chips">${[15,30,45,60,90].map(x=>`<button type="button" data-a="min" data-v="${x}" aria-pressed="${e?.min===x}">${tiempo(x)}</button>`).join('')}</div>${inp('min','Minutos',e?.min)}<label class="f">Nota <small>(opcional)</small><input name="nota" maxlength="200" autocomplete="off" placeholder="Piernas, 5 km, en la costa" value="${esc(e?detAct(e):'')}"></label><p class="err"></p><div class="btns"><button class="btn">Guardar</button>${btnEl(e,'borrarAct')}</div></form>`)}
function hojaHab(){hoja('Hábitos',`${S.habitos.map(x=>`<div class="row"><span>${esc(x.n)}</span><button class="x" data-a="borrarHab" data-v="${esc(x.id)}" aria-label="Eliminar ${esc(x.n)}">✕</button></div>`).join('')}<form data-f="habito"><label class="f">Hábito nuevo<input name="n" maxlength="60" placeholder="Leer antes de dormir"></label><p class="err"></p><div class="btns"><button class="btn">Agregar</button></div></form>`)}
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
 if(!d)throw 0;S={...nuevo(),...d};S.perfil={...BASE,...S.perfil};inicialDe();if(!save())return false;roto=false;
 const u=usadas(S);for(const id of await idsFotos())if(!u.has(id))await sacarFoto(id);return true}

/* acciones */
const A={
 cerrar,tab(v){tab=v;off=0;semOff=0;render();scrollTo(0,0)},
 dia(v){off=Math.min(0,off+ +v);render();scrollTo(0,0)},
 sem(v){semOff=Math.min(0,semOff+ +v);render();scrollTo(0,0)},
 ir(v){off=Math.min(0,Math.round((pd(v)-pd(hoy()))/864e5));tab='dia';render();scrollTo(0,0)},
 agua(v){const d=dia(dk());d.agua=Math.max(0,d.agua+ +v);save();render()},
 sueno(v){const d=dia(dk());d.sueno=d.sueno?Math.min(16,Math.max(0,d.sueno+ +v))||null:S.perfil.sueno;save();render()},
 hab(v){const d=dia(dk());d.hab=d.hab.includes(v)?d.hab.filter(x=>x!==v):[...d.hab,v];save();render()},
 habitos:hojaHab,borrarHab(v){S.habitos=S.habitos.filter(x=>x.id!==v);save();render();hojaHab()},
 comida(v){hojaCom(+v)},hoy(){off=0;tab='dia';render();scrollTo(0,0)},verCom(v){const e=ver(dk()).com.find(c=>c.id===v);if(e)hojaCom(e.m,e)},
 sacar(){const c=ctx,i=document.createElement('input');i.type='file';i.hidden=true;$$('body>input[type=file]').forEach(x=>x.remove());document.body.append(i);i.accept='image/*';i.multiple=true;i.onchange=async()=>{
  const fs=[...i.files].slice(0,6-c.fotos.length);if(!fs.length){if(i.files.length)toast('Hasta 6 fotos por comida.');return}
  c.n++;const s=$('.sac span',dlg);if(s)s.textContent='Preparando foto…';
  for(const f of fs)try{const buf=await achicar(f);if(c!==ctx)return;c.fotos.push({id:uid(),buf,url:URL.createObjectURL(new Blob([buf],{type:'image/jpeg'}))})}catch(e){if(c===ctx)toast('Esa foto no se pudo leer. Probá con otra.')}
  c.n--;if(c!==ctx)return;if(!c.n){const s=$('.sac span',dlg);if(s)s.textContent='Sumar otra foto'}pintarFotos()};i.click()},
 quitarFoto(v){const[f]=ctx.fotos.splice(+v,1);if(f?.url)URL.revokeObjectURL(f.url);pintarFotos()},
 borrarCom(){if(!confirm('¿Eliminar esta comida y sus fotos?'))return;const{e,k}=ctx,d=dia(k);d.com=d.com.filter(x=>x.id!==e.id);if(save())(e.fotos||[]).forEach(f=>sacarFoto(f).catch(()=>{}));cerrar();render();toast('Eliminado')},
 act(){hojaAct()},verAct(v){const e=ver(dk()).ej.find(x=>x.id===v);if(e)hojaAct(e)},
 tipo(v){ctx.tipo=v;$$('#tipos button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));$('#cual').hidden=v!=='Otra'},
 min(v){$('[name=min]',dlg).value=v;minSel()},
 borrarAct(){const{e,k}=ctx,d=dia(k);d.ej=d.ej.filter(x=>x.id!==e.id);save();cerrar();render();toast('Eliminado')},
 peso(){hoja('Cargar peso',`<form data-f="peso"><div class="g2">${inp('kg','Peso en kg',ultPeso())}<label class="f">Fecha<input type="date" name="d" max="${hoy()}" value="${hoy()}"></label></div><p class="err"></p><div class="btns"><button class="btn">Guardar</button></div></form>`)},
 async actualizar(v,b){b.disabled=true;$('span',b).textContent='Buscando…';
  try{const x=await fetch('./',{cache:'reload'});if(!x.ok)throw 0;const js=(await x.text()).match(/app\.js\?v=\d+/);if(!js)throw 0;if(!(await fetch(js[0],{cache:'reload'})).ok)throw 0;const w=await navigator.serviceWorker?.getRegistration();w?.update().catch(()=>{});
   try{sessionStorage.setItem('act','1')}catch(e){}location.reload()}
  catch(e){b.disabled=false;$('span',b).textContent='Actualizar';toast('No se pudo actualizar. Fijate si tenés internet.')}},
 centrum(v){const d=dia(v);d.centrum=!d.centrum;save();render()},
 turno(){const t=S.turno&&S.turno.d>=ymd(new Date())?S.turno:null;hoja('Turno con el médico',`<form data-f="turno"><div class="g2"><label class="f">Día<input type="date" name="d" min="${ymd(new Date())}" value="${t?.d||''}"></label><label class="f">Hora<input type="time" name="h" value="${esc(t?.h||'')}"></label></div><label class="f">Médico o lugar <small>(opcional)</small><input name="n" maxlength="80" autocomplete="off" value="${esc(t?.n||'')}"></label><p class="err"></p><div class="btns"><button class="btn">Guardar</button>${btnEl(t,'borrarTurno')}</div></form>`)},
 borrarTurno(){S.turno=null;save();cerrar();render();toast('Eliminado')},
 inicial(){const p=S.inicial;hoja('Peso inicial',`<form data-f="inicial"><div class="g2">${inp('kg','Peso en kg',p?.kg)}<label class="f">Qué día te pesaste<input type="date" name="d" max="${hoy()}" value="${p?.d||hoy()}"></label></div><p class="err"></p><div class="btns"><button class="btn">Guardar</button></div></form>`)},
 medidas(){const a=S.medidas[hoy()]||{};hoja('Cargar medidas',`<p class="mini">En centímetros. Completá solo las que quieras seguir.</p><form data-f="medidas"><div class="g2">${MED.map(([k,n])=>inp(k,n,a[k])).join('')}</div><p class="err"></p><div class="btns"><button class="btn">Guardar</button></div></form>`)},
 med(v){medSel=v;render()},
 async exportar(){toast('Preparando la copia…');try{const p=[JSON.stringify(S)+'\n'];for(const id of usadas(S)){const b=await leerFoto(id);if(b)p.push(new Blob([JSON.stringify({id,d:await a64(b)})+'\n']))}
   copia=new File(p,`aluma-fit-${hoy()}.json`,{type:'application/json'})}catch(e){return toast('No se pudo preparar la copia. Probá de nuevo.')}
  hoja('Copia lista',`<p>Incluye ${Object.keys(S.dias).length} días y ${usadas(S).size} fotos (${fmt(Math.max(.1,copia.size/1e6),1)} MB).</p><div class="btns"><button class="btn" data-a="bajar">Guardar archivo</button></div>`)},
 async bajar(){try{if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[copia]}))await navigator.share({files:[copia]});else{const a=document.createElement('a');a.href=URL.createObjectURL(copia);a.download=copia.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}}catch(e){if(e.name!=='AbortError')toast('No se pudo guardar la copia. Probá de nuevo.');return}
  S.backup=Date.now();save();cerrar();render();toast('Copia guardada')},
 importar(){const i=document.createElement('input');i.type='file';i.hidden=true;$$('body>input[type=file]').forEach(x=>x.remove());document.body.append(i);i.accept='.json,application/json';i.onchange=async()=>{if(!i.files[0])return;try{if(await restaurar(i.files[0])){render();toast('Datos recuperados')}}catch(e){render();toast('Esa copia no se pudo leer completa. Tus datos de ahora siguen igual.')}};i.click()}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)A[b.dataset.a]?.(b.dataset.v,b)});
document.addEventListener('input',e=>{if(e.target.name==='min')minSel()});

const r=(v,a,b)=>v>=a&&v<=b;
const F={
 async comida(f){const c=ctx,n=f.n.value.trim();if(c.n)return'Esperá un segundo, se está preparando la foto.';if(!n&&!c.fotos.length)return'Poné una foto o escribí qué comiste.';
  try{for(const x of c.fotos)if(x.buf){await ponerFoto(x.id,x.buf);delete x.buf}}catch(e){return'No se pudo guardar la foto. Fijate si el teléfono tiene espacio y probá de nuevo.'}
  const d=dia(c.k),ids=c.fotos.map(x=>x.id);if(c.e){const v=c.e.fotos||[];d.com=d.com.map(x=>x.id===c.e.id?{...x,n,fotos:ids}:x);if(save())v.filter(x=>!ids.includes(x)).forEach(x=>sacarFoto(x).catch(()=>{}))}else d.com.push({id:uid(),m:c.m,n,fotos:ids});navigator.storage?.persist?.()},
 act(f){const n=ctx.tipo==='Otra'?f.cual.value.trim():ctx.tipo,min=Math.round(num(f.min.value));if(!ctx.tipo)return'Elegí qué hiciste.';if(!n)return'Escribí cuál fue la actividad.';if(!r(min,1,900))return'Poné cuántos minutos.';
  const x={id:ctx.e?.id||uid(),t:'c',n,min,nota:f.nota.value.trim()},d=dia(ctx.k);if(ctx.e)d.ej=d.ej.map(y=>y.id===x.id?x:y);else d.ej.push(x)},
 peso(f){const v=num(f.kg.value),d=f.d.value;if(!r(v,35,300))return'Revisá el peso: va en kilos.';if(!d||d>hoy())return'Elegí una fecha hasta hoy.';S.pesos[d]=v;inicialDe()},
 turno(f){const d=f.d.value;if(!d||d<ymd(new Date()))return'Elegí el día del turno, de hoy en adelante.';S.turno={d,h:f.h.value,n:f.n.value.trim()}},
 inicial(f){const v=num(f.kg.value),d=f.d.value,p=S.inicial;if(!r(v,35,300))return'Revisá el peso: va en kilos.';if(!d||d>hoy())return'Elegí una fecha hasta hoy.';if(p&&S.pesos[p.d]===p.kg)delete S.pesos[p.d];S.pesos[d]=v;S.inicial={kg:v,d}},
 medidas(f){const o={...S.medidas[hoy()]};for(const[k,n]of MED){if(!f[k].value.trim()){delete o[k];continue}const v=num(f[k].value);if(!r(v,10,250))return`Revisá ${n.toLowerCase()}: va en centímetros.`;o[k]=v}if(!Object.keys(o).length)return'Completá al menos una medida.';S.medidas[hoy()]=o},
 entrar(f){const n=f.n.value.trim();if(!n)return'Escribí tu nombre para entrar.';S.nombre=n;tab='inicio';navigator.storage?.persist?.()},
 ajustes(f){const n=f.n.value.trim();if(!n)return'El nombre no puede quedar vacío.';const s=num(f.sueno.value);if(!r(s,4,12))return'Las horas de sueño van entre 4 y 12.';S.nombre=n;S.perfil.sueno=s;S.perfil.corte=+f.corte.value},
 habito(f){const n=f.n.value.trim();if(!n)return'Escribí el hábito.';S.habitos.push({id:uid(),n});save();render();hojaHab();return false}
};
let ocupado=false;
document.addEventListener('submit',async e=>{e.preventDefault();if(ocupado)return;ocupado=true;try{const f=e.target,m=await F[f.dataset.f](f);if(m){$('.err',f).textContent=m;return}if(m===false)return;const ok=save();cerrar();render();if(ok)toast(f.dataset.f==='entrar'?'¡Listo, '+S.nombre+'!':'Guardado')}finally{ocupado=false}});
let ult=hoy();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ult!==hoy()){ult=hoy();if(!dlg.open){off=0;semOff=0;render()}}});
render();
try{if(sessionStorage.getItem('act')){sessionStorage.removeItem('act');toast('App actualizada')}}catch(e){}
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
