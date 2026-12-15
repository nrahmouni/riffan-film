// Public metadata synchronization only: no playback endpoints or video URLs.
import {load} from 'cheerio';
import {readFile,mkdir,writeFile,rename,stat} from 'node:fs/promises';
import {dirname} from 'node:path';
const HOSTS=new Set(['movidy.work','movidy.pw']);
const IMAGE_HOSTS=new Set(['i.movidy.pw','image.tmdb.org']);
const fold=x=>String(x||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
const clean=x=>String(x||'').replace(/\s+/g,' ').trim().slice(0,240);
const key=x=>x.type+':'+fold(x.title);
function safeURL(raw,base,hosts=HOSTS){try{const u=new URL(raw,base);if(u.protocol==='https:'&&hosts.has(u.hostname)&&!u.port&&!u.username&&!u.password)return u;}catch{}return null;}
function posterURL(raw,base){const u=safeURL(raw,base,IMAGE_HOSTS);return u&&/\.(?:jpg|jpeg|png|webp|avif)$/i.test(u.pathname)?u.href:null;}
function normalize(row){
 if(!row||!['movie','series'].includes(row.type)||typeof row.title!=='string')return null;
 const title=clean(row.title);if(!title)return null;
 const year=Number(row.year);
 return {type:row.type,title,groups:[...new Set((Array.isArray(row.groups)?row.groups:[]).filter(g=>typeof g==='string').map(clean).filter(Boolean))].slice(0,12),year:Number.isInteger(year)&&year>=1880&&year<=2100?year:null,poster:posterURL(row.poster,'https://movidy.work/')};
}
function classify(heading){const h=fold(heading);
 if(h.includes('series')&&h.includes('popular'))return ['series','Series populares'];
 if(h.includes('series')&&h.includes('actualiz'))return ['series','Series actualizadas'];
 if(h.includes('peliculas')&&h.includes('popular'))return ['movie','Películas populares'];
 if(h.includes('estrenos'))return ['movie','Estrenos'];
 if(h==='anadidos'||h.includes('ultimas peliculas'))return ['movie','Añadidos'];
 if(h.includes('top 10'))return [null,'Top 10'];
 return [null,null];
}
export function parseCatalogHTML(html,{url='https://movidy.work/',kind=null,known=[]}={}){
 const $=load(html);let currentKind=kind,group=kind==='movie'?'Películas':kind==='series'?'Series':null;
 const found=new Map(),untyped=[],next=new Set();
 const knownTypes=new Map(known.map(x=>[fold(x.title),x.type]));
 $('h1,h2,h3,h4,a[href]').each((_,el)=>{
  if(/^h[1-4]$/.test(el.tagName)){const [type,label]=classify($(el).text());if(label){currentKind=kind||type;group=label;}return;}
  const a=$(el),u=safeURL(a.attr('href'),url);if(!u)return;
  // Only public catalog list pagination. Never navigate into detail/player pages.
  if(/^\/(?:pelis|shows)(?:\/(?:page\/)?\d+)?\/?$/.test(u.pathname)){
   const page=u.searchParams.get('page');if([...u.searchParams.keys()].some(k=>k!=='page')||(page&&!/^\d{1,4}$/.test(page)))return;
   u.hash='';next.add(u.href);return;
  }
  if(!/^\/ver\/[^/]+\/?$/.test(u.pathname))return;
  const img=a.find('img').first();
  const title=clean(a.attr('title')||a.find('h2,h3,h4').first().text()||a.text()||img.attr('alt'));
  if(!title||/^(ver ahora|ver|watch|image|play|\d+)$/i.test(title))return;
  const type=currentKind||knownTypes.get(fold(title));
  const row={title,type,groups:group?[group]:[],poster:posterURL(img.attr('data-src')||img.attr('data-lazy-src')||img.attr('src'),url)};
  if(!type){untyped.push(row);return;}
  const n=normalize(row),k=key(n),old=found.get(k);found.set(k,old?{...old,poster:old.poster||n.poster,groups:[...new Set([...old.groups,...n.groups])]}:n);
 });
 for(const row of untyped){const type=knownTypes.get(fold(row.title))||[...found.values()].find(x=>fold(x.title)===fold(row.title))?.type;if(!type)continue;const n=normalize({...row,type}),k=key(n),old=found.get(k);found.set(k,old?{...old,groups:[...new Set([...old.groups,...n.groups])]}:n);}
 return {items:[...found.values()],next:[...next].slice(0,100)};
}
export function parseMetadataJSON(data,kind){
 const rows=Array.isArray(data)?data:(data?.results||data?.items||data?.data||[]);
 if(!Array.isArray(rows))return [];
 return rows.slice(0,1000).flatMap(x=>{
  if(!x||typeof x!=='object')return [];
  const t=kind||({movie:'movie',pelicula:'movie',película:'movie',tv:'series',series:'series',serie:'series',show:'series'})[fold(x.media_type||x.type)];
  const n=normalize({type:t,title:x.title||x.name,year:x.year,poster:x.poster,groups:t==='movie'?['Películas']:['Series']});return n?[n]:[];
 });
}
async function boundedBody(r,max=2*1024*1024){if(!r.ok||!r.body)throw Error('HTTP '+r.status);const reader=r.body.getReader(),parts=[];let total=0;try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>max)throw Error('Response too large');parts.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}return Buffer.concat(parts).toString('utf8');}
export class CatalogSync{
 constructor({seed,cacheFile='',enabled=false,fetcher=fetch,now=Date.now,interval=900000,maxPages=8,feed=''}={}){
  Object.assign(this,{seed,cacheFile,enabled,fetcher,now,interval,maxPages,feed});
  this.items=new Map((seed.items||[]).map(normalize).filter(Boolean).map(x=>[key(x),x]));
  this.pending=[];this.visited=new Set();this.lastAttempt=null;this.lastSuccess=null;this.error=null;this.inflight=null;this.ready=this.restore();
 }
 async restore(){if(!this.cacheFile)return;try{if((await stat(this.cacheFile)).size>12*1024*1024)return;const d=JSON.parse(await readFile(this.cacheFile,'utf8'));if(!Array.isArray(d.items))return;this.merge(d.items);this.lastSuccess=Number.isFinite(d.lastSuccess)?d.lastSuccess:null;this.pending=(Array.isArray(d.pending)?d.pending:[]).filter(x=>{const u=safeURL(x,'https://movidy.work/');return u&&/^\/(?:pelis|shows)(?:\/(?:page\/)?\d+)?\/?$/.test(u.pathname);}).slice(0,500);this.visited=new Set((Array.isArray(d.visited)?d.visited:[]).slice(0,5000));}catch{}}
 merge(rows){for(const x of rows){const n=normalize(x);if(!n)continue;const k=key(n),old=this.items.get(k);this.items.set(k,old?{...old,year:n.year||old.year,poster:n.poster||old.poster,groups:[...new Set([...old.groups,...n.groups])].slice(0,12)}:n);if(this.items.size>=20000)break;}}
 snapshot(){return {source:this.seed.source,observedDate:this.lastSuccess?new Date(this.lastSuccess).toISOString().slice(0,10):this.seed.observedDate,items:[...this.items.values()]};}
 status(){return {enabled:this.enabled,total:this.items.size,lastSuccess:this.lastSuccess,lastAttempt:this.lastAttempt,running:!!this.inflight,pendingPages:this.pending.length,error:this.error,complete:false};}
 async persist(){if(!this.cacheFile)return;const raw=JSON.stringify({items:[...this.items.values()],lastSuccess:this.lastSuccess,pending:this.pending,visited:[...this.visited].slice(-5000)});if(Buffer.byteLength(raw)>12*1024*1024)return;await mkdir(dirname(this.cacheFile),{recursive:true});const tmp=this.cacheFile+'.'+process.pid+'.tmp';await writeFile(tmp,raw,{mode:0o600});await rename(tmp,this.cacheFile);}
 async read(url){const u=safeURL(url,'https://movidy.work/');if(!u)throw Error('Origin rejected');const r=await this.fetcher(u,{signal:AbortSignal.timeout(7000),redirect:'error',headers:{Accept:'text/html, application/json','Accept-Language':'es-ES,es;q=0.9','User-Agent':'RiffanFilm-Catalog/1.0'}});return {body:await boundedBody(r),type:r.headers.get('content-type')||''};}
 refresh(){if(!this.enabled)return Promise.resolve(this.status());if(this.inflight)return this.inflight;if(this.lastAttempt!==null&&this.now()-this.lastAttempt<this.interval)return Promise.resolve(this.status());const work=this.run();this.inflight=work;return work.finally(()=>{this.inflight=null;});}
 async run(){await this.ready;this.lastAttempt=this.now();this.error=null;let success=0;
  try{
   const r=await this.read('https://movidy.work/');const p=parseCatalogHTML(r.body,{known:[...this.items.values()]});if(!p.items.length)throw Error('No metadata');this.merge(p.items);success++;
   this.pending.push(...p.next.filter(x=>!this.visited.has(x)&&!this.pending.includes(x)));
  }catch{this.error='Portada no disponible o formato distinto';}
  if(this.feed){try{const r=await this.read(this.feed);const items=parseMetadataJSON(JSON.parse(r.body));if(items.length){this.merge(items);success++;}}catch{this.error='Feed JSON no disponible';}}
  // Only routes actually linked from public pages, bounded per cycle.
  const retries=[];for(let i=0;i<this.maxPages&&this.pending.length;i++){
   const url=this.pending.shift();if(this.visited.has(url))continue;
   try{const u=new URL(url),kind=u.pathname.startsWith('/pelis')?'movie':'series';const r=await this.read(url);const p=parseCatalogHTML(r.body,{url,kind,known:[...this.items.values()]});if(!p.items.length)throw Error('No metadata');this.merge(p.items);this.visited.add(url);success++;this.pending.push(...p.next.filter(x=>!this.visited.has(x)&&!this.pending.includes(x)));}catch{retries.push(url);this.error='Algunas páginas del catálogo no están disponibles';}
  }
  this.pending=[...new Set([...this.pending,...retries])].slice(0,500);
  // Revisit listing roots after a full pass to capture future additions.
  if(!this.pending.length)this.visited.clear();
  if(success){this.lastSuccess=this.now();try{await this.persist();}catch{this.error='No se pudo guardar la copia del índice';}}
  return this.status();
 }
}
