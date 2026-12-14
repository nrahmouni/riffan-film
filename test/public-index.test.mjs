import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publicIndex} from '../src/public-index.mjs';
test('public index pagination and no playback claims',()=>{
 const first=publicIndex(), second=publicIndex({page:2}), third=publicIndex({page:3});
 assert.equal(first.overall,99);
 const all=[...first.results,...second.results,...third.results];
 assert.equal(all.length,99);assert.equal(new Set(all.map(x=>x.id)).size,99);
 assert.ok(all.every(x=>x.playable===false&&x.episodes.length===0));
 assert.equal(publicIndex({kind:'movie'}).total,60);
 assert.equal(publicIndex({kind:'series'}).total,39);
 assert.equal(publicIndex({group:'Top 10'}).total,10);
 assert.equal(publicIndex({query:'juego de tronos'}).total,1);
});
