// Original instrumental recording. Short feedback sounds are damped glass resonances.
export class Score{
  constructor(){
    this.on=false;this.request=0;this.last=-10;this.media=new Audio('./assets/nocturne.mp3')
    this.media.preload='none';this.media.loop=true;this.media.playsInline=true
  }
  init(){
    const c=this.ctx=new (window.AudioContext||window.webkitAudioContext)()
    const master=this.main=c.createGain();master.gain.value=0
    const comp=c.createDynamicsCompressor()
    comp.threshold.value=-13;comp.ratio.value=3
    master.connect(comp).connect(c.destination)
    const music=c.createGain();music.gain.value=1.08
    c.createMediaElementSource(this.media).connect(music).connect(master)
    const noise=(length,f)=>{
      const b=c.createBuffer(2,length*c.sampleRate,c.sampleRate)
      for(let a=0;a<2;a++){const v=b.getChannelData(a);for(let i=0;i<v.length;i++)v[i]=(Math.random()*2-1)*f(i/v.length)}
      return b
    }
    const hall=this.hall=c.createConvolver()
    hall.buffer=noise(2.7,x=>Math.pow(1-x,4.5));const hg=c.createGain();hg.gain.value=.28
    hall.connect(hg).connect(master)
    let wind=c.createBufferSource();wind.buffer=noise(4,()=>1);wind.loop=true
    const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=362;bp.Q.value=.79
    const wg=this.wind=c.createGain();wg.gain.value=.024
    wind.connect(bp).connect(wg).connect(master);wind.start()
  }
  async enable(yes){
    if(!this.ctx)this.init()
    const c=this.ctx,id=++this.request
    this.on=yes
    if(yes){
      try{
        await Promise.all([c.resume(),this.media.play()])
      }catch(e){
        if(this.request!==id)return
        this.on=false;c.suspend();throw e
      }
      if(this.request!==id)return
      this.main.gain.setTargetAtTime(.83,c.currentTime,.15)
    }else{
      this.on=false;this.main.gain.setTargetAtTime(0,c.currentTime,.055)
      setTimeout(()=>{if(this.request===id&&!this.on){this.media.pause();c.suspend()}},270)
    }
  }
  play(what,x=0){
    if(!this.on)return
    const c=this.ctx,now=c.currentTime
    if(now-this.last<.06&&what!=='star')return
    this.last=now
    const cues={star:[523,784,1047,1568,2093,2637],ice:[1568,2349,3136],gold:[784,1175,1568],flake:[2093,3136,4185],wave:[1047,1568],moon:[659,988,1319,1976],return:[587,880,1175],turn:[1397,2093]}
    const data=cues[what]||cues.wave
    data.forEach((f,i)=>{
      const start=now+(what==='star'&&i>0?.32:0)+i*(what==='flake'?.042:.088)
      const pan=c.createStereoPanner?c.createStereoPanner():c.createGain()
      if(pan.pan)pan.pan.value=Math.min(.88,Math.max(-.88,x+(Math.random()-.5)*.25))
      pan.connect(this.main);pan.connect(this.hall)
      for(const m of [1,2.73]){
        const o=c.createOscillator(),e=c.createGain()
        const l=(what==='turn'?.008:.033)/(1+.36*i)/(m*m)
        o.frequency.value=f*m
        e.gain.setValueAtTime(0,start);e.gain.linearRampToValueAtTime(l,start+.008)
        e.gain.exponentialRampToValueAtTime(.00001,start+1.45/m)
        o.connect(e).connect(pan);o.start(start);o.stop(start+1.6/m)
        o.onended=()=>{o.disconnect();e.disconnect();if(m===1)pan.disconnect()}
      }
    })
  }
  flow(k){if(this.on)this.wind.gain.setTargetAtTime(.025+Math.min(k,1)*.128,this.ctx.currentTime,.17)}
}
