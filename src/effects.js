import * as T from 'three'

const sphere=new T.IcosahedronGeometry(1,1),crystal=new T.OctahedronGeometry(),ring=new T.RingGeometry(.92,1,56).rotateX(-Math.PI/2)
const coin=new T.CylinderGeometry(.08,.08,.025,8).rotateX(Math.PI/2)
const lava=new T.MeshStandardMaterial({color:0x63312f,roughness:1,flatShading:true,emissive:0x5e1607})
const paints=new Map()
function color(c){
  if(!paints.has(c)) paints.set(c,new T.MeshBasicMaterial({color:c}))
  return paints.get(c)
}
const tint={archer:0xffe56d,blast:0xff9421,frost:0x75f9ff,meteor:0xff5221}
export class Effects{
  constructor(scene) {
    this.root=new T.Group()
    this.anims=[]
    this.labels=[]
    this.shake=0
    scene.add(this.root)
  }
  fx(t,d,geometry,c,fn){
    const mesh=new T.Mesh(geometry,color(c))
    this.root.add(mesh)
    this.anims.push({t,d,mesh,fn})
    fn(mesh,0)
    return mesh
  }
  burst(t,x,y,z,n,r,colors,coins=false){
    for(let i=0;i<n;i++){
      const a=6.283*i/n+Math.random()*.6,s=r*(.45+.6*Math.random()),h=s*(.5+Math.random())
      const size=.05+Math.random()*.063, item=coins&&i%2
      this.fx(t,.32+Math.random()*.46,item?coin:crystal,item?0xffce16:colors[i%colors.length],(o,p)=>{
        o.position.set(x+Math.cos(a)*p*s,y+4*h*p*(1-p)-p*.3,z+Math.sin(a)*p*s)
        o.rotation.set(p*7,p*11,a)
        const k=(1-p)*(item?1.5:size);o.scale.set(k,k*1.32,k)
      })
    }
  }
  pulse(t,x,z,r,c,d=.37) {
    this.fx(t,d,ring,c,(o,p)=>{
      o.scale.setScalar(.05+r*(1-(1-p)**3));o.position.set(x,.085,z)
      o.visible=p<.65||Math.floor(p*23)%2===0
    })
  }
  text(t,x,z,label,c='#ffdc42',h=1.45) {
    this.labels.push({t,x,z,label,c,h})
  }
  emit(e,t){
    const {kind:k,type,x,z,radius,flying}=e
    const h=flying?1.57:.43,c=tint[type]||0xfff0ba
    if(k==='shoot'||k==='meteor'){
      const meteor=k==='meteor',blast=type==='blast'
      if(meteor){
        this.pulse(t,x,z,radius,0xff4720,e.duration)
        const fall=(o,q)=>o.position.set(x-4.6*(1-q),.23+7*(1-q*Math.abs(q)**.33),z-2*(1-q))
        const rock=this.fx(t,e.duration,sphere,c,(o,p)=>{
          fall(o,p);o.rotation.set(p*4,p*2,p*3)
          o.scale.set(.49,.53,.514)
        })
        rock.material=lava
        for(let j=0;j<24;j++){
          const a=j*2.4,h=Math.acos(j/12-1),k=.038+.066*Math.random()
          const ember=new T.Mesh(crystal,color(j%2?0xff8921:0xffd336))
          ember.position.set(Math.sin(h)*Math.sin(a),Math.cos(h),Math.sin(h)*Math.cos(a))
          ember.scale.set(k,k*1.48,k)
          rock.add(ember)
        }
        for(let j=0;j<85;j++){
          const s=j<21?.27+Math.random()*.15:.038+Math.random()*.103
          const a=j*2.4,f=j<21?.18:.52
          this.fx(t,e.duration,j<21?sphere:crystal,[0xffcb26,0xfff6a1,0xff5a11,0xff9828][j%4],(o,p)=>{
            const u=(j/(j<21?21:85)+p*2.58)%1,b=.96-u*.71
            fall(o,p-.034-u*(j<21?.29:.44))
            const r=(f+u*.37)*(.91+Math.cos(j*7+p*23)*.21)
            o.position.x+=Math.cos(a)*r
            o.position.z+=Math.sin(a)*r
            o.scale.set(s*b,s*b*1.65,s*b)
            o.rotation.set(p*2+a,0,.5)
          })
        }
        return
      }
      const trail=5
      for(let j=0;j<trail;j++){
        const s=(blast?.141:.084)*(1-j/trail)
        const tone=!j&&blast?0x312447:j%3===0?0xfffdd0:c
        this.fx(t,e.duration,sphere,tone,(o,p)=>{
          const q=Math.max(0,p-j*.032)
          o.position.set(x+(e.target.x-x)*q,1.94*(1-q)+h*q+q*(1-q)*(blast?6.2:1),z+(e.target.z-z)*q)
          o.scale.setScalar(s)
        })
      }
    }else if(k==='hit'){
      const hot=type==='blast'||type==='meteor'
      if(radius) this.pulse(t,x,z,radius,c)
      if(hot) {
        this.shake=Math.max(this.shake,type==='meteor'?.19:.035)
        if(type==='meteor'){
          this.pulse(t,x,z,radius*1.31,0xfff4a0,.55)
          this.burst(t,x,.42,z,40,radius*1.48,[0xff9c24,0xffed62,0xff5a22])
        }
        for(let j=0;j<7;j++){
          const a=j*2.4,r=radius*.32
          this.fx(t,.19+j*.027,sphere,[0xffec6b,0xff9116,0xff5811][j%3],(o,p)=>{
            o.position.set(x+r*Math.sin(a)*p,.35+p*(.3+.13*j),z+r*Math.cos(a)*p)
            o.scale.setScalar(r*(1.15-p)*(.77+.48*Math.sin(p*5)))
          })
        }
      }
      this.burst(t,x,h,z,hot?19:6,radius||.38,[c,0xffffdb,hot?0xff5929:c])
    }else if(k==='death'){
      if(type==='boss'){
        this.burst(t,x,.93,z,34,2.1,[0xfb6dff,0xdc7dff,0xffef3b],true)
        this.pulse(t,x,z,1.87,0xeb9eff,.5)
      }
      this.burst(t,x,h,z,13,.8,[0xfffbeb,0xffcd3d],e.gold>0)
      if(e.gold)this.text(t,x,z,'+'+e.gold,'#ffdd39',h+.62)
    }else if(k==='melee'){
      this.burst(t,x,.53,z,4,.46,[0xfff4ad,0xff7243])
    }else if(k==='leak'){
      this.shake=.11;this.text(t,x,z,'−'+e.damage,'#ff5b66',2.1)
    }else if(['build','upgrade','sell'].includes(k)){
      this.burst(t,x,.14,z,21,1.2,[0xfffa9b,0xfef2d5,0xffb92e])
      this.pulse(t,x,z,1.4,0xffe26c)
      if(e.gold)this.text(t,x,z,'+'+e.gold)
    }
  }
  update(t,dt){
    this.shake*=Math.exp(-dt*12)
    this.anims=this.anims.filter(a=>{
      const p=(t-a.t)/a.d
      if(p>1){this.root.remove(a.mesh);return false}
      a.fn(a.mesh,p);return true
    })
    this.labels=this.labels.filter(a=>t-a.t<1.05)
  }
  clear(){
    this.root.clear();this.anims.length=this.labels.length=this.shake=0
  }
}
