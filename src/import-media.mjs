// Imports administrator-owned media already present on disk. No remote video discovery.
import {readdir,readFile,writeFile,rename,stat,mkdir} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {detail,season} from './metadata.mjs';
import {validateLibrary,} from './library.mjs';
import {originsFrom} from './fastload.mjs';

const movieRE=/^movie-(\d{1,9})-([a-z]{2,3}(?:-[a-zA-Z0-9]{2,8})?)-(360|480|576|720|1080|1440|2160)p\.mp4$/i;
const seriesRE=/^tv-(\d{1,9})-s(\d{1,3})e(\d{1,4})-([a-z]{2,3}(?:-[a-zA-Z0-9]{2,8})?)-(360|480|576|720|1080|1440|2160)p\.mp4$/i;
export function parseName(name){
 let m=movieRE.exec(name);if(m&&Number(m[1])>0)return {kind:'movie',tmdbId:Number(m[1]),episode:'film',language:m[2].toLowerCase(),quality:Number(m[3])};
 m=seriesRE.exec(name);if(m&&Number(m[1])>0&&Number(m[3])>0)return {kind:'tv',tmdbId:Number(m[1]),episode:'s'+Number(m[2])+'e'+Number(m[3]),season:Number(m[2]),number:Number(m[3]),language:m[4].toLowerCase(),quality:Number(m[5])};
 return null;
}
export async function importMedia({mediaDir,output,token=process.env.TMDB_API_TOKEN,language='es-ES',fetcher=fetch,replace=false,origins=originsFrom(process.env.MEDIA_ORIGINS||'')}={}){
 if(!mediaDir||!output)throw Error('MEDIA_DIR and CATALOG_FILE are required');
 if(!token)throw Error('Configure TMDB_API_TOKEN before importing');
 const groups=new Map(),ignored=[];
 const entries=await readdir(mediaDir,{withFileTypes:true});
 if(entries.length>20000)throw Error('Too many files in media directory');
 for(const entry of entries){
  if(!entry.isFile())continue;
  const p=parseName(entry.name);if(!p){if(/\.mp4$/i.test(entry.name))ignored.push(entry.name);continue;}
  const info=await stat(join(mediaDir,entry.name));if(info.size<1){ignored.push(entry.name);continue;}
  const k=p.kind+':'+p.tmdbId;
  if(!groups.has(k))groups.set(k,{...p,episodes:new Map()});
  const g=groups.get(k);
  if(!g.episodes.has(p.episode))g.episodes.set(p.episode,{id:p.episode,season:p.season,number:p.number,sources:[],languages:[]});
  const ep=g.episodes.get(p.episode);
  const source={id:p.episode+'-'+p.language+'-'+p.quality,url:'/media/'+entry.name,type:'mp4',language:p.language,quality:p.quality};
  if(ep.sources.some(s=>s.id===source.id))throw Error('Duplicate quality/language: '+entry.name);
  const stem=entry.name.slice(0,-4),subName=stem+'.vtt';
  if(entries.some(e=>e.isFile()&&e.name===subName))source.subtitles=[{label:p.language,language:p.language,url:'/media/'+subName}];
  ep.sources.push(source);ep.languages.push(p.language);
 }
 if(!groups.size)throw Error('No matching MP4 files; existing catalog unchanged');
 const imported=[];
 for(const g of groups.values()){
  const d=await detail({kind:g.kind,id:g.tmdbId,language,token,fetcher});
  const seasons=new Map(),eps=[];
  for(const ep of g.episodes.values()){
   if(g.kind==='tv'){
    if(!seasons.has(ep.season))seasons.set(ep.season,await season({id:g.tmdbId,number:ep.season,language,token,fetcher}));
    const m=seasons.get(ep.season).episodes.find(e=>e.number===ep.number);
    if(!m)throw Error('TMDB episode not found: '+g.tmdbId+' '+ep.id);
    ep.title=m.title;ep.description=m.description;
   }else ep.title=d.title;
   eps.push(ep);
  }
  eps.sort((a,b)=>(a.season||0)-(b.season||0)||(a.number||0)-(b.number||0));
  imported.push({id:'tmdb:'+g.kind+':'+g.tmdbId,type:d.type,tmdbId:g.tmdbId,imdbId:d.imdbId,title:d.title,description:d.description,year:Number(d.year)||null,genre:d.genres?.[0]||'',poster:d.poster,backdrop:d.backdrop,episodes:eps});
 }
 let previous=[];if(!replace){try{previous=JSON.parse(await readFile(output,'utf8'));if(!Array.isArray(previous))throw Error('Invalid existing catalog');}catch(e){if(e.code!=='ENOENT')throw e;}}
 const next=[...previous.filter(x=>!imported.some(y=>x.id===y.id||(x.type===y.type&&x.tmdbId===y.tmdbId))),...imported];
 validateLibrary(next,origins);
 await mkdir(dirname(resolve(output)),{recursive:true});const tmp=output+'.'+process.pid+'.tmp';
 await writeFile(tmp,JSON.stringify(next,null,2)+'\n',{mode:0o600});await rename(tmp,output);
 return {titles:imported.length,episodes:imported.reduce((n,x)=>n+x.episodes.length,0),total:next.length,ignored};
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(new URL(import.meta.url).pathname)){
 try{const r=await importMedia({mediaDir:process.env.MEDIA_DIR,output:process.env.CATALOG_FILE,replace:process.argv.includes('--replace')});console.log(JSON.stringify(r));}catch(e){console.error(e.message);process.exitCode=1;}
}
