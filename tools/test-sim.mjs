import assert from 'node:assert/strict'
import { LEVELS } from '../src/levels.js'
import { Game, stats } from '../src/sim.js'

const positions = [[3,5,0,8,1,4,7,6,9,2],[2,4,0,6,8,3,9,5,7,1],[1,2,5,8,7,3,4,9,6,0]]
const codes={a:'archer',g:'guard',b:'blast',f:'frost'}
function play(level,plan,{early=false,spell=false,order=positions[level.id]}={}) {
  const loss=[],count={}
  const game=new Game(level, e=>{
    if(e.kind==='leak') loss.push(e.type[0]+game.wave)
    count[e.kind]=(count[e.kind]||0)+1
  })
  const actions=[...plan]
  let next=0
  game.startWave()
  for(let i=0;i<300 && !game.ended;i++) {
    while(actions.length) {
      const code=actions[0]
      if(codes[code]?game.build(order[next],codes[code]):game.upgrade(order[Number(code)])) {
        if(codes[code]) next++
        actions.shift()
      } else break
    }
    if(spell && !game.cooldown) {
      const point=game.enemies.find(e=>game.enemies.filter(a=>Math.hypot(e.x-a.x,e.z-a.z)<1.5).length>=3)
      if(point) game.meteor(point.x,point.z)
    }
    if(early && game.canStart) game.startWave()
    game.update(1)
  }
  assert.ok(game.ended)
  assert.equal(count.wave,game.wave)
  assert.equal(count[game.status],1)
  assert.equal(game.hp>0,game.status==='won')
  return {level:level.id+1,plan,hp:game.hp,kills:game.kills,seconds:Math.round(game.time),gold:game.gold,left:actions.join(''),loss:loss.join(','),casts:count.meteor||0}
}

if(process.argv.includes('--tune')) {
  const plans=['afb','afbg01a20123','bfag102a0123','abga0f113202','afag0101b232','aaga0130a32b','aaaaaa01230123','afbf01a1023','gabf10a21230','agfa12013a22','fbaag1120321']
  for(const level of LEVELS) {
    const runs=[{}, {spell:true},{early:true},{spell:true,early:true}]
    console.table(plans.map(p=>{
      const [bare,spell,early,both]=runs.map(config=>play(level,p,config))
      return {plan:p,bare:bare.hp,spell:spell.hp,early:early.hp,both:both.hp,time:bare.seconds,skip:early.seconds}
    }))
  }
}

// Gold must be consistently spent/refunded. Selling barracks ends existing
// engagements immediately, and upgrading them cannot duplicate their guards.
{
  const game=new Game(LEVELS[0])
  assert.equal(game.status,'ready')
  assert.equal(game.meteor(0,0),false)
  assert.equal(game.build(0,'guard'),true)
  assert.equal(game.build(0,'frost'),false)
  assert.equal(game.guards.length,2)
  assert.equal(game.upgrade(0),true)
  assert.equal(game.guards.length,3)
  assert.equal(game.upgrade(0),false)
  game.update(2)
  assert.ok(game.guards.every(g=>!g.moving))
  game.startWave()
  for(let i=0;i<200 && !game.enemies.some(e=>!e.moving);i++) game.update(.05)
  assert.ok(game.enemies.some(e=>e.blocker))
  assert.equal(game.sell(0),true)
  assert.equal(game.gold,300-90-100+stats('guard',2).sell)
  assert.equal(game.guards.length,0)
  assert.ok(!game.enemies.some(e=>e.blocker))
  assert.equal(game.sell(0),false)
}
{
  const game=new Game(LEVELS[1])
  assert.equal(game.build(4,'archer'),true)
  game.gold=1000
  assert.equal(game.upgrade(4),true)
  assert.equal(game.upgrade(4),true)
  assert.equal(game.upgrade(4),false)
  assert.equal(game.towers[4].rank,3)
  assert.equal(game.startWave(),true)
  assert.equal(game.startWave(),false)
  game.update(1)
  const target=game.enemies[0]
  assert.equal(game.meteor(target.x,target.z),true)
  assert.equal(game.meteor(target.x,target.z),false)
  game.update(.6)
  assert.ok(!game.enemies.includes(target))
  while(!game.canStart && !game.ended) game.update(.25)
  const gold=game.gold, bonus=game.bonus
  assert.ok(bonus>0)
  game.startWave()
  assert.equal(game.gold,gold+bonus)
  game.update(24)
  assert.equal(game.cooldown,0)
}
// A flying unit bypasses a defended road, but the same spell hits every altitude.
{
  const game=new Game(LEVELS[0])
  game.build(0,'blast')
  game.build(3,'guard')
  game.waves[0]=[{at:0,type:'bat'}]
  game.startWave()
  game.update(6)
  const bat=game.enemies[0]
  assert.equal(bat.type,'bat')
  assert.equal(bat.hp,bat.maxHp)
  assert.equal(bat.blocker,null)
  game.meteor(bat.x,bat.z)
  game.update(1)
  assert.equal(game.kills,1)
}
for(const level of LEVELS) {
  const empty=play(level,'')
  assert.equal(empty.hp,0)
  const won=play(level,'bfag102a0123')
  assert.equal(won.hp,12)
  assert.equal(won.kills,[78,113,150][level.id])
  const accelerated=play(level,'bfag102a0123',{early:true,spell:true})
  assert.ok(accelerated.hp>0)
  assert.ok(accelerated.seconds<won.seconds)
  console.log(level.name,'won in',won.seconds,'seconds,',won.kills,'kills. Early calls + meteor:',accelerated.seconds,'seconds.')
}
