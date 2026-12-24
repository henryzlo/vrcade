import * as C from 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js'

export function start(T,scene,rig,hands){
  const V=T.Vector3
  const world=new C.World({gravity:new C.Vec3(0,-6,0),allowSleep:true})
  world.defaultContactMaterial.restitution=.25
  scene.background=new T.Color(0x100a29)
  scene.fog=new T.FogExp2(0x201044,.045)
  scene.add(new T.HemisphereLight(0xe1d6ff,0x9d57eb,1.7))
  const light=new T.DirectionalLight(0xffbe86,2)
  light.position.set(4,6,1);scene.add(light)
  const sphere=new T.SphereGeometry(1,24,16),cube=new T.BoxGeometry()
  const hoop=new T.TorusGeometry(1,.018,6,80)
  const basic=color=>new T.MeshBasicMaterial({color})
  const stone=new T.MeshStandardMaterial({color:0x322851})
  const gold=basic(0xffbd67),violet=basic(0xad74ff),ice=basic(0x58ffe2)
  function mesh(geo,mat,p,scale){
    const m=new T.Mesh(geo,mat)
    m.position.copy(p)
    if(typeof scale==='number')m.scale.setScalar(scale)
    else m.scale.copy(scale)
    scene.add(m)
    return m
  }
  const flame=new T.MeshBasicMaterial({color:0xff4819,transparent:true,opacity:.45})
  mesh(new T.CylinderGeometry(10,10,.5,80),stone,new V(0,-.25,-4),1)
  world.addBody(new C.Body({shape:new C.Box(new C.Vec3(10,.25,10)),position:new C.Vec3(0,-.25,-4)}))
  for(const r of [1.7,3.5,5.8,9.7])mesh(hoop,violet,new V(0,.012,-4),r).rotation.x=Math.PI/2
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,x=Math.cos(a)*10,z=-4+Math.sin(a)*10,y=2+Math.cos(a*8)
    mesh(cube,stone,new V(x,y,z),new V(.72,y*2,.72))
    mesh(new T.OctahedronGeometry(.37),gold,new V(x,y*2+.7,z),1)
  }
  const points=Array.from({length:1800},()=>new V().randomDirection().multiplyScalar(23))
  scene.add(new T.Points(new T.BufferGeometry().setFromPoints(points),new T.PointsMaterial({size:.05,color:0xffccfc})))
  const blocks=[],fires=[],holes=[],waves=[]
  const edge=new T.EdgesGeometry(cube)
  const lines=new T.LineBasicMaterial({color:0xffe9bd})
  const mats=[0x8d66dc,0x24869f,0xca5962].map(color=>new T.MeshStandardMaterial({color}))
  function block(p,size,mat,velocity=new V(),heat=0){
    const m=mesh(cube,mat,p,size)
    m.add(new T.LineSegments(edge,lines))
    const body=new C.Body({mass:Math.max(.1,size.x*size.y*size.z),shape:new C.Box(new C.Vec3(size.x/2,size.y/2,size.z/2))})
    body.position.copy(p);body.velocity.copy(velocity)
    world.addBody(body)
    blocks.push({m,body,heat,mat})
  }
  function remove(list,item){
    list.splice(list.indexOf(item),1)
    scene.remove(item.m)
    if(item.body)world.removeBody(item.body)
    for(const h of hands)if(h.grab===item)h.grab=null
  }
  function blast(p,power){
    waves.push({m:mesh(hoop,gold,p,.1),life:.45})
    for(const b of blocks){
      const v=b.m.position.clone().sub(p)
      if(v.length()>power)continue
      v.y+=.6
      b.body.wakeUp()
      b.body.velocity.vadd(v.normalize().multiplyScalar(power),b.body.velocity)
      b.heat=2
    }
  }
  function detonate(hole){
    blast(hole.m.position,5+hole.charge*3)
    remove(holes,hole)
  }
  function cast(h){
    const ray=h.ray.ray
    if(h.spell===0){
      if(holes.length===3)detonate(holes[0])
      const m=mesh(sphere,basic(0x010008),ray.at(4,new V()),.43)
      for(const tilt of [.35,1.25]){
        const ring=new T.Mesh(hoop,violet)
        ring.scale.setScalar(1.6);ring.rotation.x=tilt;m.add(ring)
      }
      holes.push({m,charge:0,life:14})
    }else if(h.spell===1){
      const m=mesh(sphere,gold,ray.at(.45,new V()),.16)
      const glow=new T.Mesh(sphere,flame)
      glow.scale.set(1.4,1.4,2.8)
      m.add(glow)
      fires.push({m,v:ray.direction.clone().multiplyScalar(10),life:4})
      if(fires.length>6)remove(fires,fires[0])
    }else{
      h.flash=.14
      // A well remains sliceable through the debris orbiting it.
      const hit=h.ray.intersectObjects(holes.map(o=>o.m),false)[0] ||
        h.ray.intersectObjects([...fires,...blocks].map(o=>o.m),false)[0]
      if(!hit)return
      const hole=holes.find(o=>o.m===hit.object)
      if(hole)return detonate(hole)
      const fire=fires.find(o=>o.m===hit.object)
      if(fire){blast(hit.point,6);remove(fires,fire);return}
      const b=blocks.find(o=>o.m===hit.object)
      const size=b.m.scale.clone()
      const axis=size.x>=size.y&&size.x>=size.z?'x':size.y>=size.z?'y':'z'
      if(size[axis]<.25||blocks.length>=85)return
      size[axis]/=2
      remove(blocks,b)
      for(const sign of [-1,1]){
        const offset=new V()
        offset[axis]=sign
        offset.applyQuaternion(b.m.quaternion)
        block(b.m.position.clone().addScaledVector(offset,size[axis]/2),size,b.mat,
          new V().copy(b.body.velocity).addScaledVector(offset,2),b.heat)
        blocks.at(-1).body.quaternion.copy(b.body.quaternion)
      }
    }
  }
  const names=['Gravity well','Fire','Slice']
  hands.forEach((h,i)=>{
    h.spell=i;h.flash=0;h.timer=0
    h.orb=mesh(sphere,violet,new V(),.045)
    h.beam=mesh(cube,ice,new V(),1)
  })
  function reset(){
    world.gravity.y=-6
    for(const list of [blocks,holes,fires,waves])while(list.length)remove(list,list[0])
    rig.position.set(0,0,0)
    for(let x=-2;x<=2;x++)for(let y=0;y<4-Math.abs(x);y++)
      block(new V(x*.88,.42+y*.83,-5),new V(.8,.8,.8),mats[(x+y+3)%3])
    for(const x of [-2.4,2.4])block(new V(x,.55,-3),new V(1,1,1),mats[1])
  }
  let toggle=false
  return {
    reset,
    desktop:'1 Well · 2 Fire · 3 Slice · Click to cast · Hold G to grab · L low gravity · Right drag to look',
    vr:'A/X cycle hand spell · Trigger cast · Grip grab · B low gravity · Y reset · Feed fire to a well, then slice',
    step(dt,pos,forward,keys,xr){
      const buttons=h=>h.source?.gamepad?.buttons
      const low=keys.has('KeyL')||hands.some(h=>h.source?.handedness==='right'&&buttons(h)?.[5]?.pressed)
      if(low&&!toggle){
        world.gravity.y=world.gravity.y===-6?-.5:-6
        blocks.forEach(b=>b.body.wakeUp())
      }
      toggle=low
      for(const [i,h] of hands.entries()){
        if(!xr&&i) {h.orb.visible=h.beam.visible=false;continue}
        const restore=h.source?.handedness==='left'&&buttons(h)?.[5]?.pressed
        if(restore&&!h.restore)reset()
        h.restore=restore
        const cycle=buttons(h)?.[4]?.pressed
        if(cycle&&!h.cycle)h.spell=(h.spell+1)%3
        h.cycle=cycle
        for(let j=0;j<3;j++)if(keys.has('Digit'+(j+1)))h.spell=j
        const ray=h.ray.ray
        h.orb.visible=xr
        h.orb.material=[violet,gold,ice][h.spell]
        ray.at(.15,h.orb.position)
        h.timer-=dt;h.flash-=dt
        if(h.tap||h.held&&(!h.down||h.spell===1&&h.timer<0)){cast(h);h.timer=.32;h.tap=false}
        h.down=h.held
        if(h.grip||keys.has('KeyG')){
          if(!h.grab){
            const hit=h.ray.intersectObjects(blocks.map(b=>b.m),false)[0]
            h.grab=blocks.find(b=>b.m===hit?.object&&!hands.some(o=>o.grab===b))
          }
          if(h.grab){
            const b=h.grab.body
            b.wakeUp()
            b.velocity.copy(ray.at(2.6,new V()).sub(b.position).multiplyScalar(8).clampLength(0,14))
          }
        }else h.grab=null
        h.beam.visible=xr||h.flash>0
        h.beam.material=h.orb.material
        const width=h.flash>0?.045:.004
        h.beam.scale.set(width,width,9)
        ray.at(4.7,h.beam.position)
        h.beam.lookAt(ray.origin)
      }
      for(const hole of [...holes]){
        hole.life-=dt
        hole.m.rotation.z+=dt
        if(hole.life<0){detonate(hole);continue}
        for(const o of [...blocks,...fires]){
          const delta=hole.m.position.clone().sub(o.m.position)
          const r=delta.length()
          if(r>8)continue
          if(!o.body&&r<1.15){
            remove(fires,o)
            hole.m.scale.setScalar(.43+.12*(++hole.charge))
            hole.m.children.forEach(ring=>ring.material=gold)
            if(hole.charge>=3){detonate(hole);break}
            continue
          }
          const v=o.body?.velocity||o.v
          o.body?.wakeUp()
          const pull=delta.normalize().multiplyScalar(dt*100/(1+r*r))
          v.x+=pull.x+pull.z*.38;v.y+=pull.y;v.z+=pull.z-pull.x*.38
        }
      }
      for(const f of [...fires]){
        f.m.position.addScaledVector(f.v,dt)
        f.m.lookAt(f.m.position.clone().add(f.v))
        f.life-=dt
        if(f.life<0){remove(fires,f);continue}
        if(holes.some(o=>o.m.position.distanceTo(f.m.position)<3.2))continue
        if(f.m.position.y<0||blocks.some(b=>b.m.position.distanceTo(f.m.position)<.15+b.m.scale.length()*.36)){
          blast(f.m.position,4);remove(fires,f)
        }
      }
      for(const w of [...waves]){
        w.m.scale.addScalar(dt*9);w.life-=dt
        if(w.life<=0)remove(waves,w)
      }
      world.step(1/90,dt,8)
      for(const b of [...blocks]){
        b.m.position.copy(b.body.position);b.m.quaternion.copy(b.body.quaternion)
        b.heat-=dt;b.m.material=b.heat>0?gold:b.mat
        if(b.m.position.y < -6)remove(blocks,b)
      }
      return names[hands[0].spell]+' · '+(world.gravity.y===-6?'Normal':'Low')+' gravity · '+blocks.length+' pieces'
    }
  }
}
