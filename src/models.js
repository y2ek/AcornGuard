import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// Painted miniatures. Bake each rigid part into a single indexed mesh and
// reuse it for every figure of the same kind, including the title screen.
const gold=0xffbc38, honey=0xffe580, white=0xfffbef, cream=0xffe4af, ink=0x241832, blush=0xff8082
const red=0xe74439, wood=0x844028, dark=0x4a2a2a, blue=0x2072d7, sea=0x183881, ice=0x47edff
const sides=[-1,1], PI=Math.PI, vec=(...a)=>new T.Vector3(...a), Y=vec(0,1,0)
const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.69})
const shared=new Map()
const basic=(key,f)=>{if(!shared.has(key))shared.set(key,f());return shared.get(key)}
class Clay {
  p=[]; n=[]; c=[]; i=[]; frame=new T.Matrix4()
  movement=[]
  motion(channel,first,delta){
    this.movement.push({channel,first,end:this.p.length,delta})
  }
  pose(x,y,z,rx=0,ry=0,rz=0){
    this.frame.makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z)
  }
  add(g,col,x,y,z,sx=1,sy=1,sz=1,r=0,a=0,b=0){
    const m=new T.Matrix4()
    if(r?.isQuaternion)m.makeRotationFromQuaternion(r)
    else m.makeRotationFromEuler(new T.Euler(r,a,b,'YXZ'))
    m.scale(vec(sx,sy,sz)).setPosition(x,y,z).premultiply(this.frame)
    const nm=new T.Matrix3().getNormalMatrix(m),v=vec(), c=new T.Color(col)
    const start=this.p.length/3, {position:P,normal:N}=g.attributes
    for(let j=0;j<P.count;j++){
      v.fromBufferAttribute(P,j).applyMatrix4(m)
      this.p.push(v.x,v.y,v.z)
      v.fromBufferAttribute(N,j).applyNormalMatrix(nm)
      this.n.push(v.x,v.y,v.z)
      const u=.945+.13*v.y
      this.c.push(c.r*u,c.g*u,c.b*(u+.04))
    }
    if(g.index){for(let j of g.index.array)this.i.push(start+j)}
    else for(let j=0;j<P.count;j++)this.i.push(start+j)
  }
  ball(c,x,y,z,w,h=w,d=w,...r){
    const n=w+h+d>.52?24:w+h+d>.24?16:w+h+d>.089?12:10
    this.add(basic('s'+n,()=>new T.SphereGeometry(1,n,n*.625|0)),c,x,y,z,w,h,d,...r)
  }
  box(c,x,y,z,w,h,d,bevel=0,...r){
    const geo=basic('b'+bevel,()=>bevel?new RoundedBoxGeometry(1,1,1,1,bevel):new T.BoxGeometry())
    this.add(geo,c,x,y,z,w,h,d,...r)
  }
  cyl(c,x,y,z,rb,rt,h,n=16,...r){
    this.add(basic([rb,rt,n].join(':'),()=>new T.CylinderGeometry(rt,rb,1,n)),c,x,y,z,1,h,1,...r)
  }
  rod(c,p,q,r,s=r,n=8){
    const a=vec(...p),b=vec(...q),m=a.clone().lerp(b,.5),d=b.sub(a)
    this.cyl(c,m.x,m.y,m.z,r,s,d.length(),n,new T.Quaternion().setFromUnitVectors(Y,d.normalize()))
  }
  arc(c,points,r,n=12){
    this.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>vec(...p))),n,r,6),c,0,0,0)
  }
  jewel(c,x,y,z,w,h,d=w,...r){
    this.add(basic('o',()=>new T.OctahedronGeometry(1)),c,x,y,z,w,h,d,...r)
  }
  badge(x,y,z,s,c=honey){
    this.jewel(c,x,y,z,s,s*1.42,s*.38)
    this.jewel(c,x,y,z,s*1.3,s*.59,s*.4)
  }
  mesh(){
    const g=new T.BufferGeometry()
    for(const [k,arr] of [['position',this.p],['normal',this.n],['color',this.c]])g.setAttribute(k,new T.Float32BufferAttribute(arr,3))
    // Each animation is just a delta on the affected features of a figure.
    // This keeps a running, blinking character in one draw call.
    if(this.movement.length){
      const channels=new Map()
      for(const {channel,first,end,delta} of this.movement){
        if(!channels.has(channel))channels.set(channel,new Float32Array(this.p.length))
        const a=channels.get(channel)
        for(let i=first;i<end;i+=3)a.set(delta(this.p[i],this.p[i+1],this.p[i+2]),i)
      }
      g.morphTargetsRelative=true
      g.morphAttributes.position=Array.from(channels,([name,a])=>{
        const attr=new T.BufferAttribute(a,3)
        attr.name=name
        return attr
      })
    }
    g.setIndex(this.i)
    const m=new T.Mesh(g,paint)
    m.castShadow=m.receiveShadow=true
    return m
  }
}

function eye(b,x,y,z,r=.041,enemy=false){
  const start=b.p.length,center=vec(x,y,z).applyMatrix4(b.frame)
  b.add(basic('eye',()=>new T.SphereGeometry(1,20,16)),ink,x,y,z,r,r*1.33,r*.68)
  if(enemy)b.ball(0xffbc27,x,y-.005,z+r*.26,r*.72,r*.87,r*.57)
  b.ball(white,x-r*.21,y+r*.48,z+r*.64,r*.33)
  if(!enemy){
    b.ball(0x995770,x+r*.14,y-r*.63,z+r*.54,r*.39,r*.22,r*.12)
    b.ball(white,x+r*.42,y+r*.23,z+r*.62,r*.107)
  }
  b.motion('blink',start,(_,h,d)=>[0,(center.y-h)*.9,(center.z-d)*.36])
}
const palette={
  archer:[0xf57027,0x15915c,0x155342],frost:[white,0x20b5ea,0x2253ac],
  blast:[0x877169,0xff7021,0x983729],guard:[0xb66936,blue,sea]
}
function face(b,type){
  const [fur,coat,trim]=palette[type]
  const fox=type==='archer',bunny=type==='frost',bear=type==='guard',bandit=type==='blast'
  b.pose(0,.588,.035,-.275)
  b.ball(fur,0,0,0,.302,.265,.264)
  for(const k of sides){
    if(fox){
      b.rod(0x642c25,[.177*k,.124,.004],[.306*k,.399,-.026],.122,.016,12)
      b.rod(fur,[.177*k,.126,.006],[.28*k,.344,-.011],.127,.036,12)
      b.ball(0xff9d72,.22*k,.218,.08,.06,.106,.04,-.13,0,-k*.45)
      b.rod(fur,[.20*k,-.046,0],[.354*k,-.035,-.01],.129,.001)
      b.ball(cream,.118*k,-.12,.163,.178,.087,.102,0,k*.52,k*.34)
    }else if(bunny){
      b.ball(white,.151*k,.28,-.059,.088,.241,.069,-.16,0,-k*.24)
      b.ball(0xff9eb3,.154*k,.29,.001,.051,.173,.022,-.16,0,-k*.24)
      b.ball(white,.144*k,-.065,.075,.17,.139,.152)
    }else{
      b.ball(bandit?ink:fur,k*.236,.168,-.012,.113,.119,.064)
      b.ball(bandit?0xffb99b:0x73332a,k*.236,.17,.036,.068,.077,.03)
      if(bandit){
        b.ball(cream,k*.155,-.105,.109,.151,.094,.124)
        b.ball(ink,k*.15,-.008,.19,.148,.081,.051,0,.55*k,-.21*k)
        b.ball(white,k*.114,.052,.225,.056,.019,.019,0,0,-.26*k)
      }
    }
    eye(b,k*.127,.002,bandit?.259:.237,.046)
    b.ball(blush,k*.19,-.059,.215,.042,.02,.016,0,k*.55)
    if(fox||bunny)for(let j=-1;j<2;j++)b.ball(0xffb5b6,(.19+j*.014)*k,-.059,.23-j*.008,.0029,.011,.004,0,k*.55,-.35)
    if(!bunny&&!bear)b.ball(cream,k*.043,-.078,.244,.084,.062,.064)
  }
  if(fox)b.ball(cream,0,-.151,.168,.168,.079,.083)
  if(bear)b.ball(cream,0,-.074,.24,.136,.091,.055)
  if(bunny)for(let k of sides)b.ball(white,k*.038,-.066,.256,.051,.035,.025)
  b.ball(bunny?0xfa777d:ink,0,-.047,bear?.3:bunny?.286:.308,bunny?.029:.045,bunny?.02:.032,.024)
  if(bear||bunny)b.arc(ink,[[-.037,-.093,.292],[0,-.107,.296],[.037,-.093,.292]],.008,6)
  else b.arc(ink,[[-.037,-.104,.299],[0,-.116,.294],[.037,-.104,.299]],.007,6)

  if(fox){
    b.ball(coat,-.046,.217,-.041,.23,.143,.262,0,0,.15)
    b.rod(coat,[-.083,.25,-.123],[-.356,.18,-.19],.112,.005)
    b.ball(0x23a353,0,.173,.034,.242,.058,.239,.138)
    b.arc(0x7fde52,[[-.144,.181,.206],[0,.179,.26],[.144,.181,.207]],.009)
    b.rod(gold,[.074,.196,.219],[.193,.48,.099],.012,.004)
    b.ball(honey,.138,.355,.146,.042,.155,.053,-.41,0,-.41)
    b.arc(gold,[[.074,.201,.247],[.13,.337,.211],[.183,.474,.126]],.006)
    b.badge(.073,.177,.261,.044)
  }else if(bunny){
    // A sapphire diadem and a folded wizard cap between the ears.
    b.ball(trim,0,.201,-.09,.196,.08,.211)
    b.rod(coat,[0,.217,-.1],[-.034,.42,-.21],.176,.06,12)
    b.rod(trim,[-.034,.4,-.20],[-.232,.403,-.303],.075,.006)
    b.ball(gold,-.232,.403,-.303,.045)
    b.arc(gold,[[-.254,.122,.045],[-.132,.135,.19],[0,.123,.229],[.132,.135,.19],[.254,.122,.045]],.022)
    b.jewel(gold,0,.131,.243,.082,.107,.043,-.3)
    b.jewel(ice,0,.131,.271,.054,.073,.031,-.3)
  }else if(bear){
    b.ball(blue,0,.16,-.027,.276,.153,.266)
    b.arc(gold,[[0,.147,-.292],[0,.3,-.14],[0,.322,.046],[0,.238,.2],[0,.129,.239]],.021)
    b.arc(gold,[[-.255,.11,.08],[-.119,.119,.219],[0,.099,.256],[.119,.119,.219],[.255,.11,.08]],.019)
    b.badge(0,.122,.274,.057)
    b.ball(red,0,.339,-.087,.069,.076,.156,.23)
    b.rod(red,[0,.356,-.16],[0,.21,-.31],.062,.011)
  }else{
    b.ball(dark,0,.152,-.046,.272,.071,.27)
    for(const k of sides){
      b.cyl(gold,k*.102,.179,.179,.097,.097,.069,14,1.02,k*.36)
      b.cyl(ink,k*.111,.191,.206,.078,.076,.062,14,1.02,k*.36)
      b.ball(0x3ad3ea,k*.116,.207,.228,.069,.024,.069,1.02,k*.36)
      b.ball(white,k*.109-.014,.249,.236,.025,.012,.016)
    }
  }
  b.pose(0,0,0)
}

function animal(type){
  const b=new Clay(),[fur,coat,trim]=palette[type]
  const fox=type==='archer',bunny=type==='frost',bear=type==='guard',bandit=type==='blast'
  face(b,type)
  b.ball(trim,0,.304,-.119,.24,.218,.113,.49)
  b.cyl(coat,0,.286,0,.212,.142,.29,14)
  b.cyl(trim,0,.172,0,.22,.215,.044)
  b.cyl(gold,0,.206,0,.21,.206,.019)
  b.ball(bandit?gold:bear?red:trim,0,.418,0,.235,.078,.215)
  b.badge(0,.329,.221,.05)
  b.jewel(bear?red:fox?0x42d4a2:bandit?0xff6322:ice,0,.329,.238,.019,.033,.01)
  for(const k of sides){
    const foot=b.p.length
    b.ball(dark,.107*k,.079,.038,.092,.081,.124)
    b.cyl(wood,.105*k,.128,0,.083,.088,.067,10)
    b.box(gold,.105*k,.118,.117,.074,.037,.018,.24)
    b.motion('stride',foot,(_,y)=>[0,k*.017,k*.083*(1.22-4*y)])
    const reach=fox&&k===1?.251:.171
    b.rod(coat,[.149*k,.342,0],[.272*k,.292,reach],.102,.065)
    b.rod(trim,[.239*k,.305,reach*.74],[.268*k,.296,reach*.92],.087,.085)
    b.ball(fur,.27*k,.289,reach,.078)
  }
  if(fox){
    const tail=b.p.length
    b.ball(fur,.175,.296,-.252,.107,.123,.244,-.57,0,.12)
    b.rod(cream,[.178,.38,-.372],[.122,.55,-.464],.093,.004)
    b.motion('tail',tail,(_,y,z)=>[-(z+.14)*.28,y*.056,0])
    b.arc(wood,[[.245,.586,.253],[.319,.521,.287],[.343,.288,.315],[.319,.121,.287],[.245,.035,.253]],.029)
    for(const y of [.586,.035])b.ball(gold,.245,y,.253,.032)
    b.arc(cream,[[.245,.586,.253],[.19,.289,.254],[.245,.035,.253]],.007)
    b.rod(gold,[.341,.218,.315],[.341,.334,.315],.034)
    b.rod(dark,[.341,.251,.315],[.341,.302,.315],.035)
    b.rod(wood,[-.273,.311,.192],[.369,.272,.385],.014)
    b.rod(gold,[.319,.277,.371],[.365,.272,.385],.021)
    b.rod(white,[.365,.272,.385],[.486,.263,.422],.042,.001)
    b.cyl(wood,-.204,.41,-.154,.061,.076,.448,12,0,0,.454)
    for(let i=0;i<3;i++)b.rod(0xa7e449,[-.264,.558,-.142],[-.31-i*.064,.705-.04*i,-.142],.019,.035)
  }else if(bunny){
    b.ball(white,0,.225,-.235,.107)
    b.rod(gold,[.228,.012,.21],[.37,.743,.175],.024,.032)
    b.jewel(ice,.389,.807,.176,.081,.164,.08)
    for(let k of sides)b.arc(honey,[[.364,.64,.174],[.392+.11*k,.75,.176],[.4+.091*k,.85,.176]],.019)
    b.badge(.366,.676,.201,.044,white)
  }else if(bandit){
    const tail=b.p.length
    for(let j=0;j<6;j++)b.ball(j%2?ink:fur,-.165,.2+j*.043,-.181-j*.047,.113,.111,.09)
    b.motion('tail',tail,(_,y,z)=>[-(z+.14)*.28,y*.048,0])
    b.ball(ink,.293,.375,.289,.143)
    b.cyl(gold,.293,.519,.289,.062,.05,.047)
    b.arc(dark,[[.293,.52,.289],[.321,.587,.284],[.382,.599,.27]],.014)
    b.badge(.389,.616,.278,.062,0xff6122)
    b.ball(honey,.389,.616,.278,.04)
    b.rod(dark,[-.169,.18,.145],[.159,.41,.135],.042)
  }else{
    b.cyl(gold,-.272,.294,.244,.2,.19,.072,12,PI/2)
    b.cyl(blue,-.272,.294,.281,.166,.155,.046,12,PI/2)
    b.badge(-.272,.294,.313,.1)
    for(let j=0;j<8;j++)b.ball(honey,-.272+.171*Math.sin(j*PI/4),.294+.171*Math.cos(j*PI/4),.28,.011)
    const sword=b.p.length
    b.rod(dark,[.255,.171,.21],[.298,.39,.21],.026)
    b.box(gold,.303,.365,.21,.218,.047,.063,.15,0,0,-.2)
    b.jewel(0xc4eaff,.337,.53,.214,.061,.243,.039,0,0,-.2)
    b.jewel(white,.337,.53,.225,.041,.243,.04,0,0,-.2)
    b.motion('strike',sword,(_,y,z)=>[0,-.54*(y-.289)-.81*(z-.21),.81*(y-.289)-.54*(z-.21)])
  }
  return b.mesh()
}

function monster(type){
  const b=new Clay()
  if(type==='slime'){
    b.ball(0x83da20,0,.34,0,.349,.333,.315)
    b.ball(0x66c921,0,.16,0,.373,.169,.336)
    b.ball(0xc3ef3d,0,.168,.227,.244,.119,.12)
    b.pose(0,.336,.014,-.38)
    for(let k of sides){
      eye(b,k*.127,.016,.276,.052)
      b.ball(0x3f7218,.122*k,.084,.275,.075,.017,.018,0,.31*k,.33*k)
      b.ball(0xffbe34,.196*k,-.055,.246,.042,.02,.017,0,.64*k)
    }
    b.ball(ink,0,-.055,.308,.051,.041,.013)
    b.ball(blush,0,-.075,.316,.033,.014,.008)
    b.ball(white,-.124,.173,.226,.054,.026,.025,.6,0,.46)
    b.ball(white,-.202,.111,.204,.018)
    b.pose(0,.631,0)
    const leaf=b.p.length
    b.rod(0x6c8d22,[0,0,0],[.038,.131,.011],.014)
    b.ball(0x159453,.111,.115,0,.123,.047,.061,0,0,.39)
    b.ball(0x37b642,-.062,.091,0,.103,.038,.058,0,0,-.26)
    b.motion('tail',leaf,(x,y)=>[-(y-.63)*.25,x*.29,0])
  }else if(type==='bat'){
    b.pose(0,.364,0,-.276)
    b.ball(0x472167,0,0,0,.264,.241,.221)
    b.ball(0x8143ae,0,-.108,.042,.211,.128,.193)
    b.ball(ink,0,-.085,.206,.105,.059,.024)
    for(let k of sides){
      b.rod(0x672a90,[k*.14,.11,0],[k*.264,.343,-.061],.102,.003)
      b.rod(0xf05ea8,[k*.14,.121,.051],[k*.239,.284,-.012],.063,.004)
      eye(b,k*.118,.012,.185,.064,true)
      b.ball(ink,k*.107,.084,.179,.102,.026,.026,0,.4*k,.4*k)
      b.rod(white,[k*.069,-.062,.227],[k*.058,-.139,.231],.025,.002)
      b.ball(ink,k*.067,-.219,.022,.049,.061,.04)
    }
    b.ball(0xff5692,0,-.028,.232,.049,.026,.026)
    b.jewel(0xf849ae,0,.129,.19,.032,.059,.028)
  }else if(type==='boss'){
    b.ball(0x742992,0,.619,-.284,.531,.613,.283,.16)
    b.cyl(0x311b4a,0,.543,0,.453,.302,.665,12)
    b.cyl(gold,0,.231,0,.46,.445,.052,12)
    b.cyl(0xa82a66,0,.382,0,.441,.418,.105)
    b.badge(0,.395,.444,.097)
    b.cyl(0xe63d5f,0,.786,0,.443,.548,.188)
    for(let k of sides){
      const foot=b.p.length
      b.ball(ink,k*.239,.139,.119,.19,.139,.198)
      b.motion('stride',foot,(_,y)=>[0,k*.025,k*.129*(1.2-y*2)])
      b.rod(0x3d304a,[k*.368,.667,0],[k*.532,.482,.147],.166,.155)
      b.ball(0x594164,k*.493,.69,.017,.232,.171,.228)
      b.cyl(gold,k*.511,.684,.013,.24,.227,.065,12)
      b.ball(ink,k*.561,.431,.182,.173)
      for(let j=0;j<3;j++)b.rod(cream,[k*(.48+j*.076),.409,.267],[k*(.472+j*.084),.291,.392],.042,.006)
      b.rod(gold,[.543*k,.821,.026],[.641*k,.999,.021],.063,.003)
    }
    b.pose(0,1.11,.072,-.236)
    b.ball(0x422954,0,0,0,.53,.396,.422)
    for(let k of sides){
      for(let j=0;j<4;j++)b.rod(j===0?0xab3694:0x632977,[k*(.389-.082*j),-.09-.049*j,.104],[k*(.614-.156*j),-.353-.061*j,.155+.046*j],.142,.012)
      b.rod(0xd6753e,[k*.364,.132,0],[k*.671,.288,-.072],.147,.12)
      b.rod(gold,[k*.641,.273,-.072],[k*.722,.562,-.048],.131,.067)
      b.ball(gold,k*.722,.55,-.048,.071)
      b.rod(honey,[k*.722,.55,-.048],[k*.624,.773,.079],.071,.001)
      b.rod(gold,[k*.692,.373,-.061],[k*.887,.478,-.145],.066,.01)
      b.ball(ink,k*.203,-.021,.321,.253,.157,.083,0,k*.46,.236*k)
      b.ball(0xff306e,k*.18,-.046,.383,.1,.063,.048,0,k*.46,.37*k)
      b.ball(honey,k*.17,-.053,.427,.057,.043,.023,0,k*.46,.37*k)
      b.ball(0xd55a5b,k*.214,.055,.37,.223,.036,.042,0,k*.47,.36*k)
      b.rod(white,[k*.143,-.208,.397],[k*.188,-.106,.453],.046,.005)
    }
    b.rod(0xdf41aa,[0,-.256,.291],[0,-.518,.315],.143,.011)
    b.ball(ink,0,-.148,.373,.153,.081,.072)
    b.jewel(0xf6378e,0,.105,.393,.056,.093,.049)
    b.cyl(gold,0,.348,0,.33,.362,.143,10)
    b.cyl(0xaa2350,0,.429,0,.319,.193,.067,12)
    b.ball(0xe6375e,0,.451,0,.196,.061,.196)
    b.jewel(honey,0,.53,0,.076,.104,.077)
    b.cyl(red,0,.33,0,.36,.36,.038,10)
    for(let i=0;i<8;i++){
      const a=i*PI/4,pt=r=>[Math.sin(a)*r,Math.cos(a)*r]
      const [x,z]=pt(.287)
      b.rod(gold,[x,.386,z],[x*1.29,i%2?.529:.627,z*1.29],.092,.006)
      b.ball(honey,x*1.29,i%2?.529:.627,z*1.29,.032)
    }
    b.jewel(0xef1377,0,.4,.353,.066,.109,.047)
  }else{
    const boar=type==='brute',fur=boar?0xaa5034:0x5f429d,chin=boar?0xd67547:0xba9ada,tuft=boar?0x652828:0x35245d
    b.ball(fur,0,.329,-.108,.257,.25,.373)
    if(!boar){
      const tail=b.p.length
      b.rod(fur,[0,.337,-.346],[.061,.596,-.612],.071,.121)
      b.ball(fur,.061,.567,-.58,.123)
      b.ball(chin,.066,.611,-.623,.121)
      b.rod(chin,[.06,.589,-.605],[.118,.783,-.692],.132,.007)
      b.motion('tail',tail,(_,y,z)=>[-(z+.3)*.34,y*.048,0])
    }else{
      b.cyl(ink,0,.357,-.101,.289,.286,.146,12,PI/2)
      b.cyl(gold,0,.354,-.027,.299,.299,.023,12,PI/2)
      for(let k of sides){
        b.ball(0x453457,k*.211,.456,-.052,.122,.131,.178)
        b.rod(gold,[k*.248,.535,-.077],[k*.321,.652,-.091],.044,.003)
        b.ball(gold,k*.331,.459,-.021,.025)
      }
    }
    for(let k of sides){
      for(let l of sides){
        const foot=b.p.length
        b.ball(fur,k*.163,.189,l*.218-.083,.112,.135,.113)
        b.ball(tuft,k*.162,.085,l*.229-.06,.11,.083,.119)
        b.motion('stride',foot,(_,y)=>[0,k*l*.021,k*l*.094*(1.21-3*y)])
      }
    }
    b.pose(0,.514,.182,-.24)
    b.ball(fur,0,0,0,.309,.254,.264)
    for(let k of sides){
      b.rod(fur,[k*.171,.107,0],[k*.277,boar?.295:.384,-.073],.127,.008)
      b.rod(blush,[k*.182,.125,.062],[k*.26,boar?.253:.315,0],.069,.003)
      b.rod(fur,[k*.213,-.021,.035],[k*.386,-.093,-.095],.109,.004)
      b.rod(chin,[k*.177,-.095,.088],[k*.335,-.169,-.023],.097,.003)
      eye(b,k*.136,.018,.217,.046,true)
      b.ball(tuft,k*.133,.079,.209,.105,.029,.028,0,k*.489,.396*k)
      if(boar){
        b.rod(cream,[k*.146,-.157,.239],[k*.221,-.095,.329],.054,.047)
        b.rod(white,[k*.221,-.098,.329],[k*.257,.019,.351],.048,.004)
      }else b.rod(white,[k*.087,-.11,.335],[k*.089,-.195,.342],.027,.003)
    }
    b.ball(chin,0,-.096,.234,.181,.127,.134)
    if(boar){
      b.ball(0xf48c77,0,-.083,.327,.144,.088,.071)
      for(let k of sides)b.ball(0x521f28,k*.049,-.08,.39,.021,.034,.012)
      b.rod(0xd93221,[0,.138,.081],[0,.321,-.147],.118,.063)
      b.arc(gold,[[-.049,-.124,.401],[-.062,-.192,.406],[0,-.231,.403],[.062,-.192,.406],[.049,-.124,.401]],.015)
    }else{
      b.ball(ink,0,-.041,.351,.072,.042,.039)
      b.rod(tuft,[0,.211,0],[.097,.311,-.131],.091,.002)
    }
  }
  return b.mesh()
}

function wing(k){
  const b=new Clay(),points=[[0,0,0],[.187,.211,-.045],[.42,.262,-.069],[.544,.156,-.118],[.411,.128,-.092],[.355,-.019,-.133],[.266,.015,-.102],[.16,-.131,-.091],[.095,-.086,-.03],[0,-.153,0]].map(([x,y,z])=>[x*k,y,z])
  const center=[.161*k,.068,-.023],g=new T.BufferGeometry(),a=[]
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length]
    a.push(...p,...q,...center,...q,...p,...center)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.computeVertexNormals()
  b.add(g,0xad43bc,0,0,0)
  b.arc(0x482155,points.slice(0,4),.026)
  for(const i of [3,5,7])b.rod(0x65236c,points[1],points[i],.027,.004)
  b.rod(cream,points[1],[.186*k,.285,-.042],.025,.002)
  return b.mesh()
}

// The three upper platforms share an elevation so their projectiles can
// use the same muzzle anchor. The keep at ground level has a wider doorway.
const deck=(type,rank)=>(type==='guard'?1.09:1.38)+.105*(rank-1)
function tower(type,rank){
  const b=new Clay(), [,coat,trim]=palette[type],top=deck(type,rank),hi=top-.316
  const woodwork=type==='archer',magic=type==='frost',mill=type==='blast',keep=type==='guard'
  const edge=woodwork?dark:magic?0x3265a6:mill?0x542735:0x545479
  const body=woodwork?0xc4762f:magic?0xe1e5ff:mill?0xb34b29:0xe9d3ad
  const stones=magic?[0xeaf5ff,0xb4daf9,0xd3e5ff]:mill?[0xd55b2b,0xe47639,0xbd402b]:[0xffe9c4,0xe5ccb1,0xf9dabe]
  const girth=keep?.634:.525
  b.cyl(0x4f3c4c,0,.071,0,.79,.748,.142,12)
  b.cyl(rank>1?gold:0xa49a8d,0,.149,0,.776,.744,.097,12)
  b.cyl(edge,0,.216,0,.718,.646,.064,12)
  b.cyl(woodwork?wood:mill?0x773022:0x998483,0,(hi+.193)/2,0,girth+.073,girth-.034,hi-.193,12)
  if(woodwork){
    for(let j=0;j<12;j++){
      const a=j*PI/6
      b.pose(0,.209,0,0,a)
      b.box(j%3?body:0xe39243,0,(hi-.209)/2,.521,.276,hi-.183,.083,.073,-.126)
      if(j%2===0){
        b.cyl(wood,0,(hi-.206)/2,.561,.082,.069,hi-.21,8,-.098)
        b.box(wood,0,hi-.36,.623,.124,.411,.121,.084,.787)
        b.ball(gold,0,hi-.397,.676,.033)
      }
    }
    b.pose(0,0,0)
    for(const h of [.322,.368,hi-.11])b.cyl(cream,0,h,0,h>.6?.597:.653,h>.6?.597:.653,.029,16)
  }else{
    const courses=keep?3:4
    for(let row=0;row<courses;row++){
      const dy=(hi-.213)/courses,xrad=girth+.031-.102*(row+.5)/courses
      for(let j=0;j<10;j++){
        b.pose(0,.215+dy*(row+.5),0,0,(j+(row%2)*.5)*PI/5)
        b.box(stones[(row+j*7)%3],0,0,xrad,xrad*.677,dy*.984,.115,.091,-.104)
      }
    }
  }
  // Windows, portcullis and decorative braces.
  for(let j=0;j<(keep?4:6);j++){
    const a=j*2*PI/(keep?4:6)
    b.pose(0,0,0,0,a)
    if(keep&&j===0){
      b.cyl(edge,0,.474,.631,.259,.259,.122,16,PI/2)
      b.box(edge,0,.342,.642,.518,.277,.136)
      b.cyl(ink,0,.473,.693,.19,.19,.088,16,PI/2)
      b.box(ink,0,.319,.707,.38,.326,.087)
      for(let i=-2;i<=2;i++)b.box(wood,i*.069,.392,.759,.06,.441-.042*Math.abs(i),.033,.064)
      b.box(dark,0,.398,.777,.369,.061,.033)
      for(let i of sides)b.ball(gold,i*.104,.394,.798,.023)
      b.jewel(honey,0,.697,.749,.052,.073,.036)
      b.box(0xe9d4ad,0,.129,.789,.511,.217,.224,.068)
      b.box(0xc7ac93,0,.058,.915,.593,.115,.171,.052)
    }else if(mill&&j%2){
      b.rod(edge,[0,.28,.516],[0,.301,.667],.114)
      b.cyl(edge,0,.535,.664,.095,.091,.518,10)
      for(let y of [.388,.74])b.cyl(gold,0,y,.666,.106,.106,.046,10)
      b.cyl(ink,0,.798,.664,.066,.066,.013,10)
    }else if(!woodwork){
      const r=girth+.052, y=hi*.58
      b.box(edge,0,y,r,.185,.353,.085,.297,-.083)
      b.box(magic?ice:mill?0xffcb39:sea,0,y,r+.026,.091,.263,.065,.31,-.087)
      b.box(rank>1?gold:edge,0,y-.154,r+.033,.223,.047,.144,.092)
    }
    if(magic){
      b.cyl(trim,.242,.426,.506,.095,.062,.421,6)
      b.jewel(ice,.242,.698,.506,.082,.191,.079)
      b.cyl(gold,.242,.619,.506,.104,.113,.05,6)
    }
    if(rank===3){
      b.jewel(gold,0,.336,girth+.104,.051,.094,.051)
    }
  }
  b.pose(0,0,0)
  if(rank>=2)b.cyl(gold,0,hi-.064,0,.634,.671,.096,16)
  b.cyl(edge,0,hi+.054,0,keep?.674:.603,.784,.158,16)
  b.cyl(trim,0,hi+.131,0,.818,.737,.125,16)
  for(let j=0;j<16;j++){
    b.pose(0,0,0,0,j*PI/8)
    b.box(j%3?coat:woodwork?0x41b849:magic?0x72edff:mill?0xf44c1f:0x3d94f9,0,hi+.158,.718,.29,.137,.289,.102,.463)
    b.ball(rank===3?honey:gold,0,hi+.139,.856,.027)
    if(j%4===0){
      b.box(trim,0,hi+.055,.81,.244,.262,.046,.091)
      b.jewel(trim,0,hi-.066,.809,.157,.133,.036)
      b.badge(0,hi+.026,.85,.08)
    }
  }
  b.pose(0,0,0)
  b.cyl(rank>=2?gold:edge,0,top-.096,0,.738,.737,.097,16)
  b.cyl(woodwork?0xe99749:body,0,top-.04,0,.69,.653,.084,16)
  b.cyl(gold,0,top+.002,0,.497,.497,.01,20)
  b.cyl(trim,0,top+.005,0,.478,.478,.009,20)
  for(let j=0;j<16;j++){
    const a=j*PI/8
    b.ball(honey,.425*Math.sin(a),top+.012,.425*Math.cos(a),.013,.005,.013)
  }
  for(let j=0;j<8;j++){
    b.pose(0,0,0,0,(j+.5)*PI/4)
    if(magic){
      b.jewel(j%2?ice:0x6bbcff,0,top+.027,.641,.11,j%2?.147:.19,.105,.245)
      b.cyl(gold,0,top-.015,.63,.112,.125,.057,6)
    }else{
      b.box(keep?body:woodwork?wood:edge,0,top+.018,.636,.228,keep?.247:.155,.156,.105)
      b.box(rank===3?gold:coat,0,top+(keep?.122:.082),.638,.238,.055,.178,.14)
    }
    if(rank===3&&j%2)b.jewel(rank>1?honey:body,0,top+.176,.646,.071,.119,.07,.254)
  }
  if(rank>=2||keep){
    for(const k of sides){
      if(k===1&&rank<3)continue
      b.pose(.484*k,top,-.391)
      b.cyl(wood,0,.393,0,.025,.024,.874,8)
      b.ball(gold,0,.831,0,.056)
      b.box(coat,k*.119,.639,0,.243,.24,.044,.048)
      b.box(trim,k*.269,.612,-.012,.118,.219,.054,.048,0,.22*k,.16*k)
      b.badge(k*.107,.638,.024,.054)
    }
  }
  return b.mesh()
}

const figure=(id,build)=>basic('model:'+id,build).clone()
export function makeUnit(type){
  const hero=!!palette[type],root=new T.Group(),pivot=new T.Group()
  const body=figure(type,()=>hero?animal(type):monster(type))
  const size=type==='brute'?1.41:type==='wolf'?1.06:1
  pivot.add(body);root.add(pivot)
  const wings=type==='bat'?sides.map(k=>{
    const part=figure('wing'+k,()=>wing(k))
    part.position.set(.19*k,.387,-.067)
    pivot.add(part)
    return part
  }):null
  function update(t=0,angle=0,attack=0,moving=false){
    const boss=type==='boss',jelly=type==='slime',fast=type==='wolf'
    const phase=t*(moving?(boss?6.4:fast?16:jelly?8:11):3.55), s=Math.sin(phase), a=attack
    const bounce=moving?(jelly?.135:boss?.038:fast?.083:.058):.009
    const breath=(jelly?(moving?.141:.087):moving?.042:.017)*s
    pivot.position.y=(s+1)*bounce*.5+(wings?.071*Math.cos(11*t):0)
    pivot.rotation.set(.216*a+(moving?.046*Math.cos(phase):.012*s),angle,(moving?.071:.018)*Math.cos(.5*phase),'YXZ')
    pivot.position.x=Math.sin(angle)*.091*a
    pivot.position.z=Math.cos(angle)*.091*a
    pivot.scale.set(size*(1-.44*breath),size*(1+breath-.064*a),size*(1-.44*breath))
    if(body.morphTargetInfluences){
      const d=body.morphTargetDictionary,m=body.morphTargetInfluences
      if(d.blink!==undefined)m[d.blink]=Math.max(0,1-Math.abs((t+type.length*.421)%4.17-3.19)*11.8)
      if(d.stride!==undefined)m[d.stride]=moving?Math.sin(phase*.74):0
      if(d.tail!==undefined)m[d.tail]=Math.sin(t*(moving?8:4.2))
      if(d.strike!==undefined)m[d.strike]=a
    }
    if(wings)for(let j=0;j<2;j++)wings[j].rotation.z=sides[j]*(Math.cos(t*18)*.766-.043)
  }
  update()
  return {root,update}
}

export function makeHero(type){return makeUnit(type)}

export function makeTower(type,rank=1){
  const root=new T.Group(),base=figure(type+rank,()=>tower(type,rank)),hero=makeHero(type)
  hero.root.position.y=deck(type,rank)
  hero.root.scale.setScalar((type==='guard'?.93:1.046)+.021*(rank-1))
  root.add(base,hero.root)
  function update(t=0,angle=0,attack=0){
    hero.update(t,angle,attack,false)
    hero.root.position.y=deck(type,rank)+.052*attack
  }
  return {root,update}
}
