import * as T from 'three'
import {makeHero,makeUnit,makeTower} from './models.js'
import {lights,seedGen} from './sky.js'

export function stage(){
  const root=new T.Scene()
  lights(root,0,true)
  const camera=new T.OrthographicCamera(-2.65,2.65,1.49,-1.49,.04,24)
  const r=seedGen(6)
  const cast=[['guard',.5,.115,-.21,1.23,-.48],['frost',1.99,.091,-.34,1.21,-.28],['archer',1.22,.035,.48,1.53,-.26]]
  const actors=cast.map(([type,x,y,z,s,angle],i)=>{
    const actor=makeHero(type)
    root.add(actor.root)
    actor.root.position.set(x,y,z)
    actor.root.scale.setScalar(s)
    return {actor,angle}
  })
  const ball=new T.SphereGeometry(1,12,9)
  const mat=new T.MeshStandardMaterial({roughness:.82})
  const objects=[],o=new T.Object3D()
  function spot(x,y,z,a,b,c,color,rot=0,tx=0) {
    o.position.set(x,y,z);o.rotation.set(tx,0,rot);o.scale.set(a,b,c);o.updateMatrix()
    objects.push([o.matrix.clone(),new T.Color(color)])
  }
  function floor(x,z){return .25-.16*(x-1.18)**2-.18*(z+.39)**2}
  for(let i=0;i<5;i++)spot(1.14,-1.92-i*.09,-.41,2.82+i*.02,2.15,2.72+i*.02,[0x83bf35,0x629a37,0x73ac2c,0x527a3e,0x784e34][i])
  for(let i=0;i<480;i++){
    const x=r()*4.4-1,z=r()*3-1,y=floor(x,z)-.04
    const col=[0xc8e93d,0x9ed53c,0x70b63e,0x4d983a,0x6bb633][i%5]
    if(i%3)spot(x,y,z,.06,r()*.1+.032,.016,col,r()*2-1,r()*.64)
    else spot(x,y-.02,z,.09,.047,.075,col)
  }
  for(let i=0;i<76;i++){
    const x=r()*4-1,z=r()*2.36-.5,y=floor(x,z)
    if(x>.08&&x<2.23&&z<1.18)continue
    const s=.025+r()*.043
    const h=y+s*(1.8+r()*2)
    spot(x,(y+h)/2,z,s*.24,h-y,s*.24,0x669435)
    for(let j=0;j<5;j++){
      const a=j*1.256
      spot(x+s*Math.sin(a),h+s*Math.cos(a),z-s*.2,s*.7,s*.97,s*.47,i%6?0xfffbe7:0xffaa29,-a)
    }
    spot(x,h,z+s*.23,s*.72,s*.72,s*.64,0xffad0a)
  }
  for(const [x,z,s] of [[-.24,.68,.21],[.06,.85,.13],[2.48,.52,.29],[2.17,.84,.16]]){
    const y=floor(x,z)
    spot(x,y+s*.58,z,s*.6,s*1.06,s*.53,0xffe9b1,.1)
    spot(x,y+s*1.44,z,s,s*.69,s,0xff4723,.1)
    for(let k=0;k<12;k++){
      const a=k*2.4,v=k%2?.88:.57
      spot(x+s*Math.sin(a)*v,y+s*(1.46+Math.sqrt(1-v*v)*.69),z+s*Math.cos(a)*v,s*.145,s*.063,s*.137,0xfff5cf)
    }
  }
  for(let i=0;i<80;i++){
    const x=i%2?-.97+r()*.82:2.8+r()*.45
    const z=r()*1.4-.58,h=floor(x,z)-.33
    spot(x,h-.26+r()*.33,z,.25,.28+r()*.4,.26,[0x317c53,0x449b3c,0x6ab941][i%3])
  }
  const mesh=new T.InstancedMesh(ball,mat,objects.length)
  objects.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
  mesh.castShadow=mesh.receiveShadow=true
  root.add(mesh)
  return {root,camera,update(t){
    camera.position.set(.14*Math.sin(t*.48),2.68+.07*Math.sin(t*.65),7)
    camera.lookAt(0,.91,0)
    actors.forEach(({actor,angle},i)=>actor.update(t+i*1.11,angle+.085*Math.sin(t*1.7+i),0,false))
  }}
}

export function portrait(renderer,type,kind='hero') {
  const actor=(kind==='hero'?makeHero:kind==='unit'?makeUnit:makeTower)(type,1)
  const scene=new T.Scene()
  const model=actor.root
  scene.add(model)
  actor.update(0,-.22,0,false)
  const key=new T.DirectionalLight(0xfff6db,2.2)
  key.position.set(-5,7,5)
  scene.add(new T.HemisphereLight(0xf1f9ff,0xffcca7,2),key)
  const box=new T.Box3().setFromObject(model,true),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3())
  const s=Math.max(size.x,size.y)*.57
  const camera=new T.OrthographicCamera(-s,s,s,-s,.01,20)
  camera.position.copy(center).add(new T.Vector3(0,1.8,6));camera.lookAt(center)
  renderer.setSize(256,256,false)
  renderer.setClearColor(0,0)
  renderer.render(scene,camera)
  const c=document.createElement('canvas')
  c.width=c.height=256
  c.getContext('2d').drawImage(renderer.domElement,0,0)
  return c
}
