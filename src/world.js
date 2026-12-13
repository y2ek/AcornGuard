import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const {cos,sin,PI,sqrt,abs,hypot,max,min} = Math, TAU=2*PI;
const palettes = [
  {grass:'#91cf54',rim:'#659e44',dark:'#397944',sun:'#cef365',earth:'#c58d57',path:'#e9b975',edge:'#bf854f',dust:'#ffe19a',
   trees:['#54b448','#70c53d','#9bce38','#3ca963','#acd949'],bush:['#5ab747','#3da355','#84c841','#409c4b'],fir:['#267858','#318b56','#3ca852','#72c54b'],rock:['#879895','#a1ada5','#a2aaa1','#7d928d'],water:'#12b7d4',river:'#5af0e8'},
  {grass:'#e7af46',rim:'#c78530',dark:'#b65332',sun:'#ffdd5b',earth:'#b76637',path:'#fcd58c',edge:'#ae6831',dust:'#fff1b1',
   trees:['#ee6330','#e04420','#fc912c','#ed453a','#f8af20'],bush:['#ee7c26','#d8492e','#c67925','#a6a126'],fir:['#36534b','#466849','#659044','#93ad43'],rock:['#877e81','#a69990','#ae9481','#8c7881'],water:'#1ba7ae',river:'#45ede2'},
  {grass:'#dfedf7',rim:'#83b5db',dark:'#8aadd1',sun:'#ffffff',earth:'#6792bd',path:'#acc8e4',edge:'#81a0cb',dust:'#e5f3ff',
   trees:['#92bce2','#99d4f4','#e7f8ff','#bee0ff','#cadbf8'],bush:['#87b1da','#72a3d1','#c3e5f9','#628fc1'],fir:['#166668','#189591','#dcefff','#f3ffff'],rock:['#697ba0','#8ea8d4','#6c8cb4','#85aacc'],water:'#318dd2',river:'#86fafd'}
];

// Batch the miniature's pieces by shared geometry. A vertical color ramp provides soft contact shading within foliage.
function kit(root){
  const batches = new Map(), obj = new T.Object3D(), tmp = new T.Color();
  const matte=new T.MeshStandardMaterial({roughness:.9,vertexColors:true});
  const unlit=new T.MeshBasicMaterial({vertexColors:true});
  let base=null;
  function local(x,y,z,angle,fn){
    const was=base;
    base=new T.Matrix4().makeRotationY(angle).setPosition(x,y,z);
    if(was)base.premultiply(was);
    fn();base=was;
  }
  function add(key,create,color,x,y,z,sx,sy,sz,ax=0,ay=0,az=0,gradient=.78,bright=false){
    let b=batches.get(key);
    if(!b){
      const geometry=create(),p=geometry.attributes.position,c=new Float32Array(p.count*3);
      geometry.computeBoundingBox();const h=geometry.boundingBox;
      for(let i=0;i<p.count;i++){
        const a=(p.getY(i)-h.min.y)/(h.max.y-h.min.y || 1),v=gradient+(1-gradient)*a;
        c[i*3]=v;c[i*3+1]=v;c[i*3+2]=v+(1-v)*.23;
      }
      geometry.setAttribute('color',new T.BufferAttribute(c,3));
      batches.set(key,b={geometry,mats:[],colors:[],bright});
    }
    obj.position.set(x,y,z);obj.rotation.set(ax,ay,az,'YXZ');obj.scale.set(sx,sy,sz);obj.updateMatrix();
    if(base)obj.matrix.premultiply(base);
    b.mats.push(obj.matrix.clone());b.colors.push(tmp.set(color).clone());
  }
  const ball=(color,x,y,z,r,h=r,d=r,ay=0,detail=1)=>add('b'+detail,()=>new T.IcosahedronGeometry(1,detail),color,x,y,z,r,h,d,0,ay,0,.52);
  const glass=(color,x,y,z,r,h)=>add('glass',()=>new T.CylinderGeometry(.84,1,1,6),color,x,y,z,r,h,r,0,0,0,.92,true);
  const pine=(color,x,y,z,w,h,ay)=>add('pine',()=>{
    const n=18,points=[],indices=[];
    for(let j=0;j<3;j++)for(let i=0;i<n;i++){
      const a=i*TAU/n,k=i%2,rad=[1-.134*k,.512-.064*k,.009][j],v=j*n+i,next=j*n+(i+1)%n;
      points.push(rad*sin(a),[-.5+k*.134+.034*sin(i*8),-.128+k*.045,.5][j],rad*cos(a));
      if(j)indices.push(v-n,next-n,v,v,next-n,next);
    }
    for(let i=2;i<n;i++)indices.push(0,i,i-1);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);
    const flat=g.toNonIndexed();flat.computeVertexNormals();return flat;
  },color,x,y,z,w,h,w,0,ay,0,.542);
  const jewel=(color,x,y,z,r,h=r,d=r,ay=0)=>add('j',()=>new T.OctahedronGeometry(1),color,x,y,z,r,h,d,0,ay,0,.8,true);
  const cyl=(color,x,y,z,r,h,taper=1,n=10,ax=0,ay=0,az=0)=>add('c'+taper+'_'+n,()=>new T.CylinderGeometry(taper,1,1,n),color,x,y,z,r,h,r,ax,ay,az,.64);
  const box=(color,x,y,z,w,h,d,ay=0,az=0,ax=0,round=false)=>add(round?'round':'cube',()=>round?new RoundedBoxGeometry(1,1,1,1,.11):new T.BoxGeometry(),color,x,y,z,w,h,d,ax,ay,az,.81);
  const ring=(color,x,y,z,r,w,ax=0,ay=0)=>add('r'+w,()=>new T.TorusGeometry(1,w,6,24),color,x,y,z,r,r,r,ax,ay);
  function commit(){
    for(let {geometry,mats,colors,bright} of batches.values()){
      const mesh=new T.InstancedMesh(geometry,bright?unlit:matte,mats.length);
      for(let i=0;i<mats.length;i++){
        mesh.setMatrixAt(i,mats[i]); mesh.setColorAt(i,colors[i]);
      }
      mesh.castShadow=!bright;mesh.receiveShadow=!bright;
      root.add(mesh);
    }
    batches.clear();
  }
  return {local,ball,cyl,box,ring,jewel,pine,glass,commit};
}

export function buildWorld({id,path,pads}){
  const root=new T.Group(), {local,ball,cyl,box,ring,jewel,pine,glass,commit}=kit(root),p=palettes[id],snow=id===2;
  let seed=501+id*87;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const rr=(a,b)=>a+(b-a)*rand(),pick=a=>a[(rand()*a.length)|0];
  const updates=[];
  const place=mesh=>{root.add(mesh);return mesh};
  const [px,pz]=path[0],[cx,cz]=path[path.length-1];
  const dist=(x,z,arr)=>{
    let d=1e5;
    for(let i=0;i<arr.length;i++){const [a,b]=arr[i];d=min(d,(x-a)**2+(z-b)**2)}
    return sqrt(d);
  };
  const clearance=(x,z)=>min(dist(x,z,path)-.68,dist(x,z,pads)-.94,hypot(x-px,z-pz)-1.47,hypot(x-cx,z-cz)-1.9);
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1152;
  const ctx=canvas.getContext('2d'),u=canvas.width/24;
  ctx.setTransform(u,0,0,u,12*u,6.75*u);
  function dot(x,z,w,h,c,a=1,angle=0){
    ctx.globalAlpha=a;ctx.beginPath();ctx.ellipse(x,z,w,h,angle,0,TAU);
    ctx.fillStyle=c;ctx.fill();ctx.globalAlpha=1;
  }
  function shadow(x,z,w,h,alpha=.45,color='#15263b'){
    ctx.save();ctx.translate(x,z);ctx.scale(w,h);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,color+'00');
    dot(0,0,1,1,g,alpha);ctx.restore();
  }
  ctx.fillStyle=p.grass;ctx.fillRect(-12,-7,24,14);
  for(let i=0;i<620;i++){
    const x=rr(-12,12),z=rr(-7,7),r=rr(.25,1.85);
    shadow(x,z,r,r*.75,.28,pick([p.sun,p.sun,p.rim,p.dark]));
  }
  for(let i=0;i<3800;i++){
    const x=rr(-12,12),z=rr(-7,7),r=rr(.02,.15);
    dot(x,z,r,r*.55,pick([p.sun,p.dark]),rr(.025,.14),rr(-.6,.6));
  }
  // A hand-worn track: grass verge, packed earth, sun-bleached center and scuffed paving.
  function track(w,c,a){
    ctx.globalAlpha=a;ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=c;
    ctx.beginPath();ctx.moveTo(...path[0]);
    for(const pt of path)ctx.lineTo(...pt);
    ctx.stroke();ctx.globalAlpha=1;
  }
  track(1.56,p.rim,.17);track(1.42,p.earth,.42);
  track(1.31,p.edge,.91);track(1.22,p.path,1);track(.99,p.dust,.2);
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i],[x0,z0]=path[i-1],angle=Math.atan2(z-z0,x-x0);
    for(let j=0;j<11;j++){
      const r=rr(.012,.073),dx=rr(-.72,.72);
      dot(x+cos(angle)*rr(-.08,.08)-dx*sin(angle),z+dx*cos(angle),r*1.28,r*.63,pick([p.dust,p.edge,p.path]),rr(.1,.44),angle);
    }
    for(let sign of [-1,1]){
      const r=rr(.023,.11),dx=sign*rr(.58,.71),X=x-dx*sin(angle),Z=z+dx*cos(angle);
      dot(X,Z,r*1.5,r,pick([p.edge,p.path,p.rim]),.67,angle);
      if(rand()<.24)ball(pick([p.dust,p.earth,p.earth]),X,.016,Z,r,r*.46,r*.68,-angle,0);
    }
    if(rand()<.34){
      const dx=rr(-.37,.37),w=rr(.06,.19),h=rr(.04,.109);
      const X=x-dx*sin(angle),Z=z+dx*cos(angle);
      ctx.save();ctx.translate(X,Z);ctx.rotate(angle+rr(-.3,.3));
      for(const [y,col,a] of [[.024,p.edge,.39],[0,p.dust,.47]]){
        ctx.globalAlpha=a;ctx.fillStyle=col;ctx.beginPath();ctx.roundRect(-w,-h+y,w*2,h*2,h*.68);ctx.fill();
      }
      ctx.restore();
    }
  }
  for(const [x,z] of pads)shadow(x,z,1.18,1.14,.61);

  // Rounded, irregular coastline. The cut-away edge reveals turf, ochre earth and basalt.
  const contour=[];
  const arc=(x,z,start)=>{
    for(let k=0;k<=9;k++){
      const a=start+k*PI/18;
      contour.push([x+2.14*cos(a),z+2.14*sin(a)]);
    }
  };
  const line=(x,z,dx,dz,n)=>{for(let k=1;k<n;k++)contour.push([x+k*dx/n,z+k*dz/n])};
  arc(8.98,4,0);line(8.98,6.14,-17.96,0,49);
  arc(-8.98,4,PI/2);line(-11.12,4,0,-8,22);
  arc(-8.98,-4,PI);line(-8.98,-6.14,17.96,0,49);
  arc(8.98,-4,PI*1.5);line(11.12,-4,0,8,22);
  for(let i=0;i<contour.length;i++){
    const pt=contour[i],k=.09*sin(.42*i)+.1*sin(.18*i)+rr(-.04,.04);
    pt[0]*=1+k/10;pt[1]*=1+k/6;
    shadow(pt[0],pt[1],1.04,1.02,.26,p.rim);
  }
  const verts=[0,0,0],uv=[.5,.5],indices=[];
  for(let i=0;i<contour.length;i++){
    const [x,z]=contour[i];
    verts.push(x,0,z);uv.push(.5+x/24,.5-z/13.5);
    indices.push(0,1+(i+1)%contour.length,i+1);
  }
  function geo(points,idx,uv,colors){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(idx);
    if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();return g;
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const ground=place(new T.Mesh(geo(verts,indices,uv),new T.MeshStandardMaterial({map,roughness:1})));
  ground.receiveShadow=true;
  function strip(rings){
    const v=[],colors=[],idx=[],N=contour.length;
    rings.forEach(([r,y,col,jitter],k)=>{
      contour.forEach(([x,z],i)=>{
        v.push(x*r,y+(jitter||0)*(sin(i*.81)*.55+sin(i*.43)*.3+rr(-.15,.15)),z*(1+(r-1)*1.45));
        colors.push(...new T.Color(col).multiplyScalar(rr(.94,1.06)).toArray());
        const a=k*N+i,b=k*N+(i+1)%N;
        if(k)idx.push(a-N,b-N,a,a,b-N,b);
      });
    });
    const mesh=place(new T.Mesh(geo(v,idx,null,colors),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})));
    mesh.receiveShadow=true;mesh.castShadow=true;
  }
  strip([[1,0,p.grass],[1.008,-.069,p.grass],[1.009,-.22,p.rim,.06],[1,-.36,p.dark,.105]]);
  strip([[1,-.22,p.earth],[1,-.44,p.earth,.09],[.989,-.66,snow?'#486995':'#915442',.14],[.94,-1.47,'#695066',.26],[.82,-2.65,'#574964',.62],[.52,-3.3,'#423e5d',.49]]);
  contour.forEach(([x,z],i)=>{
    if(i%2)return;
    const h=rr(.76,1.66),r=rr(.36,.72);
    cyl(pick(snow?['#53729b','#6290b8','#4e6591']:['#836063','#946a5b','#926151','#79545a']),x*.954,-h-.51,z*.923,r*.68,h*2,1.45,6,0,rand());
    if(rand()<.31)ball(p.rim,x,-.29,z,.23,.19,.16,rand(),0);
  });

  const fx=[5.46,6.73,-4.23][id],fz=[4.72,4.85,4.93][id];
  function pond(){
    const points=[fx,.037,fz],indices=[],colors=[...new T.Color(p.water).toArray()],N=60;
    for(let k=0;k<3;k++)for(let i=0;i<N;i++){
      const a=i*TAU/N,l=1+.059*sin(3*a)+.071*sin(5*a+1),r=[.68,.96,1][k]*l;
      const x=fx+cos(a)*r*1.89,z=fz+sin(a)*r*1.17;
      points.push(x,.036,z);
      colors.push(...new T.Color([p.water,p.river,'#d0ffff'][k]).toArray());
      const m=k*N+i+1,b=k*N+(i+1)%N+1;
      if(!k)indices.push(0,b,m);
      else indices.push(m-N,b-N,m,m,b-N,b);
      if(k===2 && (z<fz || abs(x-fx)>1.09)){
        shadow(x,z,.405,.298,.38);
        if(rand()<.65){
          const r=rr(.08,.31);ball(pick(p.rock),x,.035,z,r,r*.69,r*.83,rand(),0);
          if(rand()<.35)ball(p.bush[2],x,.09+r*.17,z,r*.91,r*.54,r*.88);
        }
        if(rand()<.19){
          const h=rr(.27,.56);
          cyl('#6b963c',x,h/2,z,.021,h,1,5);
          cyl('#934324',x,h,z,.041,.17,1,6);
        }
      }
    }
    const pool=place(new T.Mesh(geo(points,indices,null,colors),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.42})));
    pool.receiveShadow=true;
    for(let i=0;i<23;i++){
      const x=fx+rr(-1.35,1.35),z=fz+rr(-.54,.46);
      box(pick([p.river,'#b7ffff']),x,.045,z,rr(.065,.32),.009,rr(.015,.035),rr(-.12,.12));
    }
    for(const [x,z,s] of [[-.99,-.22,.23],[-1.25,.09,.129],[1.21,-.17,.187],[1,.18,.107]]){
      cyl('#4cb151',fx+x,.055,fz+z,s,.037,1,10);
      if(s>.17&&!snow){
        for(let i=0;i<6;i++)ball('#fff2ef',fx+x+cos(i*PI/3)*.07,.102,fz+z+sin(i*PI/3)*.07,.061,.073,.061,0,0);
        ball('#ffd653',fx+x,.149,fz+z,.047);
      }
    }
    const waterGeo=[],waterIdx=[],waterCol=[];
    const stream=(dir,t)=>{
      const y=.04-.375*max(0,t-1.18)**2;
      const z=5.22+min(t,1.15)+.36*(1-Math.exp(-max(0,t-1.15)*2.44));
      return [fx+dir*((.84+.056*sin(2.98*t+.82))*(1+.038*max(0,t-2)**2)),y,z];
    };
    const count=28;
    for(let i=0;i<=count;i++){
      const t=i/count*5.4;
      for(let k=0;k<17;k++){
        const dir=(k-8)/8;
        const [x,y,z]=stream(dir,t);
        waterGeo.push(x,y+.017*sin(k*5),z+.019*Math.cos(k*4));
        const c=new T.Color((k%5===0||k===16)?p.river:p.water);
        if(i>8)c.lerp(new T.Color('#adfaff'),(i-8)/20);
        waterCol.push(...c.toArray());
        const n=i*17+k;
        if(i&&k)waterIdx.push(n-18,n-1,n,n-18,n,n-17);
      }
    }
    place(new T.Mesh(geo(waterGeo,waterIdx,null,waterCol),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
    const glints=place(new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:'#d7ffff'}),63));
    glints.frustumCulled=false;
    const dummy=new T.Object3D();
    updates.push(t=>{
      for(let i=0;i<63;i++){
        if(i<41){
          const l=(t*2.58+i*2.93+sin(i*1.1)*4.98+7)%5.25;
          const [x,y,z]=stream(.94*sin(i*106.01),l);
          dummy.position.set(x,y+.022,z+.055);dummy.scale.set(.012+.007*sin(i),.009,(.079+.038*cos(i))*(1+l*.691));dummy.rotation.x=Math.atan(.75*max(l-1.18,0));
        }else{
          dummy.position.set(fx+sin(i*16)*.94,.04+.038*cos(t*3+i),6.23+.071*cos(i*51+t*3));
          dummy.scale.setScalar(.04+.071*abs(sin(t*2+i)));
        }
        dummy.updateMatrix();glints.setMatrixAt(i,dummy.matrix);
      }
      glints.instanceMatrix.needsUpdate=true;
    });
    for(let sign of [-1,1])for(let i=0;i<4;i++){
      const r=rr(.16,.28);
      ball(pick(p.rock),fx+sign*(.91+.035*i),0,5.51+.186*i,r,r*rr(.75,1.25),r*.85,rand());
    }
  }
  pond();
  const pondDist=(x,z)=>hypot((x-fx)*.58,z-fz)-1.16;
  const props=[];
  function foliageSpace(x,z){return min(pondDist(x,z),clearance(x,z),dist(x,z,props)-.21)}
  function tuft(x,z,s){
    const color=pick(snow?['#e9fbff','#b3d2ec']:[p.sun,p.rim,p.bush[2]]);
    for(let i=-1;i<=1;i++)cyl(color,x+i*s*.25,s*.44,z,.21*s,s*(i===0?1.35:.94),0,4,0,0,-i*.59);
  }
  function flower(x,z,s,col){
    const h=s*1.5;
    cyl('#408c3e',x,h*.5,z,s*.14,h,1,4);
    for(let i=0;i<5;i++)ball(col,x+s*.61*cos(i*TAU/5),h,z+s*.64*sin(i*TAU/5),s*.54,s*.45,s*.54,0,0);
    ball('#ffbb24',x,h+s*.32,z,s*.47,s*.46,s*.47,0,0);
  }
  function mushroom(x,z,s){
    cyl('#fff0c6',x,.49*s,z,s*.43,s, .8,7);
    ball('#e43e25',x,s,z,.98*s,.68*s,.98*s);
    for(let i=0;i<5;i++)ball('#fff0c6',x+cos(i*2.5)*s*.64,s*1.46,z+sin(i*2.5)*s*.64,s*.16,s*.11,s*.16,0,0);
    ball('#ffffff',x,1.65*s,z,s*.18,s*.068,s*.18,0,0);
  }
  function shrub(x,z,s){
    shadow(x,z,s*1.59,s*1.16,.75);
    const col=pick(p.bush);
    for(let i=-1;i<=1;i++){
      const r=s*rr(.47,.61)*(i===0?1.39:1);
      ball(col,x+i*s*.52,r*.44,z+r*rr(-.4,.49),r,r,r,rand());
    }
    if(rand()<.35)for(let j=0;j<5;j++){
      const a=j*TAU/5;ball(pick(['#fd6256','#ffce41']),x+.59*s*cos(a),.86*s,z+.416*s*sin(a),s*.115,s*.13,s*.12,rand(),0);
    }
  }
  function tree(x,z,s,fir){
    props.push([x,z]);shadow(x,z,s*1.42,s*1.08,.72);shadow(x,z,s*.51,s*.43,.66);
    const bark='#81462c';
    cyl(bark,x,s*.545,z,s*.15,s*1.15,.65,8);
    cyl(bark,x,s*.19,z,s*.239,s*.38,.6,7);
    if(fir){
      const variation=rr(.84,1.06);
      for(let i=0;i<4;i++){
        const w=(.826-i*.114)*s*variation,h=(i<3?.94:.92)*s;
        pine(p.fir[i],x,(.93+i*.423)*s,z,w,h,i*.3);
        if(snow&&i<2)pine('#ecffff',x,(1.041+i*.423)*s,z,w*.88,h*.845,i*.3);
      }
    }else{
      const pink=id===0&&cos(x*.898+z*1.876)>.822,baseColor=pick(p.trees),warm=pink?'#ff88ae':baseColor;
      for(const side of [-1,1])cyl(bark,x+side*.21*s,.91*s,z,s*.083,.79*s,.7,7,0,0,-side*.78);
      const angle=rand()*TAU;
      for(let i=0;i<5;i++){
        const a=i*TAU/5+angle,y=rr(1.18,1.49)*s,r=rr(.49,.67)*s;
        const X=x+cos(a)*s*.46,Z=z+sin(a)*s*.46;
        const c=rand()<.21?pick(p.trees):warm;
        ball(pink?(i%2?'#ffa6b9':warm):c,X,y,Z,r,r*1.04,r,rand());
        if(rand()<.42)ball(warm,X+.34*r,y+.7*r,Z+.31*r,r*.56,r*.52,r*.53,rand());
      }
      ball(warm,x-.08*s,s*1.78,z,s*.76,s*.775,s*.763,rand(),2);
      for(let i=0;i<4;i++){
        const a=i*1.73+x,k=1+cos(i*.939+x)*.197;
        const X=x-.08*s+.424*s*cos(a),Z=z+.43*s*sin(a),Y=s*(2.071+sin(i*4.71+z)*.155);
        ball(warm,X,Y,Z,s*.417*k,s*.386*k,s*.41*k,0,1);
        if(pink){
          const X0=X+s*.341*k*cos(a),Z0=Z+s*.341*k*sin(a);
          for(let j=0;j<5;j++)ball('#ffe5e9',X0+.062*s*sin(TAU*j/5),Y+.218*s*k,Z0+.062*s*cos(TAU*j/5),s*.079,s*.067,s*.079,a,0);
          ball('#ffb34f',X0,Y+.261*s*k,Z0,s*.064,s*.05,s*.056,a,0);
        }
      }
    }
    if(rand()<.73)shrub(x+s*.29,z+s*.12,s*.41);
    if(rand()<.44)mushroom(x-s*.38,z+s*.22,s*.19);
  }
  // Keep tall trees mostly behind the route. Forests naturally thin out toward the foreground.
  const treeSpots=[];
  for(let i=0;i<350;i++){
    const side=rand()<.37,x=side?pick([-1,1])*rr(9.62,10.56):rr(-9.93,9.93);
    const z=side?rr(-4.35,4.62):rr(-5.76,-4.15),s=rr(.66,1.38)*(z>.7?.78:1);
    if(abs(x)>9.8&&abs(z)>4.27 || dist(x,z,treeSpots)<1.49*s || foliageSpace(x,z)<.78*s || foliageSpace(x,z-.96*s)<.45*s)continue;
    treeSpots.push([x,z]);tree(x,z,s,rand()<(snow?.86:.41));
  }
  for(let i=0;i<380;i++){
    const x=rr(-10.41,10.32),z=rr(-4.85,5.31),s=rr(.49,.93);
    if(z>1.7&&abs(x)<8.8||dist(x,z,treeSpots)<1.84*s||foliageSpace(x,z)<1.16*s||foliageSpace(x,z-.94*s)<.76*s)continue;
    treeSpots.push([x,z]);tree(x,z,s,snow||rand()<.46);
    if(treeSpots.length>37)break;
  }
  for(let i=0;i<340;i++){
    const edge=i<145,x=rr(-10.72,10.72),z=edge?pick([-1,1])*rr(4.72,5.88):rr(-5.68,5.84);
    if(abs(x)>9.85&&abs(z)>5.16)continue;
    const s=rr(.18,.49)*(edge?1.34:.92);
    if(foliageSpace(x,z)<s)continue;
    props.push([x,z]);
    if(rand()<.62)shrub(x,z,s);
    else{
      const y=s*rr(.48,.99);
      shadow(x,z,s*1.49,s*1.22,.78);
      ball(pick(p.rock),x,.04,z,s,y,s*.77,rand(),0);
      if(snow)ball('#ffffff',x,y*.61,z,s*.85,y*.417,s*.69,rand(),0);
      if(rand()<.74)ball(pick(p.rock),x+s*.69,.035,z+s*.41,s*.4,s*.46,s*.38,rand(),0);
      tuft(x-.52*s,z+.54*s,.15);
    }
  }
  for(let i=0;i<740;i++){
    const x=rr(-10.74,10.74),z=rr(-5.84,5.89),s=rr(.072,.164);
    if(abs(x)>9.52&&abs(z)>5.36||foliageSpace(x,z)<.084)continue;
    const roll=rand();
    if(roll<.71)tuft(x,z,s);
    else if(roll<.77 && !snow){
      mushroom(x,z,s*1.21);mushroom(x+s*1.44,z+s*.71,s*.72);
    }else{
      const c=pick(snow?['#e1493c','#95a8ed','#fff7cc']:['#fffddf','#fffefa','#ffd141','#ff805b','#ffbd31']);
      for(let j=0;j<3;j++){
        const X=x+rr(-.17,.17),Z=z+rr(-.145,.145);
        shadow(X,Z,.119,.078,.33);
        flower(X,Z,rr(.044,.092),c);
      }
    }
  }

  function flag(x,y,z,s,color){
    cyl('#693e29',x,y+s*.56,z,s*.039,s*1.21,1,7);
    ball('#ffcb35',x,y+s*1.17,z,s*.102);
    const points=[],indices=[],colors=[];
    for(let i=0;i<=12;i++){
      const u=i/12;
      points.push(x+u*s*1.02,y+s*1.04,z,x+u*s*1.02,y+s*(.43+.14*u),z);
      colors.push(...new T.Color(i<2?'#ffe487':color).toArray(),...new T.Color(i<2?'#ffca41':color).multiplyScalar(.76).toArray());
      const n=2*i;
      if(i)indices.push(n-2,n-1,n,n,n-1,n+1);
    }
    const mesh=place(new T.Mesh(geo(points,indices,null,colors),new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true})));
    mesh.castShadow=true;
    updates.push(t=>{
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<=12;i++){
        const u=i/12;
        for(let k=0;k<=1;k++){
          const dy=u*(.07*sin(u*6-t*5+x)+.024*sin(u*12-t*7));
          p.setY(i*2+k,points[6*i+k*3+1]+s*dy);
          p.setZ(i*2+k,z+s*.192*u*cos(u*7-t*6+x));
        }
      }
      p.needsUpdate=true;mesh.geometry.computeVertexNormals();
    });
  }
  function castle(){
    const angle=id===0?-.49:-.7,X=cx-sin(angle)*.39,Z=cz-cos(angle)*.39;
    const ivory='#ffedbf',light='#fff8d5',stone='#c99e7b',trim='#d3843b',gold='#ffbd28',dark='#563335';
    const blue='#0575da',red='#cf2831';
    shadow(X,Z,2.49,1.83,.8);shadow(X,Z,1.88,1.12,.63);
    const banners=[];
    const turret=(x,z,r,h,main=false)=>{
      const s=r/.48;
      cyl(stone,x,.16,z,r*1.17,.32,1,12);
      cyl(ivory,x,h*.5+.103,z,r,h-.08,1,12);
      cyl(light,x,.32,z,r*1.1,.13,.96,12);
      cyl(stone,x,h-.22,z,r*1.019,.068,1,12);
      cyl(light,x,h-.09,z,r*1.053,.21,1.102,12);
      for(let i=0;i<9;i++){
        const a=i*TAU/9;
        if(i%2===0)local(x+sin(a)*r*.963,h-.59*s,z+cos(a)*r*.963,a,()=>{
          box('#905c42',0,-.021,0,.147*s,.367*s,.067*s,0,0,0,true);
          box('#353951',0,0,.015*s,.129*s,.333*s,.06*s,0,0,0,true);
          box('#ffb620',0,0,.051*s,.069*s,.211*s,.014*s);
          box('#ffe195',0,.063*s,.063*s,.061*s,.086*s,.012*s);
          box(light,0,-.205*s,.031*s,.192*s,.061*s,.077*s);
        });
        box(light,x+sin(a)*r*1.03,h-.23,z+cos(a)*r*1.03,.099*s,.161*s,.079*s,a);
      }
      for(let i=0;i<13;i++){
        const a=rand()*TAU;
        box(pick([light,'#f1d8ac']),x+sin(a)*r*.971,rr(.42,max(.51,h-.97*s)),z+cos(a)*r*.971,.119*s,.084*s,.041*s,a);
      }
      cyl(dark,x,h+.059,z,r*1.31,.139,1,12);
      cyl(gold,x,h+.094,z,r*1.32,.041,1,12);
      const roofH=s*(main?1.37:1.14);
      for(let i=0;i<5;i++){
        const t=i/5,w=r*1.331*(1-t),dy=h+.123+roofH*t;
        cyl(i%2?'#ee4933':red,x,dy+.135*roofH,z,w,.279*roofH,i===4?.045:1-.22/(1-t),12,0,i*PI/12);
        cyl(i===0?'#ff7635':'#ff6339',x,dy+.027*roofH,z,w*1.01,.052*roofH,.94,12,0,i*PI/12);
        if(snow)cyl('#effdff',x,dy+.053*roofH,z,w*.966,.056*roofH,.92,12,0,i*PI/12);
      }
      const Y=h+roofH*1.077+.12;
      ball(gold,x,Y,z,r*.172);
      if(main||x<0){
        const WX=X+cos(angle)*x+sin(angle)*z,WZ=Z-sin(angle)*x+cos(angle)*z;
        banners.push([WX,Y,WZ,main?.78:.48,blue]);
      }
    };
    local(X,0,Z,angle,()=>{
      box(stone,0,.133,0,2.74,.266,1.47,0,0,0,true);
      box(ivory,0,.792,0,2.46,1.55,1.017,0,0,0,true);
      turret(0,-.433,.567,2.36,true);
      turret(-.997,.13,.467,1.706);
      turret(.997,.13,.467,1.706);
      box(light,0,1.547,.145,1.38,.14,1.003);
      for(let i=-2;i<=2;i++)box(ivory,i*.26,1.705,.483,.194,.238,.243,0,0,0,true);
      box(trim,0,1.414,.555,1.48,.083,.11);
      box(dark,0,.435,.56,.91,.908,.157);
      cyl(dark,0,.864,.571,.449,.14,1,16,PI/2);
      for(let i=-3;i<=3;i++){
        const a=i*PI/7;
        box(i%2?light:ivory,sin(a)*.524,.855+cos(a)*.524,.615,.231,.174,.229,0,-a,0,true);
      }
      for(const side of [-1,1]){
        box(light,side*.526,.446,.611,.169,.84,.25);
        for(let j=0;j<4;j++)box(ivory,side*.526,.122+j*.194,.64,.193,.166,.251,0,0,0,true);
      }
      for(let i=-4;i<=4;i++){
        const x=i*.091;
        const h=.837+sqrt(.402**2-x*x);
        box(i%2?'#ad522f':'#924123',x,h*.5,.658,.087,h,.041);
      }
      for(const h of [.24,.783])box('#5c3b35',0,h,.689,.834,.076,.049);
      ring(gold,0,.59,.738,.103,.21);
      ball(gold,0,.697,.745,.052);
      // A brass acorn over the heavy oak gate.
      ball(gold,0,1.451,.796,.148,.173,.083);
      ball('#945021',0,1.55,.803,.178,.093,.088);
      cyl('#894121',.029,1.63,.793,.029,.137,1,6,0,0,-.25);
      for(let j=0;j<3;j++)box(j===0?stone:light,0,.082-j*.022,.781+j*.199,1.075+j*.17,.121-j*.029,.211,0,0,0,true);
      for(let i of [-1,1]){
        local(i*.999,.91,.619,0,()=>{
          box(trim,0,.232,.021,.423,.065,.076);
          box(blue,0,-.029,.012,.349,.485,.058);
          box(blue,0,-.251,.011,.248,.248,.057,0,PI/4);
          box(gold,0,-.061,.046,.163,.163,.031,0,PI/4);
          box('#fff2b3',0,-.061,.069,.073,.073,.026,0,PI/4);
        });
      }
    });
    for(const args of banners)flag(...args);
    for(const side of [-1,1]){
      const x=X+side*1.256*cos(angle)+.42*sin(angle),z=Z-side*1.256*sin(angle)+.42*cos(angle);
      shrub(x,z,.33);
      for(let i=0;i<4;i++)flower(x+rr(-.28,.28),z+rr(.06,.32),rr(.07,.13),pick(['#ff5d31','#fffbef']));
    }
  }
  castle();
  function gate(){
    const a=.528,X=px-.102,Z=pz-.236;
    const stone=['#68577e','#4c486c','#605473','#565572'];
    shadow(X,Z,1.67,1.24,.91);
    local(X,0,Z,a,()=>{
      const center=.792;
      for(let i=-5;i<=5;i++){
        const angle=i*PI/11;
        box('#393452',sin(angle)*.982,center+cos(angle)*.982,-.067,.356,.559,.571,0,-angle,0,true);
        box(pick(stone),sin(angle)*.961,center+cos(angle)*.961,.207,.308,.459,.221,0,-angle,0,true);
        if(i%2===0)jewel('#fc79ff',sin(angle)*.978,center+cos(angle)*.978,.343,.064,.116,.069);
      }
      for(const k of [-1,1]){
        for(let i=0;i<3;i++)box(pick(stone),k*.948,.142+i*.29,0,.517,.339,.639,0,0,0,true);
        box('#403353',k*.946,.127,0,.724,.244,.808,0,0,0,true);
        box('#a790c4',k*.942,.688,0,.606,.151,.757,0,0,0,true);
        for(let i=0;i<4;i++){
          const x=k*rr(.794,1.348),z=rr(.328,.672);
          ball(pick(stone),x,.122,z,.247,.211,.201,rand(),0);
          jewel('#b454f4',x,rr(.206,.417),z,.087,rr(.14,.264),.082);
        }
      }
      ring('#9837de',0,center,.147,.761,.098);
      box('#40334d',0,1.865,.267,.541,.472,.354,0,PI/4,0,true);
      jewel('#f979ff',0,1.881,.499,.141,.226,.12);
      jewel('#ffe4ff',0,1.914,.581,.053,.106,.081);
      box('#653478',0,.028,.17,1.422,.053,.809);
    });
    const swirl=place(new T.Mesh(new T.CircleGeometry(.792,36),new T.ShaderMaterial({
      uniforms:{time:{value:0}},side:T.DoubleSide,
      vertexShader:`varying vec2 p;
      void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float time;varying vec2 p;
      void main(){
        float r=length(p),a=atan(p.y,p.x);
        float w=sin(a*3.+time*2.7+r*12.)*.072+sin(a*5.+time*1.6+r*5.)*.047;
        vec3 ink=vec3(.126,.012,.18)+vec3(.54,.053,.87)*pow(max(.01,r+1.7*w),2.);
        ink+=vec3(.69,.28,.61)*smoothstep(.84,1.,r);
        gl_FragColor=vec4(ink,1.);
      }`
    })));
    swirl.position.set(X+.168*sin(a),.751,Z+.168*cos(a));swirl.rotation.y=a;swirl.scale.y=1.131;
    const dust=place(new T.InstancedMesh(new T.OctahedronGeometry(.04),new T.MeshBasicMaterial({color:'#ffbbff'}),22));
    const o=new T.Object3D();dust.frustumCulled=false;
    updates.push(t=>{
      swirl.material.uniforms.time.value=t;
      for(let i=0;i<22;i++){
        const p=(t*.44+i*3.153)%1;
        o.position.set(X+.35+.86*sin(i*32+t),.124+p*1.42,Z+.44+.149*sin(i*24.56));
        o.scale.setScalar(sin(PI*p));o.updateMatrix();dust.setMatrixAt(i,o.matrix);
      }
      dust.instanceMatrix.needsUpdate=true;
    });
  }
  gate();

  function fringes(){
    for(let i=0;i<contour.length;i++){
      let [x,z]=contour[i];
      if(z>4.91&&abs(x-fx)<1.18)continue;
      if(rand()>.31)continue;
      const s=rr(.09,.19);
      if(abs(z)>4.99)z*=1.013;else x*=1.01;
      const strands=rr(1,3);
      for(let k=0;k<strands;k++){
        const dx=k*.16*(x>0?-1:1),l=rr(.3,1.64)*(k===0?1:.72);
        if(snow){
          const side=abs(z)<4.99;
          cyl('#bfefff',x+(side?0:dx),-l*.46-.113,z+(side?dx:0),s*.093,l,.95/.093,6);
          continue;
        }
        const col=pick(p.bush);
        cyl(p.dark,x+dx,-l*.5-.096,z,.016,l,1,4);
        for(let j=0;j<l/.113;j++){
          const r=s*(1-j*.053);
          ball(col,x+dx+sin(j*3.9)*r*.54,-j*.113-.127,z+.04*cos(j*2.13),r,r*1.17,r*.78,rand(),0);
        }
      }
    }
  }
  function perches(){
    // These little songbirds perch on fence posts near the water.
    function wren(x,y,z,angle,blue){
      const back=blue?'#1596eb':'#f84919',wing=blue?'#255fc8':'#ac4124';
      local(x,y,z,angle,()=>{
        ball(back,0,.155,0,.151,.147,.185);
        ball('#fff7cf',0,.136,.101,.118,.099,.111);
        ball(back,0,.284,.072,.123,.127,.131);
        box(wing,0,.135,-.197,.153,.053,.22,0,0,.39,true);
        cyl('#ffb90a',0,.259,.222,.059,.105,0,6,PI/2);
        for(let d of [-1,1]){
          ball('#222130',.073*d,.3,.171,.024);
          ball(wing,.13*d,.161,-.011,.061,.103,.136);
          box('#ffc737',d*.054,.028,0,.039,.038,.11);
        }
      });
    }
    const fence=(x,z,n,a)=>{
      local(x,0,z,a,()=>{
        for(let i=0;i<n;i++){
          const h=.543+.061*sin(i*2.89);
          box('#8b512d',i*.601,h/2,0,.109,h,.111,0,.051*cos(i));
          box(snow?'#ecfcff':'#d7a065',i*.601-.011,h,0,.129,.071,.129,0,0,0,true);
          if(i>0)for(let j=0;j<2;j++)box('#ba7548',i*.601-.3,.137+j*.201,.031,.645,.088,.076);
        }
        wren(.6,.607,.021,-.62,true);
        if(n>3)wren(1.81,.581,.021,1.01,false);
      });
      shadow(x+.5,z,1.4,.23,.3);
    };
    const spots=[[[7.74,1.965,4,.276],[-5.12,4.31,3,-.096]],[[-2.31,4.91,4,.071],[8.719,3.747,3,.151]],[[-2.12,4.89,4,.092],[8.41,4.22,3,.124]]][id];
    for(const args of spots)fence(...args);
  }
  function propsBySeason(){
    const sites=[];
    // Roadside lanterns, deliberately off the main track.
    const lamp=(x,z)=>{
      const warm='#ffda74';
      shadow(x,z,.41,.33,.6);
      cyl('#63413a',x,.36,z,.076,.69,.82,8);
      cyl('#87543b',x,.096,z,.13,.189,.87,7);
      cyl('#9e6635',x,.661,z,.175,.08,1,6);
      glass('#ffdc69',x,.822,z,.148,.314);
      for(let j=0;j<6;j++)cyl('#693932',x+sin(j*PI/3)*.151,.824,z+cos(j*PI/3)*.151,.018,.334,1,5);
      cyl('#75413b',x,1.047,z,.212,.171,.153,6);
      if(snow)cyl('#efebff',x,1.071,z,.209,.143,.149,6);
      ball(warm,x,1.139,z,.055);
      if(snow){
        shadow(x,z,.89,.86,.53,'#ff9860');
        const glowCanvas=document.createElement('canvas');glowCanvas.width=64;glowCanvas.height=64;
        const c=glowCanvas.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,31);
        g.addColorStop(0,'#ffa838bf');g.addColorStop(.351,'#ff76006f');g.addColorStop(1,'#ff620000');
        c.fillStyle=g;c.fillRect(0,0,64,64);
        const tex=new T.CanvasTexture(glowCanvas);tex.colorSpace=T.SRGBColorSpace;
        const sprite=place(new T.Sprite(new T.SpriteMaterial({map:tex,depthWrite:false,blending:T.AdditiveBlending})));
        sprite.position.set(x,.894,z+.173);
        sprite.scale.setScalar(1.28);
      }
    };
    function pumpkin(x,z,r){
      shadow(x,z,r*1.5,r*1.4,.68);
      for(let i=0;i<8;i++){
        const a=i*PI/4;
        ball(i%2?'#ff7d09':'#ff9426',x+r*.58*cos(a),.724*r,z+r*.58*sin(a),.53*r,.841*r,.53*r);
      }
      cyl('#63642d',x,1.53*r,z,r*.161,r*.597,.63,6,0,0,.29);
      ball('#91aa3c',x+r*.323,1.57*r,z,r*.43,r*.18,r*.195);
    }
    function ice(x,z){
      shadow(x,z,.58,.49,.46,'#4196de');
      for(let i=-1;i<=1;i++){
        const h=i===0?.916:.58,r=i===0?.159:.109;
        cyl(i?'#50bef6':'#69e3ff',x+i*.19,h*.325,z,r,h*.767,.76,5,0,i,-i*.339);
        cyl('#b4f1ff',x+i*.251,h*.769,z,r*.799,h*.241,.021,5,0,i,-i*.339);
      }
    }
    function snowman(x,z){
      shadow(x,z,.71,.42,.48);
      ball('#f5ffff',x,.311,z,.438,.431,.438);
      ball('#f5ffff',x,.859,z,.311,.311,.311);
      cyl('#f62c30',x,.649,z,.292,.147,.94,10);
      box('#cc1328',x+.118,.487,z+.352,.137,.307,.105,0,.204);
      cyl('#35446d',x,1.108,z,.352,.062,1,11);
      cyl('#314276',x,1.255,z,.207,.271,1,11);
      cyl('#c21a37',x,1.158,z,.221,.073,1,11);
      for(let dir of [-1,1]){
        ball('#353040',x+dir*.115,.931,z+.279,.042);
        cyl('#814941',x+dir*.493,.572,z,.028,.465,.74,6,0,0,-dir*.874);
      }
      for(let i=0;i<2;i++)ball('#383144',x,.442-i*.177,z+.42,.046);
      cyl('#ff8013',x,.855,z+.398,.056,.232,0,6,PI/2);
    }
    for(let i=0;i<730;i++){
      const x=rr(-9.7,9.78),z=rr(-4.88,5.26),k=sites.length;
      if(foliageSpace(x,z)<.305||dist(x,z,sites)<2.68)continue;
      if(k<5&&dist(x,z,path)>1.6)continue;
      if(k<5)lamp(id===0&&x>8&&z>.1?x+.634:x,z);
      else if(id===1){
        pumpkin(x,z,.312);pumpkin(x-.42,z+.156,.181);
      }else if(id===2)ice(x,z);
      else break;
      sites.push([x,z]);
      if(k>11)break;
    }
    if(snow)snowman(1.42,4.62);
  }
  fringes();perches();propsBySeason();
  commit();
  function update(t){ for(const animate of updates)animate(t); }
  update(0);
  return {root,update};
}
