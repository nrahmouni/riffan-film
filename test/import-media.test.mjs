import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {importMedia,parseName} from '../src/import-media.mjs';
import {FastLoad} from '../src/fastload.mjs';
test('import parses TMDB IDs, languages and season/episode numbers',()=>{
 assert.deepEqual(parseName('tv-123-s01e02-es-MX-720p.mp4'),{kind:'tv',tmdbId:123,episode:'s1e2',season:1,number:2,language:'es-mx',quality:720});
 assert.equal(parseName('../movie-123-en-720p.mp4'),null);
});
test('import loads TMDB metadata, ignores symlinks, preserves catalog on errors',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'rf-import-'));try{
 const output=join(dir,'catalog.json');
 await writeFile(join(dir,'movie-98765-es-ES-720p.mp4'),'test bytes');
 await writeFile(join(dir,'movie-98765-es-ES-720p.vtt'),'WEBVTT\n');
 await symlink(join(dir,'movie-98765-es-ES-720p.mp4'),join(dir,'movie-98766-en-720p.mp4'));
 const fetcher=async url=>{assert.equal(url.hostname,'api.themoviedb.org');assert.equal(url.pathname,'/3/movie/98765');return new Response(JSON.stringify({id:98765,title:'Test owned title',release_date:'2020-01-01',genres:[{name:'Drama'}]}));};
 const r=await importMedia({mediaDir:dir,output,token:'test',fetcher});assert.equal(r.titles,1);
 const items=JSON.parse(await readFile(output,'utf8'));assert.equal(items[0].title,'Test owned title');assert.equal(items[0].episodes[0].sources[0].subtitles.length,1);
 await assert.rejects(importMedia({mediaDir:dir,output,token:''}));assert.deepEqual(JSON.parse(await readFile(output,'utf8')),items);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('local source cache persists and language variants remain distinct',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'rf-cache-'));try{const stateFile=join(dir,'state.json');const item={id:'owned',libraryVersion:'1'},ep={id:'film',sources:[{id:'es',url:'/media/a.mp4',quality:720,language:'es-es'},{id:'lat',url:'/media/b.mp4',quality:720,language:'es-mx'}]};
 const first=new FastLoad({stateFile});const found=await first.resolve(item,ep,{language:'es-es'});assert.deepEqual(found.map(s=>s.id),['es']);await first.saves;
 const second=new FastLoad({stateFile});await second.ready;assert.equal(second.cache.size,1);assert.deepEqual((await second.resolve(item,ep,{language:'es-mx'})).map(s=>s.id),['lat']);
 }finally{await rm(dir,{recursive:true,force:true});}
});
