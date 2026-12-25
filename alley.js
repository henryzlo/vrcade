// A pocket-sized neighborhood. World coordinates are in meters before cat-eye scaling.
export function alley(T,scene){
  const root=new T.Group()
  root.scale.setScalar(2.7)
  scene.add(root)
  const V=T.Vector3
  const box=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,14,10)
  const cone=new T.ConeGeometry(.5,1,5),tube=new T.CylinderGeometry(.5,.5,1,12)
  const ink=0x1c1833,cream=0xffe7bc,orange=0xef6c43,blue=0x37668c,mint=0x56ecd2
  scene.background=new T.Color(0xf89184)
  scene.fog=new T.FogExp2(0xd77685,.009)
  const sky=new T.Mesh(new T.SphereGeometry(170,36,24),new T.ShaderMaterial({
    side:T.BackSide,
    vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;void main(){float h=normalize(v).y;
      vec3 c=mix(vec3(1.,.52,.31),vec3(.19,.08,.42),smoothstep(.1,.85,h));
      gl_FragColor=vec4(c,1.);}`
  }))
  scene.add(sky,new T.HemisphereLight(0xffede7,0xa795cf,1.68))
  const sun=new T.DirectionalLight(0xffcc90,2.2)
  sun.position.set(-6,8,5)
  scene.add(sun)
  const solids=[]
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group()
    parent.add(g);g.position.set(x,y,z)
    return g
  }
  const street=group(root)
  const batches=new Map()
  // Batch all the little architectural details by shape.
  function part(parent,geo,color,x,y,z,w,h,d,tilt=0){
    if(parent===street){
      if(!batches.has(geo))batches.set(geo,[])
      const matrix=new T.Matrix4().makeRotationZ(tilt).scale(new V(w,h,d)).setPosition(x,y,z)
      batches.get(geo).push({matrix,color:new T.Color(color)})
      return
    }
    const m=new T.Mesh(geo,new T.MeshLambertMaterial({color}))
    m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=tilt;parent.add(m)
    return m
  }
  const rect=(...args)=>part(street,box,...args)
  const oval=(parent,...args)=>part(parent,ball,...args)
  function label(parent,text,x,y,z,w,bg,fg,billboard=false){
    const canvas=document.createElement('canvas')
    canvas.width=512;canvas.height=112
    const c=canvas.getContext('2d')
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    const mat={map,transparent:true,depthWrite:false}
    const m=billboard?new T.Sprite(new T.SpriteMaterial(mat)):
      new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial(mat))
    parent.add(m);m.position.set(x,y,z);m.scale.set(w,w*112/512,1)
    m.write=(value,back=bg,front=fg)=>{
      if(value===m.last)return
      m.last=value
      c.clearRect(0,0,512,112)
      c.fillStyle=back;c.beginPath();c.roundRect(4,4,504,104,billboard?46:8);c.fill()
      c.textAlign='center';c.fillStyle=front;c.font='900 68px system-ui'
      c.fillText(value,256,79,450)
      map.needsUpdate=true
    }
    m.write(text)
    return m
  }
  // Asphalt, pavement, stoop and household doorway.
  rect(0x595366,0,-.13,0,40,.2,20)
  for(let i=-9;i<=9;i++){
    rect(0xffce77,i*1.8,-.022,0,1,.014,.055)
    for(const side of [-1,1]){
      rect(i%2?0xad9091:0xb69a96,i*1.65,-.06,side*4.5,1.63,.12,4.25)
      rect(0xffe1ba,i*1.65,.014,side*2.41,1.635,.08,.14)
    }
  }
  for(let x of [-9,9])for(let z=-2;z<=2;z+=.66)rect(cream,x,-.02,z,1.9,.01,.35)
  const shops=[['PAWNS',0x63527b,0x8fc8ee],['FISH CO.',0x216e77,0x8dfff4],
    ['FAT SLICE',0xb33c48,0xffce69],['CHICKEN',0xbc5b35,0xffdc87],['LAUNDRY',0x59698e,0x72fff6]]
  for(let i=-2;i<=2;i++){
    const x=i*6.4,[name,wall,trim]=shops[i+2]
    for(const s of [-1,1]){
      const h=7+((i+2)*7+(s+1))%4*1.8
      rect(s===1?0xa75958:wall,x,h/2,9*s,6.36,h,5)
      rect(ink,x,h,9*s,6.48,.23,5.2)
      for(let level=3.9;level<h-.6;level+=2.05){
        for(let j=-1;j<=1;j++){
          const wx=x+j*1.85
          rect(ink,wx,level,s*6.46,1.24,1.6,.13)
          rect(Math.random()<.55?0xffbb6a:0x4b456a,wx,level,s*6.38,1.05,1.39,.05)
          rect(ink,wx,level,s*6.33,.065,1.4,.05)
          rect(ink,wx,level+.16,s*6.33,1.06,.08,.06)
          rect(0x653d50,wx,level-.83,s*6.32,1.42,.1,.36)
        }
      }
      for(let j=-1;j<=1;j++)rect(j?0x2f3452:0x27233e,x+j*1.94,1.25,s*6.44,1.84,2.5,.16)
    }
    rect(ink,x,3,-6.28,6.2,.97,.3)
    label(root,name,x,3,-6.11,4.18,'#1b1931','#'+trim.toString(16))
    for(let j=0;j<14;j++){
      rect(j%2?cream:wall,x-2.925+j*.45,2.4,-5.85,.45,.15,1.36)
      rect(j%2?cream:wall,x-2.925+j*.45,2.27,-5.2,.45,.32,.12)
    }
    for(const j of [-1,1]){
      rect(0xff9954,x+1.94*j,1.33,-6.32,1.64,1.87,.12)
      for(let k=0;k<5;k++)rect(ink,x+1.94*j,.6+k*.38,-6.21,1.66,.05,.09)
    }
  }
  for(const side of [-1,1]){
    rect(0x543553,side*15.5,3,0,1,6,20)
    for(let i=-2;i<=2;i++)rect(0x422b48,side*14.92,2.2,i*3.3,.14,4.4,.19)
    for(let z of [-2.9,2.9]){
      const x=side*10.7
      part(street,tube,ink,x,1.91,z,.1,3.8,.1)
      oval(street,cream,x,3.84,z,.52,.55,.52)
      part(street,cone,ink,x,4.16,z,.75,.34,.75)
    }
    for(let i=0;i<9;i++)rect(0x554064,(i-4)*4,0,side*18,3.9,17+Math.random()*18,5)
    for(const x of [-2.2,2.2]){
      rect(0x6a4641,x,.39,side*4.89,1.08,.8,.74)
      for(let i=-1;i<2;i++)oval(street,0x42735a,x+.32*i,.99,side*4.89,.64,.67,.68)
      solids.push([x,side*4.89,.54,.37])
    }
  }
  for(const [x,z,color] of [[-6.1,1.25,0x327595],[6.1,-1.22,0xc04749]]){
    rect(ink,x,.012,z,4.45,.02,1.82)
    rect(color,x,.69,z,4.28,.67,1.83)
    rect(0x252947,x-.15,1.22,z,2.38,.59,1.66)
    rect(color,x-.15,1.55,z,2.54,.13,1.72)
    rect(color,x-.1,1.25,z,.12,.62,1.7)
    for(const s of [-1,1]){
      for(const dz of [-.82,.82]){
        oval(street,ink,x+1.36*s,.41,z+dz,.88,.88,.39)
        oval(street,0x928497,x+1.36*s,.41,z+dz*1.17,.52,.52,.19)
      }
      rect(cream,x+2.14*s,.76,z,.03,.19,1.4)
    }
    solids.push([x,z,2.14,.91])
  }
  rect(0x256b63,0,.014,5.78,2.36,.025,1.45)
  for(const x of [-1.06,1.06])rect(mint,x,.03,5.78,.036,.012,1.41)
  rect(0x396d67,0,1.4,6.33,1.94,2.8,.2)
  label(root,'HOME',0,1.38,6.19,1.6,'#123832','#9cffe3').rotation.y=Math.PI
  for(const [geo,items] of batches){
    const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),items.length)
    items.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
    street.add(mesh)
  }
  function shadow(parent,w,d){
    return oval(parent,0x443849,0,.022,0,w,.026,d)
  }
  return {root,solids,part,box,ball,tube,cone,group,oval,label,shadow,ink,cream,orange,blue,mint}
}
