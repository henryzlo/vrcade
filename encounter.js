import {enemies} from './run.js'
import {dragon} from './dragon.js'
import {familiars} from './familiars.js'

// Projectiles commit to a location on release. Footwork, wards and deflections all work.
export function encounter(T,scene,camera,run,fx,{spawn,shatter,announce,play,charge,city}){
  const V=T.Vector3,actor=familiars(T)
  const active=[],shots=[]
  const unit=new T.SphereGeometry(1,12,9),hoop=new T.TorusGeometry(1,.037,6,44)
  const box=new T.BoxGeometry(),crystal=new T.OctahedronGeometry(1)
  const basic=color=>new T.MeshBasicMaterial({color})
  const red=basic(0xff335b),hot=basic(0xffecad),green=basic(0x9eff64),ink=basic(0x160e2a)
  const aqua=basic(0x4bffe4),amber=basic(0xffd073)
  const orange=basic(0xff7200),blue=basic(0x4fcfff),metal=new T.MeshStandardMaterial({
    color:0x243041,roughness:.34,metalness:.5
  })
  const barrel=new T.CylinderGeometry(.32,.46,.85,8).rotateX(Math.PI/2)
  const plate=new T.IcosahedronGeometry(.52,0)
  const rod=new T.CylinderGeometry(.025,.025,1,6)
  const flare=new T.CircleGeometry(3.4,32)
  function corona(color){
    const c=document.createElement('canvas')
    c.width=c.height=128
    const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#fff');g.addColorStop(.27,'#fff49f')
    g.addColorStop(.39,color);g.addColorStop(.52,color+'ab');g.addColorStop(1,color+'00')
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
    const map=new T.CanvasTexture(c)
    map.colorSpace=T.SRGBColorSpace
    return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
  }
  const sunFire=corona('#ff9309'),bloodFire=corona('#ff173e')
  const up=new V(0,1,0),direction=new V(),view=new V()
  const scrap=[]
  const materials=Object.fromEntries(Object.entries(enemies).map(([key,e])=>[key,basic(e.color)]))
  const segment=new T.Line3(),point=new V()
  const trace=new T.Mesh(rod,green)
  const ward=new T.Group()
  scene.add(trace)
  camera.add(ward)
  ward.position.z=-1.2
  const glass=new T.MeshBasicMaterial({color:0x41edff,transparent:true,opacity:.11,
    depthTest:false,depthWrite:false,fog:false,side:T.DoubleSide})
  const rim=new T.Mesh(new T.TorusGeometry(.52,.009,6,6),aqua)
  const field=new T.Mesh(new T.CircleGeometry(.52,6),glass)
  ward.add(rim,field)
  const flash=new T.Mesh(new T.PlaneGeometry(6,3),new T.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,
    uniforms:{strength:{value:0}},
    vertexShader:`varying vec2 screen;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);screen=gl_Position.xy;}`,
    fragmentShader:`uniform float strength;varying vec2 screen;void main(){
      gl_FragColor=vec4(1.,.035,.13,strength*smoothstep(.42,1.18,length(screen)));
    }`
  }))
  flash.position.z=-1;flash.renderOrder=800
  camera.add(flash)
  let nextSpawn=0,nextVolley=0,beam=0,ashwing
  function hide(){
    run.threat=warning.visible=false
    trace.visible=ward.visible=flash.visible=false
    for(const shot of shots)scene.remove(shot.m)
    shots.length=0
  }
  function clear(){
    hide()
    for(const g of active)scene.remove(g.display)
    for(const part of scrap)scene.remove(part.m)
    active.length=scrap.length=0
    nextSpawn=nextVolley=beam=0
  }
  function bar(parent,width,height,tint){
    const track=new T.Mesh(box,ink),fill=new T.Mesh(box,tint)
    track.position.y=fill.position.y=height
    track.scale.set(width+.07,.105,.028)
    fill.position.z=.032;fill.scale.set(width,.066,.018)
    parent.add(track,fill)
    return (ratio,material=tint,visible=true)=>{
      fill.visible=track.visible=visible
      fill.material=material
      fill.scale.x=width*ratio
      fill.position.x=width*(ratio-1)/2
    }
  }
  // Two independent weak points ride ahead of the physical wings.
  function module(g,gun){
    const end=g.kind==='b',tint=gun?orange:blue
    const m=new T.Group()
    const housing=new T.Mesh(gun&&!end?barrel:plate,metal)
    const lens=new T.Mesh(gun&&!end?unit:crystal,tint)
    lens.scale.set(end?.32:.25,end?.5:gun?.25:.41,.23)
    lens.position.z=.46
    const band=new T.Mesh(hoop,tint)
    band.scale.setScalar(gun&&!end?.36:.49);band.position.z=.38
    m.position.set((gun?1:-1)*(end?2.1:g.size*1.09),end?.29:-.36,end?.24:.98)
    m.scale.setScalar(end?1.25:1)
    m.add(housing,lens,band)
    g.display.add(m)
    const max=end?68:45
    return {gun,m,lens,band,tint,max,hp:max,p:new V(),hit:0,bar:bar(m,.84,.69,tint)}
  }
  function breakOff(part){
    const {m,p}=part
    scene.attach(m)
    part.v=new V(Math.sign(m.position.x)*1.8,2.8,2.4)
    part.life=1.8
    part.bar(0,ink,false)
    scrap.push(part)
    fx.emit(p,part.tint.color.getHex(),40,.24,4,.084)
  }
  function strike(g,part,damage){
    if(!part.hp||!g.hp||run.phase!=='fight')return
    part.hp=Math.max(0,part.hp-damage)
    part.hit=.12
    fx.emit(part.p,part.tint.color.getHex(),16,.28,2,.08)
    if(part.hp)return
    breakOff(part)
    if(part.gun)g.burst=0
    else if(g.shell)g.shell.visible=false
    play('break',1.34)
    announce(g.dragon?(part.gun?'Fire breath stopped':'Armor down · Hit the dragon'):
      part.gun?'Cannon destroyed':'Shield down · Hit the eye')
  }
  function add(slot,kind=run.queue.shift(),owner=null){
    const base=enemies[kind],boss=kind==='b'||kind==='m',end=kind==='b'
    const type={...base,hp:Math.round(base.hp*(1+.18*(run.lap-1))),
      damage:base.damage+Math.floor((run.lap-1)/2)}
    const x=slot*3.55,y=end?3.08:boss?2.15:kind==='r'?3.42:kind==='w'?.66:slot?2.22:1.64
    const z=run.site.z-(end?9.7:boss?7.9:owner?5.1:slot?6.8:5.45)
    const tint=materials[kind],display=new T.Group()
    const g=end||type.beast||type.summons?{core:{m:display},size:end?1.72:owner?.74:1.14,x,y,z}:
      spawn(x,y,z,tint,slot*2,kind)
    Object.assign(g,{slot,kind,type,boss,hp:type.hp,clock:1.25+active.length*1.14,
      owner,age:0,call:1.13,armor:kind==='a',hit:0,pull:new V(),turn:0,parts:[]})
    g.display=display
    display.position.set(x,y,z)
    if(end){
      g.dragon=ashwing??=dragon(T)
      display.add(g.dragon.root)
      g.dragon.pose(0,0,false,false)
    }else if(type.beast||type.summons){
      g.actor=actor(kind)
      display.add(g.actor.root)
      if(owner)g.clock=1.55
    }
    g.bar=bar(display,end?4.4:g.size*(boss?1.95:1.28),end?2.64:type.summons?1.76:g.size*(boss?1.6:1.18),tint)
    const alert=g.alert=new T.Mesh(hoop,red)
    alert.visible=false
    display.add(alert)
    if(boss){
      g.parts=[module(g,false),module(g,true)]
      for(const part of g.parts)part.m.getWorldPosition(part.p)
    }
    scene.add(display)
    active.push(g)
    fx.emit(g.core.m.position,type.color,38,1.8,-3,.065)
    return g
  }
  function begin(){
    clear()
    for(const slot of [0,-1,1]){
      if(run.queue.length)add(slot)
      if(active[0]?.dragon)break
    }
    // Telegraph a threat on the side of the protected building first.
    const first=active.find(g=>g.slot===Math.sign(run.site.target.x))||active[0]
    if(first){first.clock=1.14;first.siteNext=true}
    if(first!==active[0])active[0].clock=2.48
  }
  function hurt(g,amount,method){
    if(!g||!g.hp||run.phase!=='fight')return
    if(method==='reflect')amount+=35*run.rank('echo')
    amount*=1+.12*run.rank('power')
    if(g.boss&&g.parts[0].hp&&method!=='reflect'){
      amount*=.3
      if(!g.hinted){announce(g.dragon?'Shatter the blue crystal':'Break the blue shield generator');g.hinted=true}
    }
    if(g.armor){
      if(method==='blade'||method==='pull'||method==='reflect'||method==='overload'||method==='fusion'){
        g.armor=false
        g.shell.visible=false
        announce('Armor broken')
      }else amount*=.34
    }
    g.hp=Math.max(0,g.hp-amount)
    g.hit=.14
    const p=g.core.m.position
    fx.emit(p,g.type.color,12,.5,2,.062,.25)
    if(!g.hp){
      run.defeat(g.kind,method)
      for(const part of g.parts)if(part.hp)breakOff(part)
      active.splice(active.indexOf(g),1)
      scene.remove(g.display)
      shatter(g)
      if(g.dragon){
        const p=g.core.m.position
        for(const side of [-1,1])fx.emit(p.clone().add(new V(side*2,0,0)),0xffb349,76,2.4,5,.15,1.1)
        scrap.push({m:g.display,v:new V(0,1.3,-1.1),life:1.35,fall:true})
        scene.add(g.display)
        g.alert.visible=false;g.bar(0,ink,false)
      }
      nextSpawn=.92
      play('break',g.kind==='b'?.68:1.08)
      fx.emit(p,g.type.color,85,.5,6,.095,.86)
      if(g.kind==='c'){
        fx.emit(p,0xff5c16,78,1.1,5,.14,.75)
        city.blast(p,2.4)
        area(p,5.5,38,'cinder')
      }
      if(run.has('after')){
        for(const other of [...active])if(other.core.m.position.distanceTo(p)<5.5)hurt(other,24,'after')
      }
    }else if(g.dragon&&g.hp<=g.type.hp*.5&&!g.enraged){
      g.enraged=true
      if(!g.alert.visible)g.clock=1.25
      announce('Ashwing calls reinforcements')
    }
    const bounce=method==='reflect'&&run.has('ricochet')
    if(bounce||run.has('arc')&&(method==='fire'||method==='blade')){
      const other=active.find(o=>o!==g)
      if(other){connect(p,other.core.m.position,aqua);hurt(other,bounce?30:13,'arc')}
    }
  }
  function align(m,a,b){
    m.position.lerpVectors(a,b,.5)
    m.scale.y=a.distanceTo(b)
    m.quaternion.setFromUnitVectors(up,direction.subVectors(b,a).normalize())
  }
  function connect(a,b,mat){
    trace.material=mat;align(trace,a,b);beam=.24
  }
  function shoot(g,origin,destination,site){
    const m=new T.Mesh(unit,hot)
    m.scale.setScalar(g.dragon?.19:site?.18:.119)
    const ring=new T.Mesh(hoop,site?orange:red)
    ring.scale.setScalar(g.dragon?1.47:1.62)
    m.add(ring)
    if(g.dragon)m.add(new T.Mesh(flare,site?sunFire:bloodFire))
    else for(let i=0;i<4;i++){
      const thorn=new T.Mesh(crystal,ring.material),a=i*Math.PI/2
      thorn.position.set(Math.cos(a)*1.97,Math.sin(a)*1.97,0)
      thorn.scale.set(1.15,.46,.52);thorn.rotation.z=a
      m.add(thorn)
    }
    m.position.copy(origin)
    scene.add(m)
    let speed=(g.kind==='s'?4.65:3.9)+run.level*.28+Math.min(1.65,(run.lap-1)*.27)
    if(site){
      const distance=origin.distanceTo(destination)
      speed=run.can('ward')?Math.max(4,distance/1.6):distance/2
    }
    shots.push({m,g,site,target:destination.clone(),heading:destination.clone().sub(origin).normalize(),
      speed:speed*(run.has('frost')?.65:1)})
  }
  function attack(g,pos){
    if(g.kind==='h'&&!g.site){
      const ally=active.find(other=>other!==g&&other.hp<other.type.hp)
      if(ally){
        ally.hp=Math.min(ally.type.hp,ally.hp+19)
        connect(g.core.m.position,ally.core.m.position,green)
        fx.emit(ally.core.m.position,0x85ff74,24,.9,-1,.077)
        return
      }
    }
    const origin=g.dragon?g.dragon.mouth.getWorldPosition(new V()):g.core.m.position
    shoot(g,origin,g.site?run.site.target:pos,g.site)
    if(g.boss&&g.parts[1].hp){
      g.burst=g.dragon?(g.enraged?7:5):1
      g.gap=g.dragon?.24:.48
      if(g.dragon){
        g.aim=pos.clone()
        g.sweep=g.burst
      }
    }
  }
  function vanish(shot){
    const i=shots.indexOf(shot)
    if(i<0)return
    scene.remove(shot.m);shots.splice(i,1)
  }
  function reflect(shot){
    if(shot.site)run.saveSite()
    shot.back=true
    shot.m.material=aqua
    shot.m.children.forEach(m=>{
      if(m.geometry===flare)m.visible=false
      else m.material=aqua
    })
    shot.speed=15
    fx.emit(shot.m.position,0x80ffee,22,.15,3,.043)
    play('ward',1.18)
    announce('Parry · Returned to sender')
  }
  function intercept(ray){
    for(const s of shots){
      if(!s.back&&ray.distanceToPoint(s.m.position)<.49){
        reflect(s)
        return true
      }
    }
    return false
  }
  function missiles(dt,pos,holes){
    camera.getWorldDirection(view)
    for(const s of [...shots]){
      if(s.back&&!s.g.hp)s.g=active[0]
      if(!s.g){vanish(s);continue}
      const p=s.m.position
      const target=s.back?s.g.core.m.position:s.target
      const d=target.distanceTo(p)
      p.lerp(target,Math.min(dt*s.speed/Math.max(.001,d),1))
      s.m.lookAt(pos);s.m.rotateZ(run.time*5)
      if(s.g.dragon&&!s.back)fx.emit(p,s.site?0xffba39:0xff4625,7,.2,.53,.15,.48)
      else fx.emit(p,s.back?0x82fff3:s.site?0xff8810:0xff3563,3,.11,.22,.084,.33)
      if(s.back){
        if(d<.65){hurt(s.g,54,'reflect');vanish(s)}
        continue
      }
      const hole=holes.find(h=>p.distanceTo(h.m.position)<1.06)
      if(hole){
        if(s.site)run.saveSite()
        vanish(s);charge(hole);continue
      }
      // Looking toward a threatened building extends the ward over its frontage.
      if(s.site){
        if(d>2.8)continue
        if(run.guard&&direction.subVectors(target,pos).normalize().dot(view)>.5){
          if(run.incoming(0)==='reflect'){reflect(s);continue}
          run.saveSite()
          vanish(s)
          fx.emit(p,0x55ffe7,28,.3,2,.055)
          announce('Building protected')
        }else if(d<.35){
          vanish(s)
          if(run.integrity>0)run.damageSite(s.g.boss?45:34)
        }
        continue
      }
      // A dodged shot keeps going into the scenery along its original line.
      if(s.missed){
        if(d<.08){
          city.blast(p,s.g.boss?3.6:1.65)
          fx.emit(p,0xff7245,33,.21,4,.063)
          vanish(s)
        }
        continue
      }
      if(p.distanceTo(pos)>(run.guard?.92:.58)){
        if(d<.08){
          const ground=s.heading.y<0?-p.y/s.heading.y:Infinity
          const r=new T.Ray(p,s.heading)
          const impact=city.trace(r,Math.min(ground,18))
          if(!impact&&ground>18){vanish(s);continue}
          r.at(impact?.distance??ground,s.target)
          s.missed=true
        }
        continue
      }
      const result=run.incoming(s.g.type.damage)
      if(result==='reflect'){reflect(s);continue}
      vanish(s)
      if(result==='block'){
        fx.emit(p,0x55ffe7,17,.16,1,.047)
        play('cast',.78)
      }else if(result==='hurt'){
        play('hit')
        if(!run.hp){run.delay=.6;hide();return}
      }
    }
  }
  const warning=new T.Mesh(rod,orange)
  warning.visible=false
  scene.add(warning)
  function fall(world){
    for(let i=scrap.length-1;i>=0;i--){
      const part=scrap[i]
      if(part.fall)part.m.rotation.z+=world*.95
      else part.m.rotation.x+=world*5
      part.v.y-=world*13
      part.m.position.addScaledVector(part.v,world)
      if((part.life-=world)<=0){scene.remove(part.m);scrap.splice(i,1)}
    }
  }
  // Up to three beasts alongside the three main enemies. A dead summoner
  // cannot call more, but players still have to finish the living animals.
  function summon(g){
    const pack=active.filter(o=>o.owner)
    if(pack.length>=3||pack.some(o=>o.owner===g))return
    const slot=[-.54,.54,0].find(i=>!pack.some(o=>o.slot===i))
    const pet=add(slot,g.type.summons,g)
    if(pack.length)pet.clock+=.65
    connect(g.display.position,pet.display.position,materials[g.kind])
    play('cast',.64)
    announce(g.kind==='k'?'The Rook calls ravens':'The Huntsman calls wolves')
  }
  // Commit to the player's position before the dive. A sidestep, a parry
  // or a midair shot can all stop the same attack.
  function hunt(g,dt,pos){
    const p=g.display.position,raven=g.kind==='r'
    g.clock-=dt
    if(g.clock<.94&&!g.aim){
      g.aim=pos.clone()
      g.aim.y=raven?pos.y:Math.max(.72,pos.y-.5)
      g.alert.visible=true
      g.alert.position.z=.6
      play('warn',raven?1.55:1.16)
    }
    if(g.aim){
      const t=Math.max(0,1-g.clock/.84)
      g.alert.scale.setScalar(.46+Math.max(0,g.clock)*.48)
      if(t<=1){
        p.lerp(g.aim,.8*t*t)
        if(!raven)p.y+=Math.sin(t*Math.PI)*.4
      }else{
        p.lerp(g.aim,Math.max(0,.8-(t-1)*1.27))
        if(g.alert.visible){
          g.alert.visible=false
          if(Math.hypot(pos.x-g.aim.x,pos.z-g.aim.z)<.91){
            const result=run.incoming(g.type.damage)
            if(result==='reflect'){hurt(g,64,'reflect');play('ward')}
            if(result==='block')play('cast',.85)
            if(result==='hurt')play('hit')
          }
        }
        if(t>1.64){g.aim=null;g.clock=g.type.delay}
      }
    }
  }
  function tick(dt,pos,holes){
    if(run.phase!=='ready'&&run.phase!=='fight')return
    const world=run.frozen?0:dt
    warning.visible=false
    beam-=dt;trace.visible=beam>0
    fall(world)
    nextVolley-=world;nextSpawn-=world
    if(!active.length&&!run.queue.length&&run.phase==='fight'){
      run.finish();hide()
      if(run.phase==='won')play('ward')
      return
    }
    if(world&&nextSpawn<=0&&run.queue.length&&!active.some(g=>g.dragon&&!g.enraged)){
      const slot=[0,-1,1].find(i=>!active.some(g=>!g.owner&&g.slot===i))
      if(slot!==undefined)add(slot)
      nextSpawn=.7
    }
    ward.visible=run.guard
    rim.material=run.parry>0?amber:aqua
    rim.rotation.z+=dt*1.45
    flash.visible=run.flash>0;flash.material.uniforms.strength.value=run.flash*1.7
    for(const g of [...active]){
      if(!g.hp)continue
      const p=g.core.m.position
      g.age+=world
      if(g.captive){
        g.display.position.copy(p)
        g.bar(g.hp/g.type.hp,materials[g.kind],g.hp<g.type.hp)
        continue
      }
      if(g.dragon){
        const t=g.age
        p.set(g.x+Math.sin(t*.74)*1.25,g.y+.38*Math.sin(t*2.45),g.z+.43*Math.sin(t*1.16))
        if(world)g.display.rotation.y=Math.atan2(pos.x-p.x,pos.z-p.z)
        const charge=g.burst?1:g.alert.visible?1-Math.min(1,g.clock):0
        if(world)g.dragon.pose(t,charge,g.enraged,g.hit>0)
        if(world&&charge>.2)fx.emit(g.dragon.mouth.getWorldPosition(point),0xff7823,4,.39,-.85,.11,.4)
      }else if(g.actor){
        if(world){
          const bob=g.kind==='w'?.044:.21
          p.set(g.x+.35*Math.sin(g.age*1.73),g.y+bob*Math.cos(g.age*3),g.z).add(g.pull)
          if(g.owner&&!g.warped)hunt(g,dt,pos)
          if(!run.hp){run.delay=.6;hide();return}
          if(!g.hp)continue
          g.display.rotation.y=Math.atan2(pos.x-p.x,pos.z-p.z)
          g.actor.pose(g.age)
          g.actor.root.scale.setScalar(Math.min(1,g.age*4)*(g.hit>0?1.11:1))
        }
      }else{
        g.display.position.copy(p)
        if(world)g.display.lookAt(pos)
        g.core.m.material=g.hit>0?hot:g.core.mat
      }
      g.hit-=dt
      g.bar(g.hp/g.type.hp,g.hit>0?hot:materials[g.kind],g.boss||g.hp<g.type.hp)
      for(const part of g.parts)if(part.hp){
        part.m.getWorldPosition(part.p)
        part.lens.material=(part.hit-=dt)>0?hot:part.tint
        part.band.scale.setScalar((part.gun&&!g.dragon?.36:.49)+.03*Math.sin(run.time*6))
        part.bar(part.hp/part.max,part.lens.material)
      }
      if(!world){
        if(g.alert.visible&&g.site){
          warning.visible=true
          align(warning,g.dragon?g.dragon.mouth.getWorldPosition(point):p,run.site.target)
        }
        continue
      }
      const well=holes.find(h=>h.m.position.distanceTo(p)<3.65)
      const pull=well?well.m.position.clone().sub(p).clampLength(0,1.6):new V()
      g.pull.lerp(pull,1-Math.exp(-4*dt))
      if(run.phase!=='fight')continue
      if(well&&run.time>=(g.nextDrain||0)){
        hurt(g,4,'well')
        g.nextDrain=run.time+.5
      }
      if(!g.hp)continue
      if(g.warped){
        const other=g.warped
        if((g.flight-=dt)<=0||!other.hp||p.distanceTo(other.core.m.position)<1){
          g.warped=null
          fx.emit(p,0x82ffeb,70,.8,4,.11)
          play('break',.9)
          hurt(other,36,'warp');hurt(g,36,'warp')
          if(run.has('warp'))area(p,5.5,24,'warp')
        }
        continue
      }
      if(g.owner)continue
      if(g.type.summons&&(g.call-=dt)<=0){
        summon(g)
        g.call=5.8
      }
      g.clock-=dt*(well?.55:1)
      if(g.clock<.92&&!g.alert.visible&&nextVolley<=0){
        g.site=run.integrity>0&&(g.siteNext||g.turn%3===1)
        g.siteNext=false;g.turn++
        g.alert.material=g.site?orange:red
        g.alert.visible=true
        g.clock=g.site?1.1:.92;nextVolley=g.site?1.2:g.enraged?.83:1.05
        play('warn',g.kind==='b'?.82:1)
      }
      if(g.alert.visible){
        g.alert.scale.setScalar((.64+.78*g.clock)*g.size)
        g.alert.position.z=g.dragon?2.24:g.size*.57
        if(g.clock<=0){
          attack(g,pos)
          g.alert.visible=false
          g.clock=g.type.delay*(g.enraged?.76:1)
        }else if(g.site){
          warning.visible=true
          align(warning,g.dragon?g.dragon.mouth.getWorldPosition(point):p,run.site.target)
        }
      }
      if(g.burst&&(g.gap-=dt)<=0){
        if(g.dragon){
          // Sweep across the position locked at the start of the breath.
          const muzzle=g.dragon.mouth.getWorldPosition(new V())
          const across=new V().subVectors(g.aim,muzzle).cross(up).normalize()
          const offset=(g.burst-(g.sweep+1)*.5)*1.16
          shoot(g,muzzle,g.aim.clone().addScaledVector(across,offset),false)
          g.burst--;g.gap=.145
          continue
        }
        const muzzle=g.parts[1].p
        shoot(g,muzzle,pos,false)
        const across=new V().subVectors(pos,muzzle).cross(up).normalize()
        for(const side of [-1,1])shoot(g,muzzle,pos.clone().addScaledVector(across,side*1.5),false)
        g.burst--;g.gap=.48
      }
    }
    if(!active.length&&!run.queue.length){hide();return}
    if(world)missiles(world,pos,holes)
    run.threat=warning.visible||shots.some(s=>s.site&&!s.back)
  }
  function warp(ray){
    if(run.phase!=='fight')return false
    const g=active.find(o=>!o.boss&&!o.captive&&!o.warped&&ray.distanceToPoint(o.core.m.position)<o.size+.32)
    if(!g)return false
    const p=g.core.m.position
    g.alert.visible=false
    g.aim=null
    g.clock=2.8
    play('ward',.8)
    fx.emit(p,0x80ffe4,48,1.2,-3,.085)
    const target=active.find(o=>o!==g)
    if(target){
      g.warped=target;g.flight=.27
      const to=target.core.m.position
      g.pull.copy(to).sub(p).multiplyScalar(1.45)
      connect(p,to,aqua)
    }else{
      g.pull.set(0,2.2,0)
      hurt(g,36,'warp')
      if(run.has('warp'))area(p,5.5,24,'warp')
    }
    return true
  }
  function blade(ray,damage){
    for(const g of active){
      const part=g.parts.find(o=>o.hp&&ray.distanceToPoint(o.p)<.79)
      if(part){strike(g,part,damage);return true}
      if(ray.distanceToPoint(g.core.m.position)<g.size*.65){
        hurt(g,damage,'blade')
        return true
      }
    }
    return false
  }
  // Aim at the orange shot itself. Lead it once at release, then let the
  // fireball fly normally so enemies and gravity wells can still get in the way.
  function lead(ray,origin,velocity){
    if(run.frozen)return
    const shot=shots.find(s=>s.site&&!s.back&&ray.distanceToPoint(s.m.position)<.56)
    if(!shot)return
    const speed=22
    point.copy(shot.m.position)
    for(let i=0;i<2;i++){
      const t=origin.distanceTo(point)/speed
      point.copy(shot.m.position).addScaledVector(shot.heading,t*shot.speed)
    }
    velocity.subVectors(point,origin).setLength(speed)
  }
  function projectile(from,to,damage,method,power=0){
    segment.set(from,to)
    const near=(p,r)=>segment.closestPointToPoint(p,true,point).distanceTo(p)<r+.37*power
    // A charged shot can punch through a line of suspended attacks.
    for(let i=shots.length-1;i>=0;i--){
      const s=shots[i]
      if((!s.site&&!run.frozen)||s.back||!near(s.m.position,.52))continue
      vanish(s)
      if(s.site)run.saveSite()
      fx.emit(s.m.position,0xffbf66,28,.2,4,.066)
      play('ward',1.25)
      announce('Shot intercepted')
      if(!run.frozen||power<1)return true
    }
    for(const g of active){
      const part=g.parts.find(o=>o.hp&&near(o.p,.78))
      if(part){strike(g,part,damage);return g}
      if(near(g.core.m.position,g.size*.68+.18)){
        hurt(g,damage,method)
        return g
      }
    }
    return false
  }
  function area(p,r,damage,method,direct){
    for(const g of [...active]){
      if(g===direct)continue
      for(const part of g.parts)if(part.hp&&part.p.distanceTo(p)<r)strike(g,part,damage*.65)
      if(g.core.m.position.distanceTo(p)<r)hurt(g,damage,method)
    }
  }
  return {begin,clear,tick,fall,hurt,area,intercept,lead,projectile,blade,warp,active}
}
