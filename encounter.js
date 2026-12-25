import {enemies} from './run.js'

// Projectiles commit to a location on release. Footwork, wards and deflections all work.
export function encounter(T,scene,camera,run,fx,{spawn,shatter,announce,play,charge,city}){
  const V=T.Vector3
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
  let nextSpawn=0,nextVolley=0,beam=0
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
    const housing=new T.Mesh(gun?barrel:plate,metal)
    const lens=new T.Mesh(gun?unit:crystal,tint)
    lens.scale.set(.25,gun?.25:.41,.23)
    lens.position.z=.46
    const band=new T.Mesh(hoop,tint)
    band.scale.setScalar(gun?.36:.49);band.position.z=.38
    m.position.set((gun?1:-1)*g.size*1.09,end?.35:-.36,.98)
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
    else g.shell.visible=false
    play('break',1.34)
    announce(part.gun?'Cannon destroyed':'Shield down · Hit the eye')
  }
  function add(slot){
    const kind=run.queue.shift(),type=enemies[kind],boss=kind==='b'||kind==='m'
    const x=slot*3.55,y=boss?2.15:slot?2.22:1.64,z=run.site.z-(boss?7.9:slot?6.8:5.45)
    const tint=materials[kind]
    const g=spawn(x,y,z,tint,slot*2,kind)
    Object.assign(g,{slot,kind,type,boss,hp:type.hp,clock:1.25+active.length*1.14,
      armor:kind==='a',hit:0,pull:new V(),turn:0,parts:[]})
    const display=g.display=new T.Group()
    display.position.set(x,y,z)
    g.bar=bar(display,g.size*(boss?1.95:1.28),g.size*(boss?1.6:1.18),tint)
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
    for(const slot of [0,-1,1])if(run.queue.length)add(slot)
    // Telegraph a threat on the side of the protected building first.
    const first=active.find(g=>g.slot===Math.sign(run.site.target.x))||active[0]
    if(first){first.clock=1.14;first.siteNext=true}
    if(first!==active[0])active[0].clock=2.48
  }
  function hurt(g,amount,method){
    if(!g||!g.hp||run.phase!=='fight')return
    if(g.boss&&g.parts[0].hp&&method!=='reflect'){
      amount*=.3
      if(!g.hinted){announce('Break the blue shield generator');g.hinted=true}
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
      nextSpawn=.92
      play('break',g.kind==='b'?.68:1.08)
      fx.emit(p,g.type.color,85,.5,6,.095,.86)
      if(run.has('after')){
        for(const other of [...active])if(other.core.m.position.distanceTo(p)<5.5)hurt(other,24,'after')
      }
    }else if(g.kind==='b'&&g.hp<=g.type.hp*.5&&!g.enraged){
      g.enraged=true;g.clock=1.25
      while(active.length<3&&run.queue.length)add([-1,1].find(slot=>!active.some(o=>o.slot===slot)))
      announce('Crowned Eye · Reinforcements')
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
    m.scale.setScalar(site?.18:.119)
    const ring=new T.Mesh(hoop,site?orange:red)
    ring.scale.setScalar(1.62)
    m.add(ring)
    for(let i=0;i<4;i++){
      const thorn=new T.Mesh(crystal,ring.material),a=i*Math.PI/2
      thorn.position.set(Math.cos(a)*1.97,Math.sin(a)*1.97,0)
      thorn.scale.set(1.15,.46,.52);thorn.rotation.z=a
      m.add(thorn)
    }
    m.position.copy(origin)
    scene.add(m)
    let speed=(g.kind==='s'?4.65:3.9)+run.level*.28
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
    shoot(g,g.core.m.position,g.site?run.site.target:pos,g.site)
    if(g.boss&&g.parts[1].hp){
      g.burst=g.enraged?2:1
      g.gap=.48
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
    shot.m.children.forEach(m=>m.material=aqua)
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
      fx.emit(p,s.back?0x82fff3:s.site?0xff8810:0xff3563,3,.11,.22,.084,.33)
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
  function tick(dt,pos,holes){
    if(run.phase!=='ready'&&run.phase!=='fight')return
    warning.visible=false
    beam-=dt;trace.visible=beam>0
    for(let i=scrap.length-1;i>=0;i--){
      const part=scrap[i]
      part.m.rotation.x+=dt*5
      part.v.y-=dt*13
      part.m.position.addScaledVector(part.v,dt)
      if((part.life-=dt)<=0){scene.remove(part.m);scrap.splice(i,1)}
    }
    nextVolley-=dt;nextSpawn-=dt
    if(!active.length&&!run.queue.length&&run.phase==='fight'){
      run.finish();hide()
      if(run.phase==='won')play('ward')
      return
    }
    if(nextSpawn<=0&&run.queue.length&&active.length<3&&!active.some(g=>g.kind==='b'&&!g.enraged)){
      add([0,-1,1].find(slot=>!active.some(g=>g.slot===slot)))
      nextSpawn=.7
    }
    ward.visible=run.guard
    rim.material=run.parry>0?amber:aqua
    rim.rotation.z+=dt*1.45
    flash.visible=run.flash>0;flash.material.uniforms.strength.value=run.flash*1.7
    for(const g of [...active]){
      const p=g.core.m.position
      g.display.position.copy(p)
      g.display.lookAt(pos)
      g.hit-=dt
      g.bar(g.hp/g.type.hp,g.hit>0?hot:materials[g.kind],g.boss||g.hp<g.type.hp)
      for(const part of g.parts)if(part.hp){
        part.m.getWorldPosition(part.p)
        part.lens.material=(part.hit-=dt)>0?hot:part.tint
        part.band.scale.setScalar((part.gun?.36:.49)+.03*Math.sin(run.time*6))
        part.bar(part.hp/part.max,part.lens.material)
      }
      g.core.m.material=g.hit>0?hot:g.core.mat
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
        g.alert.position.z=g.size*.57
        if(g.clock<=0){
          attack(g,pos)
          g.alert.visible=false
          g.clock=g.type.delay*(g.enraged?.76:1)
        }else if(g.site){
          warning.visible=true
          align(warning,p,run.site.target)
        }
      }
      if(g.burst&&(g.gap-=dt)<=0){
        const muzzle=g.parts[1].p
        shoot(g,muzzle,pos,false)
        // The Bellkeeper covers a lane, the Crowned Eye fires a rapid burst.
        if(g.kind==='m'){
          const across=new V().subVectors(pos,muzzle).cross(up).normalize()
          for(const side of [-1,1])shoot(g,muzzle,pos.clone().addScaledVector(across,side*1.5),false)
        }
        g.burst--;g.gap=.48
      }
    }
    if(!active.length&&!run.queue.length){hide();return}
    missiles(dt,pos,holes)
    run.threat=warning.visible||shots.some(s=>s.site&&!s.back)
  }
  function warp(ray){
    if(run.phase!=='fight')return false
    const g=active.find(o=>!o.boss&&!o.warped&&ray.distanceToPoint(o.core.m.position)<o.size+.32)
    if(!g)return false
    const p=g.core.m.position
    g.alert.visible=false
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
  function projectile(from,to,damage,method){
    segment.set(from,to)
    const near=(p,r)=>segment.closestPointToPoint(p,true,point).distanceTo(p)<r
    // A new player can save the first shop with Fire alone.
    for(const s of shots){
      if(!s.site||s.back||!near(s.m.position,.52))continue
      vanish(s)
      run.saveSite()
      fx.emit(s.m.position,0xffbf66,28,.2,4,.066)
      play('ward',1.25)
      announce('Shot intercepted')
      return true
    }
    for(const g of active){
      const part=g.parts.find(o=>o.hp&&near(o.p,.78))
      if(part){strike(g,part,damage);return true}
      if(near(g.core.m.position,g.size*.68+.18)){
        hurt(g,damage,method)
        return true
      }
    }
    return false
  }
  function area(p,r,damage,method){
    for(const g of [...active]){
      for(const part of g.parts)if(part.hp&&part.p.distanceTo(p)<r)strike(g,part,damage*.65)
      if(g.core.m.position.distanceTo(p)<r)hurt(g,damage,method)
    }
  }
  return {begin,clear,tick,hurt,area,intercept,lead,projectile,blade,warp,active}
}
