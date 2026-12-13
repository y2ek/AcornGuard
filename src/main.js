import {C} from './paint.js'
import {UI} from './ui.js'
import {View} from './view.js'
import {Game,TOWERS,stats} from './sim.js'
import {LEVELS} from './levels.js'
import {Sound} from './audio.js'
import {trailer} from './trailer.js'

const canvas=document.querySelector('#game')
const test=location.search.includes('test'),record=location.search.includes('record')
const types=Object.keys(TOWERS)
const store={
  get(key,fallback){try{return JSON.parse(localStorage.getItem('acorn.'+key))??fallback}catch{return fallback}},
  set(key,value){try{localStorage.setItem('acorn.'+key,JSON.stringify(value))}catch{}}
}

class App {
  constructor(){
    this.t=0;this.pointer={x:-1,y:-1}
    this.view=new View(canvas)
    this.audio=new Sound(store.get('muted',false))
    this.best=store.get('stars',[0,0,0])
    this.ui=new UI(this)
    this.home()
    this.resize()
  }
  resize(){
    const width=innerWidth,height=innerHeight,scale=Math.min(width/1440,height/810)
    this.W=width/scale;this.H=height/scale
    const dpi=Math.min(devicePixelRatio||1,2,2400/width,1600/height)
    C.canvas.width=Math.round(width*dpi)
    C.canvas.height=Math.round(height*dpi)
    C.setTransform(C.canvas.width/this.W,0,0,C.canvas.height/this.H,0,0)
    this.view.size(C.canvas.width,C.canvas.height,this.W,this.H)
  }
  home(){
    this.cancel()
    this.screen='home';this.g=null;this.modal=null
    this.view.load(0)
  }
  levelSelect(){
    this.home()
    this.screen='select'
    this.view.thumbnails()
  }
  play(id){
    this.cancel()
    this.screen='game';this.speed=1;this.modal=null
    this.view.load(id)
    this.g=new Game(LEVELS[id],e=>this.event(e))
  }
  event(e){
    const g=this.g
    this.view.board.effects.emit(e,g.time)
    this.audio.emit(e)
    if(e.kind==='wave')this.toast('第 '+e.wave+' 波来袭'+(e.bonus?'   ·   奖励 '+e.bonus+' 金币':''))
    if(e.kind==='spawn'&&e.type==='boss')this.toast('荆棘之王出现了！',2.7)
    if(g.ended){
      this.cancel()
      if(g.status==='won'){
        const id=g.level.id
        this.best[id]=Math.max(this.best[id],g.stars)
        store.set('stars',this.best)
      }
    }
  }
  toggleSound(){this.audio.toggle();store.set('muted',this.audio.muted)}
  async full(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{}
  }
  toast(s,duration=1.62){this.notice={s,until:this.t+duration}}
  cancel(){this.selected=-1;this.aim=false;this.notice=null}
  pause(){
    if(!this.g||this.g.ended)return
    this.cancel()
    this.modal=this.modal==='pause'?null:'pause'
  }
  wave(){
    if(!this.g.canStart)return
    this.cancel()
    this.g.startWave()
  }
  spell(){
    const prev=this.aim
    this.cancel()
    if(this.g.wave===0)return this.toast('开始迎战后可施放陨石')
    if(this.g.cooldown)return this.toast('陨石还需 '+Math.ceil(this.g.cooldown)+' 秒')
    this.aim=!prev
  }
  build(type){
    if(this.g.build(this.selected,type))this.cancel()
    else this.insufficient()
  }
  insufficient(){
    this.toast('金币不足，击败怪物可获得金币')
    this.audio.emit('error')
  }
  upgrade(){
    if(!this.g.towers[this.selected]?.stat.upgrade)return
    if(this.g.upgrade(this.selected))this.cancel()
    else this.insufficient()
  }
  sell(){this.g.sell(this.selected);this.cancel()}
  press(x,y){
    this.audio.wake()
    const hit=this.ui.find(x,y)
    if(hit){this.audio.emit('tap');hit.click();return}
    const {view,g}=this
    if(!g||g.ended||this.modal)return
    if(this.aim){
      const p=view.ground(x,y)
      if(p&&Math.abs(p.x)<11.5&&Math.abs(p.z)<6.45)g.meteor(p.x,p.z)
      this.cancel()
    }else{
      const i=view.hit(g,x,y)
      this.selected=this.selected===i?-1:i
      if(this.selected>=0){this.notice=null;this.audio.emit('tap')}
    }
  }
  key(e){
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
    this.audio.wake()
    const code=e.code,{g}=this
    if(code==='Escape'){
      if(this.modal)this.modal=null
      else if(this.aim||this.selected!==-1)this.cancel()
      else if(this.screen==='select')this.home()
      else this.pause()
      return
    }
    if(code==='KeyM')return this.toggleSound()
    if(e.target.tagName==='BUTTON'&&['Space','Enter'].includes(code))return
    if(!g||g.ended)return
    if(code==='KeyP'&&this.modal!=='guide')return this.pause()
    if(this.modal)return
    if(code==='Space'){e.preventDefault();this.wave()}
    if(code==='KeyS')this.speed=3-this.speed
    if(code==='KeyF')this.spell()
    if(this.selected>=0){
      if(code==='KeyU')this.upgrade()
      if(/^Digit[1-4]$/.test(code)&&!g.towers[this.selected])this.build(types[+code[5]-1])
    }
  }
  frame(dt){
    const {view,g,ui,modal,selected,pointer:p}=this
    this.t+=dt
    if(g&&!g.ended&&!modal)g.update(dt*this.speed)
    const hit=ui.find(p.x,p.y)
    let hover=-1
    if(g&&!g.ended&&!modal){
      if(!hit)hover=view.hit(g,p.x,p.y)
      if(this.aim){
        const loc=view.ground(p.x,p.y)
        if(!hit&&loc)view.circle(loc.x,loc.z,g.meteorRadius,true)
      }else if(selected>=0){
        const u=g.towers[selected]
        const range=u?.stat.range||(hit?.id.startsWith('build')?stats(types[+hit.id[5]]).range:1.15)
        view.circle(...g.level.pads[selected],range)
      }else if(g.towers[hover])view.circle(...g.level.pads[hover],g.towers[hover].stat.range)
    }
    view.draw({g,t:g?.time??this.t,dt:g&&modal?0:dt*(g?this.speed:1),home:!g,hover,selected})
    ui.draw()
    this.accessibility()
    this.audio.update(g?.status==='playing'&&!modal)
    C.canvas.style.cursor=hit||hover>=0&&!this.aim?'pointer':this.aim?'crosshair':'default'
  }
  accessibility(){
    const root=document.getElementById('access')
    for(const item of this.ui.areas){
      if(!item.title)continue
      let node=document.getElementById('act-'+item.id)
      if(!node){
        node=document.createElement('button')
        node.id='act-'+item.id
        node.addEventListener('click',()=>{
          const entry=this.ui.areas.find(i=>i.id===item.id)
          if(entry){this.audio.wake();entry.click()}
        })
        root.appendChild(node)
      }
      node.setAttribute('aria-label',item.title)
      node.style.cssText='left:'+item.x/this.W*100+'%;top:'+item.y/this.H*100+'%;width:'+item.w/this.W*100+'%;height:'+item.h/this.H*100+'%'
    }
    for(const n of [...root.children])if(!this.ui.areas.some(a=>'act-'+a.id===n.id))n.remove()
  }
}
function start(){
  const app=new App()
  if(test||record)window.app=app
  app.frame(0)
  document.querySelector('#loading').remove()
  if(record){trailer(app);return}
  window.addEventListener('resize',()=>app.resize())
  const point=e=>{app.pointer={x:e.clientX*app.W/innerWidth,y:e.clientY*app.H/innerHeight}}
  window.addEventListener('pointermove',e=>{
    if(app.g&&!app.g.ended&&!app.modal&&(e.buttons&6)&&app.view.zoom>1){
      const prev=app.view.ground(app.pointer.x,app.pointer.y)
      point(e)
      app.view.focus.add(prev.sub(app.view.ground(app.pointer.x,app.pointer.y)))
      app.view.clampCamera()
    }else point(e)
  })
  window.addEventListener('wheel',e=>{
    if(app.g&&!app.g.ended&&!app.modal&&!e.ctrlKey){
      e.preventDefault()
      app.cancel()
      point(e)
      app.view.magnify(app.pointer.x,app.pointer.y,e.deltaY)
      app.frame(0)
    }
  },{passive:false})
  window.addEventListener('pointerdown',e=>{
    point(e)
    if(e.button===0)app.press(app.pointer.x,app.pointer.y)
    if(e.button===2)app.cancel()
    app.frame(0)
  })
  window.addEventListener('keydown',e=>{app.key(e);app.frame(0)})
  window.addEventListener('contextmenu',e=>e.preventDefault())
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      if(app.g&&!app.modal&&app.g.status==='playing')app.pause()
      app.audio.ctx?.suspend()
    }else if(app.audio.ctx&&!app.audio.muted)app.audio.ctx.resume()
  })
  let last=performance.now()
  function loop(now){
    app.frame(Math.min(.1,Math.max(0,(now-last)/1000)));last=now
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
try{start()}catch(err){
  const loading=document.querySelector('#loading')
  if(loading)loading.textContent='启动失败，请使用已启用 WebGL 2 的新版浏览器'
  throw err
}
