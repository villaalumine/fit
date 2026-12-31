'use strict';
/* PDF para el médico: un cuadro con un renglón por día */
const MM={izq:14,der:196,arriba:16,abajo:283};
const COLS=[['Día',14,25],['Comidas',39,81],['Actividad',121,29],['Sueño',150,14],['Agua',164,14],['Centrum',178,18]];
const cargarScript=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{s.remove();no(new Error('red'))};document.head.append(s)});
const limpio=t=>String(t||'').normalize('NFC').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[–—]/g,'-').replace(/…/g,'...').replace(/[^\x20-\x7e\xa1-\xff\n]/gu,'').trim();
const conSigno=n=>Math.abs(n)<.05?'igual que el inicial':`${fmt(Math.abs(n),1)} kg ${n<0?'menos':'más'} que el inicial`;
async function miniatura(id){const b=await obtenerFoto(id).catch(()=>null);if(!b)return null;const u=URL.createObjectURL(new Blob([b],{type:'image/jpeg'}));try{const i=new Image();i.src=u;await i.decode();const l=Math.min(i.naturalWidth,i.naturalHeight),c=document.createElement('canvas');c.width=c.height=260;c.getContext('2d').drawImage(i,(i.naturalWidth-l)/2,(i.naturalHeight-l)/2,l,l,0,0,260,260);return c.toDataURL('image/jpeg',.72)}catch(e){return null}finally{URL.revokeObjectURL(u)}}
async function hacerPdf(desde,hasta,conFotos,avance){
 if(!window.jspdf)await cargarScript('jspdf.js');
 const ds=[];for(let k=desde;k<=hasta;k=mas(k,1))ds.push(k);
 const p=new jspdf.jsPDF({unit:'mm',format:'a4',compress:true}),nombre=limpio(mayus(S.nombre||C.nombre));let y=MM.arriba;
 const letra=(t,b,c=20)=>{p.setFont('helvetica',b?'bold':'normal');p.setFontSize(t);p.setTextColor(c)};
 const cab=()=>{p.setFillColor(31,107,69);p.rect(MM.izq,y,MM.der-MM.izq,7.5,'F');letra(9,1);p.setTextColor(255);COLS.forEach(([n,x])=>p.text(n,x+1.5,y+5));y+=7.5};
 const pagina=()=>{p.addPage();y=MM.arriba;cab()};
 letra(18,1);p.text('Registro diario de '+nombre,MM.izq,y+4);y+=11;
 letra(11,0,80);p.text(`Del ${fechaLarga(desde)} al ${fechaLarga(hasta)}`,MM.izq,y);y+=8;
 const pe=Object.entries(S.pesos).filter(x=>x[0]<=hasta).sort((a,b)=>a[0]<b[0]?-1:1).at(-1),i=S.inicial,r=[];
 if(i)r.push(`Peso inicial: ${fmt(i.kg,1)} kg, el ${fechaLarga(i.d)}.`);
 if(pe&&!(i&&pe[0]===i.d))r.push(`Último peso: ${fmt(pe[1],1)} kg, el ${fechaLarga(pe[0])}${i?' ('+conSigno(pe[1]-i.kg)+')':''}.`);
 const reg=ds.filter(hay),pr=a=>a.reduce((t,x)=>t+x,0)/a.length,su=reg.map(k=>ver(k).sueno).filter(Boolean),ag=reg.map(k=>ver(k).agua).filter(Boolean),ac=reg.filter(k=>ver(k).ej.length).length,ce=ds.filter(k=>ver(k).centrum).length;
 r.push(`Días con registro: ${reg.length} de ${ds.length}. Con actividad física: ${ac}. Centrum tomada: ${ce}.`);
 if(su.length||ag.length)r.push([su.length?`Sueño promedio: ${fmt(pr(su),1)} h`:'',ag.length?`Agua promedio: ${fmt(pr(ag)/1000,1)} l`:''].filter(Boolean).join('. ')+' (en los días cargados).');
 const we=ds.filter(k=>ver(k).wegovy),al=ds.filter(k=>ver(k).alcohol);
 if(we.length)r.push('Wegovy aplicada: '+we.map(corta).join(', ')+'.');
 r.push(al.length?`Alcohol: ${copas(al.reduce((t,k)=>t+ver(k).alcohol,0))} en ${al.length} ${al.length===1?'día':'días'}.`:'Alcohol: sin registro.');
 letra(10,0,20);r.flatMap(t=>p.splitTextToSize(t,MM.der-MM.izq)).forEach(t=>{p.text(t,MM.izq,y);y+=5.2});y+=3;cab();
 for(let n=0;n<ds.length;n++){const k=ds[n],d=ver(k);avance?.(n+1,ds.length);
  const s=pd(k).toLocaleDateString('es-AR',{weekday:'long'}),fecha=pd(k).toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit',year:'numeric'});
  /* la columna de comidas se arma por partes, para poder cortar de hoja */
  const partes=[];letra(9,0);
  for(const c of d.com.slice().sort((a,b)=>a.m-b.m)){const t=limpio(c.n),fs=[];if(conFotos)for(const f of c.fotos||[]){const m=await miniatura(f);if(m)fs.push(m)}
   const ls=p.splitTextToSize(t||(c.fotos?.length?'Con foto':'-'),COLS[1][2]-21);
   partes.push({ls,rot:MOM[c.m],h:ls.length*4+1});for(let j=0;j<fs.length;j+=4)partes.push({fs:fs.slice(j,j+4),h:20})}
  if(d.alcohol)partes.push({ls:[copas(d.alcohol)],rot:'Alcohol',h:5});
  const act=d.ej.length?p.splitTextToSize(d.ej.map(e=>limpio(e.n)+(e.min?' '+tiempo(e.min):'')).join('\n'),COLS[2][2]-2):['-'];
  const alto=Math.max(d.wegovy?16:11,act.length*4+4),total=Math.max(alto,partes.reduce((t,x)=>t+x.h,0)+4);
  if(y+Math.min(total,60)>MM.abajo)pagina();
  let ini=y;const datos=sigue=>{letra(9,1);p.text(mayus(s),COLS[0][1]+1.5,ini+5);letra(9,0,80);p.text(sigue?'(sigue)':fecha,COLS[0][1]+1.5,ini+9);if(sigue)return;if(d.wegovy){letra(9,1);p.setTextColor(31,107,69);p.text('Wegovy',COLS[0][1]+1.5,ini+13.5)}letra(9,0,20);p.text(act,COLS[2][1]+1.5,ini+5,{lineHeightFactor:1.26});p.text(d.sueno?fmt(d.sueno,1)+' h':'-',COLS[3][1]+1.5,ini+5);p.text(d.agua?fmt(d.agua/1000,2)+' l':'-',COLS[4][1]+1.5,ini+5);p.text(d.centrum?'Sí':hay(k)?'No':'-',COLS[5][1]+1.5,ini+5)};
  datos(false);let yy=y+1,min=alto;
  if(!partes.length){letra(9,0,110);p.text(hay(k)?'Sin comidas cargadas':'Sin registro',COLS[1][1]+1.5,y+5)}
  for(const x of partes){if(yy+x.h>MM.abajo){p.setDrawColor(200);p.line(MM.izq,Math.max(yy,ini+min),MM.der,Math.max(yy,ini+min));pagina();ini=y;yy=y+1;min=11;datos(true)}
   if(x.ls){letra(9,1);p.text(x.rot,COLS[1][1]+1.5,yy+4);letra(9,0,20);p.text(x.ls,COLS[1][1]+19,yy+4,{lineHeightFactor:1.26})}
   else x.fs.forEach((f,j)=>p.addImage(f,'JPEG',COLS[1][1]+1.5+j*19.5,yy+1,18,18));
   yy+=x.h}
  y=Math.max(yy+2,ini+min);p.setDrawColor(200);p.setLineWidth(.2);p.line(MM.izq,y,MM.der,y);
  if(n%10===9)await new Promise(r=>setTimeout(r))}
 const t=p.getNumberOfPages();for(let n=1;n<=t;n++){p.setPage(n);letra(8,0,120);p.text(`${nombre} - página ${n} de ${t}`,MM.der,291,{align:'right'})}
 return p.output('blob')}

let pdf;
const rangoDe=n=>{const h=hoy(),p=Object.keys(S.dias).filter(hay).sort()[0]||h,d=n?mas(h,1-n):p;return[d,h]};
Object.assign(A,{
 informe(){const[d,h]=rangoDe(30);hoja('PDF para el médico',`<form data-f="informe"><p style="font-weight:500">Qué días</p><div class="chips">${[[7,'Últimos 7 días'],[30,'Últimos 30 días'],[0,'Todo']].map(([n,t])=>`<button type="button" data-a="rango" data-v="${n}">${t}</button>`).join('')}</div><div class="g2"><label class="f">Desde<input type="date" name="d" max="${h}" value="${d}"></label><label class="f">Hasta<input type="date" name="h" max="${h}" value="${h}"></label></div><label class="tilde"><input type="checkbox" name="fotos" checked><span>Incluir las fotos de las comidas</span></label><p class="err"></p><div class="btns"><button class="btn">Armar PDF</button></div></form>`)},
 rango(v){const[d,h]=rangoDe(+v);$('[name=d]',dlg).value=d;$('[name=h]',dlg).value=h},
 async mandarPdf(){try{if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[pdf]}))await navigator.share({files:[pdf]});else{const a=document.createElement('a');a.href=URL.createObjectURL(pdf);a.download=pdf.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);toast('PDF guardado en Descargas')}}catch(e){if(e.name!=='AbortError')toast('No se pudo mandar. Probá de nuevo.')}}
});
F.informe=async f=>{const d=f.d.value,h=f.h.value,b=$('.btn',f);if(!d||!h||d>h)return'Revisá las fechas: “desde” tiene que ser antes que “hasta”.';if(h>hoy())return'La fecha “hasta” no puede ser después de hoy.';if((pd(h)-pd(d))/864e5>370)return'Elegí un año como máximo.';
 b.disabled=true;try{const bl=await hacerPdf(d,h,f.fotos.checked,(n,t)=>b.textContent=`Armando día ${n} de ${t}…`);
  pdf=new File([bl],`Registro ${limpio(mayus(S.nombre||C.nombre)).normalize('NFD').replace(/[^\w ]/g,'')} ${d} a ${h}.pdf`,{type:'application/pdf'});
  const cel=matchMedia('(pointer:coarse)').matches;if(dlg.open)hoja('PDF listo',`<p>Del ${fechaLarga(d)} al ${fechaLarga(h)}.</p><div class="btns"><button class="btn" data-a="mandarPdf">${cel?'Mandar o guardar':'Descargar PDF'}</button><button class="btn s" data-a="informe">Elegir otras fechas</button></div>`);return false}
 catch(e){b.disabled=false;b.textContent='Armar PDF';return e.message==='red'?'No se pudo armar sin internet. Probá de nuevo con conexión.':'No se pudo armar el PDF. Probá de nuevo.'}};
