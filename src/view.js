import * as T from 'three'
import {buildWorld} from './world.js'
import {makeUnit,makeTower} from './models.js'
import {stage,portrait} from './stage.js'
import {sky,lights,drifting} from './sky.js'
import {LEVELS} from './levels.js'
import {TOWERS,ENEMIES} from './sim.js'
import {Effects} from './effects.js'

const vector=(x,y,z)=>new T.Vector3(x,y,z)
const basic=(c,p={})=>new T.MeshBasicMaterial({color:c,...p})
const plane=new T.Plane(vector(0,1,0),0)
const unitCircle=new T.CircleGeometry(1,72).rotateX(-Math.PI/2)
const fxRing=new T.RingGeometry(.985,1,88).rotateX(-Math.PI/2)
const frosted=basic(0x91f9ff,{transparent:true,opacity:.66,depthWrite:false})
const frostRing=new T.RingGeometry(.31,.39,22).rotateX(-Math.PI/2)
const ao=(()=>{
  let c=document.createElement('canvas');c.width=c.height=96
  let g=c.getContext('2d'),grad=g.createRadialGradient(48,48,5,48,48,47)
  grad.addColorStop(0,'#481a0ebe');grad.addColorStop(.5,'#3b1a1478');grad.addColorStop(1,'#1c121300')
  g.fillStyle=grad;g.fillRect(0,0,96,96)
  return basic(0xffffff,{map:new T.CanvasTexture(c),transparent:true,depthWrite:false})
})()
function shadow(r){
  const obj=new T.Mesh(unitCircle,ao)
  obj.scale.setScalar(r);obj.position.y=.048
  return obj
}
function pad() {
  const root=new T.Group(),solid=c=>new T.MeshStandardMaterial({color:c})
  function part(geom,mat,y){
    const a=new T.Mesh(geom,mat)
    a.position.y=y;a.receiveShadow=true;root.add(a)
    return a
  }
  root.add(shadow(1.18))
  const cyl=(r,R,h)=>new T.CylinderGeometry(r,R,h,16)
  part(cyl(.838,.87,.119),solid(0x825332),.079)
  part(cyl(.774,.84,.084),solid(0xffd581),.171)
  part(cyl(.667,.685,.036),solid(0xc99452),.209)
  const cross=new T.Group();root.add(cross)
  const top=basic(0xfff8cf)
  for(let i=0;i<2;i++){
    const arm=part(new T.BoxGeometry(.158,.075,.59),top,.318)
    arm.rotation.y=i*Math.PI*.5
    cross.add(arm)
  }
  for(let i=0;i<4;i++){
    const a=i*1.571+.786,b=part(cyl(.043,.053,.04),solid(0xffdf95),.24)
    b.position.set(.558*Math.sin(a),.237,.558*Math.cos(a))
  }
  return {root,cross,top}
}
function island(id) {
  const scene=new T.Scene()
  lights(scene,id)
  const world=buildWorld(LEVELS[id]),wind=drifting(id),effects=new Effects(scene)
  scene.add(world.root,wind.root)
  wind.update(0)
  const pads=LEVELS[id].pads.map(([x,z])=>{
    const p=pad()
    p.root.position.set(x,0,z)
    scene.add(p.root)
    return p
  })
  return {scene,world,wind,effects,pads,bg:sky(id),intro:id===0?sky(id,true):null}
}
export class View {
  constructor(canvas){
    const r=this.r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:false,powerPreference:'high-performance'})
    r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
    this.stage=stage();this.cache=[];this.models=new Map();this.thumbs={};this.pics={}
    this.backdrop=new T.WebGLRenderTarget(720,405,{colorSpace:T.SRGBColorSpace})
    this.quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms:{map:{value:this.backdrop.texture}},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`
        varying vec2 vUv;
        uniform sampler2D map;
        void main(){
          vec3 c = texture2D(map,vUv).rgb * 2.;
          vec2 d = 1.12 / vec2(textureSize(map,0));
          for (int i=0;i<10;i++){
            float a=float(i)*2.39996;
            c+=texture2D(map,vUv+vec2(cos(a),sin(a))*sqrt(float(i)*.4)*d).rgb;
          }
          gl_FragColor=vec4(mix(c/12.,vec3(.85,.94,1.),.083),1.);
          #include <colorspace_fragment>
        }`
    }))
    this.quad.frustumCulled=false
    for(const type of Object.keys(TOWERS)){
      this.pics[type]=portrait(r,type)
      this.pics[type+'Tower']=portrait(r,type,'tower')
    }
    for(const type of Object.keys(ENEMIES))this.pics[type]=portrait(r,type,'unit')
    this.cast=new T.Raycaster()
    this.playCam=new T.OrthographicCamera(-12,12,6.75,-6.75,.1,120)
    this.eye=new T.PerspectiveCamera(38,16/9,.1,100)
    this.range=new T.Group()
    this.range.add(new T.Mesh(unitCircle,basic(0x97edff,{opacity:.19,transparent:true,depthWrite:false})),
      new T.Mesh(fxRing,basic(0xffffd2,{opacity:.95,transparent:true,depthWrite:false})))
    this.load(0)
  }
  load(id){
    this.clear()
    this.zoom=1;this.focus=vector(0,0,0)
    this.id=id
    this.board=this.cache[id]??=island(id)
    this.board.scene.add(this.range);this.range.visible=false
  }
  clear(){
    for(const m of this.models.values())m.holder.removeFromParent()
    this.models.clear()
    this.board?.effects.clear()
  }
  thumbnails(){
    if(this.thumbs[0])return
    this.r.setSize(760,610,false)
    for(let i=0;i<3;i++){
      const {scene,pads,bg}=this.cache[i]??=island(i)
      scene.background=bg
      pads.forEach(p=>p.root.visible=false)
      const camera=new T.PerspectiveCamera(36,760/610,.1,80)
      camera.position.set(i===1?8:-6,10.7,11)
      camera.lookAt(i===1?-.9:2,.32,0)
      this.r.render(scene,camera)
      const c=document.createElement('canvas');c.width=760;c.height=610
      c.getContext('2d').drawImage(this.r.domElement,0,0)
      this.thumbs[i]=c
    }
    this.r.setSize(this.w,this.h,false)
  }
  size(w,h,W,H){
    this.r.setSize(w,h,false);Object.assign(this,{w,h,W,H})
    this.backdrop.setSize(816,Math.round(816*h/w))
  }
  magnify(x,y,delta){
    const p=this.ground(x,y),old=this.zoom
    this.zoom=T.MathUtils.clamp(old*Math.pow(1.18,-Math.sign(delta)),1,2.05)
    this.focus.lerp(p,1-old/this.zoom)
    this.clampCamera()
  }
  clampCamera(){
    const ratio=1-1/this.zoom
    this.focus.x=T.MathUtils.clamp(this.focus.x,-12*ratio,12*ratio)
    this.focus.z=T.MathUtils.clamp(this.focus.z,-7*ratio,7*ratio)
  }
  project(x,y,z){
    let p=vector(x,y,z).project(this.camera)
    return [(1+p.x)*this.W*.5,(1-p.y)*this.H*.5]
  }
  ground(x,y){
    this.cast.setFromCamera({x:x*2/this.W-1,y:1-y*2/this.H},this.camera)
    return this.cast.ray.intersectPlane(plane,new T.Vector3())
  }
  hit(g,x,y){
    let best=-1,score=1
    g.level.pads.forEach(([a,b],i)=>{
      const full=!!g.towers[i]
      const [px,py]=this.project(a,full?.9:.24,b)
      const d=Math.hypot((x-px)/57,(y-py)/(full?76:46))/this.zoom
      if(d<score){best=i;score=d}
    })
    return best
  }
  circle(x,z,r,hot=false){
    this.range.visible=true
    this.range.scale.setScalar(r)
    this.range.position.set(x,.074,z)
    this.range.children[0].material.color.setHex(hot?0xff5221:0x7ffedb)
    this.range.children[1].material.color.setHex(hot?0xffdc67:0xfdffed)
  }
  sync(g,t,dt){
    const actors=[...g.towers.filter(Boolean),...g.enemies,...g.guards], all=new Set(actors)
    const raised=new Set()
    for(const [u,m] of this.models){
      if(!all.has(u)||m.rank!==u.rank){
        if(m.rank!==u.rank)raised.add(u)
        m.holder.removeFromParent();this.models.delete(u)
      }
    }
    for(const u of actors){
      let m=this.models.get(u)
      if(!m){
        const model=u.rank?makeTower(u.type,u.rank):makeUnit(u.type)
        const holder=new T.Group(),s=u.rank?1.23:u.type==='boss'?1.09:u.type==='brute'?.78:.62
        const ice=new T.Mesh(frostRing,frosted)
        holder.add(model.root,shadow(s),ice)
        this.board.scene.add(holder)
        m={model,holder,ice,rank:u.rank,angle:u.angle,birth:t,upgrade:raised.has(u)}
        this.models.set(u,m)
      }
      const y=u.flying?1.17:.04
      m.holder.position.set(u.x,0,u.z)
      m.model.root.position.y=y
      m.ice.visible=!!u.slow
      if(m.ice.visible)m.ice.position.y=y+.13+Math.sin(t*8)*.067
      const phase=Math.min(1,(t-m.birth)/(u.rank?.32:.21))
      const q=1-phase
      m.model.root.scale.setScalar(m.upgrade?1+.13*Math.sin(phase*Math.PI):.12+.88*(1-2.7*q**3+1.7*q*q))
      const diff=u.angle-m.angle
      m.angle+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,dt*(u.attack>.7?32:17))
      m.model.update(t+u.id*.921,m.angle,u.attack,u.moving)
    }
  }
  draw({g,t,dt,home=false,hover=-1,selected=-1,cinema=null,clean=false}){
    const {r,board,W,H}=this
    const {scene,effects,world,pads,wind}=board
    scene.background=home?board.intro:board.bg
    world.update(t);wind.update(t)
    if(g)this.sync(g,t,dt)
    effects.update(g?.time||0,dt)
    const camera=this.camera=home||cinema?this.eye:this.playCam
    if(home||cinema){
      const {pos,target,fov}=cinema||{pos:[.5+Math.sin(t*.3)*.42,5.1,11.8],target:[8.84,1.43,0],fov:35}
      camera.fov=fov;camera.aspect=W/H
      camera.position.set(...pos);camera.lookAt(...target)
    }else{
      const w=Math.max(24.5,13.7*W/H)/this.zoom,h=w*H/W
      Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2})
      camera.position.set(0,19-5*(this.zoom-1),15).add(this.focus)
      camera.lookAt(this.focus.x,.02,this.focus.z)
      camera.position.x+=effects.shake*Math.sin(t*141)
      camera.position.y+=effects.shake*Math.cos(t*117)
    }
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    pads.forEach(({root,cross,top},i)=>{
      root.visible=!!g&&!clean&&!g.towers[i]
      if(root.visible){
        const lit=i===hover||i===selected
        top.color.setHex(lit?0xfff568:0xfffce4)
        cross.position.y=.043+.037*Math.sin(t*3+i)
        root.scale.setScalar(lit?1.1:1)
      }
    })
    if(home)r.setRenderTarget(this.backdrop)
    r.render(scene,camera)
    this.range.visible=false
    if(home){
      r.setRenderTarget(null)
      r.render(this.quad,camera)
      this.stage.update(t)
      const cam=this.stage.camera
      cam.top=2.65*H/W;cam.bottom=-cam.top
      cam.updateProjectionMatrix()
      r.autoClear=false;r.clearDepth()
      r.render(this.stage.root,cam)
      r.autoClear=true
    }
  }
}
