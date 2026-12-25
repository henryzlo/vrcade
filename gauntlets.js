// One skinned glove and one luminous stone per hand. Profiles are in millimeters,
// starting at the wrist and tapering toward the fingertips along the aim ray.
export function gauntlet(T){
  const root=new T.Group()
  const positions=[],indices=[],colors=[],joints=[],weights=[],bones=[]
  const leather=0x422935,ink=0x19172a,cord=0x7f4330,gold=0xf3b557,bronze=0x98532c
  const shade=new T.Color()
  function bone(parent,x,y,z){
    const b=new T.Bone()
    b.position.set(x,y,z)
    if(parent)parent.add(b)
    bones.push(b)
    return b
  }
  function loft(b,x,y,profile,color,n=12){
    const base=b.getWorldPosition(new T.Vector3()),index=bones.indexOf(b)
    shade.setHex(color)
    const start=positions.length/3
    profile.forEach(([z,w,h],row)=>{
      for(let i=0;i<n;i++){
        const a=i*Math.PI*2/n
        positions.push(base.x+x+w*Math.cos(a),base.y+y+h*Math.sin(a),base.z+z)
        joints.push(index,0,0,0)
        weights.push(1,0,0,0)
        colors.push(shade.r,shade.g,shade.b)
        if(!row)continue
        const j=start+row*n+i,k=start+row*n+(i+1)%n
        indices.push(j-n,j,k,k,k-n,j-n)
      }
    })
  }
  const wrist=bone(null,0,0,0)
  loft(wrist,0,0,[[157,0,0],[154,52,42],[120,49,40],[70,37,31],[46,33,25]],ink)
  loft(wrist,0,0,[[151,53,42],[140,52,42],[121,50,41],[83,42,36],[65,38,31]],leather)
  for(const [z,r] of [[149,53],[124,51],[82,42],[68,39]]){
    loft(wrist,0,0,[[z+3,r-2,r*.8],[z,r+1,r*.86],[z-4,r,r*.84],[z-5,r-2,r*.8]],gold)
  }
  loft(wrist,0,0,[[70,33,24],[45,34,25],[18,45,25],[-15,43,21],[-32,41,17],[-43,32,11],[-45,0,0]],leather,18)
  loft(wrist,0,0,[[64,34,25],[55,38,28],[44,37,27],[40,34,25]],cord)
  loft(wrist,0,0,[[48,37,27],[46,39,28],[42,38,27],[40,35,27]],bronze)
  // Faceted vambrace and the stone's raised bezel.
  loft(wrist,0,21,[[115,0,0],[102,31,20],[83,19,12],[64,0,0]],bronze,8)
  loft(wrist,0,19,[[44,0,0],[32,20,9],[8,33,11],[-24,0,0]],ink,8)
  loft(wrist,0,27,[[32,0,0],[10,21,6],[-13,0,0]],gold,8)
  for(const side of [-1,1])loft(wrist,side*25,19,[[38,0,0],[18,3,3],[-22,1,1]],gold,6)

  const digits=[]
  for(let i=0;i<5;i++){
    const thumb=i===4
    const lengths=[[37,24,19],[41,26,20],[38,24,19],[30,20,16],[28,27,21]][i]
    const radius=[10.3,10.5,10,9,12.8][i]
    const chain=[]
    let joint=thumb?bone(wrist,-31,-4,22):bone(wrist,(i-1.5)*20,0,i===3?-26:-32)
    for(const [j,len] of lengths.entries()){
      const r=radius*(1-j*.08)
      chain.push(joint)
      loft(joint,0,0,[[r,0,0],[r*.65,r*.86,r*.8],[0,r,r],[-len*.7,r*.93,r*.94],
        [-len,r*.8,r*.82],[-len-r*.45,r*.55,r*.6],[-len-r*.7,0,0]],j===1?leather:ink,9)
      if(j===0){
        loft(joint,0,r*.76,[[6,0,0],[1,r*.94,5],[-10,r*.77,4],[-17,0,0]],bronze,8)
        loft(joint,0,r,[[3,0,0],[-4,4,3],[-12,0,0]],gold,6)
      }
      if(j===1||j===0&&i===1)loft(joint,0,0,[[-3,r,r],[-6,r+1,r+1],[-9,r,r]],gold,9)
      if(j<2)joint=bone(joint,0,0,-len)
    }
    digits.push(chain)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const glove=new T.SkinnedMesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.18}))
  glove.frustumCulled=false
  glove.add(wrist)
  glove.bind(new T.Skeleton(bones))
  const gem=new T.Mesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({fog:false}))
  gem.position.set(0,32,10)
  root.add(glove,gem)
  let curl=0,pinch=0,pulse=0
  function update(dt,hand,parent,xr,guard){
    if(root.parent!==parent)parent.add(root)
    const side=xr&&hand.source.handedness==='left'?-1:1
    root.scale.set(side*.001,.001,.001)
    const damp=T.MathUtils.damp
    curl=damp(curl,guard?0:hand.grip?1:hand.held?.09:.16,21,dt)
    pinch=damp(pinch,hand.held||hand.grip?1:0,28,dt)
    pulse=damp(pulse,hand.held||hand.flash>0?1:0,16,dt)
    if(xr){
      root.position.set(side*.008,-.043,.009)
      root.rotation.set(.08,.08*side,.11*side)
    }else{
      root.position.set(.159*parent.aspect,-.216+pulse*.026,-.36-pulse*.014)
      root.rotation.set(.36+pulse*.16,.64,.24)
    }
    gem.material.color.setHex([0xba83ff,0xffbb49,0x47ffe1][hand.spell])
    gem.scale.set(13+pulse,6+pulse*4,16+pulse)
    digits.forEach(([a,b,c],i)=>{
      if(i===4){
        a.rotation.set(-.48,.75-curl*.37,.6)
        b.rotation.y=-.28-curl*.55
        c.rotation.y=-.24-pinch*.4
      }else{
        const bend=i===0?pinch:curl
        a.rotation.set(-.02-bend*.88,(1.4-i)*(.135-bend*.1),0)
        b.rotation.x=-.06-bend*1.18
        c.rotation.x=-.04-bend*.78
      }
    })
  }
  return {root,update}
}
