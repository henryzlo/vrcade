import {district} from './district.js'
import {mobility} from './mobility.js'
import {Run,enemies} from './run.js'
import {encounter} from './encounter.js'
import {cues,labUI} from './lab-ui.js'
import {grasp} from './grasp.js'
import {fire} from './fire.js'
import {sparks} from './sparks.js'
import * as C from 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js'

export function start(T,scene,rig,hands,camera=new T.PerspectiveCamera()){
  const run=new Run(),play=cues(),ui=labUI(T,camera,run)
  const button=document.querySelector('#switch')
  const fx=sparks(T,scene)
  const V=T.Vector3
  const world=new C.World({gravity:new C.Vec3(0,-6,0),allowSleep:true})
  world.defaultContactMaterial.restitution=.25
  const lab=new T.Group(),labFog=new T.FogExp2(0x201044,.045)
  const cityFog=new T.FogExp2(0xf0c5aa,.0096)
  scene.background=new T.Color(0x100a29)
  scene.add(lab)
  const city=district(T,scene,fx,play,p=>fight.area(p,4.8,48,'car'))
  const move=mobility(T,scene,rig,camera,hands,run,fx,city)
  run.onDamage=(i,ratio)=>city.damage(i,ratio)
  let container=lab
  container.add(new T.HemisphereLight(0xe1d6ff,0x9d57eb,1.7))
  const light=new T.DirectionalLight(0xffbe86,2)
  light.position.set(4,6,1);container.add(light)
  const sphere=new T.SphereGeometry(1,24,16),cube=new T.BoxGeometry()
  const hoop=new T.TorusGeometry(1,.018,6,80)
  const basic=color=>new T.MeshBasicMaterial({color})
  const theme=basic(0x9866ff)
  const stone=new T.MeshStandardMaterial({color:0x322851})
  const gold=basic(0xffbd67),violet=basic(0xad74ff),ice=basic(0x58ffe2)
  function mesh(geo,mat,p,scale){
    const m=new T.Mesh(geo,mat)
    m.position.copy(p)
    if(typeof scale==='number')m.scale.setScalar(scale)
    else m.scale.copy(scale)
    container.add(m)
    return m
  }
  const ember=fire(T)
  mesh(new T.CylinderGeometry(10,10,.5,80),stone,new V(0,-.25,-4),1)
  world.addBody(new C.Body({shape:new C.Box(new C.Vec3(12,.25,58)),position:new C.Vec3(0,-.25,-42)}))
  for(const r of [1.7,3.5,5.8,9.7])mesh(hoop,theme,new V(0,.012,-4),r).rotation.x=Math.PI/2
  const diadem=new T.Group()
  diadem.position.set(0,3,-16)
  container.add(diadem)
  const rimGeo=new T.TorusGeometry(1,.005,5,96)
  for(const r of [4.7,5.35,5.5]){
    const disc=new T.Mesh(rimGeo,theme);disc.scale.setScalar(r);diadem.add(disc)
  }
  const finial=new T.OctahedronGeometry(.37)
  for(let i=0;i<24;i++){
    const t=i*Math.PI/12
    const stone=new T.Mesh(finial,i%3?theme:gold)
    stone.position.set(5*Math.cos(t),5*Math.sin(t),0)
    stone.rotation.z=t
    stone.scale.set(i%3?.5:1.35,.25,.3);diadem.add(stone)
  }
  const sky=new T.Mesh(new T.SphereGeometry(42,32,16),new T.ShaderMaterial({
    uniforms:{hue:{value:theme.color}},side:T.BackSide,
    vertexShader:`varying vec3 p;
      void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform vec3 hue;varying vec3 p;
      void main(){
        float h=normalize(p).y;
        vec3 col=vec3(.005,.003,.024)+hue*.17*exp(-max(0.,h)*6.);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }))
  container.add(sky)
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,x=Math.cos(a)*10,z=-4+Math.sin(a)*10,y=2+Math.cos(a*8)
    mesh(cube,stone,new V(x,y,z),new V(.72,y*2,.72))
    mesh(finial,gold,new V(x,y*2+.7,z),1)
  }
  const points=Array.from({length:1800},()=>new V().randomDirection().multiplyScalar(23))
  container.add(new T.Points(new T.BufferGeometry().setFromPoints(points),new T.PointsMaterial({size:.05,color:0xffccfc})))
  container=scene
  // A single beacon marks the next incursion, then disappears on arrival.
  const gate=new T.Group()
  const gateLight=new T.MeshBasicMaterial({color:0x6dffec,transparent:true,opacity:.85})
  for(const r of [1.48,1.62]){
    const ring=new T.Mesh(hoop,gateLight)
    ring.scale.setScalar(r)
    gate.add(ring)
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    const marker=new T.Mesh(finial,i%3?gateLight:gold)
    marker.scale.set(i%3?.13:.25,.48,.15)
    marker.position.set(Math.sin(a)*1.55,Math.cos(a)*1.55,0)
    marker.rotation.z=-a
    gate.add(marker)
  }
  scene.add(gate)
  const blocks=[],fires=[],holes=[],waves=[]
  const fight=encounter(T,scene,camera,run,fx,{shatter,announce,play,charge,city})
  const lift=grasp(T,scene,blocks,city,fight,fx,play)
  const practice=location.hash==='#dragon'
  // A cool edge tint recedes as the spell runs out. Keep the center clear for aiming.
  const frost=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,transparent:true,uniforms:{left:{value:0}},
    vertexShader:`varying vec2 v;
      void main(){v=position.xy;gl_Position=vec4(v,0.,1.);}`,
    fragmentShader:`varying vec2 v;uniform float left;
      void main(){
        float edge=smoothstep(.39,1.39,length(v));
        gl_FragColor=vec4(.29,.78,1.,(.07+.45*edge)*smoothstep(0.,.47,left));
      }`
  }))
  frost.visible=false;frost.frustumCulled=false;frost.renderOrder=785
  camera.add(frost)
  const aura=new T.MeshBasicMaterial({color:0xb696ff,transparent:true,opacity:.78,depthTest:false,depthWrite:false})
  const chargeAura=aura.clone()
  chargeAura.color.setHex(0xffbb47)
  const core=basic(0x02000c),charged=basic(0xff7828)
  let notice='',timer=0,restock=0
  function announce(text){
    notice=text;timer=1.55
  }
  const edge=new T.EdgesGeometry(cube)
  const lines=new T.LineBasicMaterial({color:0xffe9bd})
  const mats=[0x8d66dc,0x24869f,0xca5962].map(color=>new T.MeshStandardMaterial({color}))
  function block(p,size,mat,velocity=new V(),heat=0){
    const m=mesh(cube,mat,p,size)
    m.add(new T.LineSegments(edge,lines))
    const body=new C.Body({mass:Math.max(.1,size.x*size.y*size.z),shape:new C.Box(new C.Vec3(size.x/2,size.y/2,size.z/2))})
    body.position.copy(p);body.velocity.copy(velocity)
    world.addBody(body)
    const piece={m,body,heat,mat}
    blocks.push(piece)
    return piece
  }
  const gem=new T.OctahedronGeometry(.64)
  const wingShape=new T.Shape()
  wingShape.moveTo(-.5,.22)
  for(const [x,y] of [[0,.49],[.52,.25],[.31,-.22],[0,-.55],[-.31,-.22]])wingShape.lineTo(x,y)
  wingShape.closePath()
  const wing=new T.ExtrudeGeometry(wingShape,{depth:.62,bevelThickness:.17,bevelSize:.09,bevelSegments:1})
  wing.center()
  const wingEdge=new T.EdgesGeometry(wing)
  const armor=new T.MeshStandardMaterial({color:0x7b70ae,metalness:.35,roughness:.36})
  let elapsed=0
  function release(b){
    b.guard=null
    b.body.type=C.Body.DYNAMIC
    b.body.wakeUp()
  }
  function shatter(group){
    const p=group.core.m.position
    for(const b of blocks)if(b.guard===group){
      release(b)
      b.body.velocity.copy(b.m.position.clone().sub(p).normalize().multiplyScalar(3.3))
      b.body.velocity.y+=2
      b.body.angularVelocity.set(3,Math.random()*5,2)
      if(!run.sandbox)b.fade=2
    }
    if(group.shell)group.shell.visible=false
    fx.emit(p,0x55ffdc,68,.5,4,.052)
    if(run.sandbox&&timer<=0)announce('Core released · Armor down')
  }
  function detach(b){
    if(!b.guard)return
    if(b!==b.guard.core)release(b)
    else if(run.sandbox)shatter(b.guard)
  }
  // Keep fine iris details in one texture shared by all the eyes of each color.
  const irises=new Map()
  function iris(tint){
    if(irises.has(tint))return irises.get(tint)
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=128
    const c=canvas.getContext('2d')
    c.translate(64,64)
    const gradient=c.createRadialGradient(0,0,1,0,0,64)
    for(const [r,color] of [[0,'#fff'],[.34,'#fff'],[.44,'#777'],[.53,'#fff'],[.8,'#aaa'],[1,'#222']])
      gradient.addColorStop(r,color)
    c.fillStyle=gradient;c.fillRect(-64,-64,128,128)
    for(let i=0;i<120;i++){
      c.rotate(Math.PI/60)
      c.fillStyle=i%3?'#ffffff50':'#10073b60'
      c.fillRect(-.85,22+i*17%16,1.7,14+i*31%12)
    }
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    const material=new T.MeshBasicMaterial({map,color:tint.color})
    irises.set(tint,material)
    return material
  }
  const lens=new T.SphereGeometry(1,24,14)
  const {position:verts,uv:lensUV}=lens.attributes
  for(let i=0;i<verts.count;i++)lensUV.setXY(i,.5+.5*verts.getX(i),.5+.5*verts.getY(i))
  const gaze=new V()
  // The original physics sentinels live only in the sandbox.
  function sentinel(x,y,z,tint,phase){
    const size=1,group={x,y,z,phase,size}
    function part(dx,dy,w,h,angle,mat){
      const b=block(new V(x+dx*size,y+dy*size,z),new V(w,h,.42).multiplyScalar(size),mat)
      if(!dx&&dy){b.m.geometry=gem;b.m.clear()}
      b.guard=group
      b.offset={dx:dx*size,dy:dy*size,angle}
      b.body.type=C.Body.KINEMATIC
      b.body.addEventListener('collide',ev=>{
        if(!b.guard||ev.body.type!==C.Body.DYNAMIC)return
        const impact=ev.contact.getImpactVelocityAlongNormal()
        if(impact<4.2)return
        detach(b)
      })
      return b
    }
    const heart=group.core=part(0,0,.74,.74,Math.PI/4,stone)
    heart.m.geometry=sphere
    heart.m.clear()
    heart.m.scale.multiplyScalar(.78)
    const eye=new T.Mesh(lens,iris(tint))
    eye.scale.set(.62,.62,.32);eye.position.z=.96
    const pupil=new T.Mesh(sphere,core)
    pupil.scale.set(.16,.31,.12);pupil.position.z=1.21
    const glint=new T.Mesh(sphere,gold)
    glint.scale.setScalar(.069);glint.position.set(-.14,.15,1.34)
    const crown=new T.Mesh(hoop,tint)
    crown.scale.setScalar(1.19);crown.position.z=.44
    heart.m.add(eye,pupil,glint,crown)
    for(const side of [-1,1]){
      for(let j=0;j<3;j++){
        const feather=part(side*(.84+j*.41),.09+j*.16,.235,1.1-j*.19,-side*(.1+j*.29),armor)
        feather.m.geometry=wing
        feather.m.children[0].geometry=wingEdge
        const tip=new T.Mesh(gem,tint)
        tip.scale.set(.8,.22,.44);tip.position.y=.57
        feather.m.add(tip)
      }
    }
    part(0,.91,.34,.34,Math.PI/4,tint)
    part(0,-.8,.24,.42,0,armor)
    return group
  }
  function hover(b){
    const {x,y,z,phase}=b.guard
    const {dx,dy,angle}=b.offset
    const t=elapsed*1.24+phase
    const flap=Math.sin(t*2.1)*.18
    const yaw=Math.atan2(gaze.x-x,gaze.z-z)
    const goal=new V(x+dx*Math.cos(yaw)+.38*Math.sin(t*.7),
      y+dy+.21*Math.sin(t)+flap*Math.abs(dx),z-dx*Math.sin(yaw)+.24*Math.sin(t*.6))
    b.body.wakeUp()
    b.body.velocity.copy(goal.sub(b.body.position).multiplyScalar(10))
    b.body.quaternion.setFromEuler(0,yaw,angle+Math.sign(dx)*flap)
    b.body.angularVelocity.setZero()
  }
  function remove(list,item){
    if(item.guard)detach(item)
    list.splice(list.indexOf(item),1)
    scene.remove(item.m)
    if(item.body)world.removeBody(item.body)
    for(const h of hands)if(h.grab===item)h.grab=null
  }
  function blast(p,power,damage=20,method='blast',direct){
    if(!run.sandbox&&damage)fight.area(p,power*.72,damage,method,direct)
    const rupture=method==='overload'||method==='fusion'
    if(!run.sandbox)city.blast(p,power*(rupture?.68:.3))
    fx.emit(p,0xff922b,90,.3,power*1.8,.09,.66)
    for(const tilt of [0,Math.PI/2]){
      const m=mesh(hoop,gold,p,.1)
      m.rotation.x=tilt
      waves.push({m,life:.45})
    }
    for(const b of blocks){
      const v=b.m.position.clone().sub(p)
      if(v.length()>power*.72||(!run.sandbox&&b.guard?.core===b))continue
      detach(b)
      v.y+=.6
      b.body.wakeUp()
      b.body.velocity.vadd(v.normalize().multiplyScalar(power),b.body.velocity)
      b.heat=2
    }
  }
  function detonate(hole){
    announce(hole.charge===3?'Overload!':hole.charge?'Charged rupture':'Gravity burst')
    blast(hole.m.position,4.5+hole.charge*1.56,
      hole.fused?50+17*hole.charge:25+hole.charge*23,hole.fused?'fusion':'overload')
    play('break',.73)
    remove(holes,hole)
  }
  function charge(hole,n=1){
    hole.charge=Math.min(3,hole.charge+n)
    if(!run.sandbox&&hole.charge<3)city.blast(hole.m.position,1.4+hole.charge*.36)
    for(let i=0;i<hole.charge;i++)hole.m.children[i].material=chargeAura
    fx.emit(hole.m.position,0xffbb33,46,1.5,-2.5,.07)
    announce('Well charged · '+hole.charge+'/3'+(run.can('slice')?' · Slice to detonate':' · Keep firing'))
    if(hole.charge>=3)detonate(hole)
  }
  function aim(h,list){
    const hit=h.ray.intersectObjects(list.map(o=>o.m),false)[0]
    return list.find(o=>o.m===hit?.object)
  }
  function placement(h,distance){
    const ray=h.ray.ray
    if(distance===4.7&&!run.sandbox){
      const target=fight.active.find(g=>ray.distanceToPoint(g.core.m.position)<g.size+.3)
      if(target)distance=T.MathUtils.clamp(ray.origin.distanceTo(target.core.m.position)-.8,1.65,10)
      else{
        const hit=city.trace(ray,16)
        if(hit)distance=Math.max(1.15,hit.distance-.8)
      }
    }
    const p=ray.at(distance,new V())
    p.y=Math.max(p.y,.65)
    return p
  }
  function bolt(ray,angle,damage,method,power=0){
    const m=ember.create()
    ray.at(.66,m.position)
    m.scale.setScalar(.11+.37*power)
    scene.add(m)
    const v=ray.direction.clone().applyAxisAngle(new V(0,1,0),angle).multiplyScalar(13+power*6)
    if(method==='fire'&&!run.sandbox)fight.lead(ray,m.position,v)
    fires.push({m,v,damage,method,power,life:3})
    if(fires.length>18)remove(fires,fires[0])
  }
  // Five falling fireballs converge on the point under the reticle.
  // Gravity wells can catch them just like a hand-cast shot.
  function starfall(h){
    if(!h||!run.can('starfall')||run.rest)return
    if(run.starfall){announce('Starfall in '+Math.ceil(run.starfall)+'s');return}
    begin()
    const r=h.ray.ray
    const target=fight.active.find(g=>r.distanceToPoint(g.display.position)<g.size+.42)
    const center=target?.display.position.clone()||placement(h,4.7)
    for(let i=0;i<5;i++){
      const a=i*2.4,dx=Math.sin(a),dz=Math.cos(a)
      const p=center.clone().addScaledVector(new V(dx,0,dz),i?2.25:0)
      const m=ember.create()
      m.position.copy(p).add(new V(dx*2,11+i*3.8,dz*2))
      m.scale.setScalar(i?.37:.68)
      scene.add(m)
      const v=p.clone().sub(m.position).setLength(21)
      fires.push({m,v,damage:44,method:'starfall',power:1,stop:p.y,life:3})
    }
    const ring=mesh(hoop,gold,center,.16)
    ring.position.y=.075
    ring.rotation.x=-Math.PI/2
    waves.push({m:ring,life:.48})
    run.starfall=run.sandbox?1.5:9
    play('ward',.72)
    announce('Starfall')
  }
  function cast(h,fused=false){
    if(!run.spellSlots.includes(h.spell))return
    const ray=h.ray.ray
    if(h.spell===0){
      play('cast',.65)
      if(holes.length===3)detonate(holes[0])
      const m=mesh(sphere,core,placement(h,4.7),.43)
      for(const tilt of [.35,1.25,2.15]){
        const ring=new T.Mesh(hoop,aura)
        ring.renderOrder=5;ring.scale.setScalar(1.6);ring.rotation.x=tilt;m.add(ring)
      }
      const hole={m,charge:0,life:run.sandbox?18:8,fused}
      holes.push(hole)
      announce('Feed the well a charged fireball')
    }else if(h.spell===1){
      const power=h.power,damage=Math.round(23+power*57)
      play('cast',1.14-power*.46)
      bolt(ray,0,damage,'fire',power)
    }else{
      play('cast',1.6)
      h.flash=.14
      if(fight.intercept(ray))return
      // A well remains sliceable through the debris orbiting it.
      const hit=h.ray.intersectObjects(holes.map(o=>o.m),false)[0] ||
        h.ray.intersectObjects([...fires,...blocks].map(o=>o.m),false)[0]
      const hole=holes.find(o=>o.m===hit?.object)
      if(hole)return detonate(hole)
      if(fight.blade(ray,39))return
      if(!hit){
        if(!run.sandbox)city.cut(ray)
        return
      }
      const fire=fires.find(o=>o.m===hit.object)
      if(fire){blast(hit.point,6);remove(fires,fire);return}
      const b=blocks.find(o=>o.m===hit.object)
      if(b.guard)fight.hurt(b.guard,19,'blade')
      if(!run.sandbox&&b.guard?.core===b)return
      const hot=b.heat>0
      fx.emit(hit.point,hot?0xff7a11:0x57ffdb,42,.08,5,.055)
      const size=b.m.scale.clone()
      const axis=size.x>=size.y&&size.x>=size.z?'x':size.y>=size.z?'y':'z'
      if(size[axis]<.25||blocks.length>=85)return
      size[axis]/=2
      remove(blocks,b)
      for(const sign of [-1,1]){
        const offset=new V()
        offset[axis]=sign
        offset.applyQuaternion(b.m.quaternion)
        const shard=block(b.m.position.clone().addScaledVector(offset,size[axis]/2),size,b.mat,
          new V().copy(b.body.velocity).addScaledVector(offset,hot?8:2),b.heat)
        shard.body.quaternion.copy(b.body.quaternion)
        shard.body.angularVelocity.copy(b.body.angularVelocity)
        if(hot){
          announce('Molten split · Impact ignites nearby blocks')
          shard.fuse=1.5
          shard.body.addEventListener('collide',e=>{
            if(shard.fuse>0&&e.contact.getImpactVelocityAlongNormal()>2)shard.ignite=true
          })
        }
      }
    }
  }
  // The first room teaches aiming on live targets. Four small arcs mark
  // the creature under the player's pointer without obscuring its center.
  const focus=new T.Group()
  const reticle=new T.TorusGeometry(1,.018,5,18,.46)
  for(let j=0;j<4;j++){
    const arc=new T.Mesh(reticle,ice)
    arc.rotation.z=j*Math.PI/2-.23
    focus.add(arc)
  }
  scene.add(focus)
  focus.visible=false
  function lesson(xr){
    const held=hands.find(h=>h.fireball.visible)
    let target
    for(const h of held?[held]:xr?hands:[hands[0]]){
      if(xr&&!h.source)continue
      target=fight.active.find(g=>h.ray.ray.distanceToPoint(g.display.position)<g.size*.68+.18)
      if(target)break
    }
    if(target){
      focus.visible=true
      focus.position.copy(target.display.position)
      focus.lookAt(gaze)
      focus.scale.setScalar(target.size*(1.24+.045*Math.sin(elapsed*4)))
      for(const arc of focus.children)arc.material=held?gold:ice
    }
    if(fires.some(f=>f.life>2.48)&&!held)return 'Aim for a creature to start'
    if(held)return !target?'Keep holding and aim at a creature':held.power===1?'Full charge   ·   Release to fire':'Hold to grow the fireball   ·   Release to fire'
    if(!target)return xr?'Point either hand at a creature':'Move the crosshair onto a creature'
    return 'Defend '+run.site.name+'   ·   Hold '+(xr?'the trigger':'the mouse button')+' to charge Fire'
  }
  const names=['Gravity well','Fire','Slice']
  hands.forEach(h=>{
    h.spell=1;h.flash=0
    h.orb=mesh(sphere,violet,new V(),.026)
    h.fireball=ember.create(true)
    scene.add(h.fireball)
    h.beam=mesh(cube,ice,new V(),1)
  })
  function formation(){
    sentinel(0,1.57,-4.9,ice,0)
    sentinel(-3.9,2.65,-6.7,gold,2)
    sentinel(3.9,2.65,-6.7,violet,4)
    for(const x of [-3.6,3.6]){
      for(const dx of [-.7,.7])block(new V(x+dx,.43,-6.7),new V(.46,.85,.7),mats[1])
      block(new V(x,1.1,-6.7),new V(2,.45,.75),mats[0])
    }
  }
  let armed=false,separated=false,keyboardFusion=false,toggle=false,modeHeld=false,warpHeld=false,freezeHeld=false,starHeld=false
  const buttons=h=>h.source?.gamepad?.buttons
  const pressed=(side,i)=>hands.some(h=>h.source?.handedness===side&&buttons(h)?.[i]?.pressed)
  const modal=()=>run.phase==='lost'||run.phase==='won'
  const startingSpell=side=>side==='left'&&run.can('well')?0:1
  function resetScene(advance=false){
    ui.hide()
    focus.visible=false
    lift.clear()
    if(!advance){fight.clear();fx.clear()}
    frost.visible=false
    armed=separated=keyboardFusion=false
    timer=restock=elapsed=0
    world.gravity.y=-6
    for(const b of blocks)b.guard=null
    for(const list of [blocks,holes,fires,waves])while(list.length)remove(list,list[0])
    run.site=city.sites[run.level]
    for(const h of hands){
      if(run.phase==='travel'&&run.number===2)h.spell=startingSpell(h.side)
      h.grab=null
      h.pulling=h.grip
      h.cycle=buttons(h)?.[4]?.pressed
      h.holdSpell=h.squeeze=0
      h.lock=h.held
      h.tap=false
      h.fireball.visible=false
      h.flash=h.buffer=h.windup=h.power=0
      h.timers=[0,0,0]
    }
    theme.color.setHex(run.stage.hue)
    gate.visible=run.phase==='travel'
    gate.position.set(0,1.55,run.site.z)
    if(run.sandbox)formation()
    else if(!gate.visible){city.activate(run.level);fight.begin()}
    if(button)button.textContent=run.sandbox?'City':'Sandbox'
  }
  function reset(){
    lift.clear()
    if(!hands.some(h=>h.source))camera.rotation.set(0,0,0)
    run.reset(run.sandbox,practice)
    move.reset()
    city.reset()
    city.root.visible=!run.sandbox
    lab.visible=run.sandbox
    scene.fog=run.sandbox?labFog:cityFog
    scene.background.setHex(run.sandbox?0x100a29:0xf6c5a8)
    for(const h of hands){
      h.side=h.source?.handedness
      h.spell=startingSpell(h.side)
    }
    resetScene()
    if(run.practice)rig.position.z=run.site.z
  }
  function travel(){
    if(!run.level){city.reset();rig.position.z=16}
    resetScene(true)
    play('ward',1.2)
  }
  function switchMode(){
    run.sandbox=!run.sandbox
    reset()
  }
  function begin(){
    if(run.practice&&run.phase==='ready')run.phase='fight'
  }
  function freeze(){
    if(!run.can('freeze')||run.frozen)return
    if(run.recharge){announce('Time Freeze in '+Math.ceil(run.recharge)+'s');return}
    begin()
    if(!run.freeze())return
    play('ward',.52)
    fx.emit(gaze,0xa6eaff,62,1.6,2.3,.045,.42)
  }
  // Two different spell orbs meet, then separate to release a combined cast.
  function fuse(h,a,b){
    if(run.guard||a===b||!run.spellSlots.includes(a)||!run.spellSlots.includes(b))return
    if(run.fusion>0){announce('Fusion ready in '+Math.ceil(run.fusion)+'s');return}
    begin()
    if(!run.sandbox)run.fusion=3.6
    const pair=a+b
    if(pair===1){
      cast({...h,spell:0},true)
      const well=holes.at(-1)
      well.charge=2
      well.m.children.slice(0,2).forEach(r=>r.material=chargeAura)
      announce('Solar well · One more fireball to overload')
    }else if(pair===2){
      const p=placement(h,4.7)
      fx.emit(p,0x83fffd,130,4,-5,.08)
      for(const b of blocks){
        if(b.m.position.distanceTo(p)>3.6||(!run.sandbox&&b.guard?.core===b))continue
        detach(b)
        b.body.velocity.copy(p.clone().sub(b.m.position).multiplyScalar(4))
        b.body.angularVelocity.set(0,8,3)
      }
      cast({...h,spell:0},true)
      holes.at(-1).life=1.2
      announce('Implosion · Collapse and release')
    }else{
      play('cast',.86)
      for(let i=-2;i<=2;i++)bolt(h.ray.ray,i*.17,32,'fusion')
      announce('Fire fan')
    }
  }
  function grab(h,dt){
    if(!h.grab&&!h.pulling){
      const well=aim(h,holes)
      const choice=!run.sandbox&&!well&&lift.target(h.ray.ray)
      if(choice){
        begin()
        h.pulling=true
        lift.take(h,choice)
        return
      }
      const target=well||aim(h,blocks)
      if(!target||target.guard?.captive||hands.some(o=>o.grab===target))return
      begin()
      h.pulling=true
      if(target.guard&&!run.sandbox){
        const g=target.guard
        fight.hurt(g,g.core===target?24:16,'pull')
        if(target.guard&&g.core===target)return
      }
      h.grab=target
      detach(target)
    }
    if(!h.grab)return
    if(!h.grab.body)h.grab.m.position.lerp(placement(h,4.7),1-Math.exp(-dt*12))
    else{
      const b=h.grab.body
      b.wakeUp()
      b.velocity.copy(h.ray.ray.at(2.6,new V()).sub(b.position).multiplyScalar(8).clampLength(0,14))
    }
  }
  function castInput(h,dt,xr){
    for(let j=0;j<3;j++)h.timers[j]-=dt
    h.flash-=dt
    if(!h.held)h.lock=false
    h.fireball.visible=false
    if(run.guard||h.lock){h.buffer=h.windup=h.power=0;return}
    // Fire casts on release. Each hand can store its own full charge.
    // The tap flag also catches a press and release between two frames.
    if(h.spell===1){
      if(h.held){
        h.windup+=dt
        if(h.power<1&&h.windup>=1.4)play('ward',1.4)
        h.power=T.MathUtils.clamp((h.windup-.12)/1.28,0,1)
        ember.hold(h,xr,camera,dt)
        return
      }
      if(h.windup||h.tap)h.buffer=.16
      h.windup=0
    }else if(h.tap)h.buffer=.15
    if(h.timers[h.spell]<=0&&(h.buffer>0||h.held)){
      begin()
      cast(h)
      h.buffer=h.power=0
      h.timers[h.spell]=run.sandbox?.22:[1.22,.3,.32][h.spell]
      h.lock=h.spell!==1
    }else if((h.buffer-=dt)<=0)h.power=0
  }
  function controls(dt,keys,xr){
    ember.step(dt)
    const stop=keys.has('KeyQ')
    if(stop&&!freezeHeld)freeze()
    freezeHeld=stop
    const caster=xr?hands.find(h=>h.source?.handedness==='right'):hands[0]
    if(keys.has('KeyR')&&!starHeld)starfall(caster)
    starHeld=keys.has('KeyR')
    // Right grip is still a quick Warp on tap. Holding either grip lifts.
    let tapWarp=false
    if(xr&&caster&&!run.sandbox&&run.can('warp')){
      if(caster.grip&&!caster.pulling&&!caster.load){
        if(caster.squeeze||!aim(caster,holes)&&lift.target(caster.ray.ray)?.enemy)caster.squeeze+=dt
      }else{
        tapWarp=!caster.grip&&caster.squeeze>0&&caster.squeeze<.18
        caster.squeeze=0
      }
    }
    const warp=!run.sandbox&&run.can('warp')&&caster&&(xr?tapWarp:keys.has('KeyE'))
    if(warp&&!warpHeld&&!run.guard&&run.phase!=='travel'){
      if(run.warp>0)announce('Warp ready in '+Math.ceil(run.warp)+'s')
      else{
        begin()
        if(fight.warp(caster.ray.ray)){
          run.warp=3.2
          play('cast',.75)
        }else announce('Aim Warp at a smaller enemy')
      }
    }
    warpHeld=warp
    const digit=[0,1,2].find(i=>keys.has('Digit'+(i+1)))
    const combo=keys.has('KeyF')&&digit!==undefined
    if(combo&&!keyboardFusion&&digit!==hands[0].spell)fuse(hands[0],hands[0].spell,digit)
    keyboardFusion=combo
    const low=run.sandbox&&(keys.has('KeyL')||pressed('right',5))
    if(low&&!toggle){
      world.gravity.y=world.gravity.y===-6?-.5:-6
      blocks.forEach(b=>b.body.wakeUp())
    }
    toggle=low
    for(const [i,h] of hands.entries()){
      const show=xr&&h.source&&h.controller.visible
      if(xr?!show:i){
        if(h.load)lift.release(h)
        h.fireball.visible=h.orb.visible=h.beam.visible=false
        h.squeeze=h.power=h.windup=h.buffer=0
        continue
      }
      if(xr&&h.side!==h.source.handedness){
        h.side=h.source.handedness
        h.spell=startingSpell(h.side)
      }
      const prev=h.spell
      const cycle=buttons(h)?.[4]?.pressed
      const slots=run.spellSlots
      let change=cycle&&!h.cycle
      if(xr&&run.can(h.side==='left'?'freeze':'starfall')){
        // A tap changes spells. A hold activates that hand's special.
        if(change)h.holdSpell=.001
        change=!cycle&&h.holdSpell>0
        if(!cycle)h.holdSpell=0
        else if(h.holdSpell>0&&(h.holdSpell+=dt)>=.32){
          h.holdSpell=0
          if(h.side==='left')freeze()
          else starfall(h)
        }
      }
      if(change)h.spell=slots[(slots.indexOf(h.spell)+1)%slots.length]
      h.cycle=cycle
      if(!combo&&slots.includes(digit))h.spell=digit
      if(h.spell!==prev){
        h.windup=h.power=h.buffer=0
        announce(names[h.spell])
      }
      const ray=h.ray.ray
      h.orb.visible=xr
      h.orb.material=[violet,gold,ice][h.spell]
      ray.at(.15,h.orb.position)
      const grip=xr?h.grip:keys.has('KeyG')
      if(run.can('grab')&&!run.guard&&grip){
        if(!h.squeeze||h.squeeze>=.18)grab(h,dt)
      }else{
        if(h.load)lift.release(h)
        h.grab=null;h.pulling=false
      }
      if(h.load){
        h.windup=h.power=h.buffer=0
        h.fireball.visible=false
        if(h.tap||h.held&&!h.lock){lift.release(h,true);h.lock=true}
        if(!h.held)h.lock=false
      }else castInput(h,dt,xr)
      if(h.fireball.visible)h.orb.visible=false
      h.tap=false
      h.beam.visible=xr||h.flash>0
      h.beam.material=h.load?ice:h.orb.material
      const width=h.flash>0?.045:.004
      h.beam.scale.set(width,width,9)
      ray.at(4.7,h.beam.position)
      h.beam.lookAt(ray.origin)
    }
    lift.step(dt)
    const [a,b]=hands
    if(xr&&!run.guard&&!run.fusion&&a.orb.visible&&b.orb.visible&&a.spell!==b.spell&&!a.held&&!b.held&&!a.grip&&!b.grip){
      const gap=a.orb.position.distanceTo(b.orb.position)
      if(gap>.33)separated=true
      if(gap<.17&&separated&&!armed){
        armed=true
        announce('Fusion ready · Pull apart')
        fx.emit(a.orb.position,0xffde83,35,.04,.26,.01)
      }else if(armed&&gap>.38){
        armed=false
        fuse(a.source.handedness==='right'?a:b,a.spell,b.spell)
      }
    }else armed=separated=false
  }
  function physics(dt){
    if(!run.frozen)for(const b of blocks)if(b.guard&&!b.guard.captive)hover(b)
    for(const hole of [...holes]){
      hole.life-=dt
      hole.m.rotation.z+=dt*(1+hole.charge)
      hole.m.scale.setScalar(.43+.12*hole.charge+.025*Math.sin(hole.life*(6+hole.charge*5)))
      if(hole.charge)fx.emit(hole.m.position,0xffaa25,2,1,-1.4,.05,.55)
      if(hole.life<0){detonate(hole);continue}
      for(const o of [...blocks,...fires]){
        const delta=hole.m.position.clone().sub(o.m.position)
        const r=delta.length()
        if(r>8||o.guard?.captive||(!run.sandbox&&o.guard?.core===o))continue
        if(o.guard&&r<2.9)detach(o)
        if(!o.body&&r<1.15){
          remove(fires,o)
          charge(hole,1+Math.floor(o.power*2))
          if(hole.charge===3)break
          continue
        }
        const v=o.body?.velocity||o.v
        o.body?.wakeUp()
        const pull=delta.normalize().multiplyScalar(dt*100/(1+r*r))
        v.x+=pull.x+pull.z*.38;v.y+=pull.y;v.z+=pull.z-pull.x*.38
      }
    }
    for(const f of [...fires]){
      const p=f.m.position,from=p.clone()
      fx.emit(p,0xff6c1f,6,.12+.31*f.power,.75,.075+.16*f.power,.33)
      p.addScaledVector(f.v,dt)
      f.m.lookAt(p.clone().add(f.v))
      f.life-=dt
      if(f.life<0){remove(fires,f);continue}
      if(f.method==='starfall'&&p.y<=f.stop){
        blast(p,5.1,f.damage,f.method)
        play('break',.81)
        remove(fires,f)
        continue
      }
      // Aimed shots pass through orbiting debris. Near misses still ignite blocks.
      if(holes.some(o=>{
        const to=o.m.position.clone().sub(p)
        return to.length()<1.15||(to.dot(f.v)>0&&to.cross(f.v).length()<1.15*f.v.length())
      }))continue
      const hit=fight.projectile(from,p,f.damage,f.method,f.power)
      if(hit){
        blast(p,2.25+2.4*f.power,Math.round(f.damage*f.power*.38),f.method,hit)
        remove(fires,f)
      }else if(p.y<0||blocks.some(b=>(run.sandbox||b.guard)&&b.m.position.distanceTo(p)<.15+b.m.scale.length()*.36)){
        blast(p,4+3*f.power,f.damage*.55,f.method)
        remove(fires,f)
      }else if(!run.sandbox){
        const impact=city.contact(from,p)
        if(impact){
          blast(impact,4+3*f.power,f.damage*.55,f.method)
          remove(fires,f)
        }
      }
    }
    for(const w of [...waves]){
      w.m.scale.addScalar(dt*9);w.life-=dt
      if(w.life<=0)remove(waves,w)
    }
    if(run.frozen)return
    world.step(1/90,dt,8)
    for(const b of [...blocks]){
      b.m.position.copy(b.body.position);b.m.quaternion.copy(b.body.quaternion)
      if(b.ignite){
        b.ignite=false;b.fuse=0
        blast(b.m.position,3)
      }
      if(b.fuse>0)b.fuse-=dt
      b.heat-=dt
      b.m.material=b.fuse>0?charged:b.heat>0?gold:b.mat
      if(b.m.position.y < -6||b.fade&&(b.fade-=dt)<=0)remove(blocks,b)
    }
    if(run.sandbox){
      restock=blocks.some(b=>b.guard?.core===b)?0:restock+dt
      if(restock>2.5){resetScene();announce('Sentinels returning')}
    }
  }
  function help(xr){
    const rows=[
      run.sandbox?[xr?'Trigger':'Left click','Hold Fire to charge • Release to shoot']:
        [xr?'Left / right stick':'WASD • Right drag','Walk / turn'+(run.can('blink')?(xr?' • Y to blink':' • Shift to blink'):'')]
    ]
    if(!run.can('well')){
      rows.push([xr?'Either trigger':'Left click','Tap for Fire • Hold to charge'],
        ['Orange shots','Shoot them to protect the shop'],
        ['Red shots','Step aside to dodge'])
    }else{
      rows.push(xr?['Trigger • A / X','Cast • Tap A/X to switch spells']:
        [run.can('slice')?'Click • 1 / 2 / 3':'Click • 1 / 2','Cast • Well / Fire'+(run.can('slice')?' / Slice':'')])
      if(run.sandbox)rows.push([xr?'Either grip':'G','Pull armor or wells'])
      else{
        rows.push(run.can('ward')?[xr?'B':'Space','Guard • Tap at impact to reflect']:
          ['Gravity Well','Three taps or one full charge'])
        rows.push([xr?'Hold either grip':'Hold G','Grab car or foe • Release to throw'],
          [xr?'Grip + trigger':'G + click','Crush the held target'])
        if(run.can('warp'))rows.push([xr?'Tap right grip':'E','Warp an enemy into another'])
      }
      if(!run.sandbox)rows.push([xr?'Hold trigger':'Hold click','Charge Fire • Release to shoot'])
      rows.push(xr?['Fuse spells','Touch different orbs, then pull apart']:['F + number','Fuse with another spell'])
      if(run.can('freeze'))rows.push([xr?'Hold X':'Q','Freeze time • 4 seconds'])
      if(run.can('starfall'))rows.push([xr?'Hold A':'R','Call down Starfall'])
    }
    if(run.can('well'))rows.push(xr?['Left stick click',run.sandbox?'Return to city • B for low gravity':'Switch to sandbox']:
      [run.sandbox?'M • L':'M',run.sandbox?'Return to city • Low gravity':'Switch to sandbox'])
    return rows
  }
  return {
    reset,switchMode,run,targets:fight.active,
    pause(){
      focus.visible=false
      ui.hide()
      move.hide()
      for(const h of hands){
        h.fireball.visible=h.beam.visible=h.orb.visible=false
        h.windup=h.power=h.buffer=0
      }
    },
    get dialog(){return modal()},
    directStart:true,
    get intro(){return !run.sandbox&&run.number===1},
    get teaching(){return this.intro&&run.phase==='ready'},
    title:'Riftbound',
    get controls(){return help(true)},
    get mouse(){return help(false)},
    desktop:'WASD walk · Right drag to look · H controls',
    vr:'Trigger to cast · Tap right stick for controls · Hold it to exit',
    step(dt,pos,forward,keys,xr){
      focus.visible=false
      const mode=keys.has('KeyM')||pressed('left',3)
      if(mode&&!modeHeld)switchMode()
      modeHeld=mode
      if(modal()){
        move.hide()
        fx.step(dt)
        fight.fall(dt)
        city.step(dt,pos)
        run.delay-=dt
        // Let the dragon fall before showing practice results.
        if(run.phase!=='lost'&&run.delay>-.9){
          world.step(1/90,dt,8)
          for(const b of blocks){
            b.m.position.copy(b.body.position)
            b.m.quaternion.copy(b.body.quaternion)
          }
        }
        if(run.delay>.21)return ''
        const action=ui.dialog(xr,hands,keys)
        if(action==='endless'){run.advance();travel()}
        else if(action==='reset')reset()
        return ''
      }
      const stopped=run.frozen,charging=run.recharge,stars=run.starfall
      timer-=dt
      fx.step(dt)
      run.tick(dt,keys.has('Space')||pressed('right',5))
      if(stopped&&!run.frozen)play('ward',1.45)
      if(charging&&!run.recharge)announce('Time Freeze ready')
      if(stars&&!run.starfall&&!run.sandbox)announce('Starfall ready   ·   '+(xr?'Hold A':'R'))
      const worldDt=run.frozen?0:dt
      elapsed+=worldDt
      diadem.rotation.z+=worldDt*.047
      if(!run.sandbox){
        move.step(dt,pos,forward,keys,xr)
        city.step(worldDt,pos,holes,fight.active)
        if(run.phase==='travel'){
          fight.fall(dt)
          gate.rotation.z+=dt*.73
          if(pos.z<=run.site.z+2.5){
            run.phase='fight'
            gate.visible=false
            city.activate(run.level)
            fight.begin()
            announce(run.level===4?(xr?'Hold A':'R')+' to call down Starfall':
              run.level===3?(xr?'Tap right grip':'E')+' to Warp one enemy into another':'Defend '+run.site.name)
          }
        }
      }
      gaze.copy(pos)
      controls(dt,keys,xr)
      physics(dt)
      if(run.phase==='fight'||run.phase==='ready'){
        fight.tick(dt,pos,holes)
        // A clear leads straight to the next ring. No input is consumed.
        if(run.phase==='travel')travel()
      }
      frost.visible=run.frozen>0&&!modal()
      frost.material.uniforms.left.value=run.frozen
      if(modal()){
        lift.clear()
        ui.hide()
        // Suppress lingering shots and beams behind the results.
        for(const list of [waves,fires,holes])for(const o of list)o.m.visible=false
        for(const h of hands){
          h.fireball.visible=h.beam.visible=h.orb.visible=false
          h.windup=h.power=h.buffer=0
        }
        move.hide()
        return ''
      }
      const boss=fight.active.find(g=>g.boss)
      ui.stats(xr,boss,elapsed)
      if(run.rest)return run.bossWave?enemies[run.stage.boss].name+' incoming   ·   '+run.bossHP+' HP':
        'Wave '+run.wave+' clear   ·   Wave '+(run.wave+1)+' incoming'
      const freezeKey=xr?'Hold X':'Q'
      if(hands.some(h=>h.load)&&!run.frozen)return (xr?'Trigger':'Click')+' to crush   ·   Release to throw'
      if(run.frozen)return 'Time frozen   ·   '+run.frozen.toFixed(1)+' s'
      if(!run.practice&&run.phase==='ready')return lesson(xr)
      if(hands.some(h=>h.fireball.visible)&&run.phase==='ready')return 'Release to launch the fireball'
      if(run.practice&&run.phase==='ready')return 'Ashwing   ·   '+(xr?'Hold A':'R')+' for Starfall   ·   '+freezeKey+' to freeze time'
      if(run.phase==='travel'){
        const d=Math.max(0,Math.ceil(pos.z-run.site.z))
        const dir=forward.z<-.7?'':forward.x>0?'Turn left  ·  ':'Turn right  ·  '
        const travel=xr?'Left stick to walk or Y to blink':'W to walk or Shift to blink'
        const lesson=[
          '',xr?'Left well · Right Fire · Y blink':'1 Well · 2 Fire · Shift blink',
          (xr?'B':'Space')+' to guard · '+freezeKey+' to freeze time',
          (xr?'A or X':'3')+' to select Slice · Cut a well to detonate',
          (xr?'Hold A':'R')+' for Starfall · Aim at a group'
        ][run.level]
        const hint=run.lap>1?'Endless · '+travel:
          run.number===2&&elapsed>4&&elapsed<7?(xr?'Hold a grip':'Hold G')+' to grab a car · Release to throw':
          elapsed<4&&lesson?lesson:travel
        return dir+run.site.name+'   ·   '+d+' m   ·   '+hint
      }
      if(run.threat){
        const to=run.site.target.clone().sub(pos).normalize()
        const left=to.x*forward.z-to.z*forward.x>0
        const tip=!run.can('ward')?'Shoot the orange attack to save '+run.site.name:
          to.dot(forward)<=.5?'Face '+run.site.name+' and hold '+(xr?'B':'Space'):run.guard?'Guarding '+run.site.name:run.site.name+'   ·   Hold '+(xr?'B':'Space')+' to guard'
        return left?'← '+tip:tip+' →'
      }
      if(run.number===1&&run.dodge)return (xr?'Move the left stick':'Use A or D')+' to dodge the red shot'
      if(run.damageTime>0)return run.site.name+'   ·   '+(run.integrity?run.integrity+'% intact':'Destroyed')
      if(run.broken)return 'Release your shield to recharge'
      if(timer>0)return notice
      if(run.sandbox)return 'Sandbox   ·   '+(world.gravity.y===-6?'Normal':'Low')+' gravity'
      return ''
    }
  }
}
