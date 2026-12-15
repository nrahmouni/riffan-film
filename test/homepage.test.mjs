import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {renderHome} from '../src/homepage.mjs';
test('SSR home renders 40 informational titles and escapes markup',()=>{
 const html=renderHome('<span><!--INITIAL_COUNT--></span><div><!--INITIAL_INDEX--></div>');
 assert.match(html,/99 títulos/);
 assert.equal((html.match(/class="tile static-tile"/g)||[]).length,40);
 assert.match(html,/Conclave/);
 assert.doesNotMatch(html,/Horizonte|<iframe|<video/);
});
test('production exposes real index in initial HTML without demo library',async()=>{
 process.env.NODE_ENV='production';process.env.SHOW_DEMO='0';delete process.env.CATALOG_FILE;
 const {createServer}=await import('../src/server.mjs');
 const server=createServer();server.listen(0,'127.0.0.1');await once(server,'listening');
 const base='http://127.0.0.1:'+server.address().port;
 try{
  const health=await (await fetch(base+'/api/health')).json();
  assert.equal(health.version,'0.8.0');assert.equal(health.indexTitles,99);assert.equal(health.demoMode,false);
  const r=await fetch(base+'/');const html=await r.text();
  assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/);
  assert.match(html,/Conclave/);assert.match(html,/99 títulos/);assert.match(html,/app\.js\?v=0\.8\.0/);
  assert.doesNotMatch(html,/INITIAL_INDEX|Horizonte|Tu próxima historia/);
  const catalog=await (await fetch(base+'/api/catalog')).json();assert.deepEqual(catalog,[]);
  const index=await (await fetch(base+'/api/public-index')).json();assert.equal(index.overall,99);
  const script=await fetch(base+'/app.js?v=0.8.0');assert.equal(script.status,200);assert.match(script.headers.get('cache-control'),/no-store/);
 }finally{await new Promise(r=>server.close(r));}
});
