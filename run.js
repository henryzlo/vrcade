// A lap returns to the same six shops. Preserve the tutorial, the bosses
// and each encounter's signature enemies, then shuffle in fresh opponents.
export const levels=[
  {name:'First light',   foes:'ees',    pool:'esc',  count:3, hue:0x9866ff},
  {name:'The swarm',     foes:'cssek',  pool:'essc', count:8, hue:0x48b9fa},
  {name:'The Bellkeeper',foes:'mae',    pool:'sec',  count:6, hue:0xff9166},
  {name:'The menders',   foes:'hdcsea', pool:'seca', count:9, hue:0x3cdac1},
  {name:'Crossfire',     foes:'ksdacsh',pool:'seca', count:12,hue:0xf264aa},
  {name:'Ashwing',       foes:'bseha',  pool:'seckd',count:7, hue:0xffbf43}
]
export function wave(stage,lap,random=Math.random){
  if(stage===levels[0]&&lap===1)return [...stage.foes]
  const group=[...stage.foes]
  const pool=stage.pool+(lap>1?'kdeca':'')
  const size=stage.count+Math.min(6,lap-1)+(lap>1&&stage===levels[0]?4:0)
  while(group.length<size)group.push(pool[Math.floor(random()*pool.length)])
  const boss='mb'.includes(group[0])?1:0
  for(let i=group.length-1;i>boss;i--){
    const j=boss+Math.floor(random()*(i+1-boss))
    const temp=group[i];group[i]=group[j];group[j]=temp
  }
  return group
}
// Fire stays on 2 so existing shortcuts and the sandbox still match. A second
// spell enables fusion. Pulling loose objects is part of Gravity Well.
export const spells=['well','fire','slice']
const learned={fire:1,well:2,grab:2,blink:2,ward:3,freeze:3,slice:4,warp:5}
const titles={fire:'Fire',well:'Gravity Well',grab:'Grab',blink:'Blink',ward:'Ward',freeze:'Time Freeze',slice:'Slice',warp:'Warp'}
export const enemies={
  e:{name:'Watcher', hp:46, damage:12, delay:4.6, points:100, color:0x50ffdf},
  s:{name:'Wisp', hp:26, damage:9, delay:3.3, points:80, color:0xffb74e},
  a:{name:'Bastion', hp:86, damage:17, delay:5.1, points:160, color:0x86b0ff},
  h:{name:'Mender', hp:54, damage:10, delay:3.8, points:180, color:0x8af260},
  c:{name:'Cinder', hp:34, damage:11, delay:3.8, points:120, color:0xff5522},
  k:{name:'Rook', hp:74, damage:10, delay:4.9, points:210, color:0xcd90ff, summons:'r'},
  d:{name:'Huntsman', hp:84, damage:12, delay:4.8, points:230, color:0x9bf478, summons:'w'},
  r:{name:'Raven', hp:22, damage:7, delay:3.2, points:45, color:0xd19bff, beast:true},
  w:{name:'Wolf', hp:39, damage:12, delay:3.8, points:65, color:0xffc353, beast:true},
  m:{name:'Bellkeeper', hp:210, damage:14, delay:3.9, points:500, color:0xff9840},
  b:{name:'Ashwing', hp:520, damage:22, delay:3.25, points:1000, color:0xff6337}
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

// Repeatable rewards keep three new choices available even after a redraw
// and after the last unique perk has been collected.
const masteries=[
  {id:'power',title:'Wildfire',detail:'Deal 12% more\nbase damage',family:0,art:'fork'},
  {id:'echo',title:'Reprisal',detail:'Parries deal 35\nmore damage',family:1,art:'ricochet'},
  {id:'vigor',title:'Vitality',detail:'Gain 15 max HP\nand heal 30 HP',family:2,art:'heart'},
  {id:'chain',title:'Momentum',detail:'Raise the combo\nlimit by one',family:0,art:'arc'},
  {id:'bounty',title:'Bounty',detail:'Get 200 more points\nfor each rescue',family:1,art:'rescue'},
  {id:'rest',title:'Sanctuary',detail:'Heal 5 more HP\nafter each fight',family:2,art:'drain'}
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
  reset(sandbox,practice=false){
    this.sandbox=sandbox
    this.practice=practice&&!sandbox
    this.lap=1
    this.ranks={}
    this.level=this.practice?levels.length-1:0
    this.saved=this.stops=this.score=this.kills=this.combo=this.comboTime=this.parries=0
    this.hp=this.max=100
    this.upgrades=new Set()
    this.choices=[]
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
    this.redraw=false
    this.unlocked=''
    this.queue=wave(this.stage,this.lap)
    this.unhurt=true
    this.barrier=1
    this.guard=this.broken=false
    this.combo=this.comboTime=this.fusion=this.safety=this.parry=this.cooldown=this.flash=0
    this.time=this.cleared=0
    this.delay=0
  }
  get number(){return (this.lap-1)*levels.length+this.level+1}
  rank(id){return this.ranks[id]||0}
  can(ability,level=this.level){
    return this.sandbox||this.lap>1||learned[ability]<=level+1
  }
  get nextAbilities(){
    return Object.keys(learned).filter(key=>learned[key]===this.number+1).map(key=>titles[key]).join(' + ')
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
    this.combo=Math.min(5+this.rank('chain'),this.combo+1)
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
    this.frozen=this.recharge=0
    this.threat=false
    this.score+=200+(this.unhurt?300:0)+this.integrity*5
    if(this.integrity>0){
      this.saved++
      this.score+=200*this.rank('bounty')
      if(!this.practice){
        this.rescues++
        this.redraw=true
        this.unlocked=perks.find(p=>p.requires===this.rescues)?.title||''
        try{localStorage.setItem('vrcade.lab.rescues',String(this.rescues))}catch{}
      }
    }
    this.record()
    this.delay=.55
    if(this.practice){this.phase='won';return}
    this.phase='draft'
    this.hp=Math.min(this.max,this.hp+(this.level===levels.length-1?35:12)+5*this.rank('rest'))
    this.offer([])
  }
  // Keep an attack, a utility spell and a survival option open. A successful
  // rescue lets the player redraw all three. Prioritize evolutions and recovery.
  offer(exclude){
    const pool=perks.filter(p=>!this.has(p.id)&&(!p.needs||this.has(p.needs))&&
      (!p.ability||this.can(p.ability,this.level+1))&&
      (!p.requires||this.rescues>=p.requires)&&!exclude.includes(p))
    if(pool.length<3)pool.push(...masteries.filter(p=>!exclude.includes(p)))
    this.choices=[]
    for(let i=0;i<3;i++){
      const family=pool.filter(p=>p.family===i)
      const available=family.length?family:pool
      const recovery=i===2&&this.hp<this.max*.5&&available.find(p=>['heart','drain'].includes(p.id))
      const featured=available.find(p=>p.needs||p.title===this.unlocked)
      const remaining=pool.some(p=>p.art)&&available.find(p=>!p.art)
      const choice=recovery||featured||remaining||available[Math.floor(Math.random()*available.length)]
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
    if(p.art)this.ranks[p.id]=this.rank(p.id)+1
    else this.upgrades.add(p.id)
    if(p.id==='vigor'){this.max+=15;this.hp=Math.min(this.hp+30,this.max)}
    if(p.id==='heart'){this.max+=30;this.hp=Math.min(this.hp+45,this.max)}
    if(++this.level===levels.length){this.level=0;this.lap++}
    this.begin()
    return p.title
  }
}
