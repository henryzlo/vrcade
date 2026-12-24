export async function start(T,scene,rig,hands) {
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
  const palette=[0xae6954,0xd3b299,0x965a45,0xd8c9ba,0x946858,0xb88668,0xb6b9bd]
  const material=new T.MeshLambertMaterial({map:windows})
  const roof=new T.MeshLambertMaterial({color:0x706968})
  const walls=palette.map(color=>{const m=material.clone();m.color.setHex(color);return m})
  for(const [height,outline] of data){
    const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)))
    const geo=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false})
    const {uv}=geo.attributes
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/18,uv.getY(i)/26)
    geo.rotateX(-Math.PI/2)
    geo.computeBoundingBox()
    const center=geo.boundingBox.getCenter(new V())
    geo.translate(-center.x,0,-center.z)
    const wall=walls[Math.floor(Math.random()*walls.length)]
    const m=new T.Mesh(geo,[roof,wall])
    m.position.set(center.x,0,center.z)
    m.userData={home:m.position.clone(),size:geo.boundingBox.getSize(new V()),wall}
    buildings.push(m);scene.add(m)
  }
  const cube=new T.BoxGeometry()
  const debris=new T.MeshLambertMaterial({color:0x96786a})
  for(const [i,h] of hands.entries()){
    h.color=new T.MeshBasicMaterial({color:i?0xff5792:0x36fff3})
    h.beam=new T.Mesh(cube,h.color)
    h.controller.add(h.beam)
    h.old=new V()
  }
  function drop(h){
    if(h.target)h.target.material[1]=h.target.userData.wall
    h.target=null
  }
  let count=0
  function crush(h){
    const m=h.target
    if(!m)return
    count++
    const s=m.userData.size.clone().multiply(m.scale)
    for(let i=0;i<22;i++){
      const piece=new T.Mesh(cube,debris)
      piece.scale.set(s.x*(.1+.22*Math.random()),s.y*(.05+.12*Math.random()),s.z*.24)
      piece.position.copy(m.position).add(new V((Math.random()-.5)*s.x,Math.random()*s.y,(Math.random()-.5)*s.z))
      piece.userData.v=new V(Math.random()-.5,Math.random()*.7,Math.random()-.5).multiplyScalar(24)
      scene.add(piece);chunks.push(piece)
    }
    m.userData.broken=true;m.visible=false
    drop(h)
    while(chunks.length>132)scene.remove(chunks.shift())
  }
  function reset(){
    hands.forEach(drop)
    for(const m of buildings){m.position.copy(m.userData.home);m.scale.y=1;m.userData.broken=false;m.visible=true}
    for(const m of chunks)scene.remove(m)
    chunks.length=count=0
    rig.position.set(-12,21,0)
  }
  return {
    reset,
    desktop:'W/S fly · Right drag to look · Left drag to lift · E/Q stretch · Space crush',
    vr:'Trigger per hand to lift · Swing together to smash · Grip to crush · Stick to fly or stretch · A to reset',
    step(dt,pos,forward,keys,xr){
      for(const m of buildings) m.visible=!m.userData.broken && m.position.distanceToSquared(pos)<320*320
      const fly=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))-hands.reduce((n,h)=>n+(!h.target&&Math.abs(h.axis)>.14?h.axis:0),0)
      rig.position.addScaledVector(forward,dt*19*fly)
      const radius=Math.hypot(rig.position.x,rig.position.z)
      if(radius>300){rig.position.x*=300/radius;rig.position.z*=300/radius}
      rig.position.y=T.MathUtils.clamp(rig.position.y,1.7,160)
      for(const h of hands){
        if(h.source?.gamepad?.buttons[4]?.pressed)reset()
        if(!h.held)drop(h)
        if(!xr && h===hands[1])continue
        const ray=h.ray
        ray.far=160
        if(!h.target && h.held && !h.wasHeld){
          const hit=ray.intersectObjects(buildings,false).find(i=>i.object.visible)
          if(hit && !hands.some(o=>o.target===hit.object)){
            const m=h.target=hit.object
            h.distance=hit.distance
            h.offset=m.position.clone().sub(hit.point)
            h.old.copy(m.position)
            m.material[1]=h.color
          }
        }
        h.wasHeld=h.held
        const m=h.target
        const length=m?h.distance:12
        h.beam.scale.set(.02,.02,length)
        h.beam.position.z=-length/2
        h.beam.visible=xr
        if(!m)continue
        h.old.copy(m.position)
        // Draw both grabs into the same reach so distant towers can collide.
        if(hands.every(o=>o.target))h.distance=T.MathUtils.damp(h.distance,32,2,dt)
        ray.ray.at(h.distance,m.position).add(h.offset)
        m.position.y=Math.max(0,m.position.y)
        const stretch=xr?-h.axis:Number(keys.has('KeyE'))-Number(keys.has('KeyQ'))
        if(Math.abs(stretch)>.14)m.scale.y=T.MathUtils.clamp(m.scale.y+dt*stretch,.12,4)
        if(h.grip||keys.has('Space'))crush(h)
      }
      const [a,b]=hands
      if(a.target&&b.target){
        const bounds=h=>h.target.geometry.boundingBox.clone().applyMatrix4(h.target.matrix)
        a.target.updateMatrix();b.target.updateMatrix()
        const closing=a.old.distanceTo(b.old)-a.target.position.distanceTo(b.target.position)
        if(closing>dt*3 && bounds(a).intersectsBox(bounds(b)))hands.forEach(crush)
      }
      for(const part of chunks){
        const v=part.userData.v
        if(!v.y && !v.x)continue
        v.y-=30*dt
        part.position.addScaledVector(v,dt)
        part.rotation.y+=dt*2
        if(part.position.y<=part.scale.y/2){part.position.y=part.scale.y/2;v.set(0,0,0)}
      }
      return 'Upper East Side · '+count+' crushed'
    }
  }
}
