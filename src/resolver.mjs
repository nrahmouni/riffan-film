// Independent source selection for a rights-cleared catalog.
export class Resolver {
  constructor({now=Date.now,ttl=72*3600000,capacity=300}={}) { this.now=now; this.ttl=ttl; this.capacity=capacity; this.cache=new Map(); this.health=new Map(); }
  rank(episode,language='und',maxQuality=1080) {
    const key=JSON.stringify([episode.id,episode.sources.map(s=>s.id),language,maxQuality]);
    const cached=this.cache.get(key);
    if(cached && this.now()-cached.at<this.ttl) return cached.value;
    const score=s=> (s.language===language?10000:s.language==='und'?5000:0) + s.quality - this.penalty(s.id);
    const value=episode.sources.filter(s=>s.quality<=maxQuality && (language==='und'||s.language===language||s.language==='und')).sort((a,b)=>score(b)-score(a));
    this.cache.delete(key); this.cache.set(key,{at:this.now(),value});
    while(this.cache.size>this.capacity) this.cache.delete(this.cache.keys().next().value);
    return value;
  }
  penalty(id){const h=this.health.get(id);return h&&this.now()-h.at<6*3600000?Math.min(h.failures,3)*2000:0;}
  report(id,ok){const h=this.health.get(id); if(ok)this.health.delete(id);else this.health.set(id,{at:this.now(),failures:(h&&this.now()-h.at<6*3600000?h.failures:0)+1}); this.cache.clear();}
}
