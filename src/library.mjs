import {readFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {normalizeLanguage,normalizeSource} from './fastload.mjs';

const idRE=/^[A-Za-z0-9._:-]{1,120}$/;
const positive=n=>Number.isSafeInteger(n)&&n>0;
const text=(v,max=200)=>typeof v==='string'?v.slice(0,max):'';
const langList=v=>[...new Set((Array.isArray(v)?v:[]).slice(0,40).map(normalizeLanguage))];
const ids=v=>[...new Set((Array.isArray(v)?v:[]).filter(x=>typeof x==='string'&&idRE.test(x)&&x!=='local').slice(0,8))];
const image=v=>typeof v==='string'&&/^https:\/\/image\.tmdb\.org\/t\/p\/[A-Za-z0-9_]+\/[A-Za-z0-9_.-]+$/.test(v)?v:null;
export function validateLibrary(doc,origins){
 if(!Array.isArray(doc)||doc.length>20000)throw Error('Invalid library');
 const seen=new Set(),mapped=new Set();
 return doc.map(x=>{
  if(!x||!idRE.test(x.id||'')||seen.has(x.id)||!['movie','series'].includes(x.type)||!text(x.title))throw Error('Invalid title');
  seen.add(x.id);
  if(x.tmdbId!=null&&!positive(x.tmdbId))throw Error('Invalid TMDB id');
  if(x.tmdbId){const key=x.type+':'+x.tmdbId;if(mapped.has(key))throw Error('Duplicate TMDB mapping');mapped.add(key);}
  const episodes=[],epIds=new Set(),coordinates=new Set();
  if(!Array.isArray(x.episodes)||x.episodes.length>3000)throw Error('Invalid episodes');
  for(const e of x.episodes){
   if(!e||!idRE.test(e.id||'')||epIds.has(e.id))throw Error('Invalid episode id');epIds.add(e.id);
   if(x.type==='series'&&e.season!=null){if(!Number.isSafeInteger(e.season)||e.season<0||!positive(e.number))throw Error('Invalid season/episode');const k=e.season+':'+e.number;if(coordinates.has(k))throw Error('Duplicate episode');coordinates.add(k);}
   if(!Array.isArray(e.sources)||e.sources.length>100)throw Error('Invalid sources');
   const sources=e.sources.map(s=>normalizeSource(s,'local',origins)).filter(Boolean);
   const providerIds=ids(e.providerIds??x.providerIds);
   episodes.push({id:e.id,title:text(e.title)||e.id,season:e.season,number:e.number,description:text(e.description,4000),languages:langList([...(e.languages||[]),...sources.map(s=>s.language)]),sources,providerIds});
  }
  return {id:x.id,type:x.type,title:text(x.title),description:text(x.description,8000),year:Number.isInteger(Number(x.year))?Number(x.year):null,genre:text(x.genre,100),tmdbId:x.tmdbId,imdbId:/^tt\d+$/.test(x.imdbId||'')?x.imdbId:undefined,poster:image(x.poster),backdrop:image(x.backdrop),episodes};
 });
}
export function publicTitle(item,configuredIds=new Set()){
 const {episodes,...title}=item;
 const result=episodes.map(({sources,providerIds,...e})=>({...e,playable:sources.some(s=>!s.expiresAt||s.expiresAt>Date.now()+5000)||providerIds.some(id=>configuredIds.has(id))}));
 return {...title,playable:result.some(e=>e.playable),episodes:result};
}
export function attachAvailability(metadata,items,configuredIds){
 const item=items.find(i=>i.type===metadata.type&&i.tmdbId===metadata.tmdbId);
 if(!item)return {...metadata,playable:false};
 const local=publicTitle(item,configuredIds);
 return {...metadata,...local,title:metadata.title||local.title,description:metadata.description||local.description,poster:metadata.poster||local.poster,backdrop:metadata.backdrop||local.backdrop};
}
export class Library{
 constructor(file,origins){this.file=file;this.origins=origins;this.items=[];this.version='empty';this.signature='';this.error=false;this.pending=null;}
 async load(){if(this.pending)return this.pending;const work=this.read();this.pending=work;try{return await work;}finally{this.pending=null;}}
 async read(){try{const info=await stat(this.file);if(info.size>20*1024*1024)throw Error('Library too large');const signature=info.mtimeMs+':'+info.size+':'+info.ino;if(signature===this.signature&&!this.error)return this.items;const raw=await readFile(this.file,'utf8');const next=validateLibrary(JSON.parse(raw),this.origins);this.items=next;this.signature=signature;this.version=createHash('sha256').update(raw).digest('hex').slice(0,24);this.error=false;}catch{if(!this.error)console.warn('Library unavailable or invalid; playback disabled');this.items=[];this.version='unavailable';this.error=true;}return this.items;}
}
