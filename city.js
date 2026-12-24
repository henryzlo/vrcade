import {sparks} from './sparks.js'
import * as C from 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js'

export async function start(T,scene,rig,hands) {
  const fx=sparks(T,scene)
  const V=T.Vector3
  const data=await (await fetch('./ues.json')).json()
  scene.background=new T.Color(0xb5d6ec)
  scene.fog=new T.FogExp2(0xb5d6ec,.0047)
  const light=new T.DirectionalLight(0xffdfb6,2.2)
  light.position.set(-4,6,-2)
  scene.add(light,new T.HemisphereLight(0xdfefff,0xb7a192,1.6))
  function texture(size,draw){
    const c=document.createElement('canvas')
    c.width=c.height=size
    draw(c.getContext('2d'))
    const map=new T.CanvasTexture(c)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    return map
  }
  const streets=texture(2048,c=>{
    c.scale(2,2);c.translate(512,512)
    c.fillStyle='#aea69b';c.fillRect(-512,-512,1024,1024)
    c.fillStyle='#619057';c.fillRect(108,-201,91,64)
    c.fillStyle='#9ab292';c.fillRect(127,-194,54,47)
    c.fillStyle='#65828d';c.fillRect(130,-191,48,41)
    c.strokeStyle='white';c.strokeRect(131,-190,46,39)
    c.fillStyle='white';c.fillRect(154,-190,.5,39)
    const roads=[-229,-12,218]
    for(const x of roads){
      const w=21
      c.fillStyle='#494c54';c.fillRect(x-w/2,-512,w,1024)
      c.fillStyle='#efa849'
      c.fillRect(x-.3,-512,.6,1024)
      for(let z=-510;z<512;z+=9){
        c.fillStyle='#ddd6c8'
        for(const dx of [-4,5])c.fillRect(x+dx,z,.24,4)
        c.fillStyle=['#f8b32d','#d1d8db','#363f4b','#893230'][Math.floor(Math.random()*4)]
        if(Math.random()<.65)c.fillRect(x-w/2+.6,z,2,4)
      }
    }
    for(let z=29-6*80;z<512;z+=80){
      c.fillStyle='#50525a';c.fillRect(-512,z-5,1024,10)
      c.fillStyle='#eee8d8'
      for(const x of roads)for(let j=-4;j<=4;j+=2)
        for(const side of [-1,1])c.fillRect(x+side*(13)-1.5,z+j,3,.9)
    }
  })
  const ground=new T.Mesh(new T.PlaneGeometry(1024,1024),new T.MeshLambertMaterial({map:streets}))
  ground.rotation.x=-Math.PI/2
  scene.add(ground)
  const trees=new T.InstancedMesh(new T.IcosahedronGeometry(4,1),new T.MeshLambertMaterial({color:0x548649}),36)
  for(let i=0;i<36;i++){
    const x=i<22?113+(i%11)*8:i<29?114:192
    const z=i<22?(i<11?-196:-141):-188+i%7*7
    trees.setMatrixAt(i,new T.Matrix4().makeTranslation(x,4+Math.random()*2,z))
  }
  scene.add(trees)
  const windows=texture(256,c=>{
    c.fillStyle='#fff';c.fillRect(0,0,256,256)
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=i*32,y=j*32
      c.fillStyle='#b3a299';c.fillRect(x,y,32,2)
      c.fillStyle='#493e39';c.fillRect(x+7,y+5,18,22)
      c.fillStyle=Math.random()<.12?'#ffdf93':Math.random()<.6?'#42526a':'#7492ab'
      c.fillRect(x+8,y+7,16,9);c.fillRect(x+8,y+17,16,8)
      c.fillStyle='#fff';c.fillRect(x+5,y+27,22,2)
    }
  })
  const buildings=[],chunks=[]
  const world=new C.World({gravity:new C.Vec3(0,-32,0),allowSleep:true})
  world.broadphase=new C.SAPBroadphase(world)
  world.defaultContactMaterial.restitution=.24
  world.defaultContactMaterial.friction=.48
  const floor=new C.Body({shape:new C.Plane()})
  floor.quaternion.setFromEuler(-Math.PI/2,0,0)
  world.addBody(floor)
  const moving=new Set(), fractures=new Set(), pairs=new Set()
  let count=0,hits=0,chainTime=0,resetTime=0,high=false
  const chain=new Set()
  const pulseGeo=new T.RingGeometry(.84,1,40)
  const pulseMaterial=new T.MeshBasicMaterial({color:0xffd586,side:T.DoubleSide,transparent:true})
  const pulses=[]
  const palette=[0xae6954,0xd3b299,0x965a45,0xd8c9ba,0x946858,0xb88668,0xb6b9bd]
  const material=new T.MeshLambertMaterial({map:windows})
  const roof=new T.MeshLambertMaterial({map:texture(256,c=>{
    c.fillStyle='#88817c';c.fillRect(0,0,256,256)
    c.fillStyle='#746e6b'
    for(let x=0;x<256;x+=32)c.fillRect(x,0,1,256)
    for(const x of [23,71]){
      c.fillStyle='#615956';c.fillRect(x+6,44,42,79)
      c.fillStyle='#b0aba1';c.fillRect(x,39,42,79)
      for(const z of [60,97]){
        c.fillStyle='#575553';c.beginPath();c.arc(x+21,z,15,0,2*Math.PI);c.fill()
        c.strokeStyle='#94918e';c.stroke()
      }
    }
  })})
  const walls=palette.map(color=>{const m=material.clone();m.color.setHex(color);return m})
  for(const [height,outline] of data){
    const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)))
    const geo=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false})
    const {uv}=geo.attributes
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/18,uv.getY(i)/26)
    geo.rotateX(-Math.PI/2)
    geo.computeBoundingBox()
    const center=geo.boundingBox.getCenter(new V())
    geo.translate(-center.x,-center.y,-center.z)
    const wall=walls[Math.floor(Math.random()*walls.length)]
    const m=new T.Mesh(geo,[roof,wall])
    m.position.copy(center)
    const size=geo.boundingBox.getSize(new V())
    // Inset the collision boxes a little so adjoining lots can separate.
    const shapeBox=new C.Box(new C.Vec3(size.x*.49,size.y*.5,size.z*.49))
    const body=new C.Body({shape:shapeBox,linearDamping:.12,angularDamping:.28})
    body.position.copy(center)
    body.tower=m
    body.addEventListener('collide',impact)
    world.addBody(body)
    m.userData={home:center,size,wall,body}
    buildings.push(m);scene.add(m)
  }
  // One soft contact shadow per footprint, batched for both eyes.
  const shade=texture(128,c=>{
    c.shadowColor='black';c.shadowBlur=8
    c.fillRect(14,14,100,100)
  })
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:shade,transparent:true,opacity:.32,depthWrite:false}),buildings.length)
  shadows.frustumCulled=false
  scene.add(shadows)
  const shadowMatrix=new T.Matrix4()
  function shadow(m){
    const {body,index,broken}=m.userData
    if(body.aabbNeedsUpdate)body.updateAABB()
    const {lowerBound:lo,upperBound:hi}=body.aabb
    const scale=broken?0:1.37/(1+Math.max(0,lo.y)*.014)
    shadows.setMatrixAt(index,shadowMatrix.makeScale((hi.x-lo.x)*scale,1,(hi.z-lo.z)*scale)
      .setPosition(body.position.x+1,.03,body.position.z+1))
    shadows.instanceMatrix.needsUpdate=true
  }
  buildings.forEach((m,i)=>m.userData.index=i)
  const cube=new T.BoxGeometry()
  const debris=new T.MeshLambertMaterial({color:0x96786a})
  for(const [i,h] of hands.entries()){
    h.color=new T.MeshBasicMaterial({color:i?0xff5792:0x36fff3})
    h.beam=new T.Mesh(cube,h.color)
    h.tip=new T.Mesh(new T.SphereGeometry(1,10,8),h.color)
    h.controller.add(h.beam,h.tip)
    h.throw=new V()
    h.tint=material.clone()
    h.tint.emissive.copy(h.color.color).multiplyScalar(.38)
  }

  function activate(m){
    const {body,size}=m.userData
    if(!moving.has(m)){
      body.type=C.Body.DYNAMIC
      body.mass=T.MathUtils.clamp(Math.cbrt(size.x*size.y*size.z)/15,.65,3)
      body.updateMassProperties()
      moving.add(m)
    }
    body.wakeUp()
  }
  function impact({target:a,body:b,contact}){
    if(!b.tower||a.id>b.id)return  // One event per pair, excluding the street.
    const speed=contact.getImpactVelocityAlongNormal()
    const pair=a.id+':'+b.id
    if(speed<5||pairs.has(pair))return
    pairs.add(pair)
    activate(a.tower);activate(b.tower)
    hits++
    if(chainTime<=0||(!chain.has(a)&&!chain.has(b)))chain.clear()
    chain.add(a);chain.add(b)
    chainTime=1.6
    if(pulses.length<10){
      const ring=new T.Mesh(pulseGeo,pulseMaterial)
      ring.position.copy(contact.bi.position).add(contact.ri)
      ring.lookAt(rig.position)
      fx.emit(ring.position,0xffae54,36,1,Math.min(42,speed+14),.65)
      scene.add(ring);pulses.push(ring)
    }
    const held=hands.filter(h=>h.target===a.tower||h.target===b.tower)
    if(speed>9&&held.length===2){
      fractures.add(a.tower);fractures.add(b.tower)
    }else if(speed>58){
      const victim=held.length ? (held[0].target===a.tower?b:a) : (a.mass<b.mass?a:b)
      fractures.add(victim.tower)
    }
  }
  function stretch(m,scale){
    const {body,size}=m.userData
    m.scale.y=scale
    const box=body.shapes[0]
    box.halfExtents.y=size.y*scale/2
    box.updateConvexPolyhedronRepresentation()
    box.updateBoundingSphereRadius()
    body.updateBoundingRadius()
    body.aabbNeedsUpdate=true
    body.updateMassProperties()
  }
  function drop(h){
    if(h.target){
      h.target.material[1]=h.target.userData.wall
      const v=h.target.userData.body.velocity
      if(!h.target.userData.broken&&h.throw.length()>v.length())v.copy(h.throw)
      h.target.userData.trail=h.color.color.getHex()
    }
    h.target=null
  }
  function crush(m){
    const {body,size}=m.userData
    const s=size.clone().multiply(m.scale)
    for(let i=0;i<22;i++){
      const piece=new T.Mesh(cube,debris)
      piece.scale.set(s.x*(.1+.22*Math.random()),s.y*(.05+.12*Math.random()),s.z*.24)
      piece.position.set(Math.random()-.5,Math.random()-.5,Math.random()-.5)
        .multiply(s).applyQuaternion(body.quaternion).add(body.position)
      piece.userData.v=new V(Math.random()-.5,Math.random()*.7,Math.random()-.5)
        .multiplyScalar(32).addScaledVector(body.velocity,.6)
      scene.add(piece);chunks.push(piece)
    }
    for(const h of hands)if(h.target===m)drop(h)
    fx.emit(m.position,0xffc273,64,s.length()*.34,30,1.1,.85)
    count++
    world.removeBody(body)
    moving.delete(m)
    m.userData.broken=true;m.visible=false;shadow(m)
    while(chunks.length>132)scene.remove(chunks.shift())
  }
  function reset(){
    fx.clear()
    hands.forEach(h=>{drop(h);h.wasHeld=false;h.tip.visible=h.beam.visible=false;h.turned=true})
    for(const m of buildings){
      const {body,home,broken}=m.userData
      if(broken)world.addBody(body)
      body.position.copy(home);body.quaternion.set(0,0,0,1)
      body.velocity.setZero();body.angularVelocity.setZero()
      body.type=C.Body.STATIC;body.mass=0
      stretch(m,1)
      m.position.copy(home);m.quaternion.identity()
      m.userData.broken=false;m.userData.trail=null;m.visible=true;shadow(m)
    }
    for(const ring of pulses)scene.remove(ring)
    pulses.length=chainTime=0
    chain.clear();moving.clear();fractures.clear()
    for(const m of chunks)scene.remove(m)
    chunks.length=count=hits=0
    high=false
    rig.position.set(-12,21,0)
    rig.rotation.set(0,0,0)
  }

  const up=new V(0,1,0),right=new V(1,0,0)
  const delta=new T.Quaternion(),turn=new T.Quaternion()
  function control(h,dt,keys,xr){
    const ray=h.ray
    ray.far=160
    const action=xr?h.source?.gamepad?.buttons[4]?.pressed:keys.has('KeyF')
    const pressed=action&&!h.action
    h.action=action
    if(!h.held)drop(h)
    const picking=h.held&&!h.wasHeld
    if(picking||(xr&&!h.target&&h.controller.visible)){
      const hit=ray.intersectObjects(buildings,false).find(i=>i.object.visible)
      h.aim=hit?.distance
      if(picking&&hit&&!hands.some(o=>o.target===hit.object)){
        const m=h.target=hit.object
        activate(m)
        h.throw.set(0,0,0)
        h.distance=hit.distance
        h.offset=m.position.clone().sub(hit.point)
        h.rotation=m.quaternion.clone()
        h.flip=0
        m.material[1]=h.tint
      }
    }
    h.wasHeld=h.held
    const m=h.target
    const length=m?h.distance:h.aim||12
    h.tip.visible=xr&&!!h.aim
    h.tip.position.z=-length
    h.tip.scale.setScalar(length*.008)
    h.beam.scale.set(.035,.035,length)
    h.beam.position.z=-length/2
    h.beam.visible=xr
    const horizontal=xr?h.source?.gamepad?.axes[2]||0:Number(keys.has('KeyD'))-Number(keys.has('KeyA'))
    if(!m){
      if(xr&&Math.abs(horizontal)>.75&&!h.turned)rig.rotation.y-=Math.sign(horizontal)*Math.PI/6
      h.turned=Math.abs(horizontal)>.45
      return
    }
    h.turned=true
    if(h.grip||keys.has('Space')){crush(m);return}
    const {body,size}=m.userData
    body.wakeUp()
    if(pressed)h.flip=Math.PI
    if(h.flip>0){
      const angle=Math.min(h.flip,dt*4.7)
      h.rotation.multiply(turn.setFromAxisAngle(right,angle))
      h.flip-=angle
    }
    if(Math.abs(horizontal)>.18)h.rotation.premultiply(turn.setFromAxisAngle(up,-horizontal*dt*2.4))
    const vertical=xr?-h.axis:Number(keys.has('KeyE'))-Number(keys.has('KeyQ'))
    if(Math.abs(vertical)>.18)stretch(m,T.MathUtils.clamp(m.scale.y+dt*vertical,.12,4))

    // Drive a dynamic body toward the hand pose. The solver can still push
    // it back, and releasing it preserves linear and angular momentum.
    if(hands.every(o=>o.target))h.distance=T.MathUtils.damp(h.distance,32,1.8,dt)
    const goal=ray.ray.at(h.distance,new V()).add(h.offset)
    body.updateAABB()
    const halfHeight=(body.aabb.upperBound.y-body.aabb.lowerBound.y)/2
    goal.y=Math.max(goal.y,halfHeight+.15,h.flip>0?Math.hypot(size.y*m.scale.y,size.z)/2+2:0)
    const velocity=goal.sub(body.position).multiplyScalar(12).clampLength(0,90)
    h.throw.lerp(velocity,1-Math.exp(-dt*15))
    body.velocity.copy(velocity)
    delta.copy(body.quaternion).invert().premultiply(h.rotation).normalize()
    const spin=new V(delta.x,delta.y,delta.z).multiplyScalar(delta.w<0?-24:24).clampLength(0,5)
    body.angularVelocity.copy(spin)
  }
  return {
    reset,
    title:'Manhattan',
    controls:[
      ['Free hand stick','Fly forward/back • Turn left/right'],
      ['Hold trigger','Lift one per hand • Swing to smash'],
      ['Release trigger','Throw with momentum'],
      ['Holding + stick','Rotate sideways • Stretch vertically'],
      ['A / X • Grip','Flip a held tower • Crush it'],
      ['Tap Y • Hold Y','Toggle rooftop view • Reset city']
    ],
    mouse:[
      ['W / S • Right drag','Fly • Look around'],
      ['Left drag','Lift • Release to throw'],
      ['A / D','Rotate a held building'],
      ['F','Flip end over end'],
      ['E / Q','Stretch or shrink'],
      ['Space • V','Crush • Toggle rooftop view']
    ],
    desktop:'W/S fly · Right drag look · Left drag lift · Release to throw · A/D rotate · F flip · E/Q stretch · Space crush · V rooftop',
    vr:'Trigger lift · Stick rotate / stretch · A or X flip · Grip crush · Tap B for help · Hold B to exit VR',
    step(dt,pos,forward,keys,xr,camera){
      fx.step(dt)
      const restore=xr?hands.some(h=>h.source?.handedness==='left'&&h.source.gamepad?.buttons[5]?.pressed):keys.has('KeyV')
      if(!restore&&resetTime>0&&(!xr||resetTime<.8)){
        high=!high
        rig.position.set(-12,high?108:21,high?95:0)
        rig.rotation.y=0
        if(!xr&&camera)camera.rotation.set(high?-.71:0,0,0)
        hands.forEach(drop)
      }
      if(xr&&restore&&resetTime<1&&resetTime+dt>=1)reset()
      resetTime=restore?resetTime+dt:0
      chainTime-=dt
      const fly=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))-hands.reduce((n,h)=>n+(!h.target&&Math.abs(h.axis)>.14?h.axis:0),0)
      rig.position.addScaledVector(forward,dt*19*fly)
      const radius=Math.hypot(rig.position.x,rig.position.z)
      if(radius>300){rig.position.x*=300/radius;rig.position.z*=300/radius}
      rig.position.y=T.MathUtils.clamp(rig.position.y,1.7,160)
      for(const m of buildings)m.visible=!m.userData.broken&&m.position.distanceToSquared(pos)<320*320
      control(hands[0],dt,keys,xr)
      if(xr)control(hands[1],dt,keys,xr)
      pairs.clear()
      world.step(1/90,dt,8)
      for(const m of fractures)crush(m)
      fractures.clear()
      for(const m of moving){
        const {body}=m.userData
        m.position.copy(body.position)
        m.quaternion.copy(body.quaternion)
        shadow(m)
        if(body.velocity.length()>18&&m.userData.trail){
          const s=m.userData.size
          for(const sign of [-1,1]){
            const corner=new V(s.x*.5*sign,s.y*.5*m.scale.y,s.z*.5).applyQuaternion(m.quaternion).add(m.position)
            fx.emit(corner,m.userData.trail,3,.6,2,.72,.42)
          }
        }
      }
      for(const part of chunks){
        const v=part.userData.v
        if(!v.y&&!v.x)continue
        v.y-=30*dt
        part.position.addScaledVector(v,dt)
        part.rotation.y+=dt*2
        if(part.position.y<=part.scale.y/2){part.position.y=part.scale.y/2;v.set(0,0,0)}
      }
      for(let i=pulses.length-1;i>=0;i--){
        const ring=pulses[i]
        ring.scale.addScalar(32*dt)
        if(ring.scale.x>11){scene.remove(ring);pulses.splice(i,1)}
      }
      if(xr&&resetTime>.25&&resetTime<1)return 'Hold Y to reset · '+Math.round(resetTime*100)+'%'
      const label=chainTime>0&&chain.size>2?chain.size+'-building chain!':'Upper East Side'
      return label+' · '+hits+(hits===1?' impact':' impacts')+' · '+count+' crushed'
    }
  }
}
