// One draw call per scene. Reuse the oldest particles during long chain reactions.
export function sparks(T,scene){
  const pool=Array.from({length:320},()=>({p:new T.Vector3(),v:new T.Vector3(),life:0}))
  const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }),pool.length)
  mesh.frustumCulled=false
  mesh.count=0
  scene.add(mesh)
  let next=0
  const color=new T.Color(),matrix=new T.Matrix4()
  return {
    emit(p,tint,n,radius,speed,size,life=.55){
      for(let i=0;i<n;i++){
        const s=pool[next++%pool.length]
        s.p.copy(p).addScaledVector(s.v.randomDirection(),Math.random()*radius)
        s.v.multiplyScalar(speed*(.2+Math.random()))
        s.color=tint
        s.size=size*(.45+Math.random())
        s.life=s.duration=life*(.45+Math.random()*.65)
      }
    },
    clear(){pool.forEach(s=>s.life=0);mesh.count=0},
    step(dt){
      let i=0
      for(const s of pool){
        if(s.life<=0)continue
        s.life-=dt
        if(s.life<=0)continue
        const t=s.life/s.duration,r=s.size*t
        s.p.addScaledVector(s.v,dt)
        mesh.setMatrixAt(i,matrix.makeScale(r,r,r).setPosition(s.p))
        mesh.setColorAt(i++,color.setHex(s.color).multiplyScalar(t))
      }
      mesh.count=i
      if(i){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
    }
  }
}
