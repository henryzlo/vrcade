import {district} from './district.js'
import {mobility} from './mobility.js'
import {Run} from './run.js'
import {encounter} from './encounter.js'
import {cues,labUI} from './lab-ui.js'
import {sparks} from './sparks.js'
import * as C from 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js'

export function start(T,scene,rig,hands,camera=new T.PerspectiveCamera()){
  const run=new Run(),play=cues(),ui=labUI(T,camera,run,play)
  const button=document.querySelector('#switch')
  const fx=sparks(T,scene)
  const V=T.Vector3
  const world=new C.World({gravity:new C.Vec3(0,-6,0),allowSleep:true})
  world.defaultContactMaterial.restitution=.25
  const lab=new T.Group(),labFog=new T.FogExp2(0x201044,.045)
  const cityFog=new T.FogExp2(0xf0c5aa,.0096)
  scene.background=new T.Color(0x100a29)
  scene.add(lab)
  const city=district(T,scene,fx,play),move=mobility(T,scene,rig,camera,hands,run,fx)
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
  const flame=new T.MeshBasicMaterial({color:0xff4819,transparent:true,opacity:.45})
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
  const fight=encounter(T,scene,camera,run,fx,{spawn:sentinel,shatter,announce,play,charge,city})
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
  const shieldMat=new T.MeshBasicMaterial({color:0x498aff,transparent:true,opacity:.23,wireframe:true})
  const shieldGeo=new T.IcosahedronGeometry(1,1)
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
  function sentinel(x,y,z,tint,phase,kind='e'){
    const size=kind==='b'?1.52:kind==='m'?1.28:kind==='s'?.72:1
    const group={x,y,z,phase,kind,size}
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
        if(!run.sandbox&&elapsed>(group.lastImpact||0)){
          group.lastImpact=elapsed+.42
          fight.hurt(group,Math.min(36,impact*2),'throw')
        }
        detach(b)
      })
      return b
    }
    const heart=group.core=part(0,0,.74,.74,Math.PI/4,stone)
    heart.m.geometry=sphere
    heart.m.clear()
    heart.m.scale.multiplyScalar(.78)
    const eye=new T.Mesh(lens,kind==='h'?tint:iris(tint))
    eye.scale.set(.62,.62,.32);eye.position.z=.96
    const pupil=new T.Mesh(sphere,core)
    pupil.scale.set(.16,.31,.12);pupil.position.z=1.21
    const glint=new T.Mesh(sphere,gold)
    glint.scale.setScalar(.069);glint.position.set(-.14,.15,1.34)
    const crown=new T.Mesh(hoop,tint)
    crown.scale.setScalar(1.19);crown.position.z=.44
    heart.m.add(eye,pupil,glint,crown)
    if('abm'.includes(kind)){
      group.shell=new T.Mesh(shieldGeo,shieldMat)
      group.shell.scale.setScalar(kind==='b'?2.55:1.86)
      heart.m.add(group.shell)
    }
    if(kind==='h'){
      pupil.visible=glint.visible=false
      for(let i=0;i<2;i++){
        const bar=new T.Mesh(cube,core);bar.scale.set(.17,.71,.1)
        bar.rotation.z=i*Math.PI/2;bar.position.z=1.28;eye.rotation.z=-Math.PI/4
        heart.m.add(bar)
      }
    }
    const wings={s:1,e:3,a:2,h:2,m:3,b:4}[kind]
    for(const side of [-1,1]){
      for(let j=0;j<wings;j++){
        const plated=kind==='a',tall=kind==='b'
        const feather=part(side*(.84+j*(plated?.58:.41)),.09+j*.16,plated?.49:.235,
          (tall?1.52:plated?1.35:1.1)-j*.19,-side*(plated?.1:.29),armor)
        feather.m.geometry=wing
        feather.m.children[0].geometry=wingEdge
        const tip=new T.Mesh(gem,tint)
        tip.scale.set(.8,.22,.44);tip.position.y=.57
        feather.m.add(tip)
      }
      if(kind==='b')part(side*.46,1.03,.33,.71,-side*.34,gold)
    }
    if(kind!=='s')part(0,kind==='b'?1.17:.91,.34,kind==='b'?.94:.34,Math.PI/4,tint)
    part(0,-.8,.24,.42,0,kind==='s'?tint:armor)
    return group
  }
  function hover(b){
    const {x,y,z,phase,kind,pull}=b.guard
    const {dx,dy,angle}=b.offset
    const t=elapsed*(kind==='s'?2.6:1.24)+phase
    const flap=Math.sin(t*2.1)*.18
    const yaw=Math.atan2(gaze.x-x,gaze.z-z)
    const goal=new V(x+dx*Math.cos(yaw)+(kind==='s'?.96:.38)*Math.sin(t*.7),
      y+dy+.21*Math.sin(t)+flap*Math.abs(dx),z-dx*Math.sin(yaw)+.24*Math.sin(t*.6))
    if(pull)goal.add(pull)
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
  function blast(p,power,damage=20,method='blast'){
    if(!run.sandbox&&damage)fight.area(p,power*.72,damage,method)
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
    const boost=hole.fused&&run.has('fusion')?2:1
    blast(hole.m.position,(4.5+hole.charge*1.56)*(run.has('solar')?1.4:1),
      (hole.fused?50+17*hole.charge:25+hole.charge*23)*boost,hole.fused?'fusion':'overload')
    if(run.has('nova')&&hole.charge===3){
      for(const g of fight.active){
        const p=hole.m.position,d=g.core.m.position.clone().sub(p).normalize()
        bolt(new T.Ray(p,d),0,36,'overload')
      }
    }
    play('break',.73)
    remove(holes,hole)
  }
  function charge(hole){
    hole.charge++
    if(!run.sandbox&&hole.charge<3)city.blast(hole.m.position,1.4+hole.charge*.36)
    hole.m.children[hole.charge-1].material=chargeAura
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
  function bolt(ray,angle,damage,method){
    const m=mesh(sphere,gold,ray.at(.66,new V()),.11)
    const glow=new T.Mesh(sphere,flame)
    glow.scale.set(1.3,1.3,2.1)
    m.add(glow)
    const v=ray.direction.clone().applyAxisAngle(new V(0,1,0),angle).multiplyScalar(13)
    if(method==='fire'&&!run.sandbox)fight.lead(ray,m.position,v)
    fires.push({m,v,damage,method,life:3})
    if(fires.length>18)remove(fires,fires[0])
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
      if(run.has('solar'))charge(hole)
      else announce('Feed the well fire · 0/3')
    }else if(h.spell===1){
      play('cast',1.14)
      bolt(ray,0,23,'fire')
      if(run.has('fork'))for(const side of [-1,1])bolt(ray,.145*side,12,'scatter')
    }else{
      play('cast',1.6)
      h.flash=.14
      if(fight.intercept(ray))return
      // A well remains sliceable through the debris orbiting it.
      const hit=h.ray.intersectObjects(holes.map(o=>o.m),false)[0] ||
        h.ray.intersectObjects([...fires,...blocks].map(o=>o.m),false)[0]
      const hole=holes.find(o=>o.m===hit?.object)
      if(hole)return detonate(hole)
      if(fight.blade(ray,run.has('blade')?45:33))return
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
  const names=['Gravity well','Fire','Slice']
  hands.forEach(h=>{
    h.spell=1;h.flash=0
    h.orb=mesh(sphere,violet,new V(),.026)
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
  let armed=false,separated=false,keyboardFusion=false,toggle=false,modeHeld=false,warpHeld=false
  const buttons=h=>h.source?.gamepad?.buttons
  const pressed=(side,i)=>hands.some(h=>h.source?.handedness===side&&buttons(h)?.[i]?.pressed)
  const modal=()=>['draft','lost','won'].includes(run.phase)
  const startingSpell=side=>side==='left'&&run.can('well')?0:1
  function resetScene(){
    fight.clear()
    fx.clear()
    armed=separated=keyboardFusion=false
    timer=restock=elapsed=0
    world.gravity.y=-6
    for(const b of blocks)b.guard=null
    for(const list of [blocks,holes,fires,waves])while(list.length)remove(list,list[0])
    run.site=city.sites[run.level]
    for(const h of hands){
      if(run.phase==='travel'&&run.level===1)h.spell=startingSpell(h.side)
      h.grab=null
      h.pulling=h.grip
      h.cycle=buttons(h)?.[4]?.pressed
      h.lock=h.held
      h.draftKey=true
      h.tap=false
      h.flash=h.buffer=0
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
    if(!hands.some(h=>h.source))camera.rotation.set(0,0,0)
    run.reset(run.sandbox)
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
  }
  function switchMode(){
    run.sandbox=!run.sandbox
    reset()
  }
  function begin(){
    if(run.phase==='ready')run.phase='fight'
  }
  // Two different spell orbs meet, then separate to release a combined cast.
  function fuse(h,a,b){
    if(run.guard||a===b||!run.spellSlots.includes(a)||!run.spellSlots.includes(b))return
    if(run.fusion>0){announce('Fusion ready in '+Math.ceil(run.fusion)+'s');return}
    begin()
    if(!run.sandbox)run.fusion=run.has('fusion')?2.4:4.8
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
      for(let i=-2;i<=2;i++)bolt(h.ray.ray,i*.17,run.has('fusion')?54:27,'fusion')
      if(run.has('storm'))for(let i=-2;i<=2;i++)bolt(h.ray.ray,i*.17+.065,54,'fusion')
      announce(run.has('storm')?'Thunderhead':'Fire fan')
    }
  }
  function grab(h,dt){
    if(!h.grab&&!h.pulling){
      const target=aim(h,holes)||aim(h,blocks)
      if(!target||hands.some(o=>o.grab===target))return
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
  function controls(dt,keys,xr){
    const caster=xr?hands.find(h=>h.source?.handedness==='right'):hands[0]
    const warp=!run.sandbox&&run.can('warp')&&caster&&(xr?caster.grip&&!aim(caster,holes):keys.has('KeyE'))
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
      if(xr?!show:i){h.orb.visible=h.beam.visible=false;continue}
      if(xr&&h.side!==h.source.handedness){
        h.side=h.source.handedness
        h.spell=startingSpell(h.side)
      }
      const prev=h.spell
      const cycle=buttons(h)?.[4]?.pressed
      const slots=run.spellSlots
      if(cycle&&!h.cycle)h.spell=slots[(slots.indexOf(h.spell)+1)%slots.length]
      h.cycle=cycle
      if(digit===undefined)h.draftKey=false
      if(!h.draftKey&&!combo&&slots.includes(digit))h.spell=digit
      if(h.spell!==prev)announce(names[h.spell])
      const ray=h.ray.ray
      h.orb.visible=xr
      h.orb.material=[violet,gold,ice][h.spell]
      ray.at(.15,h.orb.position)
      for(let j=0;j<3;j++)h.timers[j]-=dt
      h.flash-=dt
      if(!h.held)h.lock=false
      // Buffer a short tap just before the previous cast cools down.
      if(h.tap&&!run.guard&&h.timers[h.spell]<.14)h.buffer=.15
      else h.buffer-=dt
      if(!run.guard&&!h.lock&&h.timers[h.spell]<=0&&(h.buffer>0||h.held)){
        begin()
        cast(h)
        h.buffer=0
        h.timers[h.spell]=run.sandbox?.22:[1.22,.3,run.has('blade')?.21:.42][h.spell]
        h.lock=h.spell!==1
      }
      h.tap=false
      if(run.can('well')&&!run.guard&&!(h===caster&&warp)&&(h.grip||keys.has('KeyG')))grab(h,dt)
      else{h.grab=null;h.pulling=false}
      h.beam.visible=xr||h.flash>0
      h.beam.material=h.orb.material
      const width=h.flash>0?.045:.004
      h.beam.scale.set(width,width,9)
      ray.at(4.7,h.beam.position)
      h.beam.lookAt(ray.origin)
    }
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
    for(const b of blocks)if(b.guard)hover(b)
    for(const hole of [...holes]){
      hole.life-=dt
      hole.m.rotation.z+=dt*(1+hole.charge)
      hole.m.scale.setScalar(.43+.12*hole.charge+.025*Math.sin(hole.life*(6+hole.charge*5)))
      if(hole.charge)fx.emit(hole.m.position,0xffaa25,2,1,-1.4,.05,.55)
      if(hole.life<0){detonate(hole);continue}
      for(const o of [...blocks,...fires]){
        const delta=hole.m.position.clone().sub(o.m.position)
        const r=delta.length()
        if(r>8||(!run.sandbox&&o.guard?.core===o))continue
        if(o.guard&&r<2.9)detach(o)
        if(!o.body&&r<1.15){
          remove(fires,o)
          charge(hole)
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
      fx.emit(p,0xff6c1f,6,.12,.75,.075,.33)
      p.addScaledVector(f.v,dt)
      f.m.lookAt(p.clone().add(f.v))
      f.life-=dt
      if(f.life<0){remove(fires,f);continue}
      // Aimed shots pass through orbiting debris. Near misses still ignite blocks.
      if(holes.some(o=>{
        const to=o.m.position.clone().sub(p)
        return to.length()<1.15||(to.dot(f.v)>0&&to.cross(f.v).length()<1.15*f.v.length())
      }))continue
      if(fight.projectile(from,p,f.damage,f.method)){
        blast(p,2.25,0)
        remove(fires,f)
      }else if(p.y<0||blocks.some(b=>(run.sandbox||b.guard)&&b.m.position.distanceTo(p)<.15+b.m.scale.length()*.36)){
        blast(p,4,f.damage*.55,f.method)
        remove(fires,f)
      }else if(!run.sandbox){
        const impact=city.contact(from,p)
        if(impact){
          blast(impact,4,f.damage*.55,f.method)
          remove(fires,f)
        }
      }
    }
    for(const w of [...waves]){
      w.m.scale.addScalar(dt*9);w.life-=dt
      if(w.life<=0)remove(waves,w)
    }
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
      [xr?'Left / right stick':'WASD • Right drag','Walk / turn'+(run.can('blink')?(xr?' • Y to blink':' • Shift to blink'):'')]
    ]
    if(!run.can('well')){
      rows.push([xr?'Either trigger':'Left click','Hold to cast Fire'],
        ['Orange shots','Shoot them to protect the shop'],
        ['Red shots','Step aside to dodge'],
        ['Next level',run.nextAbilities])
    }else{
      rows.push(xr?['Trigger • A / X','Cast • Cycle that hand’s spell']:
        [run.can('slice')?'Click • 1 / 2 / 3':'Click • 1 / 2','Cast • Well / Fire'+(run.can('slice')?' / Slice':'')])
      if(run.sandbox)rows.push([xr?'Either grip':'G','Pull armor or wells'])
      else{
        rows.push(run.can('ward')?[xr?'B':'Space','Guard • Tap at impact to reflect']:
          ['Gravity Well','Feed it three fireballs to overload'])
        rows.push(run.can('warp')?[xr?'Right / left grip':'E • G','Warp enemy / pull armor or wells']:
          [xr?'Left grip':'G','Pull armor or wells'])
      }
      rows.push(xr?['Fuse spells','Touch different orbs, then pull apart']:['F + number','Fuse with another spell'])
    }
    rows.push(xr?['Left stick click',run.sandbox?'Return to city • B for low gravity':'Switch to sandbox']:
      [run.sandbox?'M • L':'M',run.sandbox?'Return to city • Low gravity':'Switch to sandbox'])
    return rows
  }
  return {
    reset,switchMode,run,targets:fight.active,
    pause(){
      ui.hide()
      move.hide()
      for(const h of hands)h.beam.visible=h.orb.visible=false
    },
    get dialog(){return modal()},
    title:'Spell Lab',
    get controls(){return help(true)},
    get mouse(){return help(false)},
    desktop:'WASD walk · Right drag to look · H controls',
    vr:'Trigger to cast · Tap right stick for controls · Hold it to exit',
    step(dt,pos,forward,keys,xr){
      const mode=keys.has('KeyM')||pressed('left',3)
      if(mode&&!modeHeld)switchMode()
      modeHeld=mode
      if(modal()){
        move.hide()
        fx.step(dt)
        city.step(dt,pos)
        run.delay-=dt
        // Let the last enemy shatter before the player reads the reward.
        if(run.phase!=='lost'&&run.delay>-.9){
          world.step(1/90,dt,8)
          for(const b of blocks){
            b.m.position.copy(b.body.position)
            b.m.quaternion.copy(b.body.quaternion)
          }
        }
        if(run.delay>.21)return ''
        const choice=ui.dialog(xr,hands,keys,dt)
        if(choice>=0){
          if(run.phase==='draft'){
            run.pick(choice)
            resetScene()
            play('ward',1.2)
          }else reset()
          ui.dialog(xr,hands,keys)
        }
        return ''
      }
      elapsed+=dt;timer-=dt
      diadem.rotation.z+=dt*.047
      fx.step(dt)
      run.tick(dt,keys.has('Space')||pressed('right',5))
      if(!run.sandbox){
        const blink=run.blink
        move.step(dt,pos,forward,keys,xr)
        if(run.blink>blink&&run.phase==='fight'&&run.has('rift')){
          run.warp=0
          blast(pos,6.6,34,'blink')
        }
        city.step(dt,pos,holes,fight.active)
        if(run.phase==='travel'){
          gate.rotation.z+=dt*.73
          if(pos.z<=run.site.z+2.5){
            run.phase='fight'
            gate.visible=false
            city.activate(run.level)
            fight.begin()
            announce(run.level===2||run.level===5?'Break the blue generator and orange cannon':
              run.level===3?'Green Menders heal their allies':'Defend '+run.site.name)
          }
        }
      }
      gaze.copy(pos)
      controls(dt,keys,xr)
      physics(dt)
      if(run.phase==='fight'||run.phase==='ready')fight.tick(dt,pos,holes)
      if(modal()){
        ui.hide()
        // Suppress lingering shots and beams behind the choice cards.
        for(const list of [waves,fires,holes])for(const o of list)o.m.visible=false
        for(const h of hands)h.beam.visible=h.orb.visible=false
        move.hide()
        return ''
      }
      ui.dialog(xr,hands,keys)
      if(run.phase==='ready')return 'Defend '+run.site.name+'   ·   '+(xr?'Hold either trigger':'Hold left click')+' for Fire'
      if(run.phase==='travel'){
        const d=Math.max(0,Math.ceil(pos.z-run.site.z))
        const dir=forward.z<-.7?'':forward.x>0?'Turn left  ·  ':'Turn right  ·  '
        const travel=xr?'Left stick to walk or Y to blink':'W to walk or Shift to blink'
        const lesson=[
          '',xr?'Left well · Right Fire · Y blink':'1 Well · 2 Fire · Shift blink',
          (xr?'B':'Space')+' to guard · Tap at impact to reflect',
          (xr?'A or X':'3')+' to select Slice · Cut a well to detonate',
          (xr?'Right grip':'E')+' to Warp one enemy into another'
        ][run.level]
        const hint=elapsed<3.5&&lesson?lesson:travel
        return dir+run.site.name+'   ·   '+d+' m   ·   '+hint
      }
      if(run.threat){
        const to=run.site.target.clone().sub(pos).normalize()
        const left=to.x*forward.z-to.z*forward.x>0
        const tip=!run.can('ward')?'Shoot the orange attack to save '+run.site.name:
          to.dot(forward)<=.5?'Face '+run.site.name+' and hold '+(xr?'B':'Space'):run.guard?'Guarding '+run.site.name:run.site.name+'   ·   Hold '+(xr?'B':'Space')+' to guard'
        return left?'← '+tip:tip+' →'
      }
      if(run.damageTime>0)return run.site.name+'   ·   '+(run.integrity?run.integrity+'% intact':'Destroyed')
      if(run.broken)return 'Release your shield to recharge'
      if(timer>0)return notice
      if(run.sandbox)return 'Sandbox   ·   '+(world.gravity.y===-6?'Normal':'Low')+' gravity'
      return ''
    }
  }
}
