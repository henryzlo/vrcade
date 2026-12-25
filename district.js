// A fictional stretch of the East Side. Static street furniture is batched by material.
export function district(T,scene,fx){
  const root=new T.Group(),V=T.Vector3
  scene.add(root)
  const sun=new T.DirectionalLight(0xffce93,2.15)
  sun.position.set(-4,4,-8)
  root.add(sun,new T.HemisphereLight(0xfff2e9,0x8b7792,1.82))
  let seed=5909
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function paint(w,h,draw){
    const el=document.createElement('canvas')
    el.width=w;el.height=h
    draw(el.getContext('2d'))
    const map=new T.CanvasTexture(el)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    return map
  }
  const sky=new T.Mesh(new T.SphereGeometry(220,32,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 p;
      void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p;
      void main(){
        vec3 d=normalize(p);
        float r=length(d-normalize(vec3(-.13,.19,-1.)));
        vec3 col=mix(vec3(.94,.55,.39),vec3(.122,.28,.54),smoothstep(.02,.75,d.y));
        col+=vec3(1.,.67,.34)*(.78*exp(-r*6.)+1.-smoothstep(.028,.031,r));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }))
  root.add(sky)
  const canvas=paint(512,1024,c=>{
    c.fillStyle='#4b4c56';c.fillRect(0,0,512,1024)
    for(let i=0;i<48000;i++){
      c.fillStyle=random()<.5?'#100f231f':'#efdccb16'
      c.fillRect(random()*512,random()*1024,random()*2.7,random()*2.4)
    }
    for(const x of [47,105,214,304,413,470]){
      const band=c.createLinearGradient(x-24,0,x+24,0)
      band.addColorStop(0,'transparent');band.addColorStop(.5,'#17152640');band.addColorStop(1,'transparent')
      c.fillStyle=band;c.fillRect(x-24,0,48,1024)
    }
    for(const x of [125,383])for(let y=24;y<1024;y+=256){
      c.fillStyle='#e2d9c3';c.fillRect(x,y,4,92)
    }
    for(const x of [250,259]){
      c.fillStyle='#e7a957';c.fillRect(x,0,4,1024)
    }
    for(let y=0;y<1024;y+=512){
      for(let x=8;x<505;x+=32){
        c.fillStyle='#dcd7cdbc';c.fillRect(x,y+380,15,59)
      }
      c.fillStyle='#242331';c.beginPath();c.arc(175,y+265,15,0,Math.PI*2);c.fill()
      c.fillStyle='#595766';c.beginPath();c.arc(175,y+265,12,0,Math.PI*2);c.fill()
      c.fillStyle='#2e2f38'
      for(let a=0;a<3;a++)for(let b=0;b<3;b++)c.fillRect(167+a*6,y+257+b*6,4,4)
    }
    c.fillStyle='#12142538'
    for(let y=-240;y<1024;y+=512){
      c.beginPath();c.moveTo(0,y);c.lineTo(512,y+173);c.lineTo(512,y+410);c.lineTo(0,y+358);c.fill()
    }
    for(const x of [0,512]){
      const edge=c.createLinearGradient(x,0,x===0?50:462,0)
      edge.addColorStop(0,'#130d215f');edge.addColorStop(1,'transparent')
      c.fillStyle=edge;c.fillRect(x?462:0,0,50,1024)
    }
  })
  canvas.wrapT=T.RepeatWrapping;canvas.repeat.y=6
  const road=new T.Mesh(new T.PlaneGeometry(12.4,192),new T.MeshLambertMaterial({map:canvas}))
  road.rotation.x=-Math.PI/2;road.position.z=-40;root.add(road)

  const unit=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,12)
  const crown=new T.IcosahedronGeometry(.5,1),cone=new T.ConeGeometry(.5,1,12)
  const plain=new T.MeshLambertMaterial(),bulbs=new T.MeshBasicMaterial()
  const batches=new Map(),dummy=new T.Object3D()
  function part(x,y,z,w,h,d,color,geo=unit,mat=plain,rz=0,rx=0){
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,0,rz)
    dummy.updateMatrix()
    const id=geo.id+'-'+mat.id
    if(!batches.has(id))batches.set(id,{geo,mat,items:[]})
    batches.get(id).items.push([dummy.matrix.clone(),new T.Color(color)])
  }
  // Make one masonry atlas for every six floors, mixing sunlit rooms and reflected sky.
  const brick=paint(1024,1024,c=>{
    c.fillStyle='#af9b90';c.fillRect(0,0,1024,1024)
    for(let y=0;y<1024;y+=8)for(let x=y%16?-11:0;x<1024;x+=22){
      c.fillStyle='hsl(20,16%,'+(49+random()*16)+'%)'
      c.fillRect(x,y,21,7)
    }
    for(let row=0;row<6;row++)for(let i=0;i<8;i++){
      const x=i*128+23,y=Math.round(row*1024/6)+26
      c.fillStyle='#17172366';c.fillRect(x+3,y+9,80,119)
      c.fillStyle='#c6b6a4';c.fillRect(x-4,y-7,90,122)
      c.fillStyle='#242236';c.fillRect(x,y,82,110)
      const glass=c.createLinearGradient(0,y,0,y+100)
      const lit=random()<.15
      glass.addColorStop(0,lit?'#ffdb89':'#74778e')
      glass.addColorStop(1,lit?'#c8743c':'#24293f')
      c.fillStyle=glass;c.fillRect(x+6,y+6,70,98)
      c.fillStyle='#fff5da46';c.fillRect(x+6,y+6,70,random()**3*68)
      c.fillStyle='#282533';c.fillRect(x+39,y+5,4,100);c.fillRect(x+3,y+49,75,6)
      c.fillStyle='#e0cdb8';c.fillRect(x-9,y+110,100,9)
      if(random()<.18){
        c.fillStyle='#bbbabc';c.fillRect(x+8,y+78,61,30)
        c.fillStyle='#5b5862';for(let a=0;a<5;a++)c.fillRect(x+13,y+82+a*4,42,2)
      }
    }
  })
  const walls=new T.MeshLambertMaterial({map:brick})
  const dark=0x30303e,steel=0x555769,cream=0xe9d4b0
  const palette=[0xffb097,0xc6816e,0xfff3e7,0xbb9796,0xe5b693,0xe29378]
  for(const side of [-1,1]){
    const x=side*10.9
    part(side*13,-.02,-40,13.6,.32,192,0xb8ae9e)
    part(side*6.27,.085,-40,.16,.17,192,0xddd0b9)
    for(let z=16;z>=-102;z-=2)part(side*8.55,.141,z,4.6,.005,.022,0x817c79)
    for(let i=-2;i<9;i++){
      const z=-6-16*i,floors=1+(random()>.48?1:0),height=4.4+floors*19
      const color=palette[Math.floor(random()*palette.length)]
      const center=x+side*8
      part(center,2.2,z,16,4.4,15.96,0x6f6260)
      for(let j=0;j<floors;j++)part(center,13.9+j*19,z,16,19,15.96,color,unit,walls)
      for(const y of [4.35,height-.55,height])part(center,y,z,16.65,.34,15.98,cream)
      for(let k=-7;k<=7;k+=2){
        part(x,1.95,z+k,.22,3.45,1.78,0x333541)
        part(x-side*.12,1.7,z+k,.08,2.6,1.6,k%3?0x4d5263:0xd78d5a)
        part(x-side*.09,3.65,z+k,.48,.39,2.02,color)
      }
      if(i%2===0){
        part(x+side*3,height+1.1,z,2.4,2.2,2.4,dark)
        part(x+side*3,height+3.9,z,3.6,3.6,3.6,0x754f43,round)
        part(x+side*3,height+6.25,z,4.3,1.1,4.3,dark,cone)
        for(let j=0;j<5;j++){
          const y=5.2+j*3.17
          part(x-side*.64,y,z,1.32,.12,4,dark)
          part(x-side*1.22,y+.92,z,.06,.065,4,dark)
          for(let k=-2;k<=2;k+=.4)part(x-side*1.22,y+.46,z+k,.04,.92,.04,dark)
          part(x-side*.57,y+1.56,z,.65,.12,4.3,dark,unit,plain,0,.83)
        }
      }
      if(i<0||i>5)continue
      // Parked cabs on the opposite curb from each objective.
      if(side===(i%2?-1:1)){
        const ax=side*7.38
        part(ax,.28,z,2.01,.22,4.53,0x383337)
        part(ax,.59,z+2.25,1.87,.12,.11,0x382a2e)
        part(ax,.92,z+2.26,.6,.24,.08,0x191928)
        part(ax,1.42,z+1.31,1.65,.61,.16,0x476074,unit,plain,0,-.4)
        part(ax,1.41,z,1.69,.62,.12,dark)
        part(ax,.97,z,1.99,.09,4.49,dark)
        part(ax,1.13,z+.87,2.13,.12,.24,0xb26e1e)
        part(ax,.26,z,2.28,.25,4.9,0x37343e)
        part(ax,.85,z,1.95,.77,4.5,0xffb92f)
        part(ax,1.46,z,1.66,.62,2.5,0x293448)
        part(ax,1.78,z,1.7,.12,2.6,0xffb92f)
        part(ax,1.95,z,.83,.24,.32,cream)
        for(const a of [-1,1]){
          part(ax,.51,z+a*1.38,.65,2.03,.65,0x22222b,round,plain,1.571)
          part(ax,.51,z+a*1.38,.36,2.06,.36,0xa39a90,round,plain,1.571)
          part(ax+a*.57,.92,z+2.26,.5,.21,.05,0xffd78e,unit,bulbs)
        }
      }
      // The lampposts are outside the navigable lane, with traffic heads above it.
      const post=side*6.75
      part(post,3.5,z-5,.16,6.8,.16,steel,round)
      part(post,.56,z-5,.42,.88,.42,dark,round)
      part(post-side*1.65,6.78,z-5,3.45,.13,.12,steel)
      part(post-side*3.18,6.68,z-5,.74,.14,.32,0xffeab0,unit,bulbs)
      if(i%2===1){
        part(post-side*2.54,6.02,z-5,.46,1.24,.4,0xde9137)
        for(let j=0;j<3;j++)part(post-side*2.54,6.4-j*.38,z-4.78,.29,.29,.1,j?dark:0xff5635,crown,bulbs)
      }
      const tx=side*8.42
      part(tx,2.42,z+5.4,.31,4.7,.31,0x573e3c,round)
      for(let j=0;j<9;j++)part(tx+random()*2.6-1.3,4.6+random()*2,z+4+random()*2.7,
        2.75,2.8,2.86,[0x9b873c,0xa14c31,0xce772c,0xbc9635][j%4],crown)
    }
  }
  for(const z of [-124,41]){
    for(let j=-3;j<=3;j++){
      const h=j?18+random()*40:46
      part(j*12,h/2,z,12,h,14,0x6b6b85,unit,walls)
      if(!j){
        part(0,h+4,z,8,8,9,steel)
        part(0,h+11,z,4,7,5,steel)
        part(0,h+19,z,.48,10,.48,dark)
      }
    }
  }
  for(const {geo,mat,items} of batches.values()){
    const mesh=new T.InstancedMesh(geo,mat,items.length)
    items.forEach(([pose,tint],i)=>{mesh.setMatrixAt(i,pose);mesh.setColorAt(i,tint)})
    root.add(mesh)
  }
  batches.clear()

  const sites=[
    ['Orchard Deli','#226752','PRODUCE    •    HOT HEROES'],
    ['Metro Books','#234168','BOOKS    •    MAPS    •    PRINTS'],
    ['Eastside Café','#a3453b','COFFEE    •    PASTRIES'],
    ['City Flowers','#735377','FRESH CUT    •    BOUQUETS'],
    ['Star Cinema','#782734','★    NOW SHOWING    ★'],
    ['Union Station','#244440','SUBWAY     4     5     6']
  ].map(([name,color,sub],i)=>{
    const z=-16*i,side=i%2?1:-1,target=new V(side*7.85,1.7,z-6.8)
    const group=new T.Group()
    group.position.copy(target);group.rotation.y=-side*.74
    root.add(group)
    function panel(w,h,d,y,depth,mat){
      const m=new T.Mesh(unit,mat)
      m.scale.set(w,h,d);m.position.set(0,y,depth)
      group.add(m)
      return m
    }
    const front=paint(512,448,c=>{
      c.fillStyle=color;c.fillRect(0,0,512,448)
      c.fillStyle='#fcdfac';c.textAlign='center'
      c.font=(i===2?'italic bold ':'bold ')+'49px Georgia'
      c.fillText(name,256,69,460)
      c.font='bold 17px system-ui';c.fillText(sub,256,105,460)
      c.fillStyle='#211f2a';c.fillRect(14,138,484,265)
      for(let j=0;j<3;j++){
        const x=24+j*158,glass=c.createLinearGradient(0,156,0,387)
        glass.addColorStop(0,'#f8b362');glass.addColorStop(.4,'#86544b');glass.addColorStop(1,'#242131')
        c.fillStyle=glass;c.fillRect(x,149,146,241)
        for(let k=0;k<3;k++){
          for(let n=0;n<9;n++){
            const h=12+random()*26
            c.fillStyle=['#402738','#d9a65a','#d96137','#787e5a','#593646'][Math.floor(random()*5)]
            c.fillRect(x+6+n*15,276+k*48-h,14,h)
          }
          c.fillStyle='#281e24';c.fillRect(x,276+k*48,146,6)
        }
        if(i===2){
          c.fillStyle='#8f5a3e';c.fillRect(x,279,146,111)
          c.fillStyle='#deb59e';c.fillRect(x,275,146,12)
          for(let k=0;k<3;k++){
            c.fillStyle='#faf2dc';c.fillRect(x+18+42*k,249,22,26)
            c.fillStyle='#715239';c.fillRect(x+15+42*k,247,28,6)
          }
        }else if(i===3){
          for(let k=0;k<50;k++){
            const px=x+12+random()*124,py=200+random()*135
            c.fillStyle='#448345';c.fillRect(px,py,4,390-py)
            c.fillStyle=['#ffbc5e','#fdcce1','#ff6586'][k%3]
            c.beginPath();c.arc(px,py,10,0,7);c.fill()
          }
          c.fillStyle='#a6533a';c.fillRect(x+9,344,128,46)
        }else if(i===4||i===5){
          c.fillStyle=['#553372','#7c3643','#213d56'][j];c.fillRect(x+6,182,134,190)
          c.fillStyle='#ffc771';c.beginPath();c.arc(x+74,257,46,0,7);c.fill()
          c.fillStyle='#212534';c.font='bold 42px system-ui'
          c.fillText(i===5?j+4:'★',x+74,271)
          c.fillStyle='#f9e3be';c.font='bold 17px system-ui'
          c.fillText(i===5?'UPTOWN':['MOON','ECLIPSE','FLARE'][j],x+74,345)
        }
        c.fillStyle='#ffe4a7';c.fillRect(x+14,157,118,4)
        c.fillStyle='#b1d2ff30'
        c.beginPath();c.moveTo(x,150);c.lineTo(x+131,150);c.lineTo(x,375);c.fill()
      }
      c.fillStyle='#ffdb9f';c.fillRect(10,118,492,3);c.fillRect(10,415,492,4)
    })
    const wall=new T.MeshLambertMaterial({color}),sign=new T.MeshBasicMaterial({map:front})
    panel(3.65,3.18,1.37,0,-.71,wall)
    const display=panel(3.64,3.17,.05,0,0,sign)
    const awning=panel(3.87,.19,.8,1.59,0,wall)
    panel(3.69,.14,1.6,-1.5,-.64,wall)
    return {name,z,target,color,display,awning,wall,front,intact:front.image.getContext('2d').getImageData(0,0,512,448),hp:1}
  })
  let active=-1
  function activate(i){
    active=i
    sites.forEach((s,j)=>s.display.material.color.setHex(j===i?0xffffff:0xd6caca))
  }
  function damage(i,remaining){
    const s=sites[i],hp=T.MathUtils.clamp(remaining,0,1)
    if(s.hp===hp)return
    const c=s.front.image.getContext('2d')
    if(s.hp>hp)fx.emit(s.target,0xffc775,hp?32:95,.9,4,.09)
    s.hp=hp
    c.putImageData(s.intact,0,0)
    if(hp<1){
      c.fillStyle='#19151f'
      c.strokeStyle='#f4d5adbb'
      c.beginPath()
      for(let j=0;j<34;j++){
        const r=(1-hp)*(100+random()*150),a=j*Math.PI/17
        c.lineTo(256+Math.cos(a)*r,240+Math.sin(a)*r)
      }
      c.closePath();c.fill();c.stroke()
      for(let j=0;j<14;j++){
        c.beginPath();c.moveTo(256,240)
        const a=random()*6.28
        for(let k=1;k<8;k++){
          const r=k*44*(1.3-hp)
          c.lineTo(256+r*Math.cos(a)+random()*30,240+r*Math.sin(a)+random()*30)
        }
        c.stroke()
      }
    }
    s.front.needsUpdate=true
    s.awning.rotation.z=(1-hp)*.14
    if(hp===1){
      s.display.parent.scale.y=1
      s.display.parent.position.y=s.target.y
      s.awning.rotation.x=0
      s.wall.color.set(s.color)
    }else if(!hp)s.wall.color.setHex(0x352b31)
  }
  function reset(){
    sites.forEach((s,i)=>damage(i,1))
    activate(-1)
  }
  function step(dt,pos){
    sky.position.copy(pos)
    for(const s of sites)s.display.parent.visible=Math.abs(s.z-pos.z-6.8)<49
    for(const s of sites)if(!s.hp){
      const group=s.display.parent
      group.scale.y=Math.max(.23,group.scale.y-dt*1.5)
      group.position.y=.14+1.56*group.scale.y
      s.awning.rotation.x=Math.min(1.15,s.awning.rotation.x+dt*2)
      if(s===sites[active]&&random()<dt*5)fx.emit(group.position,0xe65f26,6,.8,1,.05,.6)
    }
  }
  return {root,sites,reset,activate,damage,step}
}
