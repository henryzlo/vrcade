import {sparks} from './sparks.js'
import * as C from 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js'

export function start(T,scene,rig,hands){
  const fx=sparks(T,scene)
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
  const aura=new T.MeshBasicMaterial({color:0xb696ff,transparent:true,opacity:.78,depthTest:false,depthWrite:false})
  const chargeAura=aura.clone()
  chargeAura.color.setHex(0xffbb47)
  const core=basic(0x02000c),charged=basic(0xff7828)
  let notice='',timer=0,restock=0
  function announce(text){notice=text;timer=1.75}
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
  function remove(list,item){
    list.splice(list.indexOf(item),1)
    scene.remove(item.m)
    if(item.body)world.removeBody(item.body)
    for(const h of hands)if(h.grab===item)h.grab=null
  }
  function blast(p,power){
    fx.emit(p,0xff922b,90,.3,power*1.8,.09,.66)
    for(const tilt of [0,Math.PI/2]){
      const m=mesh(hoop,gold,p,.1)
      m.rotation.x=tilt
      waves.push({m,life:.45})
    }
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
    announce(hole.charge===3?'Overload!':hole.charge?'Charged rupture':'Gravity burst')
    blast(hole.m.position,5+hole.charge*3)
    remove(holes,hole)
  }
  function aim(h,list){
    const hit=h.ray.intersectObjects(list.map(o=>o.m),false)[0]
    return list.find(o=>o.m===hit?.object)
  }
  function placement(h,distance){
    const p=h.ray.ray.at(distance,new V())
    p.y=Math.max(p.y,.65)
    return p
  }
  function cast(h){
    const ray=h.ray.ray
    if(h.spell===0){
      if(holes.length===3)detonate(holes[0])
      const m=mesh(sphere,core,placement(h,4),.43)
      for(const tilt of [.35,1.25,2.15]){
        const ring=new T.Mesh(hoop,aura)
        ring.renderOrder=5;ring.scale.setScalar(1.6);ring.rotation.x=tilt;m.add(ring)
      }
      holes.push({m,charge:0,life:18})
      announce('Feed the well fire · 0/3')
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
  hands.forEach((h,i)=>{
    h.spell=i;h.flash=0;h.timer=0
    h.orb=mesh(sphere,violet,new V(),.045)
    h.beam=mesh(cube,ice,new V(),1)
  })
  function reset(){
    fx.clear()
    timer=restock=0
    world.gravity.y=-6
    for(const list of [blocks,holes,fires,waves])while(list.length)remove(list,list[0])
    rig.position.set(0,0,0)
    stack(0)
  }
  function stack(height){
    for(let x=-2;x<=2;x++)for(let y=0;y<4-Math.abs(x);y++)
      block(new V(x*.88,height+.42+y*.83,-5),new V(.8,.8,.8),mats[(x+y+3)%3])
    // A pair of bridges to pull apart or slice through the supports.
    for(const x of [-3,3]){
      for(const dx of [-.7,.7])block(new V(x+dx,height+.66,-4),new V(.46,1.3,.7),mats[1])
      block(new V(x,height+1.55,-4),new V(2,.45,.75),mats[0])
      block(new V(x,height+2.1,-4),new V(.56,.56,.56),mats[2])
    }
  }
  let toggle=false
  return {
    reset,
    title:'Spell Lab',
    controls:[
      ['A / X','Cycle each hand’s spell'],
      ['Trigger','Cast • Hold for rapid fire'],
      ['Grip','Drag a well or throw a block'],
      ['B / Y','Toggle low gravity • Reset'],
      ['Purple + gold','Feed 3 fireballs to overload'],
      ['Mint blade','Cut hot blocks or rupture a well']
    ],
    mouse:[
      ['1 / 2 / 3','Gravity well • Fire • Slice'],
      ['Left click','Cast • Hold for rapid fire'],
      ['Hold G','Drag a well or throw a block'],
      ['L • Right drag','Low gravity • Look around'],
      ['Well + fire','Feed 3 fireballs to overload'],
      ['Slice','Cut hot blocks or rupture a well']
    ],
    desktop:'1 Well · 2 Fire · 3 Slice · Click to cast · G drag wells or blocks · L low gravity · Right drag to look',
    vr:'A/X cycle hand spell · Trigger cast · Grip drag · Hold right stick click to exit VR',
    step(dt,pos,forward,keys,xr){
      fx.step(dt)
      timer-=dt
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
            const target=aim(h,holes)||aim(h,blocks)
            if(target&&!hands.some(o=>o.grab===target))h.grab=target
          }
          if(h.grab&&!h.grab.body){
            h.grab.m.position.lerp(placement(h,4),1-Math.exp(-dt*12))
          }else if(h.grab){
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
        hole.m.rotation.z+=dt*(1+hole.charge)
        hole.m.scale.setScalar(.43+.12*hole.charge+.025*Math.sin(hole.life*(6+hole.charge*5)))
        if(hole.charge)fx.emit(hole.m.position,0xffaa25,2,1,-1.4,.05,.55)
        if(hole.life<0){detonate(hole);continue}
        for(const o of [...blocks,...fires]){
          const delta=hole.m.position.clone().sub(o.m.position)
          const r=delta.length()
          if(r>8)continue
          if(!o.body&&r<1.15){
            remove(fires,o)
            hole.m.scale.setScalar(.43+.12*(++hole.charge))
            hole.m.children[hole.charge-1].material=chargeAura
            fx.emit(hole.m.position,0xffbb33,46,1.5,-2.5,.07)
            announce('Well charged · '+hole.charge+'/3 · Slice to detonate')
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
        fx.emit(f.m.position,0xff6c1f,6,.12,.75,.075,.33)
        f.m.position.addScaledVector(f.v,dt)
        f.m.lookAt(f.m.position.clone().add(f.v))
        f.life-=dt
        if(f.life<0){remove(fires,f);continue}
        // Aimed shots pass through orbiting debris. Near misses still ignite blocks.
        if(holes.some(o=>{
          const to=o.m.position.clone().sub(f.m.position)
          return to.length()<1.15||(to.dot(f.v)>0&&to.cross(f.v).length()<1.15*f.v.length())
        }))continue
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
        if(b.ignite){
          b.ignite=false;b.fuse=0
          blast(b.m.position,3)
        }
        if(b.fuse>0)b.fuse-=dt
        b.heat-=dt
        b.m.material=b.fuse>0?charged:b.heat>0?gold:b.mat
        if(b.m.position.y < -6)remove(blocks,b)
      }
      restock=blocks.length<6?restock+dt:0
      if(restock>2){stack(3);restock=0;announce('Fresh blocks incoming')}
      if(timer>0)return notice
      const spells=xr?hands.map(h=>(h.source?.handedness==='left'?'L ':'R ')+names[h.spell]).join('  /  '):names[hands[0].spell]
      return spells+' · '+(world.gravity.y===-6?'Normal':'Low')+' gravity · '+blocks.length+' pieces'
    }
  }
}
