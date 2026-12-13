// All interface art is vector drawn, including the four hand-lettered logo glyphs.
export const ink='#48283a', parchment='#fff4cf',paper='#fff9de',brown='#734032'
export const C=document.querySelector('#ui').getContext('2d')
export function gradient(y,h,...cols){
  const g=C.createLinearGradient(0,y,0,y+h)
  cols.forEach((c,i)=>g.addColorStop(i/(cols.length-1),c))
  return g
}
function fillStroke(fill,stroke,w=1,path=null){
  if(fill){C.fillStyle=fill;path?C.fill(path):C.fill()}
  if(stroke){C.strokeStyle=stroke;C.lineWidth=w;path?C.stroke(path):C.stroke()}
}
export function rect(x,y,w,h,r,fill,stroke,lw){
  C.beginPath();C.roundRect(x,y,w,h,r);fillStroke(fill,stroke,lw)
}
export function dot(x,y,r,fill,stroke,lw){
  C.beginPath();C.arc(x,y,r,0,Math.PI*2);fillStroke(fill,stroke,lw)
}
export function svg(path,fill,stroke,w) {fillStroke(fill,stroke,w,new Path2D(path))}
export function label(s,x,y,size,c=ink,outline=null,sw=4,align='center',font=900) {
  C.save()
  C.textAlign=align;C.textBaseline='middle'
  C.font=font+' '+size+'px "Trebuchet MS", "Microsoft YaHei UI", "PingFang SC", system-ui, sans-serif'
  if(outline){C.lineWidth=sw;C.strokeStyle=outline;C.strokeText(s,x,y)}
  if(font>=800){
    C.lineWidth=size*.025;C.strokeStyle=c;C.strokeText(s,x,y)
  }
  C.fillStyle=c;C.fillText(s,x,y)
  C.restore()
}
export function at(x,y,s,draw,angle=0){
  C.save();C.translate(x,y);C.rotate(angle);C.scale(s,s);draw();C.restore()
}
export function star(x,y,s,on=true){
  at(x,y,s/24,()=>{
    const p='M0 -23 L7 -9 L24 -6 L12 6 L15 22 L0 15 L-15 22 L-12 6 L-24 -6 L-7 -9 Z'
    svg(p,on?'#ed8d1b':'#bf9b7b',on?'#853921':'#96694c',5)
    C.translate(0,-2)
    svg(p,on?gradient(-20,40,'#fffda4','#ffdc20','#ffaf1c'):'#dfc6a6',on?'#fffcaa':'#f3debd',1.4)
    if(on)svg('M-17 -5 L-5 -7 L0 -17 L0 -3 Z','#fffee6')
  })
}
export function coin(x,y,s){
  at(x,y,s/20,()=>{
    dot(0,1,18,'#dd7018','#793d24',4)
    dot(0,-1,17,gradient(-18,34,'#ffff93','#ffb829'),'#ffe260',2)
    dot(0,-1,12,'#ffb712','#ee8912',2.5)
    svg('M0 -11 L7 -1 L0 8 L-7 -1 Z','#fff79f')
    svg('M-14 -8 Q-10 -16 -3 -16',null,'#fffee3',3)
  })
}
export function sparkle(x,y,s,fill='#fffad6'){
  at(x,y,s,()=>svg('M0 -1 Q.15 -.12 .76 0 Q.15 .11 0 1 Q-.12 .1 -.76 0 Q-.14 -.1 0 -1Z',fill))
}
export function icon(type,x,y,s,c=ink){
  at(x,y,s/40,()=>{
    if(type==='play'||type==='fast') {
      if(type==='fast'){C.scale(.7,.85);C.translate(-11,0)}
      const p='M-11 -15 Q-11 -20 -6 -17 L16 -3 Q20 0 16 3 L-6 17 Q-11 20 -11 15Z'
      svg(p,c)
      if(type==='fast'){C.translate(22,0);svg(p,c)}
    }
    if(type==='pause'){rect(-14,-16,10,32,3,c);rect(4,-16,10,32,3,c)}
    if(type==='heart'){
      svg('M0 17 Q-24 0 -17 -11 Q-10 -21 0 -10 Q11 -22 18 -10 Q24 1 0 17Z',gradient(-17,34,'#ff9393','#fc3b57','#c11946'),'#922e3b',3)
      svg('M-13 -5 Q-12 -11 -7 -10',null,'#ffd4af',3)
    }
    if(type==='flag'){
      svg('M-11 17 L-11 -15',null,c,5)
      svg('M-10 -14 Q-3 -19 6 -14 L19 -14 L13 -5 L18 3 Q12 6 3 2 Q-4 -2 -10 3Z','#ff6747','#813b2f',2)
      dot(-11,-16,4,'#ffdf50')
    }
    if(type==='meteor'){
      svg('M-17 -2 Q-7 -12 21 -19 L13 -6 L20 -6 Q13 14 -1 19 Q-14 23 -20 10 Z','#ff5b21','#8e3127',2)
      svg('M-14 0 L9 -11 L4 1 L13 -3 Q4 17 -10 15Z','#ffde32')
      dot(-6,6,10,'#942d38','#fffc9f',3)
      svg('M-14 6 L-9 -2 L-3 1 L2 7 L-8 6 L-10 11Z','#f68232')
    }
    if(type==='book'){
      svg('M-20 -13 Q-8 -16 0 -10 Q10 -16 20 -13 L20 15 Q7 12 0 18 Q-8 12 -20 15Z','#cd6d33',c,3)
      svg('M-16 -17 Q-5 -17 0 -12 Q7 -17 16 -17 L16 10 Q7 9 0 14 Q-8 9 -16 10Z','#fffacc',c,2.5)
      svg('M0 -12 V13',null,c,2)
      svg('M5 -15 V-4 L8 -7 L11 -5 L11 -16Z','#e75736')
    }
    if(type==='sound'||type==='mute'){
      svg('M-18 -6 H-11 L0 -16 V16 L-11 6 H-18 Z',c,c,3)
      svg(type==='sound'?'M7 -7 Q14 0 7 7 M13 -13 Q26 0 13 13':'M7 -7 L19 7 M19 -7 L7 7',null,c,4)
    }
    const lines={back:'M4 -14 L-12 0 L4 14 M-11 0 H16',close:'M-12 -12 L12 12 M12 -12 L-12 12',full:'M-6 -15 H-15 V-6 M6 -15 H15 V-6 M-6 15 H-15 V6 M6 15 H15 V6',up:'M-13 7 L0 -4 L13 7 M-13 -4 L0 -15 L13 -4',next:'M-5 -14 L10 0 L-5 14'}
    if(lines[type])svg(lines[type],null,c,5)
    if(type==='again'){
      svg('M-13 -6 A14.5 14.5 0 1 1 -12 8',null,c,5)
      svg('M-18 -16 L-18 1 L-3 -3Z',c)
    }
  })
}
const palettes={
  yellow:['#fff58f','#ffcc29','#ff9e17','#c26120','#fff8a8'],
  green:['#c8fa72','#81d94a','#4aba52','#228262','#edffaf'],
  cream:['#fffef2','#fff4ce','#ffe4a9','#cc8849','#fffef2'],
  red:['#ffaf73','#ff734f','#ec5047','#b0323a','#ffdd91'],
  gray:['#ded4c7','#cbc1ad','#bcaa91','#8b7462','#efebd8'],
  blue:['#95f5ed','#56cff0','#38a8de','#3a73b2','#dbfff7']
}
export function button(x,y,w,h,r,color='cream',hot=false){
  const a=palettes[color],d=h>62?7:5
  rect(x,y+d+4,w,h,r,'#3f122d39',null)
  rect(x,y+d,w,h,r,a[3],ink,4)
  rect(x,y,w,h,r,gradient(y,h,...a.slice(0,3)),ink,4)
  rect(x+4,y+4,w-8,h-8,r-4,null,a[4],3)
  if(hot)rect(x+1,y+1,w-2,h-2,r-1,'#ffffff35','#fffeac',3)
  if(w>120)rect(x+r*.76,y+7,Math.min(42,w*.18),5,3,'#ffffff9c')
}
export function panel(x,y,w,h,r=28){
  rect(x,y+12,w,h,r,'#35152935')
  rect(x,y+6,w,h,r,'#9d5832',ink,5)
  rect(x,y,w,h,r,'#ffc36c',ink,5)
  rect(x+7,y+7,w-14,h-14,r-6,gradient(y,h,'#fffbed','#ffe9bb'),'#ac642f',2.5)
  rect(x+10,y+10,w-20,h-20,r-7,null,'#fffcde',3)
}

const glyphs=[
  'M19 9 L19 94 M6 31 L33 31 M17 33 Q15 48 4 65 M21 41 L32 55 M54 7 Q46 19 35 25 M50 14 L79 14 L69 28 M42 30 H92 V46 H42 Z M67 31 L62 45 Q53 55 40 57 M59 52 Q78 70 68 90 Q65 95 54 92 M62 61 Q53 68 39 71 M67 74 Q58 83 36 89 M92 55 L77 66 Q85 81 96 85',
  'M17 5 H83 V47 H17Z M19 26 H81 M50 10 V94 M6 61 H94 M42 62 Q32 78 6 88 M58 62 Q69 78 94 88',
  'M10 14 L88 14 L85 57 Q84 65 68 62 M44 17 L44 87 M5 89 H96',
  'M11 93 V11 H40 Q39 22 30 40 Q51 71 23 68 M69 9 Q70 45 58 70 Q51 84 38 93 M69 35 Q76 76 95 91'
].map(d=>new Path2D(d))
export function crest(x,y,s=1) {
  at(x,y,s,()=>{
    // Paired oak leaves behind a golden acorn.
    for(const k of [-1,1]) {
      C.save();C.scale(k,1)
      svg('M9 0 Q32 -46 88 -26 Q73 -14 74 -9 Q48 10 11 9Z',gradient(-25,29,'#cfec5a','#58b941'),'#4a3025',6)
      svg('M6 8 Q50 -20 86 -25',null,'#337739',4)
      svg('M5 17 Q44 -4 72 12 Q46 42 5 29Z','#92d13d','#482d25',6)
      C.restore()
    }
    at(0,0,1,()=>{
      svg('M-30 -15 Q-37 24 0 39 Q37 25 30 -15Z',gradient(-16,53,'#ff8f25','#ffdc43','#ffab18'),ink,6)
      svg('M-4 -32 Q-8 -49 6 -51',null,ink,13)
      svg('M-4 -32 Q-8 -49 6 -51',null,'#ce8139',6)
      svg('M-35 -7 Q-35 -40 0 -40 Q35 -40 35 -7 Q28 1 0 -3 Q-36 2 -35 -7Z',gradient(-38,35,'#d78744','#944527'),ink,6)
      svg('M-24 -22 Q-14 -35 1 -32',null,'#f3b85a',5)
      sparkle(-15,10,9)
    },.21)
  })
}
export function logo(x,y,s,t=0) {
  at(x,y,s,()=>{
    crest(0,-108,1.04)
    // Lower ribbon and folded ends
    for(const k of [-1,1]){
      C.save();C.scale(k,1)
      svg('M127 65 L228 75 L206 98 L222 124 L148 112 Z','#2aa18b',ink,6)
      C.restore()
    }
    svg('M-168 49 Q0 35 168 49 L160 120 Q0 101 -160 120 Z',gradient(65,53,'#136264','#158675'),ink,7)
    svg('M-146 112 Q0 96 146 112',null,'#a5e36f',2.5)
    const letters='ACORN GUARD'
    for(let j=0;j<letters.length;j++) {
      const v=j-5
      at(23*v,87+v*v*.21,1,()=>label(letters[j],0,0,26,'#fffbca'),v*.015)
    }
    const shifts=[[-193,2,-.099],[-65,-8,-.044],[65,-8,.036],[195,1,.087]]
    for(const [width,c,d] of [[38,ink,10],[37,ink,2],[28,'#bc5627',8],[25,'#e88226',1],[17,'gold',0]]){
      glyphs.forEach((p,j)=>{
        const [a,b,angle]=shifts[j]
        at(a,b+d,1.15,()=>{
          C.translate(-50,-50)
          C.strokeStyle=c==='gold'?gradient(3,94,'#fffde3','#fff6a4','#ffdc37','#ffaf18'):c
          C.lineWidth=width-(j===0?7:j===1?4:0)
          C.stroke(p)
        },angle)
      })
    }
    for(const [a,b,i] of [[-267,-61,1],[263,-78,2],[278,36,3],[-215,65,2],[99,-90,0],[-108,-99,2]]) {
      sparkle(a,b,11+Math.sin(t*3+i*2)*5,'#ffef83')
      sparkle(a,b,7,'#fff')
    }
  })
}
