// Street impacts share the same bounds for fire, slice, gravity and stray enemy shots.
// Parked and lifted cars both use the street's existing instance batches.
export function breakage(T,root,fx,play,paint,onWreck){
  const V=T.Vector3,hidden=new T.Matrix4().makeScale(0,0,0)
  const pieces=[],shops=[],cars=[],changed=new Set(),jets=new Set(),fires=new Set()
  function add(kind,x,y,z,w,h,d,layers,wreck=[],extra){
    const center=new V(x,y,z)
    const bounds=[new T.Box3().setFromCenterAndSize(center,new V(w,h,d))]
    if(extra)bounds.push(new T.Box3().setFromCenterAndSize(...extra))
    const piece={kind,bounds,center,layers,wreck,stage:0}
    pieces.push(piece)
    for(const item of wreck)item.hidden=true
    if(kind==='car'){
      piece.roof=bounds[0].max.y
      for(const item of layers[1])item.hidden=true
      cars.push(piece)
    }
  }
  function show(items,on){
    for(const {batch,index,pose} of items){
      batch.mesh.setMatrixAt(index,on?pose:hidden)
      batch.mesh.instanceMatrix.needsUpdate=true
    }
  }

  // Shop damage comes from enemy siege shots. Other casts still stop at the
  // angled case instead of passing through and hitting the building behind it.
  const counter=new T.Box3(new V(-2,-1.56,-1.9),new V(2,2.18,.22))
  function protect(site){
    site.group.updateMatrix()
    shops.push({site,inverse:site.group.matrix.clone().invert()})
  }
  const point=new V(),ray=new T.Ray(),local=new T.Ray(),delta=new V()
  function trace(r,limit){
    // Most shots stay in the clear central lane.
    if(Math.max(Math.abs(r.origin.x),Math.abs(r.origin.x+r.direction.x*limit))<3)return
    let hit
    for(const {site,inverse} of shops){
      if(!site.hp||Math.abs(site.target.z-r.origin.z)>limit+3)continue
      local.copy(r).applyMatrix4(inverse)
      if(!local.intersectBox(counter,point))continue
      const d=point.distanceTo(local.origin)
      if(d>limit)continue
      hit={point:r.at(d,new V()),distance:d}
      limit=d
    }
    for(const piece of pieces){
      if(piece.stage===piece.layers.length)continue
      if(Math.abs(piece.center.z-r.origin.z)>limit+4)continue
      for(const box of piece.bounds){
        if(box.containsPoint(r.origin))point.copy(r.origin)
        else if(!r.intersectBox(box,point))continue
        const d=point.distanceTo(r.origin)
        if(d>limit)continue
        hit={piece,point:point.clone(),distance:d}
        limit=d
      }
    }
    return hit
  }
  function contact(a,b){
    delta.subVectors(b,a)
    const length=delta.length()
    if(!length)return
    ray.set(a,delta.normalize())
    return trace(ray,length)?.point
  }
  // Keep the player out of parked cars, sliding along the nearest side.
  // Resolve only the landing point for Blink so it can hop over a car.
  function avoidCars(pos,near,far){
    for(const o of cars){
      if(o.stage===2)continue
      const dx=pos.x-o.center.x,dz=pos.z-o.center.z
      if(Math.abs(dx)>=1.32||Math.abs(dz)>=2.61)continue
      const z=o.center.z+(dz<0?-2.61:2.61)
      if(z<near||z>far||1.32-Math.abs(dx)<2.61-Math.abs(dz))pos.x=o.center.x-Math.sign(o.center.x)*1.32
      else pos.z=z
    }
  }
  function liftCar(o){
    const items=o.layers[o.stage]
    changed.add(o)
    o.stage=2
    fires.delete(o)
    const origin=new T.Matrix4().makeTranslation(-o.center.x,-o.center.y,-o.center.z)
    const transform=new T.Matrix4(),matrix=new T.Matrix4()
    // A car's baked ground shadow stays out of the air with it.
    const parts=items.filter(i=>!i.batch.mat.transparent)
    show(items,false)
    return {
      move(object){
        object.updateMatrix()
        transform.multiplyMatrices(object.matrix,origin)
        for(const {batch,index,pose} of parts){
          batch.mesh.setMatrixAt(index,matrix.multiplyMatrices(transform,pose))
          batch.mesh.instanceMatrix.needsUpdate=true
        }
      },
      hide(){show(parts,false)}
    }
  }
  const random=Math.random,pose=new T.Object3D(),tint=new T.Color()
  function pool(geo,mat,count){
    const mesh=new T.InstancedMesh(geo,mat,count)
    mesh.frustumCulled=false
    mesh.count=0
    root.add(mesh)
    return mesh
  }
  const rubble=pool(new T.BoxGeometry(),new T.MeshLambertMaterial(),192)
  const fragments=Array.from({length:rubble.instanceMatrix.count},()=>({p:new V(),v:new V(),life:0}))
  const plume=paint(128,128,c=>{
    for(let i=0;i<63;i++){
      const a=random()*6.28,r=random()*42,x=64+Math.sin(a)*r,y=64+Math.cos(a)*r
      const g=c.createRadialGradient(x,y,0,x,y,10+random()*14)
      g.addColorStop(0,'#ffffff65');g.addColorStop(1,'#ffffff00')
      c.fillStyle=g;c.fillRect(0,0,128,128)
    }
  })
  const dust=pool(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:plume,transparent:true,depthWrite:false,opacity:.42,side:T.DoubleSide
  }),48)
  const clouds=Array.from({length:dust.instanceMatrix.count},()=>({p:new V(),life:0}))
  const soot=paint(256,256,c=>{
    c.translate(128,128)
    for(let i=0;i<160;i++){
      c.rotate(2.4)
      c.fillStyle=i<60?'#150f18ce':'#211e2280'
      c.fillRect(0,-2,45+random()*79,2+random()*12)
    }
    c.globalCompositeOperation='destination-in'
    c.drawImage(plume.image,-128,-128,256,256)
  })
  const scars=pool(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:soot,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2
  }),48)
  let chip=0,puff=0,mark=0
  function scorch(p,r){
    pose.position.set(p.x,Math.abs(p.x)>6.2?.149:.009,p.z)
    pose.scale.set(r,r*.83,1)
    pose.rotation.set(-Math.PI/2,0,random()*6)
    pose.updateMatrix()
    scars.setMatrixAt(mark++%scars.instanceMatrix.count,pose.matrix)
    scars.count=Math.min(mark,scars.instanceMatrix.count)
    scars.instanceMatrix.needsUpdate=true
  }
  const colors={glass:0xa9d3e9,brick:0xa96849,metal:0x485062,tree:0xc07a2f,hydrant:0xbb4238,water:0xb6e6ff}
  function burst(p,kind,n){
    const glass=kind==='glass',water=kind==='water'
    if(!water)for(let i=0;i<(glass?2:5);i++){
      const c=clouds[puff++%clouds.length]
      c.p.copy(p).addScaledVector(delta.randomDirection(),random()*.48)
      c.life=1
      c.size=glass?2.1:4.2
      c.color=glass?0x95a6ac:0x83746d
    }
    for(let i=0;i<n;i++){
      const o=fragments[chip++%fragments.length]
      o.v.randomDirection()
      o.p.copy(p).addScaledVector(o.v,water?.08:.41)
      o.v.multiplyScalar(water?1+random():2+random()*4)
      o.v.y+=water?6:2.3
      o.v.x-=Math.sign(p.x)*(water?.7:1.5)
      o.life=water?1.35:3+random()*4
      o.size=water?.045:(.07+random()*.22)*(glass?.72:1)
      o.thin=water?1:glass?.08:.55
      o.color=colors[kind]
      o.spin=random()*10-5
      o.water=water
    }
  }
  function breakPart(o,all){
    do{
      const k=o.stage++,kind=o.kind==='car'?'metal':k?'brick':o.kind
      show(o.layers[k],false)
      changed.add(o)
      burst(o.center,kind,kind==='glass'?18:12)
      if(kind==='hydrant')jets.add(o)
      if(o.kind==='car'){
        if(!k){
          show(o.layers[1],true)
          o.bounds[0].max.y=1.08
          burst(o.center,'glass',24)
          scorch(o.center,5.2)
          fx.emit(o.center,0xff7e17,85,1.4,6,.19,.85)
          fx.emit(o.center,0xffdf70,47,.65,5,.12,.5)
          play('break',.69)
          o.burn=3.6
          fires.add(o)
          onWreck?.(o.center)
        }else fires.delete(o)
      }
      if(o.stage===o.layers.length)show(o.wreck,true)
    }while(all&&o.stage<o.layers.length)
  }
  function cut(r){
    const h=trace(r,28)
    if(!h)return
    fx.emit(h.point,0x99fcff,25,.24,3,.049)
    if(h.piece){
      breakPart(h.piece,false)
      play('break',1.46)
    }else play('ward',1.12)
  }
  function blast(p,r){
    if(p.y<r*.59)scorch(p,r*1.7)
    if(Math.abs(p.x)+r<3)return
    let count=0
    for(const piece of pieces){
      if(piece.stage===piece.layers.length||Math.abs(piece.center.z-p.z)>r+4)continue
      let d=Infinity
      for(const box of piece.bounds)d=Math.min(d,box.distanceToPoint(p))
      if(d>r)continue
      breakPart(piece,r-d>2.25)
      count++
    }
    if(count)play('break',count>3?.84:1.28)
  }
  function step(dt,pos,holes){
    for(const o of fires){
      if((o.burn-=dt)<=0){fires.delete(o);continue}
      if(!dt||o.center.distanceToSquared(pos)>625)continue
      point.copy(o.center);point.z+=1.38;point.y=1.1
      fx.emit(point,0xff7412,3,.51,1.23,.1,.41)
      if(random()<dt*7){
        const c=clouds[puff++%clouds.length]
        c.p.copy(point);c.life=1;c.size=2.8;c.color=0x211d23
      }
    }
    for(const o of jets)if(o.center.distanceToSquared(pos)<400&&random()<dt*40)burst(o.center,'water',1)
    let n=0
    for(const o of fragments){
      if(o.life<=0)continue
      o.life-=dt
      const {p,v}=o
      for(const h of holes){
        delta.subVectors(h.m.position,p)
        const d=delta.lengthSq()
        if(d<.35){o.life=0;break}
        if(d<25)v.addScaledVector(delta,dt*58/d)
      }
      if(o.life<=0)continue
      v.y-=dt*10
      p.addScaledVector(v,dt)
      const floor=(Math.abs(p.x)>6.2?.14:0)+o.size*o.thin/2
      if(p.y<floor){
        if(o.water){o.life=0;continue}
        p.y=floor
        v.y=v.y<-.9?-v.y*.32:0;v.x*=.65;v.z*=.65
      }
      pose.position.copy(p)
      pose.rotation.set(v.y?o.spin*o.life:0,o.spin,v.y?o.life*4:0)
      pose.scale.set(1,o.thin,o.water?2.7:.62).multiplyScalar(o.size*Math.min(1,o.life*2))
      pose.updateMatrix()
      rubble.setMatrixAt(n,pose.matrix)
      rubble.setColorAt(n++,tint.setHex(o.color))
    }
    rubble.count=n
    if(n){rubble.instanceMatrix.needsUpdate=true;rubble.instanceColor.needsUpdate=true}
    n=0
    for(const c of clouds){
      if(c.life<=0)continue
      c.life-=dt*1.1
      if(c.life<=0)continue
      c.p.y+=dt; c.p.x+=dt*.36
      pose.position.copy(c.p)
      pose.lookAt(pos)
      pose.scale.setScalar(c.size*Math.sin(Math.PI*c.life))
      pose.updateMatrix()
      dust.setMatrixAt(n,pose.matrix)
      dust.setColorAt(n++,tint.setHex(c.color))
    }
    dust.count=n
    if(n){dust.instanceMatrix.needsUpdate=true;dust.instanceColor.needsUpdate=true}
  }
  function reset(){
    for(const o of changed){
      for(const [i,layer] of o.layers.entries())show(layer,o.kind!=='car'||!i)
      if(o.kind==='car')o.bounds[0].max.y=o.roof
      show(o.wreck,false)
      o.stage=0
    }
    changed.clear();jets.clear();fires.clear()
    for(const o of fragments)o.life=0
    for(const c of clouds)c.life=0
    mark=scars.count=rubble.count=dust.count=0
  }
  return {add,protect,trace,contact,cut,blast,burst,step,reset,avoidCars,liftCar}
}
