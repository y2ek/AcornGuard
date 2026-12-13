import * as T from 'three'

export const seedGen = seed => () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export function sky(id, title=false) {
  const canvas=document.createElement('canvas')
  canvas.width=1920
  canvas.height=1080
  const g=canvas.getContext('2d'), night=id===2, r=seedGen(19)
  const grad=g.createLinearGradient(0,0,0,1080)
  const colors=[['#40b8f4','#abedf9','#87dcec','#4dbadb'],['#ffac6a','#ffe0a2','#f6c495','#ed9984'],['#293376','#5964bb','#6d96da','#4657a7']][id]
  colors.forEach((c,i)=>grad.addColorStop([0,.38,.6,1][i],c))
  g.fillStyle=grad
  g.fillRect(0,0,1920,1080)
  function oval(x,y,w,h,c){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()
  }
  const cloudColor=[['#b0e3fa','#dbfaff','#fffeee'],['#ffce9c','#ffe6c2','#fffce1'],['#7488d0','#8cafe3','#abd2fe']][id]
  function cloud(x,y,s){
    g.save();g.translate(x,y);g.scale(s,s)
    const puffs=Array.from({length:12},(_,i)=>[47*i-247,r()*35,(80+r()*50)*(.3+.7*Math.sin(i*.285))])
    for(let j=0;j<3;j++) {
      for(const [a,b,w] of puffs)oval(a,b-j*18,w,w*.72,cloudColor[j])
      oval(3,36-j*19,243,43,cloudColor[j])
    }
    g.restore()
  }
  if(night)for(let i=0;i<380;i++){
    let w=r()*2
    oval(r()*1920,r()*1080,w,w,'#ffffffbb')
  }
  const halo=g.createRadialGradient(780,140,0,780,140,780)
  halo.addColorStop(0,night?'#9adfff40':'#fffdd475');halo.addColorStop(1,'#ffffff00')
  g.fillStyle=halo;g.fillRect(0,0,1920,1080)
  for(let i=0;i<22;i++){
    g.globalAlpha=.18+r()*.35
    cloud(r()*2220-150,(title?180:0)+r()*1160,.28+r()*.9)
  }
  g.globalAlpha=.85
  cloud(-40,title?248:166,1.5);cloud(1835,277,1)
  cloud(40,1026,1.67);cloud(1670,1047,1.3)
  g.globalAlpha=1
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function lights(scene,id=0,stage=false) {
  const sun=new T.DirectionalLight([0xfff2d8,0xffe3b5,0xc4e4ff][id],[2.14,2.09,1.85][id])
  sun.position.set(-7,14,7)
  sun.castShadow=true
  const size=stage?4:14
  Object.assign(sun.shadow.camera,{near:.5,far:40,left:-size,right:size,bottom:-size,top:size})
  sun.shadow.mapSize.setScalar(stage?1024:2048)
  sun.shadow.bias=-.00024
  sun.shadow.normalBias=stage?.009:.024
  sun.shadow.radius=2.4
  const hemi=new T.HemisphereLight(id===2?0xb7ceff:0xe7f4ff,id===2?0x8370c0:0xffdcc2,id===2?1.45:1.66)
  const rim=new T.DirectionalLight(id===2?0xff92ce:0xfffbda,stage?1.6:.62)
  rim.position.set(2,5,-7)
  scene.add(sun,hemi,rim)
}

export function drifting(id) {
  const r=seedGen(407)
  const pieces=new T.Group()
  const geom=new T.IcosahedronGeometry(1,0), snow=id===2
  const count=snow?360:104, flakes=[]
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide})
  const mesh=new T.InstancedMesh(geom,mat,count)
  const o=new T.Object3D()
  for(let i=0;i<count;i++){
    const s=snow?.018+r()*.026:.028+r()*.057
    flakes.push([r()*32,r()*11,r()*18,s,r()*9])
    mesh.setColorAt(i,new T.Color([['#ffed75','#fcfff0','#98ed50'],['#ff713d','#ffe063','#ffb044'],['#f1ffff','#fffaff','#adeeff']][id][i%3]))
  }
  mesh.frustumCulled=false
  pieces.add(mesh)
  return {root:pieces,update(t){
    flakes.forEach(([x,y,z,s,a],i)=>{
      o.position.set(((x+t*(snow?.47:.94)+Math.sin(t+a)+32)%32)-16,((y-(t*(.32+a*.048))%11+11)%11)-.3,z-9+Math.cos(t*.8+a)*.78)
      o.rotation.set(t+a,t*1.7+a,Math.sin(t+a)+a)
      o.scale.set(s,snow?s:.27*s,snow?s:1.66*s)
      o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
    })
    mesh.instanceMatrix.needsUpdate=true
  }}
}
