// TMDB is metadata only. Never resolves or implies rights to a video.
const cache=new Map();
export async function discover({query='',kind='all',page=1,language='es-ES',token=process.env.TMDB_API_TOKEN,fetcher=fetch}={}){
  if(!token)return {configured:false,results:[],page:1,totalPages:0};
  const q=String(query).trim().slice(0,120),p=Math.max(1,Math.min(20,Number(page)||1));
  const lang=/^[a-z]{2}-[A-Z]{2}$/.test(language)?language:'es-ES';
  const type=['movie','tv'].includes(kind)?kind:'all';
  const endpoint=q?'/search/'+(type==='all'?'multi':type):'/trending/'+type+'/week';
  const url=new URL('https://api.themoviedb.org/3'+endpoint);url.searchParams.set('language',lang);url.searchParams.set('page',String(p));if(q){url.searchParams.set('query',q);url.searchParams.set('include_adult','false');}
  const key=url.href,hit=cache.get(key);if(hit&&Date.now()-hit.at<300000)return hit.value;
  const r=await fetcher(url,{headers:{Authorization:'Bearer '+token,Accept:'application/json'},signal:AbortSignal.timeout(6000),redirect:'error'});if(!r.ok)throw Error('Metadata unavailable');
  const data=await r.json();const image=(s,size)=>typeof s==='string'&&/^\/[A-Za-z0-9_.-]+$/.test(s)?'https://image.tmdb.org/t/p/'+size+s:null;
  const results=(data.results||[]).filter(x=>!x.adult&&['movie','tv'].includes(x.media_type||type)).slice(0,20).map(x=>{const t=x.media_type||type;return {id:'tmdb:'+t+':'+x.id,tmdbId:x.id,type:t==='tv'?'series':'movie',title:x.title||x.name||'Sin título',description:x.overview||'',year:String(x.release_date||x.first_air_date||'').slice(0,4),poster:image(x.poster_path,'w342'),backdrop:image(x.backdrop_path,'w780'),rating:Math.round((x.vote_average||0)*10)/10,originalLanguage:x.original_language,episodes:[],playable:false};});
  const value={configured:true,results,page:p,totalPages:Math.min(20,data.total_pages||1)};cache.set(key,{at:Date.now(),value});while(cache.size>200)cache.delete(cache.keys().next().value);return value;
}
