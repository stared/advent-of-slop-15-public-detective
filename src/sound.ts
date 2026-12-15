// A small room heard from the moving camera. All sources are synthesised.
type At = [number, number];
const door: At = [-1, 4.36];
const laptop: At = [.33,.36];
const windowSeat: At = [-2.1,.62];

export class RoomSound {
  private ctx = new AudioContext();
  private input = this.ctx.createGain();
  private master = this.ctx.createGain();
  private noise = this.ctx.createBuffer(1, this.ctx.sampleRate*5, this.ctx.sampleRate);
  private fixtures = this.ctx.createGain();
  private fan = this.ctx.createGain();
  private position: At = [0,2.61];
  private yaw = 0;
  private sources = new Map<StereoPannerNode,At>();
  private stepSide = 1;
  private nextPipe = 10;
  private mute = false;
  private nextKnock = 0;
  constructor(){
    const c=this.ctx;
    const channel=this.noise.getChannelData(0);
    for(let i=0;i<channel.length;i++)channel[i]=2*Math.random()-1;
    const comp=c.createDynamicsCompressor();
    comp.threshold.value=-16;comp.ratio.value=5;comp.attack.value=.003;
    this.input.connect(comp).connect(this.master).connect(c.destination);
    this.master.gain.value=1.86;
    // Short, asymmetric early reflections off the bare floor and rear wall.
    const reverb=c.createConvolver();
    const response=c.createBuffer(2,Math.floor(c.sampleRate*.8),c.sampleRate);
    for(let j=0;j<2;j++){
      const data=response.getChannelData(j);
      for(let i=0;i<data.length;i++){
        const s=i/c.sampleRate;
        if(s>.015)data[i]=(Math.random()-.5)*Math.exp(-s*10);
      }
    }
    reverb.buffer=response;
    const wet=c.createGain();wet.gain.value=.17;
    this.input.connect(reverb).connect(wet).connect(comp);
    this.fixtures.connect(this.at([-.4,.17]));
    this.fan.connect(this.at(laptop));this.fan.gain.value=0;
    this.bed(50,.008,this.fixtures,.17);
    this.bed(100,.007,this.fixtures,.115);
    this.bed(201,.0021,this.fixtures,.21);
    this.bed(72,.009,this.fan,.22);
    this.bed(141,.004,this.fan,.31);
    this.bed(412,.022,this.fan,.15,true);
    const air=this.at(windowSeat);
    this.bed(142,.055,air,.076,true);
    this.bed(912,.012,air,.138,true);
    this.bed(41,.019,this.at(door),.045);
    this.bed(83.4,.006,this.at(door),.063);
    this.bed(237,.024,this.at(door),.083,true);
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)void c.suspend();else void c.resume();
    });
  }
  private at(point:At){
    const p=this.ctx.createStereoPanner();
    this.sources.set(p,point);
    p.connect(this.input);
    return p;
  }
  private bed(f:number,volume:number,dest:AudioNode,rate:number,hiss=false){
    const c=this.ctx;
    const amp=c.createGain();amp.gain.value=volume;
    amp.connect(dest);
    const mod=c.createOscillator(),depth=c.createGain();
    mod.frequency.value=rate;depth.gain.value=volume*.54;
    mod.connect(depth).connect(amp.gain);mod.start();
    if(hiss){
      const source=c.createBufferSource(),filter=c.createBiquadFilter();
      source.buffer=this.noise;source.loop=true;
      filter.type='bandpass';filter.frequency.value=f;filter.Q.value=1.5;
      source.connect(filter).connect(amp);source.start(0,Math.random()*4);
    }else{
      const tone=c.createOscillator();tone.frequency.value=f;tone.connect(amp);tone.start();
    }
  }
  private pan([x,z]:At){
    const dx=x-this.position[0],dz=z-this.position[1];
    return .82*(dx*Math.cos(this.yaw)-dz*Math.sin(this.yaw))/Math.max(.7,Math.hypot(dx,dz));
  }
  move(x:number,z:number,yaw:number) {
    this.position=[x,z];this.yaw=yaw;
    const now=this.ctx.currentTime;
    for(const [p,source] of this.sources)p.pan.setTargetAtTime(this.pan(source),now,.055);
    if(now>this.nextPipe){
      this.nextPipe=now+16+Math.random()*27;
      this.pulse(408,251,.57,.024,0,windowSeat);
      this.pulse(731,702,.81,.008,.036,windowSeat);
      this.pulse(358,350,.39,.013,.73,windowSeat);
    }
  }
  // An impulse excites either a filtered noise band or a resonant tone.
  private pulse(from:number,to:number,duration:number,level:number,delay=0,point:At|number=0,noise=false,attack=.004){
    const c=this.ctx,t=c.currentTime+delay;
    const amp=c.createGain(),pan=c.createStereoPanner();
    const vol=level/(typeof point==='number'?1:Math.max(1,Math.hypot(point[0]-this.position[0],point[1]-this.position[1])*.63));
    pan.pan.value=typeof point==='number'?point:this.pan(point);
    amp.gain.setValueAtTime(.00001,t);
    amp.gain.exponentialRampToValueAtTime(vol,t+attack);
    amp.gain.exponentialRampToValueAtTime(.00001,t+duration);
    amp.connect(pan).connect(this.input);
    const src=noise?c.createBufferSource():c.createOscillator();
    let freq:AudioParam;
    if(src instanceof AudioBufferSourceNode){
      const filter=c.createBiquadFilter();filter.type='bandpass';filter.Q.value=1;
      freq=filter.frequency;src.buffer=this.noise;src.connect(filter).connect(amp);src.start(t,Math.random());
    }else{
      freq=src.frequency;src.connect(amp);src.start(t);
    }
    freq.setValueAtTime(from,t);freq.exponentialRampToValueAtTime(to,t+duration);
    src.stop(t+duration);
    src.onended=()=>{amp.disconnect();pan.disconnect();src.disconnect()};
  }
  step(rug:boolean){
    const side=this.stepSide* .18;
    this.stepSide*=-1;
    this.pulse(120,43,.27,rug?.057:.116,0,side);
    this.pulse(rug?360:970,105,.33,rug?.085:.164,.009,side,true);
    this.pulse(550,245,.14,.012,.06,-side);
    this.pulse(1300,345,.26,.033,.066,side,true);
  }
  pencil(){
    this.pulse(1500,3000,.103,.057,0,.13,true,.035);
    this.pulse(3700,1800,.079,.019,.042,.16,true,.022);
  }
  paper(fold=false){
    for(let i=0;i<(fold?5:3);i++)this.pulse(1000+i*296,4900-i*600,.185,.092,i*.041,-.16+i*.092,true,.035);
  }
  drawer(open:boolean){
    const loc:At=[.82,.81];
    this.pulse(165,65,.19,.09,0,loc);
    this.pulse(open?580:260,open?260:700,.54,.15,.02,loc,true,.08);
    this.pulse(119,54,.36,.175,.273,loc);
    this.pulse(1200,240,.12,.19,.279,loc,true);
  }
  click(){
    this.pulse(1330,433,.074,.052);
    this.pulse(3440,940,.103,.086,.029,0,true);
  }
  power(on:boolean){
    this.click();
    this.fan.gain.setTargetAtTime(on?1:0,this.ctx.currentTime,.385);
    this.pulse(on?55:285,on?312:45,1.3,.019,.062,laptop,false,.49);
  }
  drive(){
    this.click();
    this.pulse(60,186,1.94,.035,.01,laptop,false,.57);
    for(const t of [.43,.56,.594,.95,1.095,1.143])this.pulse(2500,420,.097,.097,t,laptop,true);
  }
  switch(on:boolean){
    this.click();
    this.fixtures.gain.setTargetAtTime(on?1:0,this.ctx.currentTime,.07);
  }
  toggle(){
    this.mute=!this.mute;
    this.master.gain.setTargetAtTime(this.mute?0:1.86,this.ctx.currentTime,.02);
    return this.mute;
  }
  knock(reply=false){
    if(this.ctx.currentTime<this.nextKnock)return;
    this.nextKnock=this.ctx.currentTime+1.3;
    for(const t of (reply?[0,.19,1.04]:[0,.21])){
      this.pulse(reply?108:168,62,.45,.205,t,door);
      this.pulse(reply?244:311,206,.24,.086,t+.01,door);
      this.pulse(reply?508:1240,210,.16,.265,t,door,true);
    }
  }
  scrape(){
    this.pulse(612,1735,.94,.18,0,door,true,.27);
    this.pulse(1500,830,.47,.12,.34,door,true,.08);
  }
}
export let sound:RoomSound | undefined;
export function beginAudio(){
  if(!sound&&window.AudioContext)sound=new RoomSound();
}
