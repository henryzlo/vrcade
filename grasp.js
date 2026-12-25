// A grip pulls one target along the controller ray. Released objects keep the
// swing velocity, and swept contacts prevent throws tunneling through a target.
export function grasp(T,scene,blocks,city,fight,fx,play){
  const V=T.Vector3,up=new V(0,1,0),loose=[]
  const halo=new T.TorusGeometry(1,.012,5,54)
  const light=new T.MeshBasicMaterial({color:0x74ffed})
  const path=new T.Line3(),contact=new V(),goal=new V()
  function target(ray){
    const hit=city.trace(ray,18)
    let distance=hit?.distance??18
    let found=hit?.piece?.kind==='car'?{car:hit.piece}:null
    for(const g of fight.active){
      const p=g.core.m.position,d=ray.origin.distanceTo(p)
      if(g.boss||g.captive||d>distance||ray.distanceToPoint(p)>g.size*.83+.18)continue
      found={enemy:g}
      distance=d
    }
    return found
  }
  function take(h,choice){
    const {enemy,car}=choice
    const pivot=new T.Object3D(),p=pivot.position
    p.copy(car?car.center:enemy.core.m.position)
    const ring=new T.Mesh(halo,light)
    const size=car?1.33:enemy.size*.81
    ring.scale.setScalar(size)
    scene.add(ring)
    if(enemy){
      enemy.captive=true
      enemy.warped=enemy.aim=null
      enemy.alert.visible=false
      for(const b of blocks)if(b.guard===enemy){
        b.heldOffset=b.m.position.clone().sub(p)
        b.body.velocity.setZero()
        b.body.angularVelocity.setZero()
      }
    }
    const obj={enemy,car:car&&city.liftCar(car),h,p,pivot,size,ring,age:0,v:new V(),last:p.clone()}
    loose.push(obj)
    h.load=obj
    play('cast',.57)
    fx.emit(p,0x70ffe4,32,size,1.8,.06,.4)
  }
  function release(h,crush=false){
    const obj=h.load
    if(!obj)return
    if(crush){smash(obj);return}
    const r=h.ray.ray
    // On a quick flick the held object lags behind the reticle. Aim from
    // its actual position, allowing for gravity on the way to the target.
    let distance=18,enemy
    for(const g of fight.active){
      const p=g.core.m.position,d=r.origin.distanceTo(p)
      if(g.captive||d>distance||r.distanceToPoint(p)>g.size+.24)continue
      enemy=p;distance=d
    }
    if(enemy){
      const time=obj.p.distanceTo(enemy)/17
      obj.v.subVectors(enemy,obj.p).setLength(17)
      obj.v.y+=5*time
    }else{
      obj.v.multiplyScalar(.32).clampLength(0,5).addScaledVector(r.direction,17)
      obj.v.y+=1.15
    }
    obj.life=1.3
    obj.h=h.load=null
    obj.ring.visible=false
    play('cast',.82)
  }
  function remove(obj){
    if(obj.h)obj.h.load=null
    if(obj.enemy)obj.enemy.captive=false
    if(obj.car)obj.car.hide()
    scene.remove(obj.ring)
    loose.splice(loose.indexOf(obj),1)
    obj.done=true
  }
  function smash(obj){
    if(obj.done)return
    const {p,enemy,car}=obj
    remove(obj)
    if(enemy)fight.hurt(enemy,enemy.hp*4,'smash')
    if(car){
      city.burst(p,'glass',27)
      city.burst(p,'metal',30)
    }
    fx.emit(p,car?0xff7717:0x5bffd2,86,1.15,6.5,.14,.72)
    fx.emit(p,0xffdda7,38,.64,5,.1,.58)
    play('break',car?.63:.89)
    city.blast(p,car?3.5:1.85)
    fight.area(p,car?4.55:3.15,car?96:55,'smash',enemy)
  }
  function move(obj,dt){
    const {h,p,v,pivot,car,enemy,ring,size}=obj
    obj.last.copy(p)
    if(h){
      const ray=h.ray.ray
      ray.at(car?4.45:3.05,goal)
      goal.y+=car?.43:.18
      // Leave the mouse crosshair clear. VR players can move each hand aside.
      if(!h.source){
        goal.x-=ray.direction.z*size*1.42
        goal.z+=ray.direction.x*size*1.42
      }
      p.lerp(goal,1-Math.exp(-dt*12))
      v.subVectors(p,obj.last).divideScalar(Math.max(dt,.001))
      obj.age+=dt
      if(p.distanceTo(goal)<.36||obj.age>.4)obj.settled=true
      pivot.rotation.set(0,Math.atan2(ray.direction.x,ray.direction.z)+.54,
        T.MathUtils.clamp(-v.x*.028,-.52,.52),'YXZ')
      ring.position.copy(p)
      ring.lookAt(ray.origin)
      fx.emit(p,0x74ffed,2,obj.size,1.3,.04,.36)
    }else{
      v.addScaledVector(up,-dt*10)
      p.addScaledVector(v,dt)
      pivot.rotation.x+=dt*3.4
      pivot.rotation.z+=dt*2.15
      obj.life-=dt
      fx.emit(p,0xffbc5c,6,obj.size,2,.07,.43)
    }
    if(car)car.move(pivot)
    else{
      enemy.display.position.copy(p)
      for(const b of blocks)if(b.guard===enemy){
        b.m.position.copy(p).add(b.heldOffset)
        b.body.position.copy(b.m.position)
        b.body.aabbNeedsUpdate=true
      }
    }
  }
  function step(dt){
    for(const obj of [...loose]){
      if(obj.enemy&&!obj.enemy.hp){remove(obj);continue}
      move(obj,dt)
    }
    for(const obj of [...loose]){
      if(obj.done||obj.h&&!obj.settled)continue
      const {p,size,h,v,last}=obj
      path.set(last,p)
      const hits=(q,r)=>path.closestPointToPoint(q,true,contact).distanceTo(q)<size+r
      const fast=!h||v.lengthSq()>9
      const other=loose.find(o=>o!==obj&&(o.settled||!o.h)&&hits(o.p,o.size))
      if(fast&&other){
        smash(obj);smash(other)
      }else if(p.y<size*.66||obj.life<=0||city.contact(last,p)||
        fast&&fight.active.some(g=>!g.captive&&hits(g.core.m.position,g.size*.67))){
        smash(obj)
      }
    }
  }
  function clear(){while(loose.length)remove(loose[0])}
  return {target,take,release,step,clear}
}
