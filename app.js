'use strict';
const KEY='aluma-fit',$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=v=>{const n=parseFloat(String(v??'').trim().replace(',','.'));return Number.isFinite(n)?n:NaN};
const fmt=(n,d=0)=>(+n||0).toLocaleString('es-AR',{maximumFractionDigits:d,useGrouping:'always'});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const MOM=['Desayuno','Almuerzo','Merienda','Cena','Picoteo'];
const MED=[['cintura','Cintura'],['cadera','Cadera'],['pecho','Pecho'],['brazo','Brazo'],['pierna','Pierna']];
const ACT=[[1.2,'Casi todo el día sentado'],[1.375,'De pie buena parte del día'],[1.55,'De pie todo el día, o entreno 3 a 5 veces por semana'],[1.725,'Trabajo físico y además entreno casi todos los días']];
const OBJ={bajar:'Bajar grasa y ganar músculo',mantener:'Mantener el peso y comer ordenado',subir:'Ganar músculo y subir de peso'};
const nuevo=()=>({v:1,perfil:null,dias:{},pesos:{},medidas:{},alimentos:[],habitos:['Caminar 30 minutos','Verduras en almuerzo y cena','Comer sentado, sin picar en la cocina','Estirar 10 minutos'].map(n=>({id:uid(),n})),recientes:[],backup:null});
let S,roto=false;
try{const t=localStorage.getItem(KEY);S=t?{...nuevo(),...JSON.parse(t)}:nuevo()}catch(e){S=nuevo();roto=true}
let tab='hoy',off=0;
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch(e){toast('No se pudo guardar. Revisá que no estés en modo privado.');return false}}
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,3200)}

/* fechas: el día cambia a la hora de corte, no a medianoche */
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const pd=k=>{const[a,b,c]=k.split('-');return new Date(+a,b-1,+c,12)};
const mas=(k,n)=>{const d=pd(k);d.setDate(d.getDate()+n);return ymd(d)};
const hoy=()=>{const d=new Date();d.setHours(d.getHours()-(S.perfil?.corte??5));return ymd(d)};
const dk=()=>mas(hoy(),off);
const corta=k=>{const d=pd(k);return d.getDate()+'/'+(d.getMonth()+1)};
const larga=k=>{const s=pd(k).toLocaleDateString('es-AR',{weekday:'long',day:'numeric',month:'long'});return s[0].toUpperCase()+s.slice(1)};
const ver=k=>({com:[],ej:[],agua:0,sueno:null,hab:[],...S.dias[k]});
const dia=k=>S.dias[k]=ver(k);
const suma=k=>ver(k).com.reduce((t,x)=>({k:t.k+x.k,p:t.p+x.p,c:t.c+x.c,g:t.g+x.g}),{k:0,p:0,c:0,g:0});
const ultPeso=()=>{const k=Object.keys(S.pesos).sort().pop();return k?S.pesos[k]:S.perfil?.peso||75};

/* metas: Mifflin-St Jeor, déficit moderado y con piso */
function calc(p,peso){
 const bmr=10*peso+6.25*p.altura-5*p.edad+(p.sexo==='m'?5:-161),m=p.altura/100,imc=peso/(m*m);
 const gasto=bmr*p.act;let f=p.obj==='bajar'?.85:p.obj==='subir'?1.08:1,nota='';
 if(p.obj==='bajar'&&imc<20){f=1;nota='Con tu peso y altura no conviene comer de menos, así que la meta es de mantenimiento.'}
 const kcal=Math.round(Math.max(gasto*f,p.sexo==='m'?1500:1200)/10)*10;
 const prot=Math.round(Math.min(peso,27*m*m)*1.6/5)*5;
 return{kcal,prot,gasto:Math.round(gasto/10)*10,nota}}
function metas(){const p=S.perfil,a=calc(p,ultPeso()),kcal=p.kcalManual||a.kcal,prot=p.protManual||a.prot,g=Math.round(kcal*.3/9);
 return{kcal,prot,g,c:Math.max(0,Math.round((kcal-prot*4-g*9)/4)),agua:p.agua,sueno:p.sueno,nota:a.nota,auto:a}}
function racha(id){let k=hoy(),n=0;if(!ver(k).hab.includes(id))k=mas(k,-1);while(ver(k).hab.includes(id)){n++;k=mas(k,-1)}return n}
const todos=()=>[...S.alimentos,...ALIMENTOS];
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');

/* pantallas */
const IC={hoy:'<path d="M4 11h16M4 11a8 8 0 0 0 16 0M9 20h6M9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4"/>',ej:'<path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12"/>',prog:'<path d="M4 4v16h16M8 15l4-5 3 3 5-7"/>',aj:'<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>'};
function render(){
 if(!S.perfil){$('#app').innerHTML=bienvenida();return}
 const V={hoy:vHoy,ej:vEj,prog:vProg,aj:vAj};
 $('#app').innerHTML='<main>'+V[tab]()+'</main><nav aria-label="Secciones"><div>'+[['hoy','Hoy'],['ej','Ejercicio'],['prog','Progreso'],['aj','Ajustes']].map(([k,n])=>`<button data-a="tab" data-v="${k}" ${tab===k?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>${n}</button>`).join('')+'</div></nav>';
 engancharGraficos()}
const nomDia=()=>off===0?'Hoy':off===-1?'Ayer':larga(dk());
const cabDia=()=>`<div class="dia"><button data-a="dia" data-v="-1" aria-label="Día anterior">‹</button><h1>${nomDia()}</h1><button data-a="dia" data-v="1" aria-label="Día siguiente" ${off>=0?'disabled':''}>›</button></div>`;
const bar=(v,m)=>`<div class="bar"><i style="width:${Math.min(100,m?v/m*100:0)}%"></i></div>`;

function bienvenida(){
 const ios=/iPhone|iPad/.test(navigator.userAgent),app=navigator.standalone||matchMedia('(display-mode:standalone)').matches;
 return `<header><div><h1>Aluma Fit</h1><p>Contame lo básico y te calculo las metas del día.</p></div></header><main>
 ${roto?'<p class="aviso">Los datos guardados no se pudieron leer. Si tenés una copia, recuperala antes de empezar.</p>':''}
 ${ios&&!app?'<p class="aviso"><b>Primero instalala.</b> En Safari tocá Compartir y después “Agregar a inicio”. Abrila desde ese ícono y completá los datos ahí: lo que cargues en Safari no pasa solo a la app instalada.</p>':''}
 <form class="pad" data-f="perfil">${camposPerfil({sexo:'m',act:1.55,obj:'bajar',agua:2500,sueno:7.5,corte:5})}<p class="err"></p><div class="btns"><button class="btn">Empezar</button><button type="button" class="btn s" data-a="importar">Tengo una copia guardada</button></div></form></main>`}
const inp=(n,l,v,ex='')=>`<label class="f">${l}<input name="${n}" inputmode="decimal" autocomplete="off" value="${v===undefined||v===null||v===''?'':esc(String(v).replace('.',','))}" ${ex}></label>`;
const sel=(n,l,ops,v)=>`<label class="f">${l}<select name="${n}">${ops.map(([k,t])=>`<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
const camposPerfil=p=>`<div class="g2">${inp('edad','Edad',p.edad)}${sel('sexo','Sexo <small>(para el cálculo)</small>',[['m','Hombre'],['f','Mujer']],p.sexo)}${inp('altura','Altura en cm',p.altura)}${inp('peso','Peso en kg',p.peso)}</div>
 ${sel('act','Cómo es tu día',ACT,p.act)}${sel('obj','Qué buscás',Object.entries(OBJ),p.obj)}
 <div class="g2">${inp('agua','Agua por día en ml',p.agua)}${inp('sueno','Horas de sueño',p.sueno)}</div>
 ${sel('corte','A qué hora termina tu día',[0,1,2,3,4,5,6,7,8].map(h=>[h,h?h+' de la mañana':'Medianoche']),p.corte)}<p class="mini">Lo que comas antes de esa hora cuenta para el día anterior. Sirve para las noches de trabajo.</p>`;

function vHoy(){
 const k=dk(),d=ver(k),t=suma(k),m=metas(),r=m.kcal-t.k;
 let h=`<header><div>${cabDia()}<p class="big">${fmt(Math.abs(r))}</p><p>${r>=0?'calorías disponibles':'calorías por encima de la meta'} de ${fmt(m.kcal)}</p>${bar(t.k,m.kcal)}
 <div class="macros">${[['Proteína',t.p,m.prot],['Carbohidratos',t.c,m.c],['Grasa',t.g,m.g]].map(([n,v,o])=>`<div>${n}<b>${fmt(v)} / ${fmt(o)} g</b>${bar(v,o)}</div>`).join('')}</div></div></header>`;
 const dc=S.backup?(Date.now()-S.backup)/864e5:Object.keys(S.dias).length>=7?99:0;
 if(off===0&&dc>14)h+=`<div class="aviso">${S.backup?'Hace más de dos semanas que no guardás una copia de tus datos.':'Todavía no guardaste una copia de tus datos.'}<br><button class="lk" data-a="exportar">Guardar copia ahora</button></div>`;
 h+='<section><h2>Comidas</h2>';
 MOM.forEach((n,i)=>{const l=d.com.filter(x=>x.m===i),ay=ver(mas(k,-1)).com.filter(x=>x.m===i);
  h+=`<div class="com"><div class="hd"><div><h3 style="font-size:17px;font-weight:600">${n}</h3>${l.length?`<span class="mini">${fmt(l.reduce((a,x)=>a+x.k,0))} kcal · ${fmt(l.reduce((a,x)=>a+x.p,0))} g de proteína</span>`:''}</div><button class="mas" data-a="buscar" data-v="${i}" aria-label="Agregar a ${n}">+</button></div>
  ${l.map(x=>`<button class="row" data-a="verCom" data-v="${esc(x.id)}"><span>${esc(x.n)}<small>${fmt(x.gr)} g</small></span><b>${fmt(x.k)} kcal</b></button>`).join('')}
  ${!l.length&&ay.length?`<button class="lk" data-a="repetir" data-v="${i}">Repetir ${off===0?'lo de ayer':'lo del día anterior'}</button>`:''}</div>`});
 h+=`</section><section><h2>Agua y sueño</h2>
 <div class="linea"><div><p>Agua</p><p class="mini">Meta: ${fmt(m.agua/1000,2)} litros</p></div><div class="step"><button class="mas" data-a="agua" data-v="-250" aria-label="Sacar un vaso" ${d.agua?'':'disabled'}>−</button><b>${fmt(d.agua/1000,2)} l</b><button class="mas" data-a="agua" data-v="250" aria-label="Sumar un vaso de 250 ml">+</button></div></div>
 <div class="linea"><div><p>Sueño</p><p class="mini">Meta: ${fmt(m.sueno,1)} horas</p></div><div class="step"><button class="mas" data-a="sueno" data-v="-0.5" aria-label="Media hora menos" ${d.sueno?'':'disabled'}>−</button><b>${d.sueno===null?'Sin cargar':fmt(d.sueno,1)+' h'}</b><button class="mas" data-a="sueno" data-v="0.5" aria-label="Media hora más">+</button></div></div></section>
 <section><div class="hd"><h2>Hábitos</h2><button class="lk" data-a="habitos">Editar</button></div>${S.habitos.map(x=>{const on=d.hab.includes(x.id),n=racha(x.id);return`<button class="hab" data-a="hab" data-v="${esc(x.id)}" aria-pressed="${on}"><span class="chk" aria-hidden="true">✓</span><span>${esc(x.n)}</span>${n>1?`<span class="mini">${n} días seguidos</span>`:''}</button>`}).join('')||'<p class="vac">Agregá el primero desde Editar.</p>'}</section>`;
 return h}

const txtSer=e=>e.ser.map(s=>`${s[0]}${s[1]?' × '+fmt(s[1],1)+' kg':' reps'}`).join(', ');
const filaEj=(e,k)=>`<button class="row" data-a="verEj" data-v="${esc(e.id)}" data-k="${k}"><span>${esc(e.n)}<small>${e.t==='c'?fmt(e.min)+' minutos':esc(txtSer(e))}</small></span><b>${e.t==='c'?fmt(e.k)+' kcal':e.ser.length+(e.ser.length===1?' serie':' series')}</b></button>`;
function vEj(){
 const k=dk(),d=ver(k),lun=mas(hoy(),-((pd(hoy()).getDay()+6)%7)),sem=[...Array(7)].map((_,i)=>mas(lun,i)).filter(x=>ver(x).ej.length).length;
 const prev=Object.keys(S.dias).filter(x=>x!==k&&x<k&&ver(x).ej.length).sort().reverse().slice(0,10);
 return `<header><div>${cabDia()}<p class="big">${sem}</p><p style="margin-bottom:0">${sem===1?'día entrenado':'días entrenados'} esta semana</p></div></header>
 <section><h2>${off===0?'Entrenamiento de hoy':'Entrenamiento'}</h2>${d.ej.map(e=>filaEj(e,k)).join('')||'<p class="vac">Todavía no cargaste nada este día.</p>'}
 <div class="btns" style="grid-template-columns:1fr 1fr"><button class="btn" data-a="nFuerza">Sumar fuerza</button><button class="btn" data-a="nCardio">Sumar cardio</button></div></section>
 ${prev.length?`<section><h2>Anteriores</h2>${prev.map(x=>`<p class="mini" style="margin-top:14px">${larga(x)}</p>${ver(x).ej.map(e=>filaEj(e,x)).join('')}`).join('')}</section>`:''}`}

/* gráficos: una sola serie por gráfico */
let G=[];
function linea(pts,u,d){const W=340,H=170,L=38,R=10,T=26,B=24,vs=pts.map(p=>p[1]);let a=Math.min(...vs),b=Math.max(...vs);const pdg=Math.max((b-a)*.2,.5);a-=pdg;b+=pdg;
 const t0=+pd(pts[0][0]),t1=+pd(pts.at(-1)[0]),X=k=>t1===t0?(L+W-R)/2:L+(pd(k)-t0)/(t1-t0)*(W-L-R),Y=v=>T+(b-v)/(b-a)*(H-T-B),id=G.length;
 G.push(pts.map(p=>({x:X(p[0]),t:`${corta(p[0])}: ${fmt(p[1],1)} ${u}`,cu:1})));
 return `<figure data-g="${id}"><svg class="gr" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(d)}">${[a+(b-a)*.1,(a+b)/2,b-(b-a)*.1].map(v=>`<line class="ax" x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end">${fmt(v,1)}</text>`).join('')}
 <path class="ln" d="${pts.map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join('')}"/>${pts.length<25?pts.map(p=>`<circle class="pt" r="4.5" cx="${X(p[0])}" cy="${Y(p[1])}"/>`).join(''):''}
 ${t1===t0?`<text x="${X(pts[0][0])}" y="${H-6}" text-anchor="middle">${corta(pts[0][0])}</text>`:`<text x="${L}" y="${H-6}">${corta(pts[0][0])}</text><text x="${W-R}" y="${H-6}" text-anchor="end">${corta(pts.at(-1)[0])}</text>`}</svg></figure>${tabla(pts.slice().reverse(),u)}`}
function barras(pts,meta,u,d){const W=340,H=170,L=38,R=10,T=26,B=24,mx=Math.max(meta,...pts.map(p=>p[1]))*1.05||1,Y=v=>H-B-v/mx*(H-T-B),w=(W-L-R)/pts.length,bw=Math.min(24,w-4);
 G.push(pts.map((p,i)=>({x:L+w*(i+.5),t:`${corta(p[0])}: ${p[1]?fmt(p[1],1)+' '+u:'sin datos'}`})));
 const br=(p,i)=>{if(!p[1])return'';const x=L+w*(i+.5)-bw/2,y=Y(p[1]),h=H-B-y,r=Math.min(4,h);return`<path class="ba" d="M${x} ${H-B}v${-(h-r)}q0 ${-r} ${r} ${-r}h${bw-2*r}q${r} 0 ${r} ${r}v${h-r}z"/>`};
 return `<figure data-g="${G.length-1}"><svg class="gr" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(d)}"><line class="ax" x1="${L}" x2="${W-R}" y1="${H-B}" y2="${H-B}"/>${pts.map(br).join('')}<line class="ob" x1="${L}" x2="${W-R}" y1="${Y(meta)}" y2="${Y(meta)}"/><text x="${L-6}" y="${Y(meta)+4}" text-anchor="end">${fmt(meta,1)}</text><text x="${L-6}" y="${H-B+4}" text-anchor="end">0</text>
 ${pts.map((p,i)=>(pts.length-1-i)%3?'':`<text x="${L+w*(i+.5)}" y="${H-6}" text-anchor="middle">${corta(p[0])}</text>`).join('')}</svg></figure><p class="mini">La línea punteada es tu meta.</p>${tabla(pts.filter(p=>p[1]).reverse(),u)}`}
const tabla=(pts,u)=>`<details><summary>Ver los números</summary><table><tr><th>Fecha</th><th>Valor</th></tr>${pts.map(p=>`<tr><td>${corta(p[0])}</td><td>${fmt(p[1],1)} ${u}</td></tr>`).join('')}</table></details>`;
function engancharGraficos(){$$('figure[data-g]').forEach(f=>{const pts=G[+f.dataset.g],s=$('svg',f);if(!pts)return;
 const go=e=>{const r=s.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*340,p=pts.reduce((a,b)=>Math.abs(b.x-x)<Math.abs(a.x-x)?b:a);fin();const t=document.createElement('div');t.className='tip';t.textContent=p.t;f.append(t);const h=t.offsetWidth/2;t.style.left=Math.max(h,Math.min(r.width-h,p.x/340*r.width))+'px';
  if(p.cu){const l=document.createElementNS('http://www.w3.org/2000/svg','line');l.setAttribute('class','cu');for(const[a,b]of[['x1',p.x],['x2',p.x],['y1',26],['y2',146]])l.setAttribute(a,b);s.prepend(l)}},
 fin=()=>{$('.tip',f)?.remove();$('.cu',s)?.remove()};
 s.addEventListener('pointerdown',go);s.addEventListener('pointermove',go);s.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')fin()})})}
let medSel='cintura';
function vProg(){
 G=[];const m=metas(),ps=Object.entries(S.pesos).sort((a,b)=>a[0]<b[0]?-1:1),u14=[...Array(14)].map((_,i)=>mas(hoy(),i-13)),act=ps.at(-1)?.[1],dif=ps.length>1?act-ps[0][1]:0;
 const kc=u14.map(k=>[k,Math.round(suma(k).k)]),su=u14.map(k=>[k,ver(k).sueno||0]),con=kc.filter(x=>x[1]&&x[0]!==hoy()),cs=su.filter(x=>x[1]);
 const prom=a=>a.reduce((t,x)=>t+x[1],0)/a.length,pp=con.length?con.reduce((t,x)=>t+suma(x[0]).p,0)/con.length:0;
 const me=Object.entries(S.medidas).filter(x=>x[1][medSel]).map(x=>[x[0],x[1][medSel]]).sort((a,b)=>a[0]<b[0]?-1:1);
 return `<header><div><h1>Progreso</h1><p class="big" style="margin-top:14px">${act?fmt(act,1)+' kg':'—'}</p><p style="margin-bottom:0">${ps.length>1?(Math.abs(dif)<.05?'Igual que':fmt(Math.abs(dif),1)+' kg '+(dif<0?'menos':'más')+' que')+' el '+corta(ps[0][0]):'Peso actual'}</p></div></header>
 <section><div class="hd"><h2>Peso</h2><button class="lk" data-a="peso">Cargar peso</button></div>${ps.length?linea(ps,'kg','Evolución del peso'):''}<p class="mini">El peso sube y baja solo de un día para el otro. Una vez por semana, a la mañana, alcanza.</p></section>
 <section><div class="hd"><h2>Medidas</h2><button class="lk" data-a="medidas">Cargar medidas</button></div><div class="chips">${MED.map(([k,n])=>`<button data-a="med" data-v="${k}" aria-pressed="${medSel===k}">${n}</button>`).join('')}</div>${me.length?linea(me,'cm','Evolución de '+medSel):'<p class="vac">Sin datos todavía.</p>'}</section>
 <section><h2>Calorías, últimos 14 días</h2>${con.length?`<p class="mini">Promedio: ${fmt(prom(con))} kcal y ${fmt(pp)} g de proteína por día cargado, sin contar hoy.</p>`:''}${kc.some(x=>x[1])?barras(kc,m.kcal,'kcal','Calorías por día'):'<p class="vac">Aparece cuando cargues comidas.</p>'}</section>
 <section><h2>Sueño, últimos 14 días</h2>${cs.length?`<p class="mini">Promedio: ${fmt(prom(cs),1)} horas.</p>${barras(su,m.sueno,'h','Horas de sueño por día')}`:'<p class="vac">Aparece cuando cargues las horas.</p>'}</section>`}

function vAj(){const m=metas(),p=S.perfil;
 return `<header><div><h1>Ajustes</h1><p>${esc(OBJ[p.obj])}</p></div></header>
 <section><div class="hd"><h2>Metas por día</h2><button class="lk" data-a="metas">Cambiar</button></div><p>${fmt(m.kcal)} kcal, ${fmt(m.prot)} g de proteína, ${fmt(m.c)} g de carbohidratos y ${fmt(m.g)} g de grasa.</p><p class="mini" style="margin-top:6px">${p.kcalManual||p.protManual?'Hay valores puestos a mano. ':''}Gasto estimado: ${fmt(m.auto.gasto)} kcal por día. ${esc(m.nota)} Es una estimación: si tenés alguna condición de salud, consultá con un médico o nutricionista.</p></section>
 <section><div class="hd"><h2>Tus datos</h2><button class="lk" data-a="perfil">Editar</button></div><p>${fmt(p.edad)} años, ${fmt(p.altura)} cm, ${fmt(ultPeso(),1)} kg</p></section>
 <section><h2>Mis platos y alimentos</h2>${S.alimentos.map(a=>`<button class="row" data-a="verAli" data-v="${esc(a.id)}"><span>${esc(a.n)}<small>${fmt(a.k)} kcal y ${fmt(a.p,1)} g de proteína cada 100 g</small></span></button>`).join('')||'<p class="vac">Acá quedan los que armes vos.</p>'}<div class="btns" style="grid-template-columns:1fr 1fr"><button class="btn s" data-a="nPlato">Armar plato</button><button class="btn s" data-a="nAli">Alimento nuevo</button></div></section>
 <section><h2>Copia de seguridad</h2><p class="mini">Tus datos están solo en este teléfono. Guardá una copia de vez en cuando, en Archivos o iCloud, por si lo cambiás. ${S.backup?'Última copia: '+new Date(S.backup).toLocaleDateString('es-AR')+'.':''}</p><div class="btns" style="grid-template-columns:1fr 1fr"><button class="btn" data-a="exportar">Guardar copia</button><button class="btn s" data-a="importar">Recuperar copia</button></div></section>`}

/* hojas */
const dlg=$('#dlg');
function hoja(t,b){dlg.innerHTML=`<div class="sh"><div class="top"><h2 id="dt">${esc(t)}</h2><button class="x" data-a="cerrar" aria-label="Cerrar">✕</button></div>${b}</div>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
const cerrar=()=>{if(dlg.open)dlg.close()};
dlg.addEventListener('click',e=>{if(e.target===dlg)cerrar()});
let ctx={};
function buscar(m,modo){ctx={...ctx,m,modo};const rec=S.recientes.map(id=>todos().find(a=>a.id===id)).filter(Boolean);
 hoja(modo==='ing'?'Sumar ingrediente':'Agregar a '+MOM[m],`<input id="q" type="search" placeholder="Buscar: pollo, yogur, fideos…" aria-label="Buscar alimento" autocomplete="off"><div id="res"></div>${modo==='ing'?'<div class="btns"><button class="btn s" data-a="volverPlato">Volver al plato</button></div>':'<div class="btns" style="grid-template-columns:1fr 1fr"><button class="btn s" data-a="nPlato">Armar plato</button><button class="btn s" data-a="nAli">Alimento nuevo</button></div>'}`);
 ctx.rec=rec;pintar('')}
function pintar(q){const t=norm(q).split(/\s+/).filter(Boolean);let l;
 if(!t.length)l=ctx.rec.length?ctx.rec:S.alimentos.concat(ALIMENTOS.filter(a=>/^(Huevo entero|Pechuga|Yogur natural|Banana|Arroz blanco|Café con leche|Pan integral|Bife de)/.test(a.n)));
 else l=todos().map(a=>{const n=norm(a.n);return t.every(w=>n.includes(w))?[n.startsWith(t[0])?0:n.includes(' '+t[0])?1:2,a]:null}).filter(Boolean).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
 $('#res').innerHTML=(t.length?'':`<p class="mini" style="margin-top:14px">${ctx.rec.length?'Últimos que usaste':'Para empezar'}</p>`)+(l.slice(0,30).map(a=>`<button class="row" data-a="elegir" data-v="${esc(a.id)}"><span>${esc(a.n)}<small>${fmt(a.p,1)} g de proteína cada 100 g</small></span><b>${fmt(a.k)} kcal</b></button>`).join('')||'<p class="vac">No está en la lista. Cargalo con Alimento nuevo, copiando la etiqueta, o armalo como plato.</p>')}
function cantidad(a,gr,edit){ctx.a=a;ctx.edit=edit;const u=a.u||[];
 hoja(a.n,`<div class="chips">${u.map(([n,g])=>`<button data-a="gr" data-v="${g}" aria-pressed="false">${esc(n)} (${fmt(g)} g)</button>`).join('')}</div>
 <form data-f="cant"><div class="g2">${inp('gr','Cantidad en g o ml',gr||u[0]?.[1]||100)}<label class="f">Veces<select name="x">${[.5,1,1.5,2,3,4,5,6,8,10].map(n=>`<option value="${n}" ${n===1?'selected':''}>× ${fmt(n,1)}</option>`).join('')}</select></label></div><div class="tot" id="tot"></div><p class="err"></p><div class="btns"><button class="btn">${edit?'Guardar':'Agregar'}</button>${edit?'<button type="button" class="btn d" data-a="borrarCom">Eliminar</button>':''}</div></form>`);totCant()}
const leerCant=()=>num($('[name=gr]',dlg).value)*num($('[name=x]',dlg).value);
function totCant(){const g=leerCant(),a=ctx.a,f=(g>0?g:0)/100;$('#tot').innerHTML=`<b>${fmt(a.k*f)} kcal</b>${fmt(a.p*f,1)} g de proteína, ${fmt(a.c*f,1)} g de carbohidratos, ${fmt(a.g*f,1)} g de grasa`;$$('[data-a=gr]',dlg).forEach(b=>b.setAttribute('aria-pressed',num(b.dataset.v)===num($('[name=gr]',dlg).value)))}
function hojaAli(a){ctx.ali=a;hoja(a?'Editar alimento':'Alimento nuevo',`<p class="mini">Copiá de la etiqueta los valores cada 100 g o 100 ml.</p><form data-f="ali"><label class="f">Nombre<input name="n" maxlength="60" value="${esc(a?.n||'')}"></label><div class="g2">${inp('k','Calorías (kcal)',a?.k)}${inp('p','Proteína en g',a?.p)}${inp('c','Carbohidratos en g',a?.c)}${inp('g','Grasa en g',a?.g)}</div>${inp('u','Una porción pesa, en g <small>(opcional)</small>',a?.u?.[0]?.[1])}<p class="err"></p><div class="btns"><button class="btn">Guardar</button>${a?'<button type="button" class="btn d" data-a="borrarAli">Eliminar</button>':''}</div></form>`)}
const totPl=l=>l.reduce((t,x)=>{const f=x.gr/100;return{k:t.k+x.a.k*f,p:t.p+x.a.p*f,c:t.c+x.a.c*f,g:t.g+x.a.g*f,w:t.w+x.gr}},{k:0,p:0,c:0,g:0,w:0});
function hojaPlato(){const p=ctx.pl,t=totPl(p.ing);
 hoja('Armar plato',`<form data-f="plato"><label class="f">Nombre<input name="n" maxlength="60" placeholder="Guiso de lentejas de casa" value="${esc(p.n)}"></label><p style="font-weight:500;margin-top:18px">Ingredientes</p>${p.ing.map((x,i)=>`<div class="row"><span>${esc(x.a.n)}<small>${fmt(x.gr)} g · ${fmt(x.a.k*x.gr/100)} kcal</small></span><button type="button" class="x" data-a="sacarIng" data-v="${i}" aria-label="Sacar ${esc(x.a.n)}">✕</button></div>`).join('')||'<p class="vac">Sumá todo lo que lleva la olla o la bandeja.</p>'}<button type="button" class="lk" data-a="ing">+ Sumar ingrediente</button>
 <div class="g2">${inp('w','Peso total ya cocido, en g',p.w,`placeholder="${Math.round(t.w)||''}"`)}${inp('por','Porciones que rinde',p.por)}</div><p class="mini">Si no pesás el plato cocido, uso la suma de los ingredientes.</p>${t.w?`<div class="tot"><b>${fmt(t.k/(num(p.por)||1))} kcal</b>por porción, con ${fmt(t.p/(num(p.por)||1),1)} g de proteína</div>`:''}<p class="err"></p><div class="btns"><button class="btn">Guardar plato</button></div></form>`)}
const guardaPl=()=>{const f=$('[data-f=plato]',dlg);if(f){ctx.pl.n=f.n.value;ctx.pl.w=f.w.value;ctx.pl.por=f.por.value}};
function hojaCardio(e){ctx.ej=e;hoja(e?'Editar cardio':'Sumar cardio',`<form data-f="cardio">${sel('n','Actividad',CARDIO.map(x=>[x[0],x[0]]),e?.n)}${inp('min','Minutos',e?.min||30)}<p class="mini" style="margin-top:10px">Las calorías quemadas son estimadas y no se suman a las que podés comer, porque tu meta ya cuenta tu nivel de actividad.</p><p class="err"></p><div class="btns"><button class="btn">Guardar</button>${e?'<button type="button" class="btn d" data-a="borrarEj">Eliminar</button>':''}</div></form>`)}
const serie=(i,s=['',''])=>`<div class="ser"><span class="mini">${i+1}</span><input inputmode="numeric" name="r" aria-label="Repeticiones de la serie ${i+1}" placeholder="Reps" value="${esc(s[0])}"><input inputmode="decimal" name="kg" aria-label="Kilos de la serie ${i+1}" placeholder="kg" value="${esc(String(s[1]||'').replace('.',','))}"><button type="button" class="x" data-a="sacarSer" aria-label="Sacar serie ${i+1}">✕</button></div>`;
function hojaFuerza(e){ctx.ej=e;const hechos=new Set(FUERZA);Object.values(S.dias).forEach(d=>(d.ej||[]).forEach(x=>x.t==='f'&&hechos.add(x.n)));
 hoja(e?'Editar ejercicio':'Sumar fuerza',`<form data-f="fuerza"><label class="f">Ejercicio<input name="n" list="lf" maxlength="60" autocomplete="off" placeholder="Sentadilla, remo, flexiones…" value="${esc(e?.n||'')}"></label><datalist id="lf">${[...hechos].map(x=>`<option value="${esc(x)}">`).join('')}</datalist><p class="mini" id="ult" style="margin-top:8px"></p><p style="font-weight:500;margin-top:14px">Series <span class="mini">repeticiones y kilos</span></p><div id="sers">${(e?.ser||[['',''],['',''],['','']]).map((s,i)=>serie(i,s)).join('')}</div><button type="button" class="lk" data-a="masSer">+ Otra serie</button><p class="mini">Sin peso, dejá los kilos vacíos.</p><p class="err"></p><div class="btns"><button class="btn">Guardar</button>${e?'<button type="button" class="btn d" data-a="borrarEj">Eliminar</button>':''}</div></form>`);if(e)ultima(e.n)}
function ultima(n){const q=norm(n.trim()),lim=ctx.ej?ctx.ejk:dk();let r='';if(q)for(const k of Object.keys(S.dias).filter(x=>x<lim).sort().reverse()){const e=ver(k).ej.find(x=>x.t==='f'&&norm(x.n)===q);if(e){r=`La última vez, el ${corta(k)}: ${txtSer(e)}`;break}}$('#ult').textContent=r}
function hojaHab(){hoja('Hábitos',`${S.habitos.map(x=>`<div class="row"><span>${esc(x.n)}</span><button class="x" data-a="borrarHab" data-v="${esc(x.id)}" aria-label="Eliminar ${esc(x.n)}">✕</button></div>`).join('')}<form data-f="habito"><label class="f">Hábito nuevo<input name="n" maxlength="60" placeholder="Leer antes de dormir"></label><p class="err"></p><div class="btns"><button class="btn">Agregar</button></div></form>`)}

/* acciones */
const A={
 cerrar,tab(v){tab=v;off=0;render();scrollTo(0,0)},
 dia(v){off=Math.min(0,off+ +v);render()},
 agua(v){const d=dia(dk());d.agua=Math.max(0,d.agua+ +v);save();render()},
 sueno(v){const d=dia(dk());d.sueno=d.sueno===null?metas().sueno:Math.min(16,Math.max(0,d.sueno+ +v))||null;save();render()},
 hab(v){const d=dia(dk());d.hab=d.hab.includes(v)?d.hab.filter(x=>x!==v):[...d.hab,v];save();render()},
 habitos:hojaHab,borrarHab(v){S.habitos=S.habitos.filter(x=>x.id!==v);save();render();hojaHab()},
 buscar(v){ctx={};buscar(+v)},elegir(v){const a=todos().find(x=>x.id===v);if(a)cantidad(a)},
 gr(v){$('[name=gr]',dlg).value=v.replace('.',',');$('[name=x]',dlg).value='1';totCant()},
 verCom(v){const x=ver(dk()).com.find(c=>c.id===v);if(!x)return;ctx={};const f=100/x.gr;cantidad(todos().find(a=>a.id===x.a)||{n:x.n,k:x.k*f,p:x.p*f,c:x.c*f,g:x.g*f,id:x.a,u:[]},x.gr,x.id)},
 borrarCom(){const d=dia(dk());d.com=d.com.filter(x=>x.id!==ctx.edit);save();cerrar();render();toast('Eliminado')},
 repetir(v){const d=dia(dk());ver(mas(dk(),-1)).com.filter(x=>x.m===+v).forEach(x=>d.com.push({...x,id:uid()}));save();render()},
 nAli(){hojaAli()},verAli(v){ctx={};hojaAli(S.alimentos.find(a=>a.id===v))},
 borrarAli(){S.alimentos=S.alimentos.filter(a=>a!==ctx.ali);save();cerrar();render();toast('Eliminado. Lo que ya cargaste no cambia.')},
 nPlato(){ctx={m:ctx.modo?undefined:dlg.open?ctx.m:undefined,pl:{n:'',ing:[],w:'',por:'1'}};hojaPlato()},
 ing(){guardaPl();buscar(ctx.m,'ing')},volverPlato(){ctx.modo=null;hojaPlato()},
 sacarIng(v){guardaPl();ctx.pl.ing.splice(+v,1);hojaPlato()},
 nCardio(){hojaCardio()},nFuerza(){hojaFuerza()},
 verEj(v,b){const e=ver(b.dataset.k).ej.find(x=>x.id===v);ctx.ejk=b.dataset.k;if(e)(e.t==='c'?hojaCardio:hojaFuerza)(e)},
 borrarEj(){const d=dia(ctx.ejk);d.ej=d.ej.filter(x=>x!==ctx.ej);save();cerrar();render();toast('Eliminado')},
 masSer(){const l=$$('.ser',dlg),u=l.at(-1);$('#sers').insertAdjacentHTML('beforeend',serie(l.length,u?$$('input',u).map(i=>i.value):undefined))},
 sacarSer(v,b){b.closest('.ser').remove();$$('.ser>span',dlg).forEach((s,i)=>s.textContent=i+1)},
 peso(){hoja('Cargar peso',`<form data-f="peso"><div class="g2">${inp('kg','Peso en kg',ultPeso())}<label class="f">Fecha<input type="date" name="d" max="${hoy()}" value="${hoy()}"></label></div><p class="err"></p><div class="btns"><button class="btn">Guardar</button></div></form>`)},
 medidas(){const a=S.medidas[hoy()]||{};hoja('Cargar medidas',`<p class="mini">En centímetros. Completá solo las que quieras seguir.</p><form data-f="medidas"><div class="g2">${MED.map(([k,n])=>inp(k,n,a[k])).join('')}</div><p class="err"></p><div class="btns"><button class="btn">Guardar</button></div></form>`)},
 med(v){medSel=v;render()},
 perfil(){hoja('Tus datos',`<form data-f="perfil">${camposPerfil({...S.perfil,peso:ultPeso()})}<p class="err"></p><div class="btns"><button class="btn">Guardar</button></div></form>`)},
 metas(){const p=S.perfil,a=metas().auto;hoja('Metas por día',`<p class="mini">Dejalas vacías para usar las calculadas. Si te las dio un nutricionista, ponelas acá.</p><form data-f="metas"><div class="g2">${inp('kcal','Calorías',p.kcalManual,`placeholder="${a.kcal}"`)}${inp('prot','Proteína en g',p.protManual,`placeholder="${a.prot}"`)}</div><p class="err"></p><div class="btns"><button class="btn">Guardar</button></div></form>`)},
 async exportar(){const f=new File([JSON.stringify(S)],`aluma-fit-${hoy()}.json`,{type:'application/json'});
  try{if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]}))await navigator.share({files:[f]});else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)}}catch(e){if(e.name!=='AbortError')toast('No se pudo guardar la copia. Probá de nuevo.');return}
  S.backup=Date.now();save();render();toast('Copia lista')},
 importar(){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{let d;try{d=JSON.parse(await i.files[0].text())}catch(e){}
  if(!d||d.v!==1||!d.perfil||typeof d.dias!=='object'||!Array.isArray(d.habitos))return toast('Ese archivo no es una copia de Aluma Fit.');
  if(S.perfil&&!confirm(`Se reemplaza todo lo que hay ahora por la copia, que tiene ${Object.keys(d.dias).length} días cargados. ¿Seguimos?`))return;
  S={...nuevo(),...d};if(save()){roto=false;render();toast('Datos recuperados')}};i.click()}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)A[b.dataset.a]?.(b.dataset.v,b)});
document.addEventListener('input',e=>{if(e.target.id==='q')pintar(e.target.value);else if(e.target.closest('[data-f=cant]'))totCant();else if(e.target.name==='n'&&e.target.closest('[data-f=fuerza]'))ultima(e.target.value)});

const r=(v,a,b)=>v>=a&&v<=b;
const F={
 perfil(f){const p={...S.perfil};for(const k of['edad','altura','peso','act','agua','sueno','corte'])p[k]=num(f[k].value);p.sexo=f.sexo.value;p.obj=f.obj.value;
  if(!r(p.edad,18,100))return'La edad tiene que estar entre 18 y 100.';if(!r(p.altura,130,230))return'Poné la altura en centímetros, por ejemplo 175.';if(!r(p.peso,35,300))return'Revisá el peso: va en kilos.';if(!r(p.agua,500,6000))return'El agua va en mililitros, entre 500 y 6000.';if(!r(p.sueno,4,12))return'Las horas de sueño van entre 4 y 12.';
  const nuevoP=!S.perfil||p.peso!==ultPeso();S.perfil=p;if(nuevoP)S.pesos[hoy()]=p.peso;navigator.storage?.persist?.();roto=false},
 cant(f){const g=leerCant(),a=ctx.a;if(!r(g,.5,5000))return'Poné una cantidad en gramos.';
  if(ctx.modo==='ing'){ctx.pl.ing.push({a,gr:g});ctx.modo=null;hojaPlato();return false}
  const q=g/100,x={n:a.n,a:a.id,gr:g,k:a.k*q,p:a.p*q,c:a.c*q,g:a.g*q},d=dia(dk());
  if(ctx.edit)d.com=d.com.map(c=>c.id===ctx.edit?{...c,...x}:c);else{d.com.push({id:uid(),m:ctx.m,...x});S.recientes=[a.id,...S.recientes.filter(i=>i!==a.id)].slice(0,20)}},
 ali(f){const n=f.n.value.trim(),v={};if(!n)return'Falta el nombre.';for(const k of['k','p','c','g']){v[k]=f[k].value.trim()===''&&k!=='k'?0:num(f[k].value)}
  if(!r(v.k,0,900))return'Las calorías cada 100 g van de 0 a 900.';if(![v.p,v.c,v.g].every(x=>r(x,0,100))||v.p+v.c+v.g>101)return'Proteína, carbohidratos y grasa no pueden pasar de 100 g entre los tres.';
  const u=num(f.u.value),a={id:ctx.ali?.id||'m:'+uid(),n,...v,u:u>0?[['1 porción',u]]:[]};S.alimentos=ctx.ali?S.alimentos.map(x=>x===ctx.ali?a:x):[a,...S.alimentos];
  if(!ctx.ali&&ctx.m!==undefined){save();cantidad(a);return false}},
 plato(f){guardaPl();const p=ctx.pl,n=p.n.trim(),t=totPl(p.ing),por=num(p.por);if(!n)return'Falta el nombre del plato.';if(!p.ing.length)return'Sumá al menos un ingrediente.';if(!r(por,1,500))return'¿Cuántas porciones rinde?';
  const w=p.w.trim()?num(p.w):t.w;if(!(w>0)||t.k/w*100>900)return'Revisá el peso total del plato cocido.';const q=100/w,a={id:'m:'+uid(),n,k:t.k*q,p:t.p*q,c:t.c*q,g:t.g*q,u:[['1 porción',Math.round(w/por)]]};
  S.alimentos=[a,...S.alimentos];if(ctx.m!==undefined){save();cantidad(a);return false}},
 cardio(f){const min=num(f.min.value),met=CARDIO.find(x=>x[0]===f.n.value)[1];if(!r(min,1,600))return'Poné los minutos.';meterEj({t:'c',n:f.n.value,min,k:Math.round(met*3.5*ultPeso()/200*min)})},
 fuerza(f){const n=f.n.value.trim().replace(/^./,c=>c.toUpperCase()),ser=$$('.ser',f).map(x=>$$('input',x).map(i=>num(i.value))).filter(s=>s[0]>0).map(s=>[Math.round(s[0]),s[1]>0?s[1]:0]);if(!n)return'Poné el nombre del ejercicio.';if(!ser.length)return'Cargá las repeticiones de al menos una serie.';meterEj({t:'f',n,ser})},
 peso(f){const v=num(f.kg.value),d=f.d.value;if(!r(v,35,300))return'Revisá el peso: va en kilos.';if(!d||d>hoy())return'Elegí una fecha hasta hoy.';S.pesos[d]=v},
 medidas(f){const o={...S.medidas[hoy()]};for(const[k,n]of MED){if(!f[k].value.trim()){delete o[k];continue}const v=num(f[k].value);if(!r(v,10,250))return`Revisá ${n.toLowerCase()}: va en centímetros.`;o[k]=v}if(!Object.keys(o).length)return'Completá al menos una medida.';S.medidas[hoy()]=o},
 metas(f){const k=f.kcal.value.trim()?num(f.kcal.value):0,p=f.prot.value.trim()?num(f.prot.value):0;if(k&&!r(k,S.perfil.sexo==='m'?1500:1200,6000)||Number.isNaN(k))return`Las calorías van de ${S.perfil.sexo==='m'?'1.500':'1.200'} a 6.000. Menos que eso, solo con seguimiento profesional.`;if(p&&!r(p,30,350)||Number.isNaN(p))return'La proteína va de 30 a 350 g.';S.perfil.kcalManual=k;S.perfil.protManual=p},
 habito(f){const n=f.n.value.trim();if(!n)return'Escribí el hábito.';S.habitos.push({id:uid(),n});save();render();hojaHab();return false}
};
function meterEj(x){if(ctx.ej){const d=dia(ctx.ejk);d.ej=d.ej.map(e=>e===ctx.ej?{...x,id:e.id}:e)}else dia(dk()).ej.push({...x,id:uid()})}
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target,m=F[f.dataset.f](f);if(m){$('.err',f).textContent=m;return}if(m===false)return;const ok=save();cerrar();render();if(ok)toast('Guardado')});
let ult=hoy();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ult!==hoy()){ult=hoy();off=0;if(!dlg.open)render()}});
render();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
