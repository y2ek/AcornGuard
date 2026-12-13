// The director is enabled only by the local ?record URL.
// Each battle vignette uses real units, pathfinding and effects; the cast and
// starting positions are staged independently so the cuts land on the music.
import {C,ink,label,gradient,star,logo,dot,at,svg,sparkle} from './paint.js'
import {sfx} from './audio.js'
import {seedGen} from './sky.js'

const clamp=n=>Math.min(1,Math.max(0,n))
const smooth=n=>(n=clamp(n),n*n*(3-2*n))
const lerp=(a,b,x)=>a+(b-a)*x
const mix=(a,b,x)=>a.map((c,i)=>lerp(c,b[i],x))
const cuts=[0,2,4,7.5,10,12.5,16,18.5,20,23.5,25.5,28,32]

function caption(txt,phase,duration,y=699){
  const p=smooth(phase/.3)*smooth((duration-phase)/.25)
  if(!p)return
  C.save();C.globalAlpha=p
  C.fillStyle=gradient(491,323,'#16082200','#180d2a9e')
  C.fillRect(0,490,1440,320)
  y+=32*(1-p)
  label(txt,720,y+5,50,'#d47d28',ink,12)
  label(txt,720,y,50,gradient(y-26,52,'#ffffef','#fff1a2','#ffcf43'),ink,5)
  for(const k of [-1,1])sparkle(720+k*(txt.length*25+34),y,16+Math.sin(phase*6)*3,'#ffdb59')
  C.restore()
}
function cursor(x,y,t){
  const u=clamp(t/.35)
  C.save()
  C.globalAlpha=1-u
  dot(x,y,10+42*u,null,'#fff9cd',7*(1-u))
  C.restore()
  at(x,y,1.13-.23*Math.sin(u*Math.PI),()=>{
    svg('M0 0 L6 39 L15 30 L25 45 L33 40 L24 24 L37 20 Z','#fffbe4',ink,4)
  },-.16)
}
export function trailer(a){
  Math.random=seedGen(460)
  const v=a.view, out=document.createElement('canvas')
  out.width=v.w;out.height=v.h
  const compose=out.getContext('2d',{alpha:false})
  const sounds=[]
  let shot=-1,now=0,prev=-1,flags={},pointer=null,logging=false
  a.audio.emit=e=>{if(logging)sounds.push([now,typeof e==='string'?{kind:e}:{kind:e.kind,type:e.type,gold:e.gold}])}
  const once=(when,key,fn)=>{if(now>=when&&!flags[key]){flags[key]=true;fn()}}
  function formation(id,wave,towers=[],units=[]){
    a.play(id)
    const g=a.g
    g.gold=9000
    for(const [slot,type,rank=1] of towers){
      g.build(slot,type)
      for(let i=1;i<rank;i++)g.upgrade(slot)
    }
    if(units.length){
      g.wave=wave;g.status='playing';g.entry=0;g.waveTime=-60
      g.update(1.38)
      for(const [type,d] of units){
        g.spawn(type)
        const u=g.enemies.at(-1)
        u.progress=d
        Object.assign(u,g.point(d,u.lane))
      }
    }
    g.gold=184
    v.board.effects.clear()
    v.sync(g,g.time-1.1,0)
  }
  function prepare(index){
    logging=false;flags={};pointer=null
    if(index===0||index===1||index===11)a.home()
    if(index===2){a.play(0);a.frame(0)}
    if(index===3)formation(0,0)
    if(index===4)formation(0,2,[],[['brute',2.6],['slime',1.65],['slime',.8],['bat',1],['wolf',.05]])
    if(index===5)formation(0,4,[[0,'guard',2],[3,'frost',2],[2,'archer',1]],[
      ['brute',4.65],['wolf',3.8],['slime',2.72],['brute',1.76],['bat',1.7],['slime',.92],['wolf',.2]
    ])
    if(index===6)formation(1,5,[[0,'frost'],[1,'blast'],[2,'guard',2],[3,'archer'],[4,'frost',2],[5,'guard'],[6,'blast',2],[7,'archer',2],[8,'frost'],[9,'archer',2]],[
      ['brute',30],['slime',29],['slime',28],['bat',24.5],['brute',23.8],['wolf',22.8],['wolf',19.5],['brute',18],['brute',15.4],['bat',14.1],['bat',13],['slime',11],['brute',8],['wolf',7.1],['slime',6],['slime',5],['brute',3.4],['wolf',2.4],['wolf',1.2],['bat',1]
    ])
    if(index===7)formation(1,4,[[3,'blast'],[2,'archer',3],[4,'frost',2]],[
      ['bat',10.8],['bat',9.6],['brute',9],['bat',8.6],['bat',7.5],['wolf',7.5],['wolf',6.5]
    ])
    if(index===8)formation(2,6,[],[['boss',1.85],['brute',.53],['bat',.06],['wolf',.05]])
    if(index===9){
      formation(2,6,[[0,'archer',1],[1,'guard',2],[2,'blast',2],[3,'frost',2],[4,'archer',2],[5,'frost',2],[6,'guard',2],[7,'blast',3],[8,'archer',1]],[
        ['brute',30.4],['brute',29.2],['wolf',28],['bat',26],['brute',22.5],['boss',20.8],['brute',19.3],['slime',18.4],['brute',17.4],['bat',17],['wolf',16],['bat',15],['slime',14.4],['brute',12.3],['wolf',11.24],['slime',10],['bat',8],['brute',6],['slime',5],['wolf',3],['brute',2],['wolf',1]
      ])
      const g=a.g
      // Cut to the last few hits of an ongoing boss fight.
      g.enemies.find(u=>u.type==='boss').hp=435
      g.entry=g.waves.at(-1).length
      g.waveTime=25
      a.frame(0)
    }
    if(index===10){
      if(!a.g||a.g.level.id!==2)prepare(9)
      const g=a.g
      const boss=g.enemies.find(u=>u.type==='boss')
      g.meteor(boss.x+.83,boss.z+.5)
      sounds.push([now,{kind:'meteor'}])
    }
    logging=true
  }

  function render(t){
    let index=cuts.findLastIndex(c=>t>=c)
    now=t
    const local=t-cuts[index],len=cuts[index+1]-cuts[index],p=local/len
    if(index!==shot){prepare(index);shot=index;prev=t}
    const dt=t-prev;prev=t
    C.clearRect(0,0,a.W,a.H)
    const g=a.g
    function cinema(a1,a2,b1,b2,f1=38,f2=f1,speed=1){
      const k=.48*p+.52*smooth(p)
      const cinema={pos:mix(a1,a2,k),target:mix(b1,b2,k),fov:lerp(f1,f2,k)}
      if(g)g.update(dt*speed)
      v.draw({g,t:g?g.time:1+t,dt:dt*speed,cinema,clean:true})
    }
    if(index===0){
      cinema([1.1,1.3,11.1],[.5,6.7,13.6],[5.42,.21,5.2],[6.1,1.05,1],39,41)
    }else if(index===1||index===11){
      v.draw({home:true,t:1+t,dt})
      const s=clamp(local/.64), k=1+2.70158*(s-1)**3+1.70158*(s-1)**2
      logo(355,337+Math.sin(local*3)*4,1.046*k,t)
      if(index===11){
        const r=smooth((local-.62)/.38)
        C.globalAlpha=r
        label('集结卫队，守住家园！',365,544+(1-r)*32,36,'#fff6bc',ink,9)
        C.globalAlpha=1
        for(let j=0;j<3;j++){
          const anim=clamp((local-1.34-j*.27)/.26)
          const size=(j===1?34:28)*anim*(1+.44*Math.sin(anim*3.14))
          if(size>0)star(289+66*j,630-(j===1?11:0),size)
        }
      }
    }else if(index===2){
      const keys=[
        [0,374,495],[.33,524,424],[.78,592,247],[1.24,256,399],[1.74,514,214],
        [2.11,712,550],[2.58,499,368],[3.12,1283,738],[3.5,1312,759]
      ]
      let n=keys.findLastIndex(row=>row[0]<=local)
      let [lt,x,y]=keys[n],[end,u,w]=keys[n+1],f=smooth((local-lt)/(end-lt))
      a.pointer={x:lerp(x,u,f),y:lerp(y,w,f)}
      a.frame(dt)
      for(const [time,id,fn] of [
        [.33,'pad',()=>a.selected=3],[.78,'blast',()=>a.build('blast')],
        [1.24,'pad2',()=>a.selected=0],[1.74,'bear',()=>a.build('guard')],
        [2.11,'pad3',()=>a.selected=4],[2.58,'fox',()=>a.build('archer')],
        [3.12,'start',()=>a.wave()]
      ])once(4+time,id,()=>{fn();a.audio.emit('tap');pointer=now})
      cursor(a.pointer.x,a.pointer.y,now-(pointer??-1))
    }else if(index===3){
      for(const [i,type] of ['guard','archer','frost','blast'].entries()){
        const slot=[3,5,6,8][i]
        once(7.5+i*.34,'build'+slot,()=>{
          g.gold=1000;g.build(slot,type);g.towers[slot].angle=-.16
        })
        once(8.93+i*.12,'up'+slot,()=>g.upgrade(slot))
      }
      cinema([-4.5,4.6,7.68],[4.6,4.37,8.9],[-1,.9,.8],[2.82,1.15,.56],48,45)
      caption('四支卫队，听你调遣',local,len)
    }else if(index===4){
      once(10.54,'slime',()=>g.spawn('slime'))
      once(11.1,'wolf',()=>g.spawn('wolf'))
      cinema([-4.4,1.77,1.23],[-3.2,1.67,2.1],[-8.46,.68,-2],[-6.21,.58,-1.1],41,34,.81)
    }else if(index===5){
      cinema([-3.2,2.7,4.48],[-7.1,3.7,4.57],[-6.17,.73,-.84],[-5.89,.67,-1.6],39,46,.88)
      caption('熊卫拦截，冰霜减速',local,len)
    }else if(index===6){
      cinema([7.72,14.7,14.7],[-2.2,11.7,10.7],[.4,.18,0],[-1.9,.19,0],40,42,1.32)
      caption('穿过枫糖隘口',local,len)
    }else if(index===7){
      cinema([-1.73,2.64,4],[-3.74,2.87,3.3],[-3.89,1.21,-1.27],[-3.64,1.05,-.28],43,48,.91)
    }else if(index===8){
      once(20.6,'b',()=>g.spawn('bat'))
      once(21.5,'w',()=>g.spawn('wolf'))
      const boss=g.enemies[0]
      const {x,z}=boss
      cinema([x+2.47,1.68,z+4.2],[x+.62,1.48,z+3.72],[x,1.04,z],[x,1.13,z],40,34,.77)
      caption('荆棘之王，踏雪来袭',local,len)
    }else if(index===9){
      if(local>.38)a.aim=true
      const k=smooth((local-.38)/1.26)
      a.pointer={x:lerp(75,773,k),y:lerp(746,470,k)}
      a.frame(dt)
      cursor(a.pointer.x,a.pointer.y,local-.38)
    }else if(index===10){
      const h=1-smooth((local+.04)/1.04)
      cinema([4.48,7.44,8.87],[1.38,3.76,6.94],[.95-2.94*h,.78+4.53*h,1.23-h],[.94,.46,1.16],46,41,local<1?.55:.82)
      caption('召唤陨石！',local,len)
    }
    // Short, beat-synced glints at the hard cuts.
    const flash=[2,4,7.5,10,16,20,23.5,28].reduce((a,c)=>a+Math.max(0,1-Math.abs(t-c)/.17)**2,0)
    if(flash) {C.fillStyle='rgba(255,251,221,'+flash*.8+')';C.fillRect(0,0,1440,810)}
    if(t<.43||t>31.44){
      C.fillStyle='rgba(17,12,36,'+(t<.43?1-smooth(t/.43):smooth((t-31.44)/.52))+')'
      C.fillRect(0,0,1440,810)
    }
    compose.drawImage(v.r.domElement,0,0);compose.drawImage(C.canvas,0,0)
    return out.toDataURL('image/jpeg',.956).split(',')[1]
  }
  window.snap=render
  window.soundtrack=async()=>{
    const offline=new OfflineAudioContext(1,48000*32,48000)
    for(const [when,e] of sounds)sfx(offline,offline.destination,e,when)
    const result=(await offline.startRendering()).getChannelData(0)
    const bytes=new Uint8Array(result.buffer)
    let data=''
    for(let i=0;i<bytes.length;i+=32768)data+=String.fromCharCode(...bytes.subarray(i,i+32768))
    return btoa(data)
  }
}
