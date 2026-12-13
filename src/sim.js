// All positions lie on the x/z plane. The core runs without a renderer or a clock.
export const TOWERS = {
  archer: {name:'赤狐箭楼', desc:'快速连射，优先狙击飞行怪物', cost:70},
  frost:  {name:'霜兔法塔', desc:'冰霜扩散，群体减速，可对空', cost:100},
  blast:  {name:'浣熊炮台', desc:'范围轰击，仅攻击地面怪物', cost:130},
  guard:  {name:'棕熊兵营', desc:'派出卫兵拦截地面怪物，阵亡后自动补员', cost:90}
}

export const ENEMIES = {
  slime: {name:'果冻怪', hp:53, speed:1.22, gold:6, damage:10, leak:1},
  wolf:  {name:'疾风狼', hp:51, speed:2.24, gold:7, damage:14, leak:1},
  brute: {name:'铁甲野猪', hp:162, speed:1.00, gold:13, damage:26, leak:2, arrowResist:.35},
  bat:   {name:'夜翼蝠', hp:46, speed:1.92, gold:7, damage:0, leak:1},
  boss:  {name:'荆棘之王', hp:735, speed:.97, gold:55, damage:58, leak:5}
}

// Price of this rank, hit strength, seconds per attack, reach, splash,
// percentage slow, number of soldiers, soldier HP.
const ranks = {
  archer: [[70,13,.53,3.45], [90,22,.49,3.85], [145,35,.45,4.25]],
  frost: [[100,16,1.14,3.05,.96,40], [105,27,1.08,3.35,1.14,48], [155,43,.99,3.7,1.32,55]],
  blast: [[130,40,1.76,3.12,1.35], [125,68,1.66,3.4,1.55], [180,108,1.56,3.75,1.75]],
  guard: [[90,13,.86,3.05,0,0,2,86], [100,19,.80,3.35,0,0,3,125], [135,30,.75,3.6,0,0,3,180]]
}
export function stats(type, rank=1) {
  const table = ranks[type]
  const [cost,damage,interval,range,splash=0,slow=0,count=0,hp=0] = table[rank-1]
  const sell = Math.floor(table.slice(0,rank).reduce((n, row)=>n+row[0], 0)*.75)
  return {cost,damage,interval,range,splash,slow,count,hp,sell,upgrade:table[rank]?.[0] || 0}
}

// Score the three campaigns in short groups. One letter represents one spawn.
const letters = {s:'slime', w:'wolf', b:'brute', f:'bat', K:'boss'}
const layouts = [
  [
    ['ssss', 'sssss', 'swsw'],
    ['swsws', 'bssss', 'wwwss', 'ssb'],
    ['bsss', 'ffssff', 'wbww', 'ssssss', 'bff'],
    ['bssss', 'wwff', 'sKss', 'ssbsb', 'wwffww']
  ],
  [
    ['sssws', 'ssss', 'wwss', 'bsw'],
    ['fffs', 'wsww', 'ssbss', 'ffff', 'bss'],
    ['bssb', 'wwswws', 'ffff', 'bsssb', 'ffww'],
    ['ssssss', 'bbb', 'wwffww', 'ssbssf', 'bffww'],
    ['sbbs', 'ffffww', 'bKss', 'bsbsb', 'ffff', 'wwwsw']
  ],
  [
    ['wsws', 'bsssw', 'ffww', 'ssssb'],
    ['bssss', 'fffww', 'wbbw', 'swsws', 'bff'],
    ['ffwwff', 'bsssb', 'www', 'ssbssb', 'ffwwff'],
    ['ssbssb', 'ffbff', 'wwww', 'bbb', 'wwsfswf'],
    ['bbb', 'ffwwff', 'sbsbsb', 'wwwww', 'ffbff', 'bb'],
    ['bsssb', 'wwffww', 'bKb', 'ffbff', 'bbssb', 'wwwwffww']
  ]
]
function waveSchedule(groups) {
  const entries = []
  let at = 0
  for (const group of groups) {
    for (const key of group) {
      entries.push({at, type:letters[key]})
      at += {s:.72,b:1.08,w:.54,f:.54,K:1.5}[key]
    }
    at += .85
  }
  return entries
}
const dist = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const face = (a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
const fade = (remaining,dt)=>Math.max(0,remaining-dt)

export class Game {
  constructor(level,onEvent=()=>{}) {
    this.level = level
    this.onEvent = onEvent
    this.status = 'ready'
    this.time = 0
    this.gold = 300
    this.hp = this.maxHp = 12
    this.kills = this.stars = 0
    this.wave = 0
    this.waves = layouts[level.id].map(waveSchedule)
    this.totalWaves = this.waves.length
    this.nextWave = -1
    this.meteorRadius = 2.2
    this.meteorCD = 24
    this.meteorDamage = [180,220,270][level.id]
    this.cooldown = 0
    this.towers = level.pads.map(()=>null)
    this.enemies = []
    this.guards = []
    this.shots = []
    this.uid = 0
    this.spawnNumber = 0
    this.road = level.path.map(([x,z])=>({x,z}))
    this.length = this.road.slice(1).reduce((s,p,i)=>s+dist(p,this.road[i]),0)
    this.stride = this.length/(this.road.length-1)
    this.residual = 0
  }

  get ended() { return this.status==='won' || this.status==='lost' }
  get canStart() { return !this.ended && (this.wave===0 || this.nextWave>=0) }
  get bonus() { return this.canStart ? Math.max(0, Math.ceil(this.nextWave*1.6)) : 0 }
  get upcoming() { return [...new Set(this.waves[this.wave]?.map(e=>e.type))] }

  emit(kind,object,info) {
    const {x,z,type,rank,flying,id} = object
    this.onEvent({kind,x,z,type,rank,flying,id,...info})
  }
  build(i,type) {
    if (this.ended || !Object.hasOwn(TOWERS,type) || this.towers[i]!==null || this.gold<TOWERS[type].cost) return false
    const [x,z] = this.level.pads[i]
    const tower = {id:++this.uid,x,z,type,rank:1,attack:0,wait:0,stat:stats(type)}
    this.gold -= tower.stat.cost
    const rally = this.road.reduce((p,q)=>dist(tower,p)<dist(tower,q)?p:q)
    tower.angle = face(tower,rally)
    this.towers[i] = tower
    if(type==='guard') {
      tower.rally = this.road.indexOf(rally)*this.stride
      tower.respawn = [0,0,0]
      this.recruit(tower,0)
    }
    this.emit('build',tower)
    return true
  }
  upgrade(i) {
    const tower = this.towers[i]
    if (this.ended || !tower?.stat.upgrade || this.gold<tower.stat.upgrade) return false
    this.gold -= tower.stat.upgrade
    tower.stat = stats(tower.type,++tower.rank)
    if(tower.type==='guard') {
      for(const g of this.guards) if (g.tower===tower) g.hp=g.maxHp=tower.stat.hp
      for(let slot=0;slot<tower.stat.count;slot++) {
        if(tower.respawn[slot]>0) tower.respawn[slot]=0
      }
      this.recruit(tower,0)
    }
    this.emit('upgrade',tower)
    return true
  }
  sell(i) {
    const tower = this.towers[i]
    if(this.ended || !tower) return false
    this.gold += tower.stat.sell
    this.towers[i] = null
    for (const g of this.guards) if (g.tower===tower) this.release(g)
    this.guards = this.guards.filter(g=>g.tower!==tower)
    this.emit('sell',tower,{gold:tower.stat.sell})
    return true
  }

  startWave() {
    if (!this.canStart) return false
    const bonus = this.bonus
    this.gold += bonus
    this.status = 'playing'
    this.wave++
    this.waveTime = this.entry = 0
    this.nextWave = -1
    this.emit('wave',this.road[0],{wave:this.wave,bonus})
    return true
  }
  meteor(x,z) {
    if (this.status!=='playing' || this.cooldown>0 || !Number.isFinite(x+z)) return false
    this.cooldown = this.meteorCD
    const radius = this.meteorRadius, duration=.55
    const shot = {x,z,type:'meteor',radius,remaining:duration,damage:this.meteorDamage}
    this.shots.push(shot)
    this.emit('meteor',shot,{radius,duration})
    return true
  }
  point(distance,lane=0) {
    const index = Math.min(this.road.length-1,Math.max(0,distance/this.stride))
    const i = Math.min(Math.floor(index),this.road.length-2)
    const a = this.road[i], b = this.road[i+1]
    const dx=b.x-a.x,dz=b.z-a.z
    return {
      x:a.x+dx*(index-i)-dz*lane/this.stride,
      z:a.z+dz*(index-i)+dx*lane/this.stride,
      angle:Math.atan2(dx,dz)
    }
  }
  spawn(type) {
    const spec = ENEMIES[type]
    const factor = [1,1.26,1.50][this.level.id]*(1+.155*(this.wave-1))
    const hp = Math.round(spec.hp*factor)
    const lane = type==='boss'?0:[-.14,.13,.015,.22,-.2][this.spawnNumber++ % 5]
    const enemy = {
      id:++this.uid,type,lane,hp,maxHp:hp, ...this.point(0,lane),
      flying:type==='bat', moving:true, speed:spec.speed*(1+.045*this.level.id),
      progress:0, slow:0, slowPct:0, attack:0, wait:0, incoming:0, blocker:null, blockedTime:0, breakthrough:0
    }
    this.enemies.push(enemy)
    this.emit('spawn',enemy)
  }

  strike(enemy,damage) {
    if(enemy.hp<=0) return
    enemy.hp=Math.max(0,enemy.hp-damage)
    if(enemy.hp>0) return
    const gold = ENEMIES[enemy.type].gold
    this.gold+=gold
    this.kills++
    if(enemy.blocker) this.release(enemy.blocker)
    this.emit('death',enemy,{gold})
  }
  fire(tower,dt) {
    tower.wait=fade(tower.wait,dt)
    const {type,stat}=tower
    if (tower.wait>0) return
    let target, best=-Infinity
    for(const e of this.enemies) {
      if(e.hp<=e.incoming || (type==='blast' && e.flying) || dist(tower,e)>stat.range) continue
      let priority=e.progress
      if(type==='archer' && e.flying) priority+=8
      if(type==='frost' && e.slow<.3) priority+=3
      if(type==='blast') {
        // Prefer a packed group, but never overlook a monster at the gate.
        for(const n of this.enemies)
          if(n.hp>0 && !n.flying && dist(e,n)<=stat.splash) priority+=1.6
        if(e.progress>this.length-2) priority+=10
      }
      if(priority>best) { target=e; best=priority }
    }
    if(!target) return
    tower.angle=face(tower,target)
    tower.wait=stat.interval
    tower.attack=1
    const duration=.12+dist(tower,target)/(type==='blast'?8:19)
    const resist=type==='archer'?ENEMIES[target.type].arrowResist || 0:0
    const damage=Math.round(stat.damage*(1-resist))
    target.incoming+=damage
    this.shots.push({type,target,remaining:duration,radius:stat.splash,damage,slow:stat.slow})
    this.emit('shoot',tower,{tx:target.x,tz:target.z,target,duration,flying:target.flying})
  }
  impact(shot) {
    const {type,target,radius,damage,slow}=shot
    const center=target||shot
    if(target) target.incoming-=damage
    for (const e of this.enemies) {
      if (e.hp<=0 || (type==='blast' && e.flying)) continue
      if (e!==target && (!radius || dist(e,center)>radius)) continue
      if (slow) {
        e.slow=1.75
        e.slowPct=slow*(e.type==='boss'?.005:.01)
      }
      this.strike(e,damage)
    }
    this.emit('hit',center,{type,radius})
  }

  recruit(tower,dt) {
    const {count,hp}=tower.stat
    for(let slot=0;slot<count;slot++) {
      if(tower.respawn[slot]<0) continue
      tower.respawn[slot]-=dt
      if(tower.respawn[slot]>0) continue
      tower.respawn[slot]=-1
      const home=this.point(tower.rally+(slot===2?.52:-.26),[-.38,.38,0][slot])
      home.angle+=Math.PI
      const angle=face(tower,home)
      this.guards.push({
        id:++this.uid,type:'guard',tower,slot,hp,maxHp:hp,home,angle,
        x:tower.x+.57*Math.sin(angle),z:tower.z+.57*Math.cos(angle),
        attack:0,wait:0,moving:true,idle:0,target:null
      })
    }
  }
  release(g) {
    if(g.target) g.target.blocker=null
    g.target=null
  }
  defend(g,dt) {
    const stat=g.tower.stat
    g.attack=fade(g.attack,dt/.32)
    g.wait=fade(g.wait,dt)
    if (g.target && (g.target.hp<=0 || dist(g.target,g.home)>2.25)) this.release(g)
    if(!g.target) {
      for(const e of this.enemies) {
        if(e.hp<=0 || e.flying || e.breakthrough || e.blocker || dist(e,g.home)>1.7 || dist(e,g.tower)>stat.range) continue
        if(!g.target || e.progress>g.target.progress) g.target=e
      }
      if(g.target) g.target.blocker=g
    }
    const e=g.target
    const goal=e||g.home, d=dist(g,goal)
    const reach=e ? e.type==='boss'? .98 : .69 : 0
    g.idle=e?0:g.idle+dt
    if(g.idle>2) g.hp=Math.min(g.maxHp,g.hp+dt*10)
    g.moving=d>reach+.045
    g.angle=g.moving || e ? face(g,goal) : g.home.angle
    if(g.moving) {
      const step=Math.min(3.9*dt,d-reach)
      g.x+=Math.sin(g.angle)*step
      g.z+=Math.cos(g.angle)*step
    } else if(e && !g.wait) {
      g.wait=stat.interval
      g.attack=1
      this.emit('melee',g)
      this.strike(e,stat.damage)
    }
  }
  advance(e,dt) {
    e.attack=fade(e.attack,dt/.32)
    e.slow=fade(e.slow,dt)
    e.wait=fade(e.wait,dt)
    // The king breaks through after a short stand-off. Multiple barracks cannot
    // hold him indefinitely by replacing soldiers faster than he can strike.
    e.breakthrough=fade(e.breakthrough,dt)
    if(e.type==='boss' && e.blockedTime>2.5) {
      if(e.blocker) this.release(e.blocker)
      e.breakthrough=3.25
      e.blockedTime=0
    }
    const g=e.blocker
    e.moving=!g || dist(g,e)>(e.type==='boss'?1.02:.73)
    const spec=ENEMIES[e.type]
    if (!e.moving) {
      e.blockedTime+=dt
      e.angle=face(e,g)
      if (!e.wait) {
        e.wait=1.14
        e.attack=1
        this.emit('melee',e)
        g.hp-=spec.damage
        if(g.hp<=0) {
          this.release(g)
          g.tower.respawn[g.slot]=6.5-.5*g.tower.rank
          this.emit('death',g,{gold:0})
        }
      }
      return
    }
    e.progress+=dt*e.speed*(1-(e.slow?e.slowPct:0))
    Object.assign(e,this.point(e.progress,e.lane))
    if(e.progress>=this.length) {
      if(g) this.release(g)
      this.hp=Math.max(0,this.hp-spec.leak)
      e.hp=0
      this.emit('leak',e,{damage:spec.leak})
    }
  }

  update(dt) {
    if(!Number.isFinite(dt) || dt<=0 || this.ended) return
    // Fixed steps keep interception, wave timing and replay independent of FPS.
    this.residual+=dt
    while(this.residual+1e-10>=1/60 && !this.ended) {
      this.residual-=1/60
      this.step(1/60)
    }
  }
  step(dt) {
    this.time+=dt
    this.cooldown=fade(this.cooldown,dt)
    if (this.status==='playing') {
      const entries=this.waves[this.wave-1]
      this.waveTime+=dt
      while(entries[this.entry]?.at<=this.waveTime) this.spawn(entries[this.entry++].type)
      if(this.entry===entries.length && this.wave<this.totalWaves) {
        if(this.nextWave<0) this.nextWave=9
        this.nextWave=fade(this.nextWave,dt)
        if(!this.enemies.length) this.nextWave=Math.min(this.nextWave,6)
        if(this.nextWave<=0) this.startWave()
      }
    }
    for(let i=this.shots.length-1;i>=0;i--) {
      const shot=this.shots[i]
      shot.remaining-=dt
      if(shot.remaining<=0) {
        this.impact(shot)
        this.shots.splice(i,1)
      }
    }
    for(const tower of this.towers) {
      if(!tower) continue
      tower.attack=fade(tower.attack,dt/.32)
      if(tower.type==='guard') this.recruit(tower,dt)
      else this.fire(tower,dt)
    }
    for(const g of this.guards) this.defend(g,dt)
    for(const e of this.enemies) if(e.hp>0) this.advance(e,dt)
    this.guards=this.guards.filter(g=>g.hp>0)
    this.enemies=this.enemies.filter(e=>e.hp>0)
    if(!this.hp) {
      this.status='lost'
      this.emit('lost',this.road.at(-1))
    } else if(this.wave===this.totalWaves && this.entry===this.waves.at(-1).length && !this.enemies.length) {
      this.status='won'
      this.stars=this.hp===this.maxHp?3:this.hp>=this.maxHp/2?2:1
      this.emit('won',this.road.at(-1))
    }
  }
}
