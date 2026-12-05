export class AudioEngine{
 constructor(){this.ctx=null;this.master=null;this.muted=false;this.musicTimer=null;this.step=0;this.started=false;this.crowdGain=null;this.noiseSource=null}
 async start(){if(this.muted)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;this.ctx=this.ctx||new C();if(this.ctx.state==="suspended")await this.ctx.resume();if(this.started)return;this.started=true;this.master=this.ctx.createGain();this.master.gain.value=.24;this.master.connect(this.ctx.destination);this.startCrowd();this.menuMusic()}
 tone(freq=440,duration=.1,type="sine",volume=.15){if(!this.ctx||this.muted)return;const o=this.ctx.createOscillator(),g=this.ctx.createGain(),now=this.ctx.currentTime;o.type=type;o.frequency.setValueAtTime(freq,now);g.gain.setValueAtTime(volume,now);g.gain.exponentialRampToValueAtTime(.001,now+duration);o.connect(g);g.connect(this.master);o.start(now);o.stop(now+duration)}
 menuMusic(){this.stopMusic();this.crowd(false);const notes=[392,494,587,494,330,392,494,392];this.musicTimer=setInterval(()=>{this.tone(notes[this.step++%notes.length],.13,"square",.045)},210)}
 matchMusic(){this.menuMusic();this.crowd(true)}
 stopMusic(){if(this.musicTimer)clearInterval(this.musicTimer);this.musicTimer=null}
 kick(){this.tone(115,.12,"triangle",.22);this.tone(70,.08,"sine",.1)}
 steal(){this.tone(780,.07,"square",.1);this.tone(1040,.08,"square",.07)}
 startCrowd(){if(!this.ctx||this.noiseSource)return;const buffer=this.ctx.createBuffer(1,this.ctx.sampleRate*2,this.ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.22;const source=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter(),gain=this.ctx.createGain();source.buffer=buffer;source.loop=true;filter.type="bandpass";filter.frequency.value=520;filter.Q.value=.65;gain.gain.value=.025;source.connect(filter);filter.connect(gain);gain.connect(this.master);source.start();this.noiseSource=source;this.crowdGain=gain}
 crowd(active){if(!this.crowdGain||!this.ctx)return;this.crowdGain.gain.setTargetAtTime(active?.09:.025,this.ctx.currentTime,.35)}
 goal(){[523,659,784,1046].forEach((n,i)=>setTimeout(()=>this.tone(n,.32,"sawtooth",.13),i*95));this.tone(90,.65,"sawtooth",.2);if(this.crowdGain&&this.ctx){this.crowdGain.gain.setTargetAtTime(.2,this.ctx.currentTime,.08);setTimeout(()=>this.crowd(true),1100)}}
 whistle(){this.tone(1450,.35,"sine",.12)}
 toggle(){this.muted=!this.muted;if(this.master)this.master.gain.value=this.muted?0:.24;return this.muted}
}