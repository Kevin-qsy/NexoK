import {validCountdown} from './countdown-model.js';
import {checkAttacks} from './damage.js';
import {isBoard,validBoardItem} from './map-model.js';
import {VERSION,blobFor,refIds,privateTypes} from './store.js';
const types=new Set('meta workspace campaign folder note link map marker road layer mission missionSpace region countdown adversary experience feature player encounter member combat instance attachment graphpos'.split(' '));
export function validatePack(pack){
 if(pack?.format!=='nexogent'||pack.version!==VERSION||pack.kind!=='full'||!Array.isArray(pack.records))throw Error('Formato ou versão de backup incompatível.');
 const map=new Map(),err=m=>{throw Error('Backup inválido. '+m)};
 for(const r of pack.records){if(!r||!types.has(r.type)||typeof r.id!=='string'||!/^[-\w]{1,180}$/.test(r.id)||map.has(r.id))err('Identificador inválido ou duplicado.');map.set(r.id,r)}
 const ref=(r,k,tt)=>{if(r[k]==null||r[k]==='')return;const dest=map.get(r[k]);if(!dest||!tt.includes(dest.type)||r.cid&&dest.cid&&r.cid!==dest.cid)err('Referência ausente ou fora da Guilda em '+(r.name||r.type)+'.')};
 const fields={missionId:['mission'],cid:['campaign'],parent:['folder'],noteId:['note'],submap:['map'],mapId:['map'],layer:['layer'],cover:['attachment'],image:['attachment'],art:['attachment'],adversaryId:['adversary'],encounterId:['encounter'],combatId:['combat'],sourceId:['adversary'],from:['note'],to:['note']};
 for(const r of pack.records){for(const [k,valid] of Object.entries(fields))ref(r,k,valid);
 if(privateTypes.has(r.type)){
  if(!r.missionId||r.cid!=='gent')err('Falta a missão de uma nota ou pasta.');
  for(const key of ['parent','from','to','noteId']){
   if(r[key]&&map.get(r[key])?.missionId!==r.missionId)err('Vínculo entre missões distintas.');
  }
 }
 if(r.type==='mission'){
  if(r.cid!=='gent'||!r.name?.trim()||!Array.isArray(r.playerIds)||new Set(r.playerIds).size!==r.playerIds.length||r.playerIds.some(id=>map.get(id)?.type!=='player'))err('Missão ou participantes inválidos.');
 }
 if(r.type==='missionSpace'&&(!Array.isArray(r.expanded)||!Array.isArray(r.noteIds)))err('Abas de missão inválidas.');
 if(r.noteRefs&&(!Array.isArray(r.noteRefs)||r.noteRefs.some(k=>map.get(k)?.type!=='note')))err('Nota vinculada ausente.');
 if(r.type==='note')for(const id of refIds(r.body)){
  const linked=map.get(id);
  if(!linked||linked.cid&&linked.cid!==r.cid||linked.type==='note'&&linked.missionId!==r.missionId)err('Vínculo inválido em '+r.name+'.')
 }
 if(r.type==='campaign'&&(!Number.isSafeInteger(r.radius)||r.radius<1||r.radius>40))err('Dimensão de grade inválida.');
 if(['map','region'].includes(r.type)){
  if(typeof r.cell!=='string'||!/^-?\d+,-?\d+$/.test(r.cell))err('Hexágono inválido.');
  const [q,b]=r.cell.split(',').map(Number);
  if(Math.max(Math.abs(q),Math.abs(b),Math.abs(q+b))>map.get('gent')?.radius)err('Hexágono fora do mapa.');
 }
 if(r.type==='countdown'&&!validCountdown(r))err('Contagem regressiva inválida.');
 if(r.type==='folder'){const visited=new Set([r.id]);let p=map.get(r.parent);while(p){if(visited.has(p.id))err('Ciclo entre pastas.');visited.add(p.id);p=map.get(p.parent)}}
 if(isBoard(r)&&r.camera&&(!Number.isFinite(r.camera.x)||!Number.isFinite(r.camera.y)||!Number.isFinite(r.camera.zoom)||r.camera.zoom<=0))err('Câmera do mapa inválida.');
 if((r.type==='marker'||r.type==='road')&&isBoard(map.get(r.mapId))){
  if(!validBoardItem(r)||r.layer&&map.get(r.layer)?.mapId!==r.mapId)err('Elemento inválido no mapa criado.');
 }else if(r.type==='road')err('Caminho sem mapa editável.');
 else if(r.type==='marker'&&(!Number.isFinite(r.x)||!Number.isFinite(r.y)||r.x<0||r.x>1||r.y<0||r.y>1||r.layer&&map.get(r.layer)?.mapId!==r.mapId))err('Marcador com posição ou camada inválida.');
 if(r.type==='instance'&&(!r.sheet||!Array.isArray(r.hpMarks)||!Array.isArray(r.stressMarks)))err('Instância de combate incompleta.');
 const sheet=r.type==='instance'?r.sheet:r;
 if((r.type==='adversary'||r.type==='instance')&&sheet.attacks!==undefined)checkAttacks(sheet.attacks);
 if(r.type==='attachment'&&r.builtin&&!['./assets/vale.webp','./assets/ruinas.webp','./assets/atlas.webp'].includes(r.builtin))err('Origem de imagem inválida.')
 }
 if(map.get('gent')?.type!=='campaign'||pack.records.filter(r=>r.type==='campaign').length!==1)err('O backup deve conter a Guilda.');return map
}
export async function buildArchive(Zip,kind,original,readBlob=blobFor){const zip=new Zip(),pack={format:'nexogent',version:VERSION,kind,created:new Date().toISOString(),records:structuredClone(original)};validatePack(pack);
 for(const r of pack.records.filter(x=>x.type==='attachment')){const b=await readBlob(r.id);zip.file('assets/'+r.id,new Uint8Array(await b.arrayBuffer()));r.size=b.size;r.mime=b.type||r.mime;delete r.builtin}
 zip.file('nexogent.json',JSON.stringify(pack));return zip.generateAsync({type:'uint8array',compression:'DEFLATE',compressionOptions:{level:3}})}
export async function readArchive(Zip,file,kind){const zip=await Zip.loadAsync(await file.arrayBuffer(),{checkCRC32:true});const doc=zip.file('nexogent.json');if(!doc)throw Error('Escolha um backup criado no NexoGent.');const pack=JSON.parse(await doc.async('string'));validatePack(pack);if(pack.kind!==kind)throw Error('Selecione um backup completo do NexoGent.');const blobs=[];for(const a of pack.records.filter(r=>r.type==='attachment')){const entry=zip.file('assets/'+a.id);if(!entry)throw Error('O arquivo '+a.name+' está ausente.');const bytes=await entry.async('uint8array');if(a.size!=null&&bytes.byteLength!==a.size)throw Error('Tamanho de arquivo inválido.');blobs.push([a.id,new Blob([bytes],{type:a.mime})]);delete a.builtin}return {rows:pack.records,blobs}}

