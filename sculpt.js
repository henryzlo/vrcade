// Bake the small details into one colored mesh for each moving part.
export function sculpt(T){
  const V=T.Vector3
  const hide=new T.MeshStandardMaterial({vertexColors:true,roughness:.59,metalness:.18,side:T.DoubleSide})
  const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  let pos=[],color=[]
  const tint=new T.Color()
  function tri(a,b,c,col,k=1){
    tint.setHex(col).multiplyScalar(k)
    for(const p of [a,b,c]){
      pos.push(...p)
      color.push(tint.r,tint.g,tint.b)
    }
  }
  // Sweep tapered, elliptical sections along a spine. Keep their axes continuous
  // through bends, even on horns that turn back toward the body.
  function tube(path,col,sides=8,belly=col){
    const centers=path.map(p=>new V(...p))
    let u,prev
    for(let j=0;j<path.length;j++){
      const dir=centers[Math.min(j+1,path.length-1)].clone().sub(centers[Math.max(j-1,0)]).normalize()
      if(!u)u=new V(0,Math.abs(dir.y)>.94?0:1,Math.abs(dir.y)>.94?1:0).cross(dir)
      u.addScaledVector(dir,-u.dot(dir)).normalize()
      const v=dir.clone().cross(u),ring=[]
      const [,,,rx,ry=rx]=path[j]
      for(let i=0;i<sides;i++){
        const a=i*Math.PI*2/sides
        ring.push(centers[j].clone().addScaledVector(u,rx*Math.cos(a)).addScaledVector(v,ry*Math.sin(a)).toArray())
      }
      for(let i=0;i<sides;i++){
        const n=(i+1)%sides,c=i<sides/2?col:belly
        if(prev){
          tri(prev[i],prev[n],ring[i],c)
          tri(prev[n],ring[n],ring[i],c,.91)
        }
        if(j===0)tri(ring[n],ring[i],centers[j].toArray(),col)
        if(j===path.length-1)tri(ring[i],ring[n],centers[j].toArray(),col)
      }
      prev=ring
    }
  }
  const spike=(a,b,r,col)=>tube([[...a,r],[...b,.004]],col,6)
  function mesh(parent,mat=hide){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
    geo.computeVertexNormals()
    parent.add(new T.Mesh(geo,mat))
    pos=[];color=[]
  }
  return {hide,glow,tri,tube,spike,mesh}
}
