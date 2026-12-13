import {C,ink,parchment,brown,paper,gradient,rect,dot,label,at,star,coin,sparkle,icon,button,panel,crest,logo} from './paint.js'
import {LEVELS} from './levels.js'
import {TOWERS,ENEMIES,stats} from './sim.js'
const types=Object.keys(TOWERS)
const colors=['#aada62','#80e0ff','#ffa664','#87b8ff']
const role=['速射 · 对空','减速 · 对空','群攻 · 地面','近战 · 拦截']
const hps={slime:.97,wolf:1,brute:1.38,bat:1.98,boss:2.02,guard:1.11}
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const empty=()=>{}
export class UI{
  constructor(app){
    this.app=app
    this.areas=[]
  }
  find(x,y){
    return this.areas.findLast(r=>r.x<=x&&x<=r.x+r.w&&r.y<=y&&y<=r.y+r.h)
  }
  area(id,x,y,w,h,click,title=''){
    this.areas.push({id,x,y,w,h,click,title})
    const p=this.app.pointer
    return p.x>=x&&p.x<=x+w&&p.y>=y&&p.y<=y+h
  }
  btn(id,name,x,y,w,h,palette,click,{symbol='',size=25,round=18}={}){
    const hot=this.area(id,x-w/2,y-h/2,w,h+6,click,name)
    const box=!name||w===h
    at(x,y+(hot?-3:0),1,()=>{
      button(-w/2,-h/2,w,h,round,palette,hot)
      const c=palette==='red'?'#fffadc':ink
      if(name&&!box) label(name,symbol?size*.55:0,0,size,c)
      if(symbol)icon(symbol,box?0:-size*(name.length*.53+.32),0,box?h*.57:size*1.06,c)
    })
    return hot
  }
  pill(id,text,symbol,x,y,click,palette='cream',s=58){
    this.btn(id,text,x,y,s,s,palette,click,{symbol,round:s/2})
  }
  sound(x,y){
    const a=this.app
    this.pill('sound',a.audio.muted?'开启声音':'关闭声音',a.audio.muted?'mute':'sound',x,y,()=>a.toggleSound())
  }
  home(){
    const a=this.app,{W,H,t}=a,x=W*.248,y=H*.367
    logo(x,y+Math.sin(t*1.88)*4,1.025,t)
    this.btn('start','开始冒险',x,y+216,326,86,'yellow',()=>a.levelSelect(),{symbol:'play',size:39,round:40})
    this.btn('guide','卫队图鉴',x,y+323,222,57,'cream',()=>a.modal='guide',{symbol:'book',size:24,round:26})
    this.sound(W-129,54)
    this.pill('fullscreen','切换全屏','full',W-54,54,()=>a.full())
  }
  shade(alpha=.48){
    C.fillStyle='rgba(22,20,49,'+alpha+')'
    C.fillRect(0,0,this.app.W,this.app.H)
  }
  choose(){
    const a=this.app,{W,H,t}=a,cx=W/2,cy=H/2
    this.shade(.44)
    this.pill('back','返回主菜单','back',60,56,()=>a.home())
    this.sound(W-60,56)
    label('选择关卡',cx,cy-305,55,'#ffda35',ink,12)
    label('选择关卡',cx,cy-309,55,'#fff7cc')
    for(const k of [-1,1])sparkle(cx+k*157,cy-307,16+Math.sin(t*3)*3,'#ffd144')
    LEVELS.forEach((l,i)=>{
      const x=cx+(i-1)*421
      const hot=this.area('level'+i,x-192,cy-225,384,543,()=>a.play(i),l.name)
      const y=cy-222+(hot?-9:0)
      panel(x-192,y,384,530,32)
      C.save()
      rect(x-180,y+13,360,272,21,'#80dde8')
      C.clip()
      C.drawImage(a.view.thumbs[i],x-180,y+13,360,289)
      C.restore()
      rect(x-180,y+13,360,272,21,null,brown,3)
      rect(x-170,y+23,106,42,20,ink)
      label('0'+(i+1)+'  /  '+(4+i)+' 波',x-117,y+45,19,'#fff2be')
      label(l.name,x,y+324,35)
      for(let j=0;j<3;j++)star(x-48+j*48,y+382,j===1?23:19,j<a.best[i])
      button(x-126,y+425,252,71,29,['green','yellow','blue'][i],hot)
      label('进入战斗',x-10,y+461,28)
      icon('next',x+69,y+460,25)
    })
  }
  guide(){
    const a=this.app,x=a.W/2,y=a.H/2
    this.shade()
    this.areas=[]
    panel(x-529,y-342,1058,684)
    label('卫队图鉴',x,y-286,40)
    this.pill('close','关闭图鉴','close',x+476,y-291,()=>a.modal=null,'red',50)
    this.cardTitle(x-256,y-215,448,'林间卫士')
    this.cardTitle(x+243,y-215,448,'入侵者')
    const enemies=['沿着小路缓慢前进，常常成群出没','移动飞快，适合用冰霜减速','厚甲能抵挡 35% 的箭矢伤害','飞越地面防线，需要对空火力','末波首领，突破防线会损失 5 点生命']
    function row(type,cx,cy,s,col,name,desc){
      dot(cx,cy,s*.49,col,brown,3)
      C.drawImage(a.view.pics[type],cx-s*.5,cy-s*.53,s,s)
      label(name,cx+s*.72,cy-12,22,ink,null,0,'left')
      label(desc,cx+s*.72,cy+17,17,brown,null,0,'left',700)
    }
    types.forEach((type,i)=>{
      row(type,x-437,y-133+i*93,78,colors[i],TOWERS[type].name,TOWERS[type].desc)
    })
    Object.keys(ENEMIES).forEach((type,i)=>{
      row(type,x+58,y-137+i*74,62,'#ebc3b3',ENEMIES[type].name,enemies[i])
    })
    rect(x-488,y+206,976,105,18,'#ebc38a')
    icon('meteor',x-442,y+247,53)
    label('点击空地的加号建塔，再点塔可升级或出售。选中陨石后，点击怪物前进的方向施放。',x-389,y+239,19,ink,null,0,'left')
    label('空格  开始波次      F  陨石      S  变速      P  暂停      Esc  返回      1 – 4  快速建造',x-389,y+277,18,brown,null,0,'left')
  }
  cardTitle(x,y,w,title){
    rect(x-w/2,y-23,w,46,18,'#764336')
    label(title,x,y,23,'#ffebae')
  }
  draw(){
    const a=this.app
    C.clearRect(0,0,a.W,a.H)
    this.areas=[]
    C.lineCap='round';C.lineJoin='round'
    if(a.screen==='home')this.home()
    if(a.screen==='select')this.choose()
    if(a.screen==='game')this.battle()
    if(a.modal==='guide')this.guide()
  }
}

Object.assign(UI.prototype,{
  actors(){
    const {view,g}=this.app
    for(const u of [...g.enemies,...g.guards]){
      if(u.hp>=u.maxHp&&u.type!=='boss')continue
      const [x,y]=view.project(u.x,hps[u.type]+.18,u.z)
      const w=u.type==='boss'?88:40
      rect(x-w/2-2,y-2,w+4,10,4,'#3b2031')
      rect(x-w/2,y,w*u.hp/u.maxHp,6,3,u.type==='guard'?'#70f854':u.slow?'#78eeff':'#ff5755')
    }
    for(const a of view.board.effects.labels){
      const dt=g.time-a.t
      const [x,y]=view.project(a.x,a.h+dt*1.21,a.z)
      C.globalAlpha=Math.min(1,(1.05-dt)*3)
      label(a.label,x,y,21,a.c,ink,4)
    }
    C.globalAlpha=1
  },
  hud(){
    const a=this.app,{W,H,g,t}=a
    const wave=g.wave, max=g.totalWaves
    button(25,22,385,57,27)
    icon('heart',62,51,35)
    label(g.hp,102,51,27)
    coin(160,51,19)
    label(g.gold,209,51,26)
    icon('flag',282,51,31)
    label(wave+' / '+max,348,52,25)
    rect(W/2-118,20,236,51,25,'#422539d9','#fff1be',3)
    label('0'+(g.level.id+1)+'   '+g.level.name,W/2,46,24,'#fff6d5')
    this.sound(W-311,50)
    this.pill('guide','卫队图鉴','book',W-237,50,()=>{a.cancel();a.modal='guide'})
    this.btn('speed',a.speed+'×',W-147,50,92,58,a.speed===1?'cream':'yellow',()=>a.speed=a.speed===1?2:1,{symbol:'fast',size:21,round:25})
    this.pill('pause','暂停游戏','pause',W-53,50,()=>a.pause())
    if(a.view.zoom>1.001)this.btn('zoom','全景',W-78,128,108,46,'cream',()=>{
      a.view.zoom=1;a.view.clampCamera();a.cancel()
    },{symbol:'full',size:20})
    const bottom=H-66
    const active=g.status==='playing'&&g.cooldown<=0
    const met=this.area('meteor',30,bottom-48,185,96,()=>a.spell(),'召唤陨石')
    button(44,bottom-31,164,62,26,a.aim?'yellow':active?'cream':'gray',met)
    dot(75,bottom+2,43,active?'#ef5628':'#674649',ink,4)
    dot(75,bottom,38,gradient(bottom-37,74,'#412758','#af3f5c'),'#ffcf58',4)
    icon('meteor',75,bottom,58)
    if(g.cooldown>0){
      dot(75,bottom,36,'#301d38b8')
      label(Math.ceil(g.cooldown),75,bottom,28,'#fff')
    }
    label(a.aim?'取消':'陨石',157,bottom,24)
    if(g.canStart){
      const name=!wave?'开始迎战':'提前迎战'
      this.btn('wave',name,W-155,bottom,247,71,'yellow',()=>a.wave(),{symbol:'play',size:30,round:30})
      if(wave){
        const cy=bottom-65
        rect(W-245,cy-21,180,44,20,ink)
        label(Math.ceil(g.nextWave)+' 秒',W-197,cy,21,paper)
        coin(W-150,cy,14);label('+'+g.bonus,W-111,cy,20,'#ffdb52')
      }
      const list=g.upcoming
      if(!wave||this.find(a.pointer.x,a.pointer.y)?.id==='wave'){
        const x=W-291-list.length*47
        rect(x-91,bottom-26,93+list.length*47,54,25,'#44263be3')
        label('来袭',x-47,bottom,20,parchment)
        list.forEach((type,i)=>C.drawImage(a.view.pics[type],x-5+i*47,bottom-23,46,46))
      }
    }else{
      const remain=g.enemies.length+g.waves[g.wave-1].length-g.entry
      rect(W-225,bottom-24,190,52,26,'#422539dc',parchment,3)
      label('剩余  '+remain+'  只',W-130,bottom+3,22,paper)
    }
    const notice=a.notice&&a.notice.until>t?a.notice.s:
      a.aim?'点击地面施放陨石，右键取消':
      met?'陨石可攻击空中和地面目标，冷却 24 秒':
      !wave&&a.selected<0?(g.towers.some(Boolean)?'准备好后，点击「开始迎战」':'点击地基上的 ＋ 建造防御塔'):''
    if(notice){
      const w=notice.length*21+59,cx=g.canStart?W/2-90:W/2
      rect(cx-w/2,bottom-25,w,54,27,'#3b2138e8')
      label(notice,cx,bottom+2,21,paper)
    }
  },
  shop(){
    const a=this.app,{W,H,g,selected:i,view}=a
    const tower=g.towers[i], [x,z]=g.level.pads[i]
    const [px,py]=view.project(x,.2,z)
    const w=tower?486:584,h=tower?203:211
    const left=clamp(px-w/2,18,W-w-18),below=py<(tower?415:328)
    const y=clamp(below?py+66*view.zoom:py-h-(tower?135:70)*view.zoom,98,H-h-101)
    const mid=left+w/2
    this.area('shop',left,y,w,h,empty)
    panel(left,y,w,h,27)
    this.pill('dismiss','关闭','close',left+w-3,y,()=>a.cancel(),'red',41)
    if(!tower){
      types.forEach((type,j)=>{
        const l=left+16+j*139, s=TOWERS[type],afford=s.cost<=g.gold
        const hot=this.area('build'+j,l,y+16,134,179,()=>a.build(type),s.name)
        rect(l,y+16,134,179,18,hot?'#fffecf':colors[j]+'4d',hot?'#d56725':colors[j],hot?4:2)
        C.drawImage(view.pics[type],l+23,y+17,88,86)
        label(s.name,l+67,y+112,21)
        label(role[j],l+67,y+136,16,brown,null,0,'center',700)
        rect(l+18,y+150,98,36,17,afford?'#673b31':'#a58677')
        coin(l+42,y+167,14)
        label(s.cost,l+78,y+168,20,afford?'#ffeb7b':'#ffd3be')
      })
    }else{
      const {type,rank,stat}=tower
      C.drawImage(view.pics[type+'Tower'],left+13,y+12,112,119)
      label(TOWERS[type].name+'  Lv.'+rank,left+139,y+40,26,ink,null,0,'left')
      const next=stat.upgrade?stats(type,rank+1):null
      const change=k=>stat[k]+(next?' → '+next[k]:'')
      label('攻击 '+change('damage')+'    '+(type==='guard'?'卫兵 '+change('count'):'射程 '+change('range')),left+139,y+79,19,brown,null,0,'left')
      const subtitle={guard:'阵亡后自动补员',archer:'优先攻击空中敌人',blast:'爆炸范围 '+change('splash'),frost:'减速 '+stat.slow+'%'+(next?' → '+next.slow+'%':'')}
      label(subtitle[type],left+139,y+108,18,brown,null,0,'left',700)
      this.btn('sell','出售 +'+stat.sell,mid-121,y+157,177,49,'cream',()=>a.sell(),{size:20})
      this.btn('upgrade',next?'升级  '+stat.upgrade:'已达满级',mid+95,y+157,225,49,next&&g.gold>=stat.upgrade?'green':'gray',()=>a.upgrade(),{size:22,symbol:next?'up':''})
    }
  },
  end(){
    const a=this.app,{g,W,H}=a,x=W/2,y=H/2,id=g.level.id
    const paused=a.modal==='pause', won=g.status==='won',last=id===2
    this.areas=[]
    this.shade()
    panel(x-265,y-251,530,501,37)
    crest(x,y-241,.94)
    label(paused?'战斗暂停':won?(last?'群岛大捷':'守卫成功'):'城门失守',x,y-158,46)
    if(paused){
      label(g.level.name+'   ·   第 '+g.wave+' / '+g.totalWaves+' 波',x,y-88,23,brown)
      this.btn('resume','继续战斗',x,y+2,318,71,'green',()=>a.pause(),{symbol:'play',size:28,round:31})
      this.btn('restart','重新挑战',x,y+97,318,67,'yellow',()=>a.play(id),{symbol:'again',size:26,round:30})
    }else{
      if(won){
        for(let i=-1;i<2;i++)star(x+86*i,y-68+(i?9:0),i?35:47,i+2<=g.stars)
      }else label('试试在弯道旁搭配冰霜和炮击',x,y-74,23,brown)
      label('击退 '+g.kills+' 只   ·   剩余生命 '+g.hp,x,y+23,24,brown)
      this.btn('continue',!won?'重新挑战':last?'返回选关':'下一关',x,y+98,315,70,'yellow',()=>!won?a.play(id):last?a.levelSelect():a.play(id+1),{symbol:won?'play':'again',size:28,round:31})
    }
    this.btn('levels',won?'再玩一次':'选择关卡',x-97,y+187,173,52,'cream',()=>won?a.play(id):a.levelSelect(),{size:21})
    this.btn('home','主菜单',x+97,y+187,173,52,'cream',()=>a.home(),{size:21})
  },
  battle(){
    const a=this.app
    this.actors();this.hud()
    if(a.selected>=0)this.shop()
    if(a.modal==='pause'||a.g.ended)this.end()
  }
})
