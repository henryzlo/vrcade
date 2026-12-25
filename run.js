// One level per incursion. Neighborhood rescues unlock new choices across runs.
export const levels=[
  {name:'First light',   foes:'ees',       hue:0x9866ff},
  {name:'The swarm',     foes:'sesses',    hue:0x48b9fa},
  {name:'The Bellkeeper',foes:'mae',       hue:0xff9166},
  {name:'The menders',   foes:'ehasehs',   hue:0x3cdac1},
  {name:'Crossfire',     foes:'ssaehasse', hue:0xf264aa},
  {name:'Crowned Eye',   foes:'bseha',     hue:0xffbf43}
]
// Fire stays on 2 so existing shortcuts and the sandbox still match. A second
// spell enables fusion. Pulling loose objects is part of Gravity Well.
export const spells=['well','fire','slice']
const learned={fire:1,well:2,blink:2,ward:3,slice:4,warp:5}
const titles={fire:'Fire',well:'Gravity Well',blink:'Blink',ward:'Ward',slice:'Slice',warp:'Warp'}
export const enemies={
  e:{name:'Watcher', hp:46, damage:12, delay:4.6, points:100, color:0x50ffdf},
  s:{name:'Wisp', hp:26, damage:9, delay:3.3, points:80, color:0xffb74e},
  a:{name:'Bastion', hp:86, damage:17, delay:5.1, points:160, color:0x86b0ff},
  h:{name:'Mender', hp:54, damage:10, delay:3.8, points:180, color:0x8af260},
  m:{name:'Bellkeeper', hp:210, damage:14, delay:3.9, points:500, color:0xff9840},
  b:{name:'Crowned Eye', hp:460, damage:22, delay:3.25, points:1000, color:0xff638c}
}
export const perks=[
  {id:'nova', title:'Supernova', detail:'Overloaded wells fire\nat every survivor', family:0,needs:'solar'},
  {id:'storm', title:'Thunderhead', detail:'Fire fans launch\ntwice as many bolts', family:0,needs:'fusion',ability:'slice'},
  {id:'warp', title:'Crash landing', detail:'Warp deals 24 damage\nto nearby enemies', family:0,ability:'warp'},
  {id:'ricochet', title:'Ricochet', detail:'Reflections hit another\nfoe for 30 damage', family:1,ability:'ward'},
  {id:'step', title:'Slipstream', detail:'Blink twice as often.\nDodge for 0.7 seconds', family:1,ability:'blink'},
  {id:'rescue', title:'First responder', detail:'Heal 18 HP when you\nblock a hit on a shop', family:2,requires:3},
  {id:'rift', title:'Rift walk', detail:'Blink resets Warp and\ndeals 34 area damage', family:1,requires:6,ability:'warp'},
  {id:'fork', title:'Crossfire', detail:'Fire two extra bolts\nat half damage', family:0},
  {id:'arc', title:'Chain lightning', detail:'Hits arc to a second\nfoe for 13 damage', family:0},
  {id:'after', title:'Aftershock', detail:'Kills deal 24 damage\nto nearby enemies', family:0},
  {id:'blade', title:'Twin edge', detail:'Slice twice as fast\nfor 45 damage', family:1,ability:'slice'},
  {id:'solar', title:'Hot start', detail:'Wells start charged\nand blast 40% wider', family:1,ability:'well'},
  {id:'fusion', title:'Confluence', detail:'Double fusion damage\nand halve its cooldown', family:1},
  {id:'heart', title:'Second heart', detail:'Gain 30 max HP\nand recover 45 HP', family:2},
  {id:'drain', title:'Soul siphon', detail:'Recover 6 HP\nwith every kill', family:2},
  {id:'mirror', title:'Looking glass', detail:'Double parry time\nand shield capacity', family:2,ability:'ward'},
  {id:'frost', title:'Frost veil', detail:'Enemy shots travel\n35% slower', family:2}
]

export class Run {
  constructor(){
    this.best=this.rescues=0
    try{
      this.best=Number(localStorage.getItem('vrcade.lab.best'))||0
      this.rescues=Number(localStorage.getItem('vrcade.lab.rescues'))||0
    }catch{}
    this.reset(false)
  }
  reset(sandbox){
    this.sandbox=sandbox
    this.level=0
    this.saved=this.stops=this.score=this.kills=this.combo=this.comboTime=this.parries=0
    this.hp=this.max=100
    this.upgrades=new Set()
    this.choices=[]
    this.begin()
  }
  begin(){
    this.stage=levels[this.level]
    this.spellSlots=spells.map((_,i)=>i).filter(i=>this.can(spells[i]))
    this.phase=this.sandbox?'free':this.level?'travel':'ready'
    this.integrity=100
    this.threat=false
    this.blink=this.warp=this.damageTime=0
    this.redraw=false
    this.unlocked=''
    this.queue=[...this.stage.foes]
    this.unhurt=true
    this.barrier=1
    this.guard=this.broken=false
    this.combo=this.comboTime=this.fusion=this.safety=this.parry=this.cooldown=this.flash=0
    this.time=this.cleared=0
    this.delay=0
  }
  can(ability,level=this.level){
    return this.sandbox||learned[ability]<=level+1
  }
  get nextAbilities(){
    return Object.keys(learned).filter(key=>learned[key]===this.level+2).map(key=>titles[key]).join(' + ')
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
    if(this.has('rescue'))this.hp=Math.min(this.max,this.hp+18)
    this.record()
  }
  tick(dt,block){
    this.damageTime=Math.max(0,this.damageTime-dt)
    this.warp=Math.max(0,this.warp-dt)
    this.flash=Math.max(0,this.flash-dt)
    if(this.phase!=='fight')return
    this.time+=dt
    this.comboTime-=dt
    if(this.comboTime<=0)this.combo=0
    this.safety-=dt
    this.fusion=Math.max(0,this.fusion-dt)
    this.parry-=dt
    this.cooldown-=dt
    if(!block)this.broken=false
    const defending=block&&this.can('ward')&&!this.broken&&this.cooldown<=0
    if(defending&&!this.guard)this.parry=this.has('mirror')?.72:.36
    if(this.guard&&!defending)this.cooldown=.36
    this.guard=defending
    if(defending){
      this.barrier=Math.max(0,this.barrier-dt/(this.has('mirror')?5:2.5))
      if(!this.barrier){
        this.broken=true
        this.guard=false
        this.cooldown=1.15
      }
    }else if(this.cooldown<=0)this.barrier=Math.min(1,this.barrier+dt*.42)
  }
  has(key){return this.upgrades.has(key)}
  record(){
    if(this.score<=this.best)return
    this.best=this.score
    try{localStorage.setItem('vrcade.lab.best',String(this.score))}catch{}
  }
  // Resolve at contact so a late shield tap reflects the projectile.
  incoming(damage){
    if(this.phase!=='fight')return 'ignore'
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
    if(this.has('drain'))this.hp=Math.min(this.max,this.hp+6)
    this.record()
    return gain
  }
  finish(){
    this.guard=false
    this.threat=false
    this.score+=200+(this.unhurt?300:0)+this.integrity*5
    if(this.integrity>0){
      this.saved++
      this.rescues++
      this.redraw=true
      this.unlocked=perks.find(p=>p.requires===this.rescues)?.title||''
      try{localStorage.setItem('vrcade.lab.rescues',String(this.rescues))}catch{}
    }
    this.record()
    this.delay=.55
    if(this.level+1===levels.length){this.phase='won';return}
    this.phase='draft'
    this.hp=Math.min(this.max,this.hp+12)
    this.offer([])
  }
  // Keep an attack, a utility spell and a survival option open. A successful
  // rescue lets the player redraw all three. Prioritize evolutions and recovery.
  offer(exclude){
    const pool=perks.filter(p=>!this.has(p.id)&&(!p.needs||this.has(p.needs))&&
      (!p.ability||this.can(p.ability,this.level+1))&&
      (!p.requires||this.rescues>=p.requires)&&!exclude.includes(p))
    this.choices=[]
    for(let i=0;i<3;i++){
      const family=pool.filter(p=>p.family===i)
      const available=family.length?family:pool
      const recovery=i===2&&this.hp<this.max*.5&&available.find(p=>['heart','drain'].includes(p.id))
      const featured=available.find(p=>p.needs||p.title===this.unlocked)
      const choice=recovery||featured||available[Math.floor(Math.random()*available.length)]
      this.choices.push(choice)
      pool.splice(pool.indexOf(choice),1)
    }
  }
  reroll(){
    if(this.phase!=='draft'||!this.redraw||this.delay>0)return
    this.redraw=false
    this.offer(this.choices)
    this.delay=.28
  }
  pick(i){
    if(this.phase!=='draft'||!this.choices[i])return
    const p=this.choices[i]
    this.upgrades.add(p.id)
    if(p.id==='heart'){this.max+=30;this.hp=Math.min(this.hp+45,this.max)}
    this.level++
    this.begin()
    return p.title
  }
}
