import {alley} from './alley.js'
import {sparks} from './sparks.js'

export function start(T,scene,rig,hands,camera){
  const V=T.Vector3
  const {root,solids,part,box,tube,cone,group,oval,label,shadow,ink,cream,orange,blue,mint}=alley(T,scene)
  const fx=sparks(T,root)
  const player=new V(),home=new V(0,0,5.8)
  const agents=[],loot=[]
  // The flap swings up from the house side of the stoop.
  const flap=group(root,0,1.44,4.92)
  part(flap,box,0x255a58,0,-.73,0,2.33,1.46,.052)
  label(flap,'CAT EXIT',0,-.79,.035,1.44,'#16403e','#99ffe6')
  const red=0xe82c49,black=0x21192b
  const lime='#96ffda',pink='#ff7380',dark='#21182f'
  function actor(name,x,z,coat,kind='cat'){
    const m=group(root,x,0,z),body=group(m),legs=[]
    const human=kind==='human',dog=kind==='dog'
    shadow(m,.71,human?.45:1)
    if(human){
      const skin=0xb47756
      part(body,box,coat,0,1.13,0,.63,.78,.36)
      oval(body,skin,0,1.76,0,.48,.59,.49)
      oval(body,ink,0,1.95,-.02,.51,.34,.51)
      part(body,box,coat,0,1.96,.18,.54,.09,.41)
      for(const s of [-1,1]){
        oval(body,ink,s*.095,1.78,.22,.047,.056,.05)
        part(body,box,ink,s*.095,1.84,.224,.13,.03,.03,s*.35)
        const arm=group(body,s*.37,1.42,0)
        part(arm,tube,coat,0,-.18,0,.17,.41,.17)
        oval(arm,skin,0,-.47,0,.17,.4,.17)
        const leg=group(body,s*.16,.82,0)
        part(leg,box,ink,0,-.36,0,.245,.77,.29)
        oval(leg,black,0,-.75,.055,.27,.17,.43)
        legs.push({leg,phase:s},{leg:arm,phase:-s})
      }
    }else{
      if(dog)body.scale.setScalar(1.52)
      oval(body,coat,0,.35,-.025,.39,.43,.76)
      oval(body,cream,0,.36,.21,.32,.39,.26)
      const head=group(body,0,.56,.31)
      oval(head,coat,0,0,0,.54,.47,.46)
      for(const s of [-1,1]){
        if(dog)oval(head,ink,s*.25,.02,-.015,.19,.43,.21,-s*.28)
        else{
          part(head,cone,coat,s*.17,.226,0,.206,.25,.19,-s*.16)
          part(head,cone,0xf09693,s*.17,.23,.052,.122,.154,.085,-s*.16)
        }
        oval(head,0xfcc849,s*.115,.017,.19,.111,.126,.059)
        oval(head,black,s*.115,.017,.216,.05,.104,.03)
        oval(head,cream,s*.115-.012,.05,.23,.025,.025,.014)
        if(!dog)for(let i=-1;i<=1;i++)
          part(head,box,cream,s*.21,-.083+i*.028,.218,.22,.007,.008,s*i*.14)
        for(const dz of [-1,1]){
          const leg=group(body,s*.122,.31,dz*.228)
          part(leg,tube,coat,0,-.122,0,.102,.26,.108)
          oval(leg,cream,0,-.25,.026,.135,.116,.177)
          legs.push({leg,phase:s*dz})
        }
      }
      oval(head,cream,0,-.085,dog?.255:.194,dog?.32:.24,.15,dog?.25:.1)
      oval(head,ink,0,-.046,dog?.364:.248,.092,.066,.052)
      const scarf=part(body,tube,dog?blue:red,0,.392,.23,.425,.102,.38)
      const tail=group(body,0,.39,-.31)
      for(let i=0;i<7;i++)oval(tail,i===6?cream:coat,0,.077*i,-.18*Math.sin(i*.44),.09,.153,.12)
      body.userData={tail,scarf,head}
    }
    const tag=label(m,name,0,human?2.28:dog?1.62:1.12,0,human?1.85:1.18,dark,lime,true)
    agents.push({m,body,kind,tag,legs,home:m.position.clone(),name})
  }
  actor('Miso',-1.04,3.62,0xe7843d)
  actor('Dice',3.3,-2.85,0x8585a1)
  actor('Velvet',-7.8,-3.3,0x48415a)
  actor('Bruno',-9.7,-.5,0x995039,'dog')
  actor('Rex',10,.7,0xc28a53,'dog')
  actor('Chef',-5.4,-4.85,0xf4dfc1,'human')
  actor('Guard',5.35,-4.65,0x3d586e,'human')

  function snack(name,x,z,color,type){
    const m=group(root,x,0,z),item=group(m,0,.31,0)
    shadow(m,.8,.64)
    if(type==='fish'){
      oval(item,color,0,0,0,.61,.31,.24)
      part(item,cone,color,-.33,0,0,.32,.28,.25,-Math.PI/2)
      for(const s of [-1,1])oval(item,ink,.17,.04,.09*s,.05,.05,.04)
    }else if(type==='pizza'){
      part(item,tube,0xbb6738,0,0,0,.72,.09,.72)
      part(item,tube,color,0,.045,0,.63,.035,.63)
      for(let i=0;i<6;i++)oval(item,red,.216*Math.sin(i),.075,.216*Math.cos(i),.12,.034,.12)
      item.rotation.x=.61
    }else{
      oval(item,color,.03,.02,0,.48,.34,.33)
      part(item,tube,cream,-.22,0,0,.092,.3,.09,Math.PI/2)
      for(const y of [-.048,.048])oval(item,cream,-.375,y,0,.13,.139,.13)
    }
    const ring=part(m,new T.TorusGeometry(.53,.016,6,40),0xffdd56,0,.06,0,1,1,1)
    ring.rotation.x=Math.PI/2
    const tag=label(m,name,0,.9,0,1.4,'#ffda71',dark,true)
    const preview=item.clone()
    camera.add(preview)
    preview.visible=false
    preview.position.set(0,-.215,-.49)
    preview.scale.setScalar(.23)
    loot.push({name,m,item,tag,preview,home:m.position.clone()})
  }
  snack('Sardine',.46,2.09,0x63cad6,'fish')
  snack('Pizza',0,-3.65,0xffc648,'pizza')
  snack('Tuna',-6.7,-3.1,0x92c8ec,'fish')
  snack('Chicken',6.87,-3.38,0xcf642d,'bone')

  for(let i=0;i<2;i++){
    const paw=group(hands[i].controller,0,0,-.095)
    oval(paw,orange,0,-.035,.073,.118,.112,.23)
    for(const side of [-1,0,1])oval(paw,cream,.042*side,0,-.047,.063,.076,.092)

  }
  const foodPaw=group(camera,.22,-.25,-.42)
  oval(foodPaw,orange,0,0,0,.126,.14,.23)
  for(const side of [-1,0,1])oval(foodPaw,cream,.042*side,.022,-.081,.061,.089,.113)
  let time,heat,lives,stored,carried,friend,cooldown,invincible,notice,timer,stamina,won,turned
  let useDown=false,hissDown=false,thief=null,stolen=null
  function say(text,seconds=1.65){notice=text;timer=seconds}
  function reset(){
    time=heat=stored=invincible=cooldown=0
    lives=9;stamina=1;friend=carried=null;won=turned=false
    player.copy(home);rig.position.copy(home).multiplyScalar(2.7)
    rig.rotation.y=0
    for(const a of agents){
      a.m.position.copy(a.home);a.m.rotation.y=0
      a.angry=a.flee=a.stun=0
      a.body.userData.scarf?.material.color.setHex(a.kind==='dog'?blue:red)
    }
    for(const f of loot){f.m.position.copy(f.home);f.m.visible=true;f.wait=0}
    fx.clear()
    flap.rotation.x=0
    useDown=hissDown=false;thief=stolen=null
    for(const f of loot)f.preview.visible=false
    say('Gangster Cats · Bring 3 snacks home',1.55)
  }
  function constrain(p){
    p.x=T.MathUtils.clamp(p.x,-14.45,14.45)
    p.z=T.MathUtils.clamp(p.z,-5.78,6)
    for(const [x,z,w,d] of solids){
      const dx=p.x-x,dz=p.z-z
      const ax=w+.18-Math.abs(dx),az=d+.18-Math.abs(dz)
      if(ax<=0||az<=0)continue
      if(ax<az)p.x+=(dx<0?-ax:ax)
      else p.z+=(dz<0?-az:az)
    }
  }
  function burst(p,tint){
    fx.emit(p.clone().add(new V(0,.39,0)),tint,40,.23,1.65,.068)
  }
  function nearest(list,range){
    return list.filter(o=>o.m.position.distanceTo(player)<range)
      .sort((a,b)=>a.m.position.distanceToSquared(player)-b.m.position.distanceToSquared(player))[0]
  }
  function reclaim(){
    if(!carried){
      carried=stolen;invincible=1.25
      say('Got the '+carried.name+' back! Run home')
    }else{
      stolen.m.position.copy(thief.m.position);stolen.m.visible=true
      say(thief.name+' dropped the loot')
    }
    stolen.wait=0
    thief=stolen=null
  }
  function scare(a,duration){
    if(a===thief)reclaim()
    a.flee=duration;a.angry=0
    burst(a.m.position,0xffce56)
  }
  function interact(){
    const cat=nearest(agents.filter(a=>a.kind==='cat'&&a!==friend),1.45)
    const food=nearest(loot.filter(f=>f.m.visible),1.28)
    if(carried&&cat){
      if(thief===cat)reclaim()
      if(friend)friend.body.userData.scarf.material.color.setHex(red)
      friend=cat;cat.flee=cat.angry=0
      cat.body.userData.scarf.material.color.setHex(mint)
      carried.wait=5;carried=null
      burst(cat.m.position,mint);say(cat.name+' joined your crew · Guards your back')
    }else if(food&&!carried){
      carried=food;food.m.visible=false
      invincible=Math.max(invincible,1.25)
      heat=Math.min(5,heat+1.6)
      burst(food.m.position,0xffc442)
      say(food.name+' snatched! Run home or share',1.15)
      for(const a of agents)if(a!==friend&&a!==agents[0]&&a.m.position.distanceTo(player)<(a.kind==='cat'?3:8))a.angry=5
    }else if(cat){
      cat.m.lookAt(player)
      say(cat.name+' · “Bring me a snack and I’m in.”')
    }else if(!carried)say('Grab a gold-marked snack')
    else say('Head home or feed a rival cat')
  }
  function updateAgent(a,i,dt,safe){
    const p=a.m.position,d=p.distanceTo(player)
    const dog=a.kind==='dog',human=a.kind==='human'
    if(safe)a.angry=0
    a.angry-=dt;a.flee-=dt;a.stun-=dt
    const ally=a===friend
    const hostile=a!==thief&&i!==0&&!ally&&!safe&&a.flee<=0&&(
      a.angry>0||dog&&d<3.3+heat*1.7||human&&(d<1.8||heat>1&&d<4.6)||
      a.kind==='cat'&&carried&&d<3.25)
    const patrol=a.home.clone()
    patrol.x+=Math.sin(time*.64+i)*(!i?.32:dog?3:1.24)
    patrol.z+=Math.sin(time*.99+i)*.43
    let target=hostile?player:patrol
    if(ally)target=player.clone().add(new V(.75,0,.66))
    if(a.flee>0&&a!==thief)target=p.clone().add(p.clone().sub(player).normalize().multiplyScalar(3))
    const delta=target.clone().sub(p)
    const pace=ally?4.4:a.flee>0?3.2:hostile?(dog?3.4:human?1.68:2.15):dog?1.38:.75
    const run=delta.length()>.09&&a.stun<0
    if(run){
      p.addScaledVector(delta,Math.min(1,dt*pace/delta.length()))
      constrain(p)
    }
    const face=!hostile&&d<3&&a.flee<=0?player:target
    const yaw=Math.atan2(face.x-p.x,face.z-p.z)
    a.m.rotation.y+=Math.atan2(Math.sin(yaw-a.m.rotation.y),Math.cos(yaw-a.m.rotation.y))*Math.min(dt*10,1)
    const walk=Math.sin(time*(5+pace*3)+i)
    for(const {leg,phase} of a.legs)leg.rotation.x=run?phase*walk*.52:0
    a.body.position.y=run?Math.abs(walk)*.037:0
    if(!human){
      a.body.userData.tail.rotation.z=Math.cos(time*3+i)*.58
      a.body.userData.head.rotation.z=Math.sin(time*2+i)*.09
    }
    a.tag.visible=d<6.8||hostile||thief===a
    const width=Math.min(d*.39,human?1.85:1.18)
    a.tag.scale.set(width,width*112/512,1)
    a.tag.write(a===thief?'Thief!':ally?a.name+' +':a.flee>0?'Yikes!':hostile?(human?'Shoo!':dog?'Woof!':'Mine!'):a.name,dark,hostile?pink:lime)
    if(hostile&&friend&&friend.stun<=0&&friend.m.position.distanceTo(p)<1.9){
      scare(a,3.3);friend.stun=2.5;say(friend.name+' chased off '+a.name)
    }else if(hostile&&d<.73&&invincible<=0){
      invincible=2.25;lives--;heat=Math.max(0,heat-1.5)
      scare(a,2.3)
      if(carried&&a.kind==='cat'&&!thief){
        thief=a;stolen=carried;carried=null;stolen.wait=8
        say(a.name+' stole your food! Get close and hiss')
      }else{
        if(carried){carried.wait=3;carried=null}
        say(a.name+' caught you · '+lives+' lives left')
      }
    }
  }
  return {
    reset,title:'Gangster Cats',
    controls:[
      ['Left stick','Prowl and strafe'],
      ['Right stick','Turn left or right'],
      ['Trigger','Steal • Talk • Share food'],
      ['Grip','Hiss to scare rivals or reclaim loot'],
      ['A / X','Sprint • Hold Y to restart'],
      ['Green mat','Bring three snacks home']
    ],
    mouse:[
      ['WASD • Drag','Prowl • Look around'],
      ['E','Steal • Talk • Share food'],
      ['Space','Hiss to scare rivals or reclaim loot'],
      ['Shift','Sprint while stamina lasts'],
      ['Share a snack','Recruit a cat to defend you'],
      ['Green mat','Bring three snacks home']
    ],
    desktop:'WASD prowl · Drag to look · E steal / talk / share · Space hiss · Shift sprint',
    vr:'Left stick move · Right turn · Trigger steal / share · Grip hiss · A sprint · Hold B to exit VR',
    step(dt,pos,forward,keys,xr){
      time+=dt;timer-=dt;cooldown-=dt;invincible-=dt
      flap.rotation.x=T.MathUtils.smoothstep(time,0,.9)*1.62
      flap.visible=time<.92
      fx.step(dt)
      foodPaw.visible=!xr
      const left=hands.find(h=>h.source?.handedness==='left')?.source.gamepad
      const right=hands.find(h=>h.source?.handedness==='right')?.source.gamepad
      const use=hands.some(h=>h.held)||keys.has('KeyE')
      const hiss=hands.some(h=>h.grip)||keys.has('Space')
      const restore=xr&&left?.buttons[5]?.pressed
      if(!restore)this.restart=0
      else if((this.restart=(this.restart||0)+dt)>1){reset();return 'New run'}
      if(won||lives<=0)return (won?'Block boss · Three scores banked!':'Out of lives')+' · '+(xr?'Hold Y':'Reset')+' to play again'
      const axis=n=>Math.abs(n)>.15?n:0
      const turn=axis(right?.axes[2])
      if(Math.abs(turn)>.7&&!turned)rig.rotation.y-=Math.sign(turn)*Math.PI/6
      turned=Math.abs(turn)>.4
      const fwd=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))-axis(left?.axes[3])
      const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+axis(left?.axes[2])
      const dir=new V(forward.x,0,forward.z).normalize()
      const move=dir.clone().multiplyScalar(fwd).addScaledVector(new V(-dir.z,0,dir.x),side).clampLength(0,1)
      const sprint=keys.has('ShiftLeft')||right?.buttons[4]?.pressed||left?.buttons[4]?.pressed
      const fast=sprint&&stamina>0&&move.length()>.1
      stamina=T.MathUtils.clamp(stamina+dt*(fast?-.32:sprint?0:.21),0,1)
      player.addScaledVector(move,dt*(fast?4.7:2.52))
      constrain(player)
      rig.position.copy(player).multiplyScalar(2.7)
      const safe=player.distanceTo(home)<1.24
      heat=Math.max(0,heat-dt*(safe?1.65:.105))
      if(use&&!useDown)interact()
      useDown=use
      if(hiss&&!hissDown&&cooldown<=0){
        cooldown=2.4;heat=Math.min(5,heat+.82)
        burst(player.clone().addScaledVector(dir,.56),mint)
        say('HSSSS! · Heat rising',.85)
        for(const a of agents)if(a!==friend&&a!==agents[0]&&a.m.position.distanceTo(player)<2.42)scare(a,a.kind==='human'?1.35:2.8)
      }
      hissDown=hiss
      foodPaw.rotation.x=cooldown>2?Math.sin((cooldown-2)*7.85)*1.5:0
      if(carried&&safe){
        stored++;carried=null
        won=stored===3
        burst(player.clone().addScaledVector(dir,.56),mint)
        say('Stashed! · '+stored+'/3')
      }
      for(const f of loot){
        if(f.wait>0){f.wait-=dt;if(f.wait<=0){
          if(f===stolen)stolen=thief=null
          f.m.position.copy(f.home);f.m.visible=true
        }}
        f.preview.visible=carried===f
        f.item.rotation.y=time*1.35
        f.item.position.y=.35+.06*Math.sin(time*3.8)
        f.tag.visible=f.m.position.distanceTo(player)<10
      }
      agents.forEach((a,i)=>updateAgent(a,i,dt,safe))
      const goal=carried?home:thief?.m.position||nearest(loot.filter(f=>f.m.visible),80)?.m.position
      let cue='Find food'
      if(goal){
        const to=goal.clone().sub(player)
        const yaw=Math.atan2(to.x*dir.z-to.z*dir.x,to.x*dir.x+to.z*dir.z)
        const arrow=Math.abs(yaw)<.34?'↑':Math.abs(yaw)>2.5?'↓':yaw>0?'←':'→'
        cue=(carried?'Home ':thief?'Thief ':'Food ')+arrow+' '+Math.ceil(to.length())+'m'
        if(!carried&&thief&&to.length()<2.42)cue=xr?'Grip to reclaim':'Space to reclaim'
        else if(!carried&&to.length()<1.28)cue=xr?'Trigger to snatch':'E to snatch'
      }
      const nearby=nearest(agents.filter(a=>a.kind==='cat'&&a!==friend),1.45)
      if(nearby&&(carried||(!thief&&!cue.includes('snatch'))))cue=(xr?'Trigger':'E')+(carried?' recruit ':' talk ')+nearby.name
      const danger=nearest(agents.filter(a=>a.angry>0&&a!==friend&&a.flee<=0),2.6)
      if(danger&&!safe&&cooldown<=0)cue=(xr?'Grip':'Space')+' hiss! '+danger.name
      if(timer>0)return notice
      const pace=stamina<.07?'Tired':cooldown>0?'Hiss '+Math.ceil(cooldown)+'s':'Heat '+Math.ceil(heat)
      return stored+'/3 · '+lives+' lives · '+pace+' · '+cue
    }
  }
}
