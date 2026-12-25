// A letter guarantees a role, ? draws from that street's pool. The last
// formation always starts with its boss. The opening trio teaches aiming.
export const levels=[
  {tier:'Common',   boss:'t',pool:'esc',   waves:['esc','t'],                              hue:0xe7e7ed},
  {tier:'Uncommon', boss:'a',pool:'esc',   waves:['cs?','k?sc','a'],                        hue:0x8bf298},
  {tier:'Rare',     boss:'m',pool:'esck',  waves:['h?s','k?sc','he??','ms'],                hue:0x76baff},
  {tier:'Epic',     boss:'j',pool:'esckhd',waves:['dc?s','k?he','sc??','hd??','jcs'],        hue:0xd7a2ff},
  {tier:'Legendary',boss:'b',pool:'esckhd',waves:['kc??','d?s?','eh??','cs??','dk???','b???e'],hue:0xffc054}
]
export function wave(stage,index,lap=1,random=Math.random){
  const pattern=stage.waves[index]
  if(stage===levels[0]&&!index&&lap===1)return [...pattern]
  const boss=pattern[0]===stage.boss
  const pool=lap>1?'esckhd':stage.pool
  const order=[...pattern].filter(k=>k!=='?')
  const size=pattern.length+(boss?0:Math.min(3,lap-1))
  while(order.length<size){
    const fresh=[...pool].filter(k=>!order.includes(k))
    const picks=fresh.length?fresh:pool
    order.push(picks[Math.floor(random()*picks.length)])
  }
  const start=boss?1:0
  for(let i=order.length-1;i>start;i--){
    const j=start+Math.floor(random()*(i+1-start))
    const temp=order[i];order[i]=order[j];order[j]=temp
  }
  return order
}
export const spells=['well','fire','slice']
const learned={fire:1,well:2,grab:2,blink:2,ward:3,freeze:3,slice:4,warp:4,starfall:5}
const titles={fire:'Fire',well:'Gravity Well',grab:'Grab',blink:'Blink',ward:'Ward',freeze:'Time Freeze',slice:'Slice',warp:'Warp',starfall:'Starfall'}
export const enemies={
  e:{name:'Watcher', hp:46, damage:12, delay:4.6, points:100, color:0x50ffdf},
  s:{name:'Wisp', hp:26, damage:9, delay:3.3, points:80, color:0xffb74e},
  t:{name:'Tempest', damage:10, delay:3.4, points:300, color:0x88e1ff},
  a:{name:'Ironclaw', damage:15, delay:3.7, points:400, color:0x86b0ff},
  h:{name:'Mender', hp:54, damage:10, delay:3.8, points:180, color:0x8af260},
  c:{name:'Cinder', hp:34, damage:11, delay:3.8, points:120, color:0xff5522},
  j:{name:'Silk Queen', damage:12, delay:3.1, points:750, color:0xe470bd},
  k:{name:'Rook', hp:74, damage:10, delay:4.9, points:210, color:0xcd90ff, summons:'r'},
  d:{name:'Huntsman', hp:84, damage:12, delay:4.8, points:230, color:0x9bf478, summons:'w'},
  r:{name:'Raven', hp:22, damage:7, delay:3.2, points:45, color:0xd19bff, beast:true},
  w:{name:'Wolf', hp:39, damage:12, delay:3.8, points:65, color:0xffc353, beast:true},
  m:{name:'Bellkeeper', damage:14, delay:3.9, points:500, color:0xff9840},
  b:{name:'Ashwing', damage:22, delay:3.25, points:1000, color:0xff6337}
}

export class Run {
  constructor(){
    this.best=this.rescues=0
    try{
      this.best=Number(localStorage.getItem('vrcade.lab.best'))||0
      this.rescues=Number(localStorage.getItem('vrcade.lab.rescues'))||0
    }catch{}
    this.reset(false)
  }
  reset(sandbox,practice=false){
    this.sandbox=sandbox
    this.practice=practice&&!sandbox
    this.lap=1
    this.level=this.practice?levels.length-1:0
    this.saved=this.stops=this.score=this.kills=this.combo=this.comboTime=this.parries=0
    this.hp=this.max=100
    this.begin()
  }
  begin(){
    this.stage=levels[this.level]
    this.spellSlots=spells.map((_,i)=>i).filter(i=>this.can(spells[i]))
    this.phase=this.sandbox?'free':this.number>1&&!this.practice?'travel':'ready'
    this.frozen=this.recharge=0
    this.integrity=100
    this.threat=false
    this.blink=this.warp=this.damageTime=0
    this.starfall=this.rest=0
    this.wave=this.practice?this.stage.waves.length-1:0
    this.queue=wave(this.stage,this.wave,this.lap)
    this.unhurt=true
    this.barrier=1
    this.guard=this.broken=false
    this.combo=this.comboTime=this.fusion=this.safety=this.parry=this.cooldown=this.flash=0
    this.time=this.cleared=0
    this.delay=0
  }
  get number(){return (this.lap-1)*levels.length+this.level+1}
  get bossHP(){return this.number*100}
  get bossWave(){return this.wave===this.stage.waves.length-1}
  get campaignWon(){return this.phase==='won'&&!this.practice}
  can(ability){
    return this.sandbox||learned[ability]<=this.number
  }
  get unlocked(){
    return Object.keys(learned).filter(key=>learned[key]===this.number).map(key=>titles[key]).join(' + ')
  }
  damageSite(damage){
    if(this.phase!=='fight'||!this.integrity)return
    this.integrity=Math.max(0,this.integrity-damage)
    this.damageTime=2
    this.onDamage?.(this.level,this.integrity/100)
  }
  saveSite(){
    if(this.phase!=='fight'||!this.integrity)return
    this.stops++
    this.score+=125
    this.record()
  }
  freeze(){
    if(!this.can('freeze')||this.frozen||this.recharge||!['fight','free'].includes(this.phase))return false
    this.frozen=4
    return true
  }
  tick(dt,block){
    const stopped=Math.min(dt,this.frozen)
    this.frozen-=stopped
    if(stopped&&!this.frozen&&!this.sandbox)this.recharge=12
    const world=dt-stopped
    this.recharge=Math.max(0,this.recharge-world)
    this.damageTime=Math.max(0,this.damageTime-dt)
    this.warp=Math.max(0,this.warp-dt)
    this.starfall=Math.max(0,this.starfall-dt)
    this.flash=Math.max(0,this.flash-dt)
    this.safety=Math.max(0,this.safety-dt)
    if(this.phase!=='fight')return
    this.time+=world
    this.comboTime-=world
    if(this.comboTime<=0)this.combo=0
    this.fusion=Math.max(0,this.fusion-dt)
    this.parry-=dt
    this.cooldown-=dt
    if(!block)this.broken=false
    const defending=block&&this.can('ward')&&!this.broken&&this.cooldown<=0
    if(defending&&!this.guard)this.parry=.42
    if(this.guard&&!defending)this.cooldown=.36
    this.guard=defending
    if(defending){
      this.barrier=Math.max(0,this.barrier-dt/3.2)
      if(!this.barrier){
        this.broken=true
        this.guard=false
        this.cooldown=1.15
      }
    }else if(this.cooldown<=0)this.barrier=Math.min(1,this.barrier+dt*.42)
  }
  record(){
    if(this.practice||this.score<=this.best)return
    this.best=this.score
    try{localStorage.setItem('vrcade.lab.best',String(this.score))}catch{}
  }
  // Resolve at contact so a late shield tap reflects the projectile.
  incoming(damage){
    if(this.phase!=='fight'||this.frozen)return 'ignore'
    if(this.guard){
      if(this.parry<=0)return 'block'
      this.parries++
      this.barrier=Math.min(1,this.barrier+.28)
      return 'reflect'
    }
    if(this.safety>0)return 'ignore'
    this.safety=.62
    this.flash=.32
    this.combo=this.comboTime=0
    this.hp=Math.max(0,this.hp-damage)
    this.unhurt=false
    if(!this.hp){this.phase='lost';this.record()}
    return 'hurt'
  }
  defeat(kind,source){
    if(this.phase!=='fight')return 0
    this.cleared++
    this.kills++
    this.combo=Math.min(5,this.combo+1)
    this.comboTime=4
    const bonus=source==='reflect'?100:source==='fusion'||source==='overload'?50:0
    const gain=enemies[kind].points*this.combo+bonus
    this.score+=gain
    this.record()
    return gain
  }
  finish(){
    if(this.phase!=='fight'||this.rest)return
    if(!this.bossWave){
      if(this.frozen){this.frozen=0;this.recharge=12}
      this.hp=Math.min(this.max,this.hp+5)
      this.queue=wave(this.stage,++this.wave,this.lap)
      this.rest=this.bossWave?2:1.45
      return
    }
    this.guard=this.threat=false
    this.frozen=this.recharge=0
    this.score+=200+(this.unhurt?300:0)+this.integrity*5
    const saved=this.integrity>0
    if(saved){
      this.saved++
      if(!this.practice){
        this.rescues++
        try{localStorage.setItem('vrcade.lab.rescues',String(this.rescues))}catch{}
      }
    }
    this.record()
    const end=this.level===levels.length-1
    if(!this.practice)this.hp=Math.min(this.max,this.hp+(end?35:saved?22:12))
    if(this.practice||end&&this.lap===1){this.phase='won';this.delay=.55;return}
    this.advance()
  }
  advance(){
    if(++this.level===levels.length){this.level=0;this.lap++}
    this.begin()
  }
}
