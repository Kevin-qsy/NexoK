import {get,make,put,fold} from './store.js';
import {$,ctx,views,hooks,open,camp,inCampaign,h,ic,on,head,action,iconBtn,
 field,modal,toast,img,hydrate,searchBox} from './ui.js';
import {isBoard,clamp} from './map-model.js';
import {boardPreview} from './map-render.js';

// A coordenada axial é estável mesmo quando a área explorável cresce.
export const ORIGIN='0,0';
const state=()=>ctx.moduleState.world??={cell:ORIGIN,x:0,y:0,zoom:1};
export const activeCell=()=>state().cell;
const regionId=cell=>'region-'+cell.replace(',','_');
const region=cell=>get(regionId(cell));
const label=cell=>cell===ORIGIN?'Guilda':region(cell)?.name||'Hexágono '+cell.replace(',',', ');
const cells=()=>inCampaign('map');
const byCell=cell=>cells().filter(m=>m.cell===cell);
const radius=()=>camp().radius;
export function coordinates(n){
 const keys=[];
 for(let r=-n;r<=n;r++){
  for(let q=Math.max(-n,-r-n);q<=Math.min(n,-r+n);q++)keys.push(q+','+r);
 }
 return keys;
}
const size=50,step=size*Math.sqrt(3);
function locationOf(cell){
 const [q,r]=cell.split(',').map(Number);
 return {x:step*(q+r/2),y:size*1.5*r};
}
const polygon=Array.from({length:6},(_,i)=>{
 const a=(2*i-1)*Math.PI/6;
 return [(size-1.45)*Math.cos(a),(size-1.45)*Math.sin(a)].map(n=>n.toFixed(2)).join(',');
}).join(' ');
const house='<path class="house" d="M-16 -7L0 -21 16 -7 M-12 -10V5H12V-10 M-3 5V-4H3V5 M6 -16V-20H10V-13"/>';
function grid(){
 const groups=new Map();
 for(const m of cells())groups.set(m.cell,(groups.get(m.cell)||0)+1);
 return coordinates(radius()).map(cell=>{
  const {x,y}=locationOf(cell),name=label(cell),center=cell===ORIGIN,known=!!region(cell)?.name;
  const n=groups.get(cell)||0,selected=cell===activeCell();
  const caption=center?'Guilda':known?name:cell.replace(',',', ');
  const short=Array.from(caption).length>11?Array.from(caption).slice(0,10).join('')+'…':caption;
  return `<g transform="translate(${x} ${y})" class="territory ${center?'origin':''} ${known||n?'charted':''}" data-cell="${cell}" role="button"
   tabindex="${selected?'0':'-1'}" aria-label="${h(name)}" aria-pressed="${selected}">
   <title>${h(name)}${n?' · '+n+(n===1?' submapa':' submapas'):''}</title>
   <polygon points="${polygon}"/>${center?house:''}
   <text y="${center?22:n?-3:4}">${h(short)}</text>
   ${n?`<g class="sub-count" transform="translate(0 ${center?-33:16})"><circle r="10"/><text y="4">${n}</text></g>`:''}</g>`
 }).join('');
}
function pane(){
 const key=activeCell(),data=region(key),list=byCell(key);
 return `<div class="region-title"><div><small>${ic('hexagon',13)} ${key===ORIGIN?'Centro da Nova Terra':'Região '+key.replace(',',', ')}</small>
 <h2>${h(label(key))}</h2></div>${iconBtn('region-edit','Editar região','pencil',key)}</div>
 ${data?.description?`<p class="region-details">${h(data.description)}</p>`:''}
 <div class="region-split"><h3>Submapas</h3>${list.length?`<span class="chip">${list.length}</span>`:''}</div>
 <div class="region-tools">${action('create-board','Criar submapa','plus','button primary',key)}
 ${action('new-map','Importar imagem','image-plus','button',key)}</div>
 <div class="region-list">${list.map(m=>`<div class="region-sub">
 <button data-act="open-record" data-id="${m.id}">${isBoard(m)?boardPreview(m):img(m.image,'','')}
 <span>${h(m.name)}<small>${isBoard(m)?'Mapa editável':'Imagem'}</small></span></button>
 ${iconBtn('map-menu','Opções do submapa','ellipsis',m.id)}</div>`).join('')||
 '<p class="hint">Este hexágono ainda não tem submapas. Crie um mapa em branco ou importe uma imagem.</p>'}</div>`;
}
views.maps=()=>head('Nova Terra',action('world-index','Buscar no mapa','search')+action('world-expand','Expandir grade','expand'))+
 `<div class="world-layout">
 <div class="world-stage">
 <svg class="world-svg" role="group" aria-label="Mapa hexagonal da Nova Terra" preserveAspectRatio="xMidYMid meet"><g class="world-grid">${grid()}</g></svg>
 <div class="world-tools">${iconBtn('world-minus','Afastar','minus')}<output id="world-zoom">100%</output>${iconBtn('world-plus','Aproximar','plus')}${iconBtn('world-home','Voltar à Guilda','locate-fixed')}</div>
 <div class="north" aria-hidden="true">N${ic('navigation-2',17)}</div>
 </div>
 <aside id="region" aria-live="polite">${pane()}</aside></div>
 <div class="canvas-caption"><span>Selecione um hexágono para ver os submapas. Arraste para navegar.</span>
 <span>${1+3*radius()*(radius()+1)} hexágonos</span></div>`;
function redraw(){
 const svg=$('.world-svg');if(!svg)return;
 const s=state(),n=radius();
 const w=(2*n+1)*step+40,ht=2*(n*75+size)+40;
 svg.setAttribute('viewBox',[s.x-w/(2*s.zoom),s.y-ht/(2*s.zoom),w/s.zoom,ht/s.zoom].join(' '));
 $('#world-zoom').textContent=Math.round(s.zoom*100)+'%';
}
function magnify(factor,point){
 const s=state(),z=clamp(s.zoom*factor,.65,Math.max(5,radius()));
 if(point){
  s.x=point.x-(point.x-s.x)*s.zoom/z;
  s.y=point.y-(point.y-s.y)*s.zoom/z;
 }
 s.zoom=z;redraw();
}
function pick(cell,focus=false){
 const svg=$('.world-svg');
 if(!svg)return;
 const last=svg.querySelector('[aria-pressed="true"]'),next=svg.querySelector('[data-cell="'+cell+'"]');
 if(!next)return;
 const s=state();s.cell=cell;
 last?.setAttribute('aria-pressed','false');last?.setAttribute('tabindex','-1');
 next.setAttribute('aria-pressed','true');next.setAttribute('tabindex','0');
 const el=$('#region');el.innerHTML=pane();hydrate(el);el.scrollTop=0;
 if(focus){
  next.focus({preventScroll:true});
  const r=next.getBoundingClientRect(),v=svg.getBoundingClientRect();
  if(r.top<v.top||r.left<v.left||r.bottom>v.bottom||r.right>v.right){Object.assign(s,locationOf(cell));redraw()}
 }
}
hooks.maps=()=>{
 const s=state(),svg=$('.world-svg');redraw();
 const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
 svg.onwheel=e=>{e.preventDefault();magnify(e.deltaY<0?1.16:1/1.16,point(e))};
 let drag=null;
 svg.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  const cell=e.target.closest('[data-cell]')?.dataset.cell;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:s.x,cy:s.y,scale:svg.getScreenCTM().a,cell,moved:false};
  svg.setPointerCapture(e.pointerId);
 };
 svg.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<4)return;
  drag.moved=true;s.x=drag.cx-dx/drag.scale;s.y=drag.cy-dy/drag.scale;redraw();
 };
 svg.onpointercancel=()=>drag=null;
 svg.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(!drag.moved&&drag.cell)pick(drag.cell);
  drag=null;
 };
 svg.onclick=e=>{const cell=e.target.closest('[data-cell]')?.dataset.cell;if(cell&&e.detail===0)pick(cell)};
 svg.onkeydown=e=>{
  const key=e.target.closest('[data-cell]')?.dataset.cell;
  if(!key)return;
  const [q,r]=key.split(',').map(Number);
  const keys={ArrowLeft:[q-1,r],ArrowRight:[q+1,r],ArrowUp:[q,r-1],ArrowDown:[q,r+1]};
  if(keys[e.key]){e.preventDefault();pick(keys[e.key].join(','),true)}
  if(['Enter',' '].includes(e.key)){e.preventDefault();pick(key,true)}
 };
};
on('world-plus',()=>magnify(1.25));
on('world-minus',()=>magnify(.8));
on('world-home',()=>{Object.assign(state(),{zoom:1,x:0,y:0});redraw();pick(ORIGIN)});
on('world-expand',async()=>{
 const guild=camp();
 if(guild.radius>=40)return toast('A grade atingiu o limite de 40 anéis.');
 await put({...guild,radius:guild.radius+1});
 Object.assign(state(),{zoom:1,x:0,y:0});
 ctx.content();toast('Uma nova faixa de hexágonos foi adicionada.');
});
on('region-edit',cell=>{
 const old=region(cell)||make('region',{id:regionId(cell),cid:ctx.cid,cell});
 modal({title:'Editar região',body:(cell===ORIGIN?'':field('Nome da região','name',old.name,{placeholder:label(cell)}))+
  field('Descrição','description',old.description,{area:true,rows:4}),onSubmit:async d=>{
   await put({...old,name:cell===ORIGIN?'Guilda':d.name.trim(),description:d.description.trim()});
   ctx.content();toast('Região atualizada.');
  }});
});
on('world-return',key=>{
 const cell=key||ORIGIN;
 Object.assign(state(),{cell,...locationOf(cell)});
 open('maps');
});
on('world-index',()=>{
 const names=[ORIGIN,...inCampaign('region').map(r=>r.cell),...cells().map(m=>m.cell)];
 const list=[...new Set(names)].map(cell=>({cell,name:label(cell),detail:'Região'}))
  .concat(cells().map(m=>({...m,detail:label(m.cell)})));
 modal({title:'Buscar no mapa',body:searchBox('world-query','Buscar região ou submapa…')+'<div id="locations"></div>',after:(el,close)=>{
  const input=$('#world-query',el),box=$('#locations',el);
  const update=()=>{
   box.innerHTML=list.map((r,i)=>fold(r.name+' '+r.detail+' '+r.cell).includes(fold(input.value))?
    `<button class="find-row" data-loc="${i}" type="button">${ic(r.id?'map':'hexagon',16)}
    <span>${h(r.name)}<small>${h(r.detail)}</small></span></button>`:'').join('')||'<p class="hint">Nenhum resultado.</p>';
   hydrate(box);
  };
  box.onclick=e=>{
   const b=e.target.closest('[data-loc]');if(!b)return;
   const r=list[Number(b.dataset.loc)];close();Object.assign(state(),{cell:r.cell,...locationOf(r.cell)});
   if(r.id)open('map',r.id);else ctx.content();
  };
  input.oninput=update;
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();box.querySelector('button')?.click()}};
  update();
 }});
});
