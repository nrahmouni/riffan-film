import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const snapshot=JSON.parse(await readFile(new URL('./public-index.json',import.meta.url),'utf8'));
const fold=x=>String(x||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
const items=snapshot.items.map(x=>({id:'index:'+createHash('sha256').update(x.type+':'+x.title).digest('hex').slice(0,20),type:x.type,title:x.title,groups:x.groups,description:'Ficha informativa del índice público. No dispone de una fuente de vídeo asociada.',episodes:[],playable:false,metadataOnly:true}));
export function publicIndex({query='',kind='all',group='',page=1}={}){
 const q=fold(String(query).slice(0,120)),byKind=items.filter(x=>kind==='all'||x.type===kind);
 const selected=byKind.filter(x=>(!group||x.groups.includes(group))&&(!q||fold(x.title).includes(q)));
 const p=Math.max(1,Math.min(1000,Math.trunc(Number(page)||1)));
 return {source:snapshot.source,observedDate:snapshot.observedDate,total:selected.length,overall:items.length,page:p,totalPages:Math.max(1,Math.ceil(selected.length/40)),groups:[...new Set(byKind.flatMap(x=>x.groups))],results:selected.slice((p-1)*40,p*40)};
}
