// Original implementation of the metadata layer observed in ClipBox.
// TMDB provides metadata, not media or distribution rights.
const cache=new Map(), pending=new Map();
const image=(s,size)=>typeof s==='string'&&/^\/[A-Za-z0-9_.-]+$/.test(s)?'https://image.tmdb.org/t/p/'+size+s:null;
const langOf=l=>/^[a-z]{2}-[A-Z]{2}$/.test(l||'')?l:'es-ES';
const validId=n=>Number.isSafeInteger(Number(n))&&Number(n)>0&&Number(n)<=999999999;
async function request(path,params,{token=process.env.TMDB_API_TOKEN,fetcher=fetch}={}){
 if(!token)throw Error('TMDB not configured');
 const url=new URL('https://api.themoviedb.org/3'+path);
 for(const [k,v] of Object.entries(params))if(v!==''&&v!=null)url.searchParams.set(k,String(v));
 const key=url.href,hit=cache.get(key);if(hit&&Date.now()-hit.at<300000)return hit.value;
 if(pending.has(key))return pending.get(key);
 if(pending.size>=32)throw Error('Metadata busy');
 const work=(async()=>{const r=await fetcher(url,{headers:{Authorization:'Bearer '+token,Accept:'application/json'},signal:AbortSignal.timeout(6000),redirect:'error'});if(!r.ok)throw Error('Metadata unavailable');const value=await r.json();cache.set(key,{at:Date.now(),value});while(cache.size>500)cache.delete(cache.keys().next().value);return value;})();
 pending.set(key,work);try{return await work;}finally{pending.delete(key);}
}
function movie(x,t){return {id:'tmdb:'+t+':'+x.id,tmdbId:x.id,type:t==='tv'?'series':'movie',title:x.title||x.name||'Sin título',originalTitle:x.original_title||x.original_name||'',description:x.overview||'',year:String(x.release_date||x.first_air_date||'').slice(0,4),poster:image(x.poster_path,'w342'),backdrop:image(x.backdrop_path,'w780'),rating:Math.round((x.vote_average||0)*10)/10,originalLanguage:x.original_language,genreIds:x.genre_ids||x.genres?.map(g=>g.id)||[],episodes:[],playable:false};}
export async function discover({query='',kind='all',page=1,language='es-ES',section='trending',genre='',year='',country='',token=process.env.TMDB_API_TOKEN,fetcher=fetch}={}){
 if(!token)return {configured:false,results:[],page:1,totalPages:0};
 const q=String(query).trim().slice(0,120),p=Math.max(1,Math.min(500,Math.trunc(Number(page)||1)));
 const type=['movie','tv'].includes(kind)?kind:'all',lang=langOf(language);
 const genres=/^\d{1,5}$/.test(genre)?genre:'',yr=/^(19|20)\d{2}$/.test(year)?year:'',co=/^[A-Z]{2}$/.test(country)?country:'';
 const params={language:lang,page:p};
 let endpoint;
 if(q){endpoint='/search/'+(type==='all'?'multi':type);params.query=q;params.include_adult='false';if(yr&&type!=='all')params[type==='tv'?'first_air_date_year':'primary_release_year']=yr;}
 else if(genres||yr||co||section==='discover'||section==='anime'){const t=type==='all'?(section==='anime'?'tv':'movie'):type;endpoint='/discover/'+t;params.include_adult='false';params.sort_by='popularity.desc';if(genres)params.with_genres=genres;if(yr)params[t==='tv'?'first_air_date_year':'primary_release_year']=yr;if(co)params.with_origin_country=co;if(section==='anime'){params.with_genres='16';params.with_original_language='ja';}}
 else if(['popular','top_rated','now_playing','upcoming','on_the_air','airing_today'].includes(section)&&type!=='all'){const allowed=type==='movie'?['popular','top_rated','now_playing','upcoming']:['popular','top_rated','on_the_air','airing_today'];endpoint='/'+type+'/'+(allowed.includes(section)?section:'popular');}
 else endpoint='/trending/'+type+'/week';
 const data=await request(endpoint,params,{token,fetcher});
 const inferred=type==='all'?(endpoint.startsWith('/discover/')?endpoint.split('/').pop():'all'):type;
 const results=(data.results||[]).filter(x=>!x.adult&&['movie','tv'].includes(x.media_type||inferred)).slice(0,20).map(x=>movie(x,x.media_type||inferred));
 return {configured:true,results,page:p,totalPages:Math.min(500,data.total_pages||1)};
}
export async function genres({kind='movie',language='es-ES',token,fetcher=fetch}={}){const type=kind==='tv'?'tv':'movie';const d=await request('/genre/'+type+'/list',{language:langOf(language)},{token,fetcher});return (d.genres||[]).map(g=>({id:g.id,name:g.name}));}
export async function detail({kind,id,language='es-ES',token,fetcher=fetch}={}){
 if(!['movie','tv'].includes(kind)||!validId(id))throw Error('Invalid title');
 const x=await request('/'+kind+'/'+Number(id),{language:langOf(language),append_to_response:'external_ids,credits,recommendations,images'},{token,fetcher});
 if(x.adult)throw Error('Unavailable');
 return {...movie(x,kind),imdbId:x.imdb_id||x.external_ids?.imdb_id||null,runtime:x.runtime||x.episode_run_time?.[0]||null,genres:(x.genres||[]).map(g=>g.name),countries:x.origin_country||x.production_countries?.map(c=>c.iso_3166_1)||[],status:x.status,cast:(x.credits?.cast||[]).slice(0,20).map(c=>({name:c.name,character:c.character,photo:image(c.profile_path,'w185')})),seasons:(x.seasons||[]).filter(s=>s.season_number>=0).map(s=>({number:s.season_number,title:s.name,count:s.episode_count,poster:image(s.poster_path,'w342')})),recommendations:(x.recommendations?.results||[]).filter(y=>!y.adult).slice(0,12).map(y=>movie(y,kind))};
}
export async function season({id,number,language='es-ES',token,fetcher=fetch}={}){
 if(!validId(id)||!/^\d{1,3}$/.test(String(number)))throw Error('Invalid season');
 const d=await request('/tv/'+Number(id)+'/season/'+Number(number),{language:langOf(language)},{token,fetcher});
 return {number:Number(number),title:d.name,episodes:(d.episodes||[]).map(e=>({id:'s'+e.season_number+'e'+e.episode_number,season:e.season_number,number:e.episode_number,title:e.name||'Episodio '+e.episode_number,description:e.overview||'',runtime:e.runtime,still:image(e.still_path,'w342'),airDate:e.air_date,tmdbEpisodeId:e.id,playable:false,languages:[]}))};
}
