import {get,put,make,deleteRecords,fold,flush,status,missionRows} from './store.js';
import {$,$$,ctx,views,hooks,on,open,tab,mission,inCampaign,h,ic,head,action,iconBtn,
 field,modal,confirm,toast,pop,item,empty,img,searchBox,dateText,hydrate,dismissMenu} from './ui.js';

export const participants=m=>(m?.playerIds||[]).map(get).filter(p=>p?.type==='player'&&p.cid===ctx.cid);
export const countLabel=(n,one,many)=>n+' '+(n===1?one:many);
export const portrait=p=>p.image?img(p.image,'portrait',p.name):`<span class="portrait letter" aria-hidden="true">${h(Array.from(p.name)[0]?.toLocaleUpperCase('pt-BR'))}</span>`;
export const missionList=()=>inCampaign('mission').sort((a,b)=>b.updated.localeCompare(a.updated));
export const notesFor=id=>missionRows('note',ctx.cid,id);

const isPrivate=t=>t.type==='note'||t.type==='notes';
const spaceId=id=>'mission-space-'+id;
export function saveMissionSpace(){
 const m=mission();if(!m)return [];
 const space=get(spaceId(m.id));
 const noteIds=ctx.tabs.filter(t=>t.type==='note'&&get(t.id)?.missionId===m.id).map(t=>t.id);
 const prev=tab().type==='note'?tab().id:tab().type==='notes'?null:space?.last;
 const last=noteIds.includes(prev)?prev:null;
 return [{id:spaceId(m.id),type:'missionSpace',cid:ctx.cid,missionId:m.id,noteIds,last,expanded:[...ctx.expanded]}];
}

function resetNotes(){
 ctx.tabs=ctx.tabs.filter(t=>!isPrivate(t));
 ctx.expanded.clear();
 delete ctx.filter.tree;delete ctx.filter.notes;delete ctx.scroll.notes;delete ctx.scroll.graph;
 delete ctx.moduleState.folder;delete ctx.moduleState.graph;
 delete ctx.moduleState.limitRoster;
 ctx.writingFocus=false;
 dismissMenu();
}
function present(m){
 ctx.mid=m?.id||null;
 if(!m){open('missions');return}
 const saved=get(spaceId(m.id));
 ctx.expanded=new Set(saved?.expanded||[]);
 ctx.explorer=innerWidth>750;
 ctx.tabs.push({type:'notes',key:'notes',id:''});
 const ids=(saved?.noteIds||[]).filter(id=>get(id)?.type==='note'&&get(id).missionId===m.id);
 for(const id of ids)ctx.tabs.push({type:'note',key:'note-'+id,id});
 if(ids.includes(saved?.last))open('note',saved.last);else open('notes');
}
async function switchMission(id){
 const m=id?get(id):null;
 if(id&&(!m||m.type!=='mission'||m.cid!==ctx.cid))return toast('Missão indisponível.');
 document.activeElement?.blur();
 await flush();
 if(status.state==='error')throw Error('Falha ao salvar. A missão continua aberta.');
 if(m?.id===ctx.mid){
  ctx.explorer=innerWidth>750;
  const last=get(spaceId(id))?.last;
  if(last&&ctx.tabs.some(t=>t.id===last))open('note',last);else open('notes');
  return;
 }
 if(mission())await put(...saveMissionSpace());
 resetNotes();
 present(m);
}
on('open-mission',switchMission);
on('exit-mission',()=>switchMission(null));

function rosterField(selected){
 const list=inCampaign('player').sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
 return `<div class="pick-heading"><strong>Participantes</strong><span class="chip teal" id="pick-total" aria-live="polite"></span></div>`+
  (list.length?searchBox('pick-query','Buscar personagem…')+`<div class="roster" role="group" aria-label="Personagens da Guilda">
  ${list.map(p=>`<label class="pick-row" data-player="${h(p.id)}"><input name="participant" type="checkbox" value="${h(p.id)}" ${selected.includes(p.id)?'checked':''}>${portrait(p)}
  <span>${h(p.name)}</span><small>${h(p.hp)} PV · ${h(p.stress)} PS</small></label>`).join('')}
  <p class="hint" hidden>Nenhum personagem encontrado.</p></div>`:
  '<p class="no-players">Cadastre os personagens em <b>Jogadores</b>. Você pode salvar a missão agora e adicionar participantes depois.</p>');
}
function bindRoster(el){
 const rows=$$('.pick-row',el),query=$('#pick-query',el);
 const update=()=>{$('#pick-total',el).textContent=countLabel($$('input[name=participant]:checked',el).length,'selecionado','selecionados')};
 update();
 if(!query)return;
 el.addEventListener('change',update);
 query.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};
 query.oninput=()=>{
  for(const row of rows)row.hidden=!fold(get(row.dataset.player)?.name).includes(fold(query.value.trim()));
  $('.roster p',el).hidden=rows.some(row=>!row.hidden);
 };
}
function missionForm(id){
 const m=id?get(id):make('mission',{cid:ctx.cid,name:'',description:'',date:'',playerIds:[]});
 if(m?.type!=='mission')return;
 modal({title:id?'Editar missão':'Criar missão',cls:'mission-form',
  body:`<div class="mission-fields">${field('Nome da missão','name',m.name,{required:true,placeholder:'Nome da missão ou one-shot'})}
    ${field('Data da sessão','date',m.date,{type:'date'})}</div>`+
   field('Descrição','description',m.description,{area:true,rows:2,placeholder:'Objetivo ou resumo da missão (opcional)'})+rosterField(m.playerIds),
  submit:id?'Salvar alterações':'Criar missão',after:bindRoster,
  onSubmit:async(d,form)=>{
   const name=d.name.trim();
   if(!name){form.elements.name.focus();throw Error('Informe o nome da missão.')}
   if(id&&!get(id))throw Error('A missão foi removida.');
   const playerIds=[...new Set(new FormData(form).getAll('participant'))].filter(k=>get(k)?.type==='player'&&get(k).cid===ctx.cid);
   await put({...m,name,description:d.description.trim(),date:d.date,playerIds});
   ctx.filter.missions='';ctx.moduleState.missionSort='recent';
   if(!id||tab().type==='missions')open('missions');else ctx.render();
   toast(id?'Missão atualizada.':'Missão criada.');
  }});
}
on('new-mission',()=>missionForm());
on('edit-mission',missionForm);
on('mission-menu',(id,el)=>pop(el,item('edit-mission','Editar missão','pencil',id)+
 (id===ctx.mid?item('exit-mission','Sair da missão','log-out'):'')+
 '<hr>'+item('remove-mission','Excluir missão','trash-2',id,true)));
on('remove-mission',id=>{
 const m=get(id);if(m?.type!=='mission')return;
 const n=notesFor(id).length;
 confirm('Excluir “'+m.name+'”?',`A missão, suas pastas e ${countLabel(n,'nota','notas')} serão excluídas permanentemente. As fichas em Jogadores, os mapas e os encontros serão preservados.`,async()=>{
  const active=id===ctx.mid;
  await flush();await deleteRecords(id);
  if(active){resetNotes();ctx.mid=null}
  open('missions');toast('Missão excluída.');
 });
});

function missionCard(m){
 const active=m.id===ctx.mid,roster=participants(m);
 const names=roster.map(p=>p.name).join(', ');
 return `<article class="mission-card panel ${active?'is-current':''}" data-mission="${m.id}">
  <div class="split ms-top"><span>${ic('calendar-days',15)}${m.date?dateText(m.date,true):'Sem data'}</span>
  ${active?'<span class="current-flag">Ativa</span>':''}${iconBtn('mission-menu','Opções da missão','ellipsis',m.id)}</div>
  <h2><button data-act="open-mission" data-id="${m.id}">${h(m.name)}</button></h2>
  ${m.description?`<p class="ms-description" title="${h(m.description)}">${h(m.description)}</p>`:''}
  <button class="ms-party" data-act="edit-mission" data-id="${m.id}" title="${h(names||'Gerenciar participantes')}">
  ${roster.length?`<span class="portraits">${roster.slice(0,5).map(portrait).join('')}${roster.length>5?`<span class="portrait extra">+${roster.length-5}</span>`:''}</span>`:ic('user-round-plus',18)}
  <span><b>${roster.length?countLabel(roster.length,'participante','participantes'):'Adicionar participantes'}</b>${names?`<small>${h(names)}</small>`:''}</span></button>
  <footer>${action('open-mission','Abrir notas','notebook-pen','button ms-open',m.id)}
  ${action('edit-mission','Editar','pencil','text-btn',m.id)}
  <small>${countLabel(notesFor(m.id).length,'nota','notas')}</small></footer>
 </article>`;
}
function listing(){
 const q=fold(ctx.filter.missions||'').trim();
 const list=missionList().filter(m=>fold([m.name,m.description,m.date,...participants(m).map(p=>p.name)].join(' ')).includes(q));
 if(ctx.moduleState.missionSort==='name')list.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
 if(ctx.moduleState.missionSort==='date')list.sort((a,b)=>b.date.localeCompare(a.date));
 return list.length?list.map(missionCard).join(''):`<div class="panel">${empty('search','Nenhuma missão encontrada','Experimente outro nome ou personagem.')}</div>`;
}
views.missions=()=>{
 const n=missionList().length;
 return head('Registro de Missões',n?action('new-mission','Criar missão','plus','button primary'):'')+
 (!n?`<section class="panel first-mission"><div>${ic('book-open',30)}<h2>Sua primeira missão</h2><p>Dê um nome à missão e escolha os personagens. As notas ficam disponíveis assim que você clicar em <strong>Abrir notas</strong>.</p>${action('new-mission','Criar missão','plus','button primary')}</div></section>`:
 `<div class="mission-filter">${searchBox('missions-query','Pesquisar missão ou personagem…',ctx.filter.missions)}
 <select id="missions-sort" aria-label="Ordenar missões">${[['recent','Últimas alterações'],['date','Data da sessão'],['name','Nome da missão']].map(([k,label])=>`<option value="${k}" ${ctx.moduleState.missionSort===k?'selected':''}>${label}</option>`).join('')}</select></div>
 <div class="mission-grid" id="mission-list">${listing()}</div>`);
};
hooks.missions=()=>{
 const input=$('#missions-query'),grid=$('#mission-list');if(!input)return;
 const draw=()=>{grid.innerHTML=listing();hydrate(grid)};
 input.oninput=()=>{ctx.filter.missions=input.value;draw()};
 $('#missions-sort').onchange=e=>{ctx.moduleState.missionSort=e.target.value;draw()};
};
