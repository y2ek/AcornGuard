// Web Audio instruments shared by the interactive mix and offline trailer effects.
const freq=n=>440*2**((n-69)/12)
export function tone(ctx,out,at,hz,duration,amp,wave='sine',end=hz){
  const osc=ctx.createOscillator(),g=ctx.createGain()
  osc.type=wave
  osc.frequency.setValueAtTime(hz,at)
  osc.frequency.exponentialRampToValueAtTime(end,at+duration)
  g.gain.setValueAtTime(.00001,at)
  g.gain.linearRampToValueAtTime(amp,at+.008)
  g.gain.exponentialRampToValueAtTime(.00001,at+duration)
  osc.connect(g).connect(out);osc.start(at);osc.stop(at+duration+.01)
}
export function sfx(ctx,out,event,now){
  const {kind:k,type}=event
  const play=(hz,d,a,end=hz,w='sine',delay=0)=>tone(ctx,out,now+delay,hz,d,a,w,end)
  const chord=(notes,dt=.085,a=.07)=>notes.forEach((n,i)=>play(freq(n),.59,a,freq(n),'triangle',dt*i))
  if(k==='tap')play(510,.14,.094,1020)
  if(k==='error')play(170,.23,.07,87,'triangle')
  if(k==='build'||k==='upgrade'){
    play(186,.32,.21,57,'triangle')
    chord(k==='build'?[62,69,74]:[69,74,78,81])
  }
  if(k==='wave')chord([62,62,69],.13,.11)
  if(k==='shoot'){
    if(type==='frost')play(1396,.29,.037,1175)
    else if(type==='blast')play(137,.43,.18,38,'triangle')
    else play(662,.123,.044,114,'triangle')
  }
  if(k==='melee')play(421,.083,.057,145,'triangle')
  if(k==='hit'&&(type==='meteor'||type==='blast')){
    const f=type==='meteor'?1:.44
    play(127,.83,.34*f,26)
    play(95,.56,.19*f,35,'sawtooth')
    play(62,.91,.31*f,28,'triangle',.035)
  }
  if(k==='meteor')play(830,.68,.14,57,'triangle')
  if(k==='death'&&event.gold)play(948,.18,.034,1340)
  if(k==='leak')chord([55,50],.12,.11)
  if(k==='sell')chord([83,86])
  if(k==='won')chord([62,66,69,74,78,81,86],.11,.13)
  if(k==='lost')chord([62,57,53,50,45],.24,.14)
}
export class Sound {
  constructor(muted){this.muted=muted}
  wake(){
    if(this.muted||!window.AudioContext)return
    if(!this.ctx){
      const ctx=this.ctx=new AudioContext()
      this.out=ctx.createGain();this.out.gain.value=.68
      this.out.connect(ctx.destination)
      this.beat=0;this.at=ctx.currentTime+.08
    }
    if(this.ctx.state==='suspended')this.ctx.resume()
  }
  toggle(){
    this.muted=!this.muted
    if(this.muted)this.ctx?.suspend()
    else this.wake()
  }
  emit(e){
    if(this.ctx&&!this.muted)sfx(this.ctx,this.out,typeof e==='string'?{kind:e}:e,this.ctx.currentTime)
  }
  update(battle){
    if(!this.ctx||this.muted)return
    const ctx=this.ctx,dt=battle?.19:.24
    if(this.at<ctx.currentTime)this.at=ctx.currentTime+.03
    const melody=[74,78,81,83,81,78,76,74,71,74,78,81,78,76,74,69,71,74,79,83,86,83,81,76,74,73,71,69,74,78,76,69]
    while(this.at<ctx.currentTime+.12){
      const b=this.beat++,bar=Math.floor(b/8)%8,root=[50,47,43,45,50,42,43,45][bar]
      if(!(b%4)){
        tone(ctx,this.out,this.at,freq(root),1,.062,'triangle')
        tone(ctx,this.out,this.at,freq(root+7),.77,.039)
      }
      if(b%2===0&&b%16!==14){
        const n=melody[Math.floor(b/2)%32]-(b%128<64?0:12)
        tone(ctx,this.out,this.at,freq(n),1.25,.049)
        tone(ctx,this.out,this.at,freq(n+12),.49,.011)
      }else if(b%4===3){
        tone(ctx,this.out,this.at,freq(root+19),.43,.025,'triangle')
      }
      if(battle&&b%4===0)tone(ctx,this.out,this.at,117,.33,.055,'sine',42)
      this.at+=dt
    }
  }
}
