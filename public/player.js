export class MediaEngine{
  constructor(video,onError,onTracks){this.video=video;this.onError=onError;this.onTracks=onTracks;this.engine=null;this.mode='mp4';}
  static formats(video){const a=['mp4'];if(video.canPlayType('application/vnd.apple.mpegurl')||globalThis.Hls?.isSupported())a.push('hls');if(globalThis.dashjs&&globalThis.MediaSource)a.push('dash');return a;}
  destroy(){if(this.engine){if(this.mode==='hls')this.engine.destroy();if(this.mode==='dash')this.engine.reset();this.engine=null;}for(const t of this.video.querySelectorAll('track'))t.remove();}
  open(source,onReady){this.destroy();this.mode=source.type||'mp4';const v=this.video;for(const s of source.subtitles||[]){const track=document.createElement('track');track.kind='subtitles';track.label=s.label;track.srclang=s.language;track.src=s.url;v.append(track);}
    if(this.mode==='hls'&&!v.canPlayType('application/vnd.apple.mpegurl')){if(!globalThis.Hls?.isSupported())return this.onError();const h=new Hls({enableWorker:true,startLevel:-1,maxBufferLength:20,backBufferLength:30});this.engine=h;h.on(Hls.Events.MEDIA_ATTACHED,()=>h.loadSource(source.url));h.on(Hls.Events.MANIFEST_PARSED,()=>{this.onTracks();onReady();});h.on(Hls.Events.AUDIO_TRACKS_UPDATED,()=>this.onTracks());h.on(Hls.Events.SUBTITLE_TRACKS_UPDATED,()=>this.onTracks());h.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal)this.onError();});h.attachMedia(v);return;}
    if(this.mode==='dash'){if(!globalThis.dashjs)return this.onError();const d=dashjs.MediaPlayer().create();this.engine=d;d.on(dashjs.MediaPlayer.events.STREAM_INITIALIZED,()=>{this.onTracks();onReady();});d.on(dashjs.MediaPlayer.events.ERROR,()=>this.onError());d.initialize(v,source.url,false);return;}
    v.src=source.url;v.load();this.onTracks();onReady();
  }
  audioTracks(){if(this.mode==='hls'&&this.engine)return this.engine.audioTracks.map((x,i)=>({id:i,label:x.name||x.lang||'Audio '+(i+1)}));if(this.mode==='dash'&&this.engine)return this.engine.getTracksFor('audio').map((x,i)=>({id:i,label:x.lang||'Audio '+(i+1)}));return Array.from(this.video.audioTracks||[]).map((x,i)=>({id:i,label:x.label||x.language||'Audio '+(i+1)}));}
  subtitleTracks(){return Array.from(this.video.textTracks||[]).filter(t=>t.kind==='subtitles'||t.kind==='captions').map((t,i)=>({id:i,label:t.label||t.language||'Subtítulos '+(i+1),language:t.language}));}
  setSubtitle(i){Array.from(this.video.textTracks||[]).filter(t=>t.kind==='subtitles'||t.kind==='captions').forEach((t,n)=>t.mode=n===i?'showing':'disabled');}
  setAudio(i){if(this.mode==='hls'&&this.engine)this.engine.audioTrack=i;else if(this.mode==='dash'&&this.engine){const t=this.engine.getTracksFor('audio')[i];if(t)this.engine.setCurrentTrack(t);}else Array.from(this.video.audioTracks||[]).forEach((t,n)=>t.enabled=n===i);}
}
