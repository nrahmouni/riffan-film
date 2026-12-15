import {publicIndex} from './public-index.mjs';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export function renderHome(template){
 const data=publicIndex();
 const cards=data.results.map(x=>'<article class="tile static-tile"><div class="poster"><span>'+esc(x.title)+'</span>'+(x.poster?'<img loading="lazy" src="'+esc(x.poster)+'" alt="">':'')+'</div><div class="tile-body"><strong>'+esc(x.title)+'</strong><small>'+ (x.type==='movie'?'Película':'Serie')+' · Ficha informativa</small></div></article>').join('');
 return template.replace('<!--INITIAL_INDEX-->',cards).replace('<!--INITIAL_COUNT-->',String(data.overall)+' títulos');
}
