// Run after building AcornGuard.html. Chrome and playwright-core are required.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')

async function test(browser) {
  const page = await browser.newPage({viewport:{width:1152,height:648}})
  const errors = []
  page.on('pageerror', e=>errors.push(e.stack))
  page.on('console', m=>{if(m.type()==='error') errors.push(m.text())})
  page.on('request', req=>{if(/^https?:/.test(req.url())) errors.push('External request '+req.url())})
  const evaluate = (fn,arg)=>page.evaluate(fn,arg)
  const click = async id=>{
    const point = await evaluate(id=>{
      const el=document.getElementById('act-'+id)
      if(!el) throw Error('Missing '+id+' in '+app.ui.areas.map(a=>a.id))
      const rect=el.getBoundingClientRect()
      return [rect.x+rect.width/2,rect.y+rect.height/2]
    },id)
    await page.mouse.click(...point)
  }
  const pad = async i=>{
    const point=await evaluate(i=>{
      const [x,z]=app.g.level.pads[i]
      const [px,py]=app.view.project(x,app.g.towers[i]?.rank ? .9 : .24,z)
      return [px*innerWidth/app.W,py*innerHeight/app.H]
    },i)
    await page.mouse.click(...point)
    assert.equal(await evaluate(()=>app.selected),i)
  }
  const ready = async id=>{
    assert.deepEqual(await evaluate(()=>[app.screen,app.g?.level.id,app.g?.status,
      app.g?.hp,app.g?.gold,app.g?.wave,app.speed,app.modal,app.view.zoom]),
    ['game',id,'ready',12,300,0,1,null,1])
  }
  const url=pathToFileURL(resolve(__dirname,'../AcornGuard.html')).href+'?test'
  await page.goto(url)
  assert.equal(await evaluate(()=>window.app?.screen),'home',errors.join('\n'))
  await click('guide')
  await page.keyboard.press('Escape')
  await click('start')
  await click('level0')
  await ready(0)

  await page.mouse.move(371,250)
  await page.mouse.wheel(0,-120)
  await page.waitForFunction(()=>app.view.zoom>1 && !!document.getElementById('act-zoom'))
  const focus=()=>evaluate(()=>[app.view.focus.x,app.view.focus.z])
  const before=await focus()
  await page.mouse.down({button:'right'})
  await page.mouse.move(426,284,{steps:3})
  await page.mouse.up({button:'right'})
  assert.notDeepEqual(await focus(),before)
  await click('zoom')
  assert.equal(await evaluate(()=>app.view.zoom),1)
  assert.equal(Math.hypot(...await focus()),0)

  await pad(3)
  await page.keyboard.press('4')
  assert.equal(await evaluate(()=>app.g.guards.length),2)
  await pad(3)
  await page.keyboard.press('u')
  assert.equal(await evaluate(()=>app.g.guards.length),3)
  await pad(3)
  await click('sell')
  assert.equal(await evaluate(()=>app.g.guards.length),0)
  await page.keyboard.press('Space')
  await click('speed')
  assert.equal(await evaluate(()=>app.speed),2)
  await click('meteor')
  await page.mouse.click(440,286)
  assert.ok(await evaluate(()=>app.g.cooldown>0))
  await click('pause')
  assert.equal(await evaluate(()=>app.modal),'pause')
  const paused=await evaluate(()=>app.g.time)
  await page.waitForTimeout(160)
  assert.equal(await evaluate(()=>app.g.time),paused)
  await page.keyboard.press('p')
  await page.waitForFunction(t=>app.g.time>t,paused)
  await page.keyboard.press('p')
  await click('restart')
  await ready(0)
  console.log('Guide, camera controls, hotkeys, shop, spell, speed, pause and restart passed')

  // Advance the real game loop ourselves from here. All player decisions still
  // use mouse input, without relying on host/GPU speed between two clicks.
  await click('sound')
  assert.equal(await evaluate(()=>app.audio.muted),true)
  await evaluate(()=>new Promise(done=>{
    const raf=window.requestAnimationFrame
    window.requestAnimationFrame=()=>0
    raf.call(window,()=>done())
  }))
  await click('wave')
  await evaluate(()=>{for(let i=0;i<50 && !app.g.ended;i++) app.frame(1)})
  assert.equal(await evaluate(()=>app.g.status),'lost')
  await click('continue')
  await ready(0)
  console.log('An undefended castle loses and can immediately retry')

  // Buy a cannon, frost tower, archer and barracks on the first four sites.
  // Later digits refer to those sites, upgrading as soon as gold permits.
  const orders=[[3,5,0,8,1],[2,4,0,6,8],[1,2,5,8,7]]
  const towerId={b:2,f:1,a:0,g:3}
  for(let id=0;id<3;id++) {
    await ready(id)
    const sites=orders[id]
    let slot=0
    await click('wave')
    for(const op of 'bfag102a0123') {
      const build=Object.hasOwn(towerId,op)
      const site=sites[build?slot++:Number(op)]
      const price=build ? [70,100,130,90][towerId[op]] : await evaluate(i=>app.g.towers[i].stat.upgrade,site)
      const canBuy=await evaluate(price=>{
        for(let i=0;i<240 && !app.g.ended && app.g.gold<price;i++) app.frame(1)
        return !app.g.ended && app.g.gold>=price
      },price)
      if(!canBuy) break
      await pad(site)
      await click(build?'build'+towerId[op]:'upgrade')
      assert.equal(await evaluate(()=>app.selected),-1)
    }
    const result=await evaluate(()=>{
      for(let i=0;i<240 && !app.g.ended;i++) app.frame(1)
      const {status,hp,kills,stars}=app.g
      return [status,hp,kills,stars]
    })
    assert.deepEqual(result,['won',12,[78,113,150][id],3])
    assert.equal(await evaluate(id=>JSON.parse(localStorage.getItem('acorn.stars'))[id],id),3)
    console.log('Campaign level',id+1,result)
    await click('continue')
  }
  assert.equal(await evaluate(()=>app.screen),'select')
  await click('back')
  await page.reload()
  assert.equal(await evaluate(()=>app.screen),'home')
  assert.deepEqual(await evaluate(()=>app.best),[3,3,3])
  assert.equal(await evaluate(()=>app.audio.muted),true)
  await click('start')
  assert.equal(await evaluate(()=>app.screen),'select')
  assert.deepEqual(errors,[])
  console.log('Campaign completion, storage, reload and offline checks passed')
}

;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
  try { await test(browser) }
  finally { await browser.close() }
})().catch(error=>{console.error(error);process.exitCode=1})
