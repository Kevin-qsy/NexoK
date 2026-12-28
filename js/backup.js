import {VERSION,records,get,all,change,flush,clearUrls,blobFor,refIds,advData} from './store.js';
import {ctx,views,on,h,namedIcon,head,action,confirm,toast,download,filePick} from './ui.js';
import {exportMarkdown} from './notes.js';
import {reviewQueue} from './adversaries.js';
import {importJSON} from './importer.js';
import {buildArchive,readArchive} from './archive.js';
let loading;
async function zipLib(){if(window.JSZip)return window.JSZip;loading||=new Promise((ok,no)=>{const s=document.createElement('script');s.src=new URL('../vendor/zip.js',import.meta.url).href;s.onload=()=>ok(window.JSZip);s.onerror=()=>{loading=null;no(Error('Falha ao abrir o componente ZIP.'))};document.head.append(s)});return loading}
const cleanName=s=>String(s||'arquivo').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-').slice(0,130);
on('backup-full',async()=>{
 await flush();
 const data=await buildArchive(await zipLib(),'full',[...records.values()]);
 download('NexoGent-backup-'+new Date().toISOString().slice(0,10)+'.zip',new Blob([data],{type:'application/zip'}));
 toast('Backup completo exportado.');
});
on('restore-full',()=>filePick('.zip',async file=>{const {rows,blobs}=await readArchive(await zipLib(),file,'full');confirm('Restaurar backup completo?','Missões no arquivo — '+rows.filter(r=>r.type==='mission').length+'. A restauração substituirá todos os dados atuais do NexoGent neste navegador.',async()=>{const old=[...records.values()];await change({put:rows,del:old.map(r=>r.id),blobs,dropBlobs:old.filter(r=>r.type==='attachment').map(r=>r.id),keepTime:true});clearUrls();location.reload()},'Restaurar backup')}));
const dataURL=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(blob)});
on('export-library',async()=>{const out=[];for(const a of all('adversary')){const d=advData(a);if(a.image)d.imageData=await dataURL(await blobFor(a.image));out.push(d)}download('NexoGent-adversarios.json',JSON.stringify({format:'nexo-adversarios',version:VERSION,adversaries:out},null,2));toast('Biblioteca exportada.')});
on('import-library',()=>filePick('.json',async f=>reviewQueue(importJSON(JSON.parse(await f.text())))));
on('export-note-assets',async id=>{const Zip=await zipLib(),zip=new Zip(),note=get(id);let md=exportMarkdown(note);for(const k of new Set(refIds(note.body))){const a=get(k);if(a?.type!=='attachment')continue;const path='anexos/'+k+'-'+cleanName(a.name||'imagem').replace(/\s/g,'-');zip.file(path,new Uint8Array(await(await blobFor(k)).arrayBuffer()));md=md.split('attachment:'+k).join(path)}zip.file(cleanName(note.name)+'.md',md);download(cleanName(note.name)+'.zip',await zip.generateAsync({type:'blob'}));toast('Nota e anexos exportados.')});
function row(icon,title,desc,buttons,tone='mint'){return '<div class="setting">'+namedIcon(icon,tone)+'<div><h3>'+h(title)+'</h3><p>'+h(desc)+'</p></div><div class="actions">'+buttons+'</div></div>'}
views.settings=()=>head('Configurações e backup')+'<h2 class="section-title">Preferências</h2><section class="panel">'+row('sun-moon','Aparência','Tema atual: '+(ctx.theme==='dark'?'escuro':'claro'),action('theme',ctx.theme==='dark'?'Usar tema claro':'Usar tema escuro','sun-moon'))+row('keyboard','Atalhos','Comandos disponíveis no espaço de trabalho.',action('quick-help','Ver atalhos','keyboard'))+'</section><h2 class="section-title">Dados locais</h2><section class="panel">'+row('archive','Backup completo','Inclui missões, notas, fichas, mapas, contagens e combates.',action('backup-full','Criar backup ZIP','download','button primary')+action('restore-full','Restaurar','upload'))+row('skull','Biblioteca global','Fichas estruturadas e imagens em um arquivo JSON.',action('export-library','Exportar','download')+action('import-library','Importar','upload'),'amber')+'</section><p class="hint settings-note">Os dados ficam no IndexedDB deste navegador e dispositivo. Guarde um backup antes de limpar os dados do site.</p>';

