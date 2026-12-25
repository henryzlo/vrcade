import {breakage} from './breakage.js'
import {curbside,landmarks} from './street.js'

// A fictional stretch of the East Side at sundown.
export function district(T,scene,fx,play=()=>{},onWreck){
  const root=new T.Group()
  scene.add(root)
  const sun=new T.DirectionalLight(0xffcd8c,3.1)
  sun.position.set(-2.5,3.6,-8)
  root.add(sun,new T.HemisphereLight(0xfff6f2,0x827e9b,1.92))
  let seed=5909
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function texture(map){
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    map.wrapS=map.wrapT=T.RepeatWrapping
    return map
  }
  const loader=new T.TextureLoader()
  const load=name=>texture(loader.load('./avenue/'+name+'.webp'))
  function paint(w,h,draw){
    const el=document.createElement('canvas')
    el.width=w;el.height=h
    draw(el.getContext('2d'))
    return texture(new T.CanvasTexture(el))
  }
  const sky=new T.Mesh(new T.SphereGeometry(250,32,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 p;
      void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p;
      void main(){
        vec3 d=normalize(p);
        float r=length(d-normalize(vec3(-.053,.284,-1.)));
        vec3 col=mix(vec3(.94,.60,.46),vec3(.064,.227,.47),smoothstep(.04,.80,d.y));
        col+=vec3(1.,.69,.39)*(1.32*exp(-r*8.)+1.-smoothstep(.018,.021,r));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }))
  root.add(sky)
  const damage=breakage(T,root,fx,play,paint,onWreck)
  const box=new T.BoxGeometry(),plane=new T.PlaneGeometry(),round=new T.CylinderGeometry(.5,.5,1,9)
  const plain=new T.MeshLambertMaterial(),bulbs=new T.MeshBasicMaterial()
  const batches=new Map(),dummy=new T.Object3D()
  // Each removable piece stores just its batch slot and original pose.
  function part(x,y,z,w,h,d,color,geo=box,mat=plain,rx=0,ry=0,rz=0){
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz,'YXZ')
    dummy.updateMatrix()
    const id=(geo.userData.tile?'atlas':geo.id)+'-'+mat.id
    if(!batches.has(id))batches.set(id,{geo,mat,items:[]})
    const batch=batches.get(id)
    const item={batch,index:batch.items.length,pose:dummy.matrix.clone(),color,tile:geo.userData.tile}
    batch.items.push(item)
    return item
  }
  // UV insets prevent the neighboring tile from bleeding through the mipmaps.
  function atlas(cols,rows){
    return Array.from({length:cols*rows},(_,i)=>{
      const geo=plane.clone(),uv=geo.attributes.uv
      for(let n=0;n<uv.count;n++)uv.setXY(n,
        (i%cols+.014+uv.getX(n)*.972)/cols,
        1-(Math.floor(i/cols)+.014+(1-uv.getY(n))*.972)/rows)
      geo.userData={tile:[uv.getX(2),uv.getY(2),.972/cols,.972/rows]}
      return geo
    })
  }
  const shade=new T.MeshBasicMaterial({map:paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#130f1ded');g.addColorStop(.48,'#191324ae');g.addColorStop(1,'#1c193000')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  }),transparent:true,depthWrite:false})
  const shadow=(x,z,w,d,y=.147)=>part(x,y,z,w,d,1,0xffffff,plane,shade,-Math.PI/2)
  const under=new T.InstancedMesh(plane,shade.clone(),6)
  under.material.opacity=.69
  under.frustumCulled=false
  under.count=0
  root.add(under)
  const shops=atlas(2,3),store=new T.MeshBasicMaterial({map:load('shops')})
  const kit={T,root,part,paint,random,box,plane,round,plain,bulbs,shadow,damage,shops,store,fx,play,
    tree:load('tree'),windows:load('windows'),ruins:atlas(2,2),room:new T.MeshBasicMaterial({map:load('ruins')})}
  avenue(kit,load)
  buildings(kit,load,atlas)
  curbside(kit)
  const sites=landmarks(kit)
  sites.forEach(damage.protect)
  const hidden=new T.Matrix4().makeScale(0,0,0),color=new T.Color()
  for(const batch of batches.values()){
    const {items}=batch
    let {geo,mat}=batch
    // Keep every variation of a window or an interior in the same draw call.
    if(items[0].tile){
      geo=plane.clone()
      geo.setAttribute('tile',new T.InstancedBufferAttribute(new Float32Array(items.flatMap(o=>o.tile)),4))
      mat=mat.clone()
      mat.onBeforeCompile=s=>{
        s.vertexShader='attribute vec4 tile;\n'+s.vertexShader.replace('#include <uv_vertex>',
          '#include <uv_vertex>\nvMapUv=tile.xy+vMapUv*tile.zw;')
      }
    }
    const mesh=batch.mesh=new T.InstancedMesh(geo,mat,items.length)
    items.forEach((o,i)=>{
      mesh.setMatrixAt(i,o.pose)
      mesh.setColorAt(i,color.set(o.color))
    })
    // Include the initially hidden wreckage in the bounds used for stereo culling.
    mesh.computeBoundingSphere()
    items.forEach((o,i)=>{if(o.hidden)mesh.setMatrixAt(i,hidden)})
    root.add(mesh)
    batch.items=null
  }
  batches.clear()
  function activate(i){
    sites.forEach((s,j)=>s.display.material.color.setHex(j===i?0xffffff:0xc5b9b1))
  }
  function reset(){
    damage.reset()
    under.count=0
    sites.forEach(s=>s.setHealth(1))
    activate(-1)
  }
  function step(dt,pos,holes=[],enemies=[]){
    sky.position.copy(pos)
    under.count=enemies.length
    enemies.forEach((g,i)=>{
      const p=g.core.m.position
      dummy.position.set(p.x+.18,.011,p.z+.4)
      dummy.scale.set(3.85*g.size,2.3*g.size,1)
      dummy.rotation.set(-Math.PI/2,0,0)
      dummy.updateMatrix()
      under.setMatrixAt(i,dummy.matrix)
    })
    if(under.count)under.instanceMatrix.needsUpdate=true
    for(const site of sites){
      site.group.visible=Math.abs(site.target.z-pos.z)<49
      site.step(dt)
    }
    damage.step(dt,pos,holes)
  }
  return {root,sites,reset,activate,step,damage:(i,ratio)=>sites[i].setHealth(ratio),
    trace:damage.trace,contact:damage.contact,cut:damage.cut,blast:damage.blast,
    avoidCars:damage.avoidCars,liftCar:damage.liftCar,burst:damage.burst}
}

function avenue({T,root,part,paint,box,random},load){
  const asphalt=load('asphalt_02')
  asphalt.repeat.set(2,32)
  const marks=paint(768,2048,c=>{
    c.scale(1.5,2)
    for(const x of [47,105,214,304,413,470]){
      const band=c.createLinearGradient(x-24,0,x+24,0)
      band.addColorStop(0,'transparent');band.addColorStop(.5,'#130f2136');band.addColorStop(1,'transparent')
      c.fillStyle=band;c.fillRect(x-24,0,48,1024)
    }
    for(const x of [125,383])for(let y=24;y<1024;y+=256){
      c.fillStyle='#e1dfd2c8';c.fillRect(x,y,4,92)
    }
    for(const x of [249,259]){
      c.fillStyle='#e9a738e6';c.fillRect(x,0,4,1024)
    }
    for(let y=0;y<1024;y+=512){
      for(let x=8;x<505;x+=32){
        c.fillStyle='#dfddd0c2';c.fillRect(x,y+380,15,59)
      }
      c.fillStyle='#d6d0c5aa';c.fillRect(263,y+457,247,10)
      c.save();c.translate(y?391:175,y+265);c.scale(1,.78)
      for(const [r,color] of [[17,'#15161a'],[15,'#595458'],[14,'#1e1d22'],[12,'#393438']]){
        c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,7);c.fill()
      }
      c.fillStyle='#19191d'
      for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)if(a*a+b*b<14)c.fillRect(a*3-1,b*3-1,2,2)
      c.restore()
    }
    for(let n=0;n<12000;n++)c.clearRect(random()*512,random()*1024,random()*1.3,random()*1.9)
    for(let y=-240;y<1024;y+=512){
      c.fillStyle='#16172c5f'
      c.beginPath();c.moveTo(0,y);c.lineTo(512,y+173);c.lineTo(512,y+410);c.lineTo(0,y+358);c.fill()
    }
    for(const x of [0,512]){
      const edge=c.createLinearGradient(x,0,x===0?75:437,0)
      edge.addColorStop(0,'#130d21b0');edge.addColorStop(1,'transparent')
      c.fillStyle=edge;c.fillRect(x?437:0,0,75,1024)
    }
  })
  const material=new T.MeshStandardMaterial({map:asphalt,roughness:.72,bumpMap:asphalt,bumpScale:.024})
  // Paint wears through where the real asphalt scan is pitted or cracked.
  material.onBeforeCompile=shader=>{
    shader.uniforms.markings={value:marks}
    shader.fragmentShader='uniform sampler2D markings;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 rock=texture2D(map,vMapUv).rgb;
      vec4 paint=texture2D(markings,vMapUv*vec2(.5,.1875));
      diffuseColor.rgb *= mix(rock*vec3(.67,.73,.88),paint.rgb,paint.a*smoothstep(.025,.13,rock.g));
    `)
  }
  const road=new T.Mesh(new T.PlaneGeometry(12.4,192),material)
  road.rotation.x=-Math.PI/2;road.position.z=-40;root.add(road)
  part(0,-.15,-157,70,.25,52,0x464454)
  const concrete=load('concrete_pavement')
  concrete.repeat.set(1,26)
  const pavement=new T.MeshLambertMaterial({map:concrete})
  for(const side of [-1,1]){
    part(side*8.56,-.02,-40,4.72,.32,192,0xdcd8e0,box,pavement)
    for(let z=54;z>=-134;z-=2){
      part(side*6.27,.086,z,.16,.172,1.986,random()>.35?0xb5a99a:0xc4b9ae)
    }
  }
}

// One hollow bay with a recessed sash. Its exposed returns stay visible when the
// glass shatters or the next bay is blown out. Front faces share world-scale UVs.
function bayFrame(T,w,h){
  const pos=[],uv=[],rgb=[],index=[]
  function quad(a,b,c,d,brightness){
    const i=pos.length/3
    for(const [x,y,z] of [a,b,c,d]){
      pos.push(x,y,z);uv.push((x+z)/w,(y+z)*2/h)
      rgb.push(brightness,brightness,brightness)
    }
    index.push(i,i+1,i+2,i,i+2,i+3)
  }
  function face(l,b,r,t,c=1){
    quad([l,b,0],[r,b,0],[r,t,0],[l,t,0],c)
  }
  const x=w/2,y=h/2
  face(-x,-y,x,-1.22)
  face(-x,-1.22,x,-.94,.56)
  face(-x,1,x,y)
  for(const s of [-1,1]){
    face(s<0?-x:.66,-.94,s<0?-.66:x,1)
    for(const [l,b,t] of [[s*.66,-.94,1],[s*x,-y,y]]){
      quad([l,b,0],[l,t,0],[l,t,-.25],[l,b,-.25],.5)
    }
  }
  quad([-.66,1,0],[.66,1,0],[.66,1,-.25],[-.66,1,-.25],.31)
  const geo=new T.BufferGeometry()
  for(const [name,data,n] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])
    geo.setAttribute(name,new T.Float32BufferAttribute(data,n))
  geo.setIndex(index);geo.computeVertexNormals()
  return geo
}

function buildings({T,part,random,paint,box,plane,round,plain,bulbs,shops,store,windows,ruins,room,damage},load,atlas){
  const glass=new T.MeshBasicMaterial({map:windows}),panes=atlas(3,2)
  const brick=load('brick_wall_02'),w=16/6,h=3.24
  const masonry=new T.MeshLambertMaterial({map:brick,vertexColors:true,side:T.DoubleSide})
  const frame=bayFrame(T,w,h)
  const flue=new T.ConeGeometry(.5,1,12)
  const steel=0x38363a,iron=0x28252a
  const trim=[0xc6b39d,0x98826f,0xcbb293,0x84746b,0x868286]
  const palette=[0xe4b8a9,0xb87762,0xffeee0,0xc29d89,0x9a8789]
  const damageMap=paint(256,256,c=>{
    // Charred brick ends, broken joists and a few bent lengths of rebar.
    for(const x of [55,175]){
      c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x,66,x-24,84);c.strokeStyle='#504342';c.lineWidth=3;c.stroke()
    }
    for(let x=0;x<256;x+=16)for(const y of [0,256]){
      const n=1+random()*4+(x<28||x>226?random()*7:0)
      for(let j=0;j<n;j++){
        c.fillStyle=['#614a3c','#866756','#312829'][j%3]
        c.fillRect(x+(j%2)*6,y+(y?-1-j:j)*8,16,8)
      }
    }
  })
  const broken=new T.MeshLambertMaterial({map:damageMap,alphaTest:.45,side:T.DoubleSide})
  const skyline=paint(256,512,c=>{
    c.fillStyle='#626478';c.fillRect(0,0,256,512)
    for(let y=0;y<512;y+=16)for(let x=0;x<256;x+=12){
      c.fillStyle=random()<.13?'#ffcc87':random()<.54?'#293247':'#46495b'
      c.fillRect(x,y,9,12)
    }
  })
  const towers=new T.MeshLambertMaterial({map:skyline})
  for(const side of [-1,1])for(let i=-2;i<8;i++){
    const z=-6-16*i,front=10.72+random()*.53,x=side*front,angle=-side*Math.PI/2
    const style=(i+3+(side>0?2:0))%5,stone=trim[style]
    const floors=4+Math.floor(random()*5),height=4.4+floors*h
    // Dark backing, interior floor slabs, party walls and the silhouette above.
    part(x+side*9,height/2,z,12,height,16,0x201e25)
    part(x+side*1.5,0,z,3.4,.27,16,0x29252a)
    for(const dz of [-7.94,7.94])part(x+side*1.54,height/2,z+dz,3.07,height,.12,0x59423b)
    for(let j=0;j<=floors;j++){
      const y=4.4+j*h
      part(x+side*1.62,y,z,3.22,.15,16,0x514849)
      if(j===floors)break
      for(let k=0;k<6;k++){
        const tz=z+(k-2.5)*w,cy=y+h/2
        const tile=panes[Math.floor(random()*panes.length)]
        part(x+side*1.52,cy,tz,w,h,1,0xd1c8c6,ruins[(j+k+style)%4],room,0,angle)
        const tint=new T.Color(palette[style]).multiplyScalar(j<2?.67:j<4?.86:1.1)
        const wall=[part(x,cy,tz,1,1,1,tint,frame,masonry,0,angle),
          part(x,cy-1,tz,.59,.145,1.65,stone),
          part(x+side*.04,cy+1.1,tz,.44,.22,style===1?1.36:1.68,stone)]
        const window=[part(x+side*.19,cy+.03,tz,1.34,1.96,1,
          random()>.35?0xffffff:0xb1aeaa,tile,glass,0,angle)]
        if(random()<.13){
          window.push(part(x-side*.17,cy-.7,tz,.49,.41,.86,0x998f84),
            part(x-side*.42,cy-.7,tz,.02,.29,.67,0x36353b))
        }
        const wreck=[part(x+side*.21,cy,tz,w,h,1,0xffffff,plane,broken,0,angle)]
        if(k%2)wreck.push(part(x+side*.48,cy-.1,tz-.8,.12,h,.145,steel,box,plain,j%2?.32:-.14))
        damage.add('glass',x,cy,tz,.54,h,w,[window,wall],wreck)
      }
    }
    for(const y of [4.32,height-.28,height+.06])
      part(x+side*6.4,y,z,13.6,.23,15.99,stone)
    part(x+side*6.39,height+.28,z,13.9,.18,16,iron)
    for(let k=-7.6;k<8;k+=.8)part(x-side*.24,height-.5,z+k,.38,.31,.28,stone)
    // Individual storefronts and fabric awnings at street level.
    for(let k=0;k<4;k++){
      const tz=z+(k-1.5)*4,tone=[0x39463f,0x853739,0x303342,0x8b7657][(k+style)%4]
      part(x+side*1.62,2.2,tz,4,4.41,1,0xffffff,ruins[k],room,0,angle)
      const window=[part(x+side*.09,1.82,tz,3.78,2.92,1,0x9895a6,shops[(style+k)%6],store,0,angle)]
      const casing=[part(x-side*.04,3.7,tz,1.22,.095,3.89,tone,box,plain,0,0,side*.35),
        part(x-side*.62,3.42,tz,.085,.27,3.89,tone),
        part(x-side*.67,3.32,tz,.02,.03,3.88,0xf5d9aa),
        part(x,.34,tz,.51,.49,4,stone),part(x,3.67,tz,.41,1.06,4,iron)]
      for(const a of [-1,1]){
        casing.push(part(x,2.18,tz+a*1.91,.51,4.25,.18,stone),
          part(x,1.9,tz+a*.6,.18,2.84,.084,steel))
      }
      damage.add('glass',x,2.13,tz,.68,4.2,4,[window,casing],[
        part(x,2.23,tz,4,4,1,0x968475,plane,broken,0,angle)])
    }
    if((i+side+1)%2===0){
      part(x+side*3,height+1.08,z,2.28,2.09,2.28,iron)
      part(x+side*3,height+3.83,z,3.6,3.6,3.6,0x764f3c,round)
      for(const dy of [2.3,3.8,5.3])part(x+side*3,height+dy,z,3.68,.085,3.68,iron,round)
      part(x+side*3,height+6.16,z,4.11,1.14,4.11,iron,flue)
      for(let j=0;j<Math.min(floors,5);j++){
        const y=5.01+j*h,dz=z+(j%2?1.5:-1.5)
        const rail=[part(x-side*.68,y,z,1.35,.116,4.56,iron),
          part(x-side*1.3,y+.99,z,.061,.06,4.55,iron),
          part(x-side*.74,y+1.58,z,.63,.1,4.34,iron,box,plain,j%2?.83:-.83)]
        for(let k=-2.2;k<=2.21;k+=.276)rail.push(part(x-side*1.3,y+.48,z+k,.035,1,.035,iron))
        rail.push(part(x-side*.62,y+.99,dz,.76,.05,.052,iron))
        damage.add('metal',x-side*.85,y+.57,z,1.32,1.41,4.56,[rail])
      }
    }
  }
  for(const z of [-167,59])for(let j=-5;j<=5;j++){
    const height=j?16+random()*53:27
    const x=j*13.9-2,tz=z+random()*10+(j?0:Math.sign(z)*17)
    part(x,height/2,tz,14,height,14,0xb4adba,box,towers)
    if(j%3===0){
      part(x,height+3,tz,10,6,10,0x9794a1,box,towers)
      part(x,height+7,tz,6,2,6,steel)
      part(x,height+12,tz,.35,9,.35,iron)
      part(x,height+16.5,tz,.48,.48,.48,0xff5826,box,bulbs)
    }
  }
}
