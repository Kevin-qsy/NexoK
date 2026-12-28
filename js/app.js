import {countdownButton, syncCountdownPanel, escapeCountdown} from './countdowns.js';
import {saveMissionSpace,missionList,participants,countLabel,portrait} from './missions.js';
import {exitBoardOverlay} from './map-editor.js';
import {init,get,all,put,status,fold,deleteRecords,relatedIds} from './store.js';
import {seed,GUILD_ID} from './seed.js';
import {$,$$,ctx,views,hooks,explorers,on,run,open,closeTab,tab,nav,modules,owner,tabIcon,docName,inCampaign,mission,canOpen,h,ic,action,iconBtn,namedIcon,modal,confirm,toast,fail,head,empty,hydrate,bindUI,dateText,searchBox} from './ui.js';
import './notes.js';import './maps.js';import './adversaries.js';import './encounters.js';import './graph.js';import './backup.js';
const home=()=>({type:'overview',key:'overview'});

const defaultTabs=()=>[home()];
function validTabs(tabs){
 return Array.isArray(tabs)?tabs.filter(t=>t&&canOpen(t.type,t.id)&&t.key===(t.id?t.type+'-'+t.id:t.type)):[];
}
function recall(cid){
 const saved=get('space-'+cid);
 ctx.mid=get(saved?.activeMissionId)?.type==='mission'?saved.activeMissionId:null;
 ctx.tabs=validTabs(saved?.tabs);
 if(!ctx.tabs.length)ctx.tabs=defaultTabs();
 ctx.active=ctx.tabs.some(t=>t.key===saved?.active)?saved.active:ctx.tabs[0].key;
 ctx.writingFocus=saved?.writingFocus??false;ctx.scroll={};
 ctx.expanded=new Set(get('mission-space-'+ctx.mid)?.expanded||[]);
 ctx.filter={};ctx.moduleState={};ctx.explorer=saved?.explorer??innerWidth>750;
}
ctx.persist=()=>{
 const prefs={id:'preferences',type:'meta',theme:ctx.theme,cid:ctx.cid,navSmall:ctx.navSmall,navWidth:ctx.navWidth,explorerWidth:ctx.explorerWidth};
 const sp={id:'space-'+ctx.cid,type:'workspace',cid:ctx.cid,tabs:ctx.tabs,active:ctx.active,activeMissionId:ctx.mid,explorer:ctx.explorer,writingFocus:ctx.writingFocus};
 return put(prefs,sp,...saveMissionSpace()).catch(fail);
};
function navItem(key){const m=modules[key];return `<button class="nav-item ${nav()===key?'active':''}" data-act="navigate" data-id="${key}" aria-label="${h(m.label)}" title="${h(m.label)}" ${nav()===key?'aria-current="page"':''}>${ic(m.icon,18)}<span>${h(key==='settings'?'Configurações':m.label)}</span></button>`}
const brand=`<div class="brand"><img src="./assets/nexo.svg" alt=""><strong>Nexo<span>Gent</span></strong></div>`;
function side(){const m=mission();return `<aside class="sidebar"><div id="nav-grip" role="separator" aria-label="Redimensionar navegação" aria-orientation="vertical" tabindex="0"></div>${brand}
${m?`<div class="mission-now"><button data-act="navigate" data-id="missions" title="${h(m.name)}">${ic('bookmark',17)}
 <span><small>MISSÃO ATIVA</small><b>${h(m.name)}</b></span></button>${iconBtn('exit-mission','Sair da missão','log-out')}</div>`:''}
<div class="nav-label">ÁREA DE TRABALHO</div><nav>${['overview','missions',...(m?['notes']:[]),'maps','graph'].map(navItem).join('')}</nav><div class="nav-label second">DAGGERHEART</div><nav>${['adversaries','encounters','players'].map(navItem).join('')}
<button type="button" class="nav-item countdown-nav" data-act="countdowns" title="Contagens regressivas" aria-label="Contagens regressivas">${ic('hourglass',18)}<span>Contagens</span></button></nav><div class="side-bottom"><nav>${navItem('settings')}</nav><div class="user-line"><span class="avatar">M</span><div><strong>Mestre</strong><small>Espaço local</small></div>${iconBtn('theme','Alternar tema',ctx.theme==='dark'?'sun':'moon')}</div></div></aside>`}
function tabs(){return `<header class="workspace-bar">${iconBtn('toggle-nav','Recolher ou expandir navegação','panel-left','', 'icon-btn nav-toggle')}<div class="tab-scroller" role="tablist">${ctx.tabs.map(t=>`<div class="tab ${ctx.active===t.key?'active':''}"><button role="tab" aria-selected="${ctx.active===t.key}" data-act="activate-tab" data-id="${h(t.key)}">${ic(tabIcon(t.type),15)}<span>${h(t.type==='combat'?'Combate · '+docName(t.type,t.id):docName(t.type,t.id))}</span></button>${iconBtn('close-tab','Fechar aba','x',t.key,'tab-close')}</div>`).join('')}</div>${iconBtn('search','Abrir uma aba','plus','','icon-btn add-tab')}<span class="bar-space"></span>${countdownButton()}<button class="global-search" data-act="search">${ic('search',15)}<span>Buscar</span><kbd>Ctrl K</kbd></button>${iconBtn('quick-help','Atalhos de teclado','circle-help','','icon-btn help-btn')}</header>`}
function statusHTML(){const s=status.state;return `<i class="status-dot ${s==='error'?'bad':''}"></i>${s==='saved'?'Salvo localmente':s==='saving'?'Salvando…':s==='error'?'Falha ao salvar':'Carregando…'}`}
function hasExplorer(){return tab().type!=='maps'&&!!explorers[nav()]&&!!ctx.cid}
function paintShell(){
 if(!mission()&&ctx.mid){ctx.mid=null;delete ctx.moduleState.graph;delete ctx.moduleState.limitRoster;ctx.expanded.clear()}
 ctx.tabs=validTabs(ctx.tabs);
 document.documentElement.dataset.theme=ctx.theme;document.documentElement.style.setProperty('--explorer-width',ctx.explorerWidth+'px');if(ctx.navWidth)document.documentElement.style.setProperty('--custom-nav-width',ctx.navWidth+'px');if(!ctx.tabs.some(t=>t.key===ctx.active))ctx.active=ctx.tabs[0]?.key||'';
 $('#app').innerHTML=`<div class="shell ${ctx.navSmall?'nav-small':''} ${ctx.writingFocus&&tab().type==='note'?'writing-focus':''}">${side()}<div class="workspace">${tabs()}<div class="work-body">${hasExplorer()&&ctx.explorer?`<aside class="explorer"><div class="explorer-inner">${explorers[nav()]()}</div><div id="explorer-grip" role="separator" aria-orientation="vertical" aria-label="Redimensionar explorador" tabindex="0"></div></aside>`:''}<main id="main" tabindex="-1"></main></div><footer class="status-bar"><span>${ic('hard-drive',13)} NexoGent 0.1 · Local</span><span class="save-state">${statusHTML()}</span></footer></div></div>`;
 paintContent();
 syncCountdownPanel();
 bindDivider($('#explorer-grip'),'.explorer','explorerWidth','--explorer-width',145,465);
 bindDivider($('#nav-grip'),'.sidebar','navWidth','--custom-nav-width',150,330);
 hydrate($('#app'));$('.tab.active')?.scrollIntoView({block:'nearest',inline:'nearest'});$('#main').scrollTop=ctx.scroll[ctx.active]||0;
}
function bindDivider(grip,selector,key,variable,low,high){
 if(!grip)return;
 const element=$(selector),width=()=>element.getBoundingClientRect().width;
 const set=value=>{ctx[key]=Math.round(Math.max(low,Math.min(high,value)));document.documentElement.style.setProperty(variable,ctx[key]+'px');grip.setAttribute('aria-valuenow',ctx[key])};
 grip.setAttribute('aria-valuemin',low);grip.setAttribute('aria-valuemax',high);grip.setAttribute('aria-valuenow',Math.round(width()));
 grip.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();const origin=e.clientX,initial=width();grip.setPointerCapture(e.pointerId);grip.onpointermove=ev=>set(initial+ev.clientX-origin);grip.onpointerup=grip.onpointercancel=()=>{grip.onpointermove=null;ctx.persist()}};
 grip.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();set(width()+(e.key==='ArrowRight'?10:-10));ctx.persist()}};
}
function paintContent(){const t=tab(),main=$('#main');if(!main)return;if(!ctx.tabs.length){main.innerHTML='<div class="page empty-workspace">'+empty('panels-top-left','Nenhuma aba aberta','Abra uma nota, mapa ou encontro pela navegação ou pela busca.',action('search','Buscar conteúdo','search','button primary'))+'</div>';hydrate(main);return}
 const name=modules[nav()]?.label||'Guilda',m=mission();
 const section=m&&['graph','notes'].includes(nav())?
 `<button class="crumb-mission" data-act="navigate" data-id="missions" title="${h(m.name)}">${h(m.name)}</button>${ic('chevron-right',13)}`:'';
 const path=`<div class="breadcrumb">${hasExplorer()?iconBtn('explorer','Mostrar ou recolher explorador','panel-left-close'):''}${ic('shield',14)}<button data-act="navigate" data-id="overview">GENT</button>${ic('chevron-right',13)}${section}<span>${h(name)}</span></div>`;
 try{main.innerHTML=`<div class="page ${t.type==='overview'?'overview-page':''} ${h(t.type)}-page">${path}${views[t.type]?.(t.id)||''}</div>`;hydrate(main);hooks[t.type]?.(t.id)}catch(e){main.innerHTML=empty('triangle-alert','Não foi possível abrir o conteúdo',e.message);fail(e)}
}
ctx.render=paintShell;ctx.content=paintContent;ctx.closeTemporary=()=>escapeCountdown()||exitBoardOverlay();
on('writing-focus',()=>{ctx.writingFocus=!ctx.writingFocus;ctx.persist();ctx.render()});
on('navigate',key=>open(key));on('open-record',(id,el)=>open(el.dataset.kind||get(id)?.type,id));on('activate-tab',key=>{const t=ctx.tabs.find(x=>x.key===key);if(t)open(t.type,t.id)});on('close-tab',closeTab);
on('theme',()=>{ctx.theme=ctx.theme==='dark'?'light':'dark';ctx.persist();ctx.render()});on('explorer',()=>{if(ctx.writingFocus&&tab().type==='note'){ctx.writingFocus=false;ctx.explorer=true}else ctx.explorer=!ctx.explorer;ctx.persist();ctx.render()});on('toggle-nav',()=>{ctx.navSmall=!ctx.navSmall;ctx.persist();ctx.render()});
on('quick-help',()=>modal({title:'Atalhos de teclado',body:`<div class="shortcut-list"><div>Buscar e abrir conteúdo <kbd>Ctrl K</kbd></div><div>Criar nota <kbd>Ctrl Alt N</kbd></div><div>Comandos no editor <kbd>/</kbd></div><div>Vincular nota <kbd>[[</kbd></div><div>Fechar menu, janela, painel temporário ou aba <kbd>Esc</kbd></div></div>`}));

function statistic(dest,type,singular,plural,icon,tone){
 const count=inCampaign(type).length;
 return `<button class="stat" data-act="navigate" data-id="${dest}">${namedIcon(icon,tone,21)}<span><strong>${count}</strong><small>${count===1?singular:plural}</small></span></button>`
}
function recentMissions(list){
 return list.map(m=>`<button class="recent-row" data-act="open-mission" data-id="${m.id}" title="Abrir notas">
 ${namedIcon(m.id===ctx.mid?'bookmark':'book-open',m.id===ctx.mid?'mint':'violet',18)}
 <span class="row-title"><strong>${h(m.name)}</strong><small>${countLabel(participants(m).length,'participante','participantes')}${m.id===ctx.mid?' · Missão ativa':''}</small></span>
 <span class="row-date">${dateText(m.date)}</span>${ic('chevron-right',15)}</button>`).join('');
}
function partyPanel(m){
 const list=m?participants(m):inCampaign('player');
 const title=m?'Participantes':'Jogadores';
 const btn=m?action('edit-mission','Gerenciar','pencil','text-btn',m.id):action('navigate','Ver todos','','text-btn','players');
 return `<section class="panel"><header class="panel-head"><h2>${ic('users-round',18)}${title}</h2>${btn}</header>
 ${list.length?list.slice(0,4).map(p=>`<button class="recent-row" data-act="navigate" data-id="players">${portrait(p)}
 <span class="row-title"><strong>${h(p.name)}</strong><small>${h(p.hp)} PV  ·  ${h(p.stress)} PS  ·  ${h(p.armor)} de armadura</small></span>${ic('chevron-right',14)}</button>`).join(''):
 m?empty('users-round','Sem participantes','Escolha os personagens desta missão.',action('edit-mission','Selecionar participantes','users-round','button',m.id)):
 empty('users-round','Cadastre seu grupo','Adicione personagens para selecioná-los nas missões.',action('new-player','Cadastrar jogador','user-round-plus'))}</section>`;
}
views.overview=()=>{
 const list=missionList(),m=mission();
 return head('Visão geral',action('new-mission','Criar missão','plus','button primary'))+
 `<section class="hero"><img class="hero-image" src="./assets/vale.webp" alt=""><div class="hero-veil"></div>
 <div class="hero-copy"><div class="hero-tag">${ic('compass',14)} GENT &nbsp; / &nbsp; DAGGERHEART</div>
 <h2>Guilda de Exploração<br>da Nova Terra</h2>
 <div class="hero-meta">${action('navigate','Registro de Missões','book-open','button hero-action','missions')}${action('navigate','Ver mapa','map','button hero-action','maps')}</div>
 </div></section>
 <div class="stat-grid">${statistic('missions','mission','Missão','Missões','book-open','mint')}${statistic('players','player','Jogador','Jogadores','users-round','violet')}${statistic('maps','map','Submapa','Submapas','map','blue')}${statistic('encounters','encounter','Encontro','Encontros','swords','amber')}</div>
 <div class="dashboard-grid"><section class="panel recent-panel">
 <header class="panel-head"><h2>${ic('clock-3',18)}Missões recentes</h2>${action('navigate','Ver todas','','text-btn','missions')}</header>
 ${list.length?recentMissions(list.slice(0,4)):empty('book-open','Prepare sua primeira missão','Crie a missão para organizar as notas da sessão e escolher quem participa.',action('navigate','Abrir registro','arrow-right','button','missions'))}</section>
 ${partyPanel(m)}</div>`;
};
on('delete',id=>{
 const r=get(id);if(!r||['campaign','mission'].includes(r.type))return;
 const affected=relatedIds(id).size;
 const times=r.type==='player'?inCampaign('mission').filter(m=>m.playerIds.includes(id)).length:0;
 const impact=times?'O personagem também será removido de '+countLabel(times,'missão','missões')+'. ':
  affected>1?`Este item e ${affected-1} registro(s) associado(s) serão excluídos. `:'Este item será excluído. ';
 confirm('Excluir “'+(r.name||'registro')+'”?',impact+'Esta ação é permanente.',async()=>{
  await deleteRecords(id);
  ctx.tabs=validTabs(ctx.tabs);
  if(!ctx.tabs.some(t=>t.key===ctx.active)){
   ctx.tabs=ctx.tabs.length?ctx.tabs:defaultTabs();ctx.active=ctx.tabs.at(-1).key
  }
  if(!get(ctx.moduleState.folder))delete ctx.moduleState.folder;
  ctx.expanded=new Set([...ctx.expanded].filter(k=>get(k)));
  ctx.persist();ctx.render();toast('Item excluído.');
 })
});
on('search',()=>{const records=()=>[...['note','mission','map','encounter','player'].flatMap(t=>inCampaign(t)),...all('adversary')];const search=(q='')=>records().filter(r=>fold(r.name+' '+(r.body||'')+' '+(r.description||'')).includes(fold(q))).slice(0,25);
 const rows=list=>list.length?list.map(r=>`<button type="button" class="find-row" data-find="${r.id}">${namedIcon(tabIcon(r.type),'mint',16)}<span>${h(r.name)}<small>${h(modules[owner[r.type]||'players']?.label||'')}</small></span>${ic('corner-down-left',14)}</button>`).join(''):'<p class="hint">Nenhum resultado.</p>';
 modal({title:'Buscar no espaço de trabalho',body:searchBox('global-query','Pesquisar por título ou conteúdo…')+`<div id="found">${rows(search())}</div>`,after:(el,close)=>{const inp=$('#global-query',el);inp.oninput=()=>{$('#found',el).innerHTML=rows(search(inp.value));hydrate(el)};el.onclick=e=>{const b=e.target.closest('[data-find]');if(b){close();const r=get(b.dataset.find);r?.type==='player'?open('players'):r?.type==='mission'?run('open-mission',r.id):r&&open(r.type,r.id)}};inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('[data-find]',el)?.click()}}}})});
addEventListener('nexo:save',()=>{const e=$('.save-state');if(e){e.innerHTML=statusHTML();e.title=status.error||'Dados armazenados no navegador'}});
addEventListener('nexo:external',()=>{if(!document.activeElement?.closest('input,textarea,[contenteditable=true],.modal-layer'))ctx.render()});
async function boot(){try{await init();await seed();const pref=get('preferences');ctx.cid=GUILD_ID;ctx.theme=pref?.theme||'dark';ctx.navSmall=pref?.navSmall??innerWidth<820;ctx.explorerWidth=pref?.explorerWidth||218;ctx.navWidth=pref?.navWidth;recall(ctx.cid);bindUI();ctx.render();globalThis.addEventListener('unhandledrejection',e=>{if(e.reason?.name==='QuotaExceededError')fail(Error('Armazenamento cheio. Exporte um backup para proteger seus dados.'))});}catch(e){$('#app').innerHTML=`<div class="load-screen"><h1>Não foi possível abrir o NexoGent</h1><p>${h(e.message)}</p><button onclick="location.reload()" class="button">Tentar novamente</button></div>`}}
boot();
