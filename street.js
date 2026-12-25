export function curbside(kit){
  const {T,part,paint,box,plane,round,plain,bulbs,shadow,random,damage}=kit
  const steel=0x575b64,iron=0x252630,chrome=0xc0bdbb,yellow=0xffb417
  const tire=0x1a191c
  const leaves=new T.MeshBasicMaterial({map:kit.tree,alphaTest:.45,side:T.DoubleSide})
  const foliage=plane.clone().translate(.023,0,0)
  // Project the pole and foliage onto the street as part of the breakable prop.
  const dapple=new T.MeshBasicMaterial({map:kit.tree,color:0x100f27,transparent:true,opacity:.32,depthWrite:false})
  const cast=new T.MeshBasicMaterial({transparent:true,opacity:.29,depthWrite:false,map:paint(256,320,c=>{
    c.strokeStyle=c.fillStyle='#100f27';c.lineWidth=6;c.filter='blur(3px)'
    c.beginPath();c.moveTo(13,8);c.lineTo(98,289);c.lineTo(230,289);c.stroke()
    c.fillRect(211,282,35,15)
    c.beginPath();c.moveTo(91,263);c.lineTo(168,289);c.stroke()
  })})
  const dome=new T.SphereGeometry(.5,10,6)
  const street=paint(512,108,c=>{
    c.fillStyle='#115741';c.fillRect(0,0,512,108)
    c.strokeStyle='#eee8d9';c.lineWidth=4;c.strokeRect(4,4,504,100)
    c.fillStyle='#fff8ec';c.textAlign='center';c.font='bold 71px Arial';c.fillText('Lexington Av',256,81)
  })
  const sign=new T.MeshBasicMaterial({map:street})
  const wheel=new T.CylinderGeometry(.5,.5,1,18)
  const hull=new T.BoxGeometry(1,1,1,3,3,3)
  // Round over the fenders, leaving the roof and chrome trim crisp.
  const p=new T.Vector3(),q=new T.Vector3(),positions=hull.attributes.position
  for(let i=0;i<positions.count;i++){
    p.fromBufferAttribute(positions,i)
    q.set(T.MathUtils.clamp(p.x,-.422,.422),T.MathUtils.clamp(p.y,-.3,.3),T.MathUtils.clamp(p.z,-.454,.454))
    p.sub(q).multiplyScalar(.72).add(q)
    positions.setXYZ(i,p.x,p.y,p.z)
  }
  hull.computeVertexNormals()
  const seal=new T.MeshBasicMaterial({map:paint(128,128,c=>{
    c.fillStyle='#e79e0c';c.fillRect(0,0,128,128)
    c.fillStyle='#262326';c.beginPath();c.arc(64,64,58,0,7);c.fill()
    c.fillStyle='#ffbf1a';c.textAlign='center';c.font='bold 116px Arial';c.fillText('T',64,106)
  })})
  const windshield=new T.MeshBasicMaterial({map:kit.windows})
  const cabin=new T.BoxGeometry(),vertices=cabin.attributes.position
  const uv=cabin.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,.701+uv.getX(i)*.256,.79+uv.getY(i)*.166)
  for(let i=0;i<vertices.count;i++)if(vertices.getY(i)>0){
    vertices.setX(i,vertices.getX(i)*.82)
    vertices.setZ(i,vertices.getZ(i)*.56-.03)
  }
  cabin.computeVertexNormals()
  // Two rows of curbside cars share the taxi body. Glass and paint peel
  // away together, leaving a lower collision box around a buckled chassis.
  function car(side,z,color){
    const x=side*5.06,taxi=color===yellow
    const body=[part(x,.67,z,2.01,.68,4.58,color,hull),
      part(x,1.2,z-.08,1.84,.63,3.08,0x8e9db0,cabin,windshield),
      part(x,1.54,z-.18,1.59,.115,1.85,color,hull)]
    if(taxi)body.push(part(x,1.69,z-.22,.91,.22,.28,0xffe5ac,box,bulbs),
      part(x,1.61,z-.23,.99,.057,.31,tire))
    const wreck=[shadow(x,z,3.8,7.5,.007),
      part(x,.32,z,1.82,.19,4.49,tire),
      part(x,.56,z,1.87,.41,4.42,0x453739),
      part(x,.92,z,1.68,.31,2.61,iron,cabin,plain,.14),
      part(x,.65,z+1.52,1.73,.35,1.15,0x2b2526,hull),
      part(x-side*.91,.79,z+.15,.07,.66,1.04,0x282428,box,plain,.21),
      part(x,1.04,z+1.46,1.81,.08,1.47,0x61392c,box,plain,.64,0,.12),
      part(x-side*1.22,.52,z,.14,1.04,1.19,0x603e32,box,plain,0,side*.57,-side*.29)]
    body.push(shadow(x,z,3.8,7.5,.007),part(x,.32,z,1.82,.19,4.49,tire))
    for(const a of [-1,1]){
      for(const layer of [body,wreck])layer.push(
        part(x,.35,z+a*1.4,.7,1.98,.7,tire,wheel,plain,0,0,Math.PI/2),
        part(x,.35,z+a*1.4,.44,2,.44,layer===body?chrome:steel,wheel,plain,0,0,Math.PI/2))
      body.push(part(x,.35,z+a*1.4,.28,2.02,.28,steel,wheel,plain,0,0,Math.PI/2),
        part(x,.44,z+a*2.25,1.89,.17,.17,iron),
        part(x,.54,z+a*2.34,1.87,.034,.025,chrome),
        part(x,.76,z+a*2.27,.83,.26,.049,tire),
        part(x,.59,z+a*2.35,.43,.19,.03,0xffbc3d),
        part(x+a*.85,1.2,z-.22,.097,.66,.092,iron,box,plain,0,0,a*.21),
        part(x+a*.952,.48,z,.025,.04,4.1,iron),
        part(x+a*.967,.724,z-.21,.012,.43,.012,iron),
        part(x+a*.78,1.17,z+1.07,.11,.95,.073,color,box,plain,-.86,0,a*.22),
        part(x+a*1.01,1.03,z+.76,.21,.12,.17,color))
      if(taxi)body.push(part(x+a*.965,.726,z+.33,.39,.39,1,0xffffff,plane,seal,0,a*Math.PI/2))
      for(const b of [-1,1])body.push(
        part(x+a*.673,.8,z+b*2.279,.45,.16,.055,b>0?0xffe0a5:0xee3a23,box,bulbs),
        part(x+a*.97,.83,z+b*.6,.03,.04,.2,chrome))
    }
    damage.add('car',x,.9,z,2,taxi?1.8:1.56,4.63,[body,wreck])
  }
  const colors=[0xa32830,0x477197,0xdadce0,0x223453,0x9f3033,0x476a79]
  for(let i=0;i<7;i++)for(const side of [-1,1]){
    const z=-6-i*16
    if(side===(i%2?-1:1))car(side,z-.85,yellow)
    else car(side,z-5.65,colors[i%colors.length])
    const x=side*6.68,lz=z-5.28
    shadow(x,lz,1.41,2.09)
    part(x,.28,lz,.51,.27,.51,iron,round)
    const level=side===-1?.012:.149
    const lamp=[part(x,3.59,lz,.14,6.81,.14,steel,round),
      part(x,.69,lz,.34,.86,.34,iron,round),
      part(x-side*1.64,6.85,lz,3.36,.1,.12,steel),
      part(x-side*.9,6.57,lz,1.97,.055,.065,steel,box,plain,0,0,-side*.28),
      part(x-side*3.15,6.8,lz,.85,.18,.42,iron),
      part(x-side*3.15,6.69,lz,.74,.065,.37,0xffe2a3,box,bulbs)]
    if(side<0)lamp.push(part(x+2.78,level,lz+3.56,6.16,7.51,1,0xffffff,plane,cast,-Math.PI/2))
    if((i+(side>0?1:0))%3===0){
      lamp.push(part(x-side*.73,4.25,lz+.11,1.92,.41,1,0xffffff,plane,sign),
        part(x-side*2.21,6.04,lz,.51,1.49,.43,0xe59832),
        part(x-side*2.21,6.04,lz+.235,.43,1.38,.06,iron))
      for(let j=0;j<3;j++)lamp.push(
        part(x-side*2.21,6.45-j*.42,lz+.31,.31,.31,.095,j?0x363235:0xff3920,dome,bulbs),
        part(x-side*2.21,6.64-j*.42,lz+.37,.32,.046,.26,iron))
    }
    damage.add('metal',x,3.53,lz,.49,6.75,.47,[lamp],[],
      [new T.Vector3(x-side*1.74,6.35,lz),new T.Vector3(3.68,1.9,.55)])
    const hz=z-3.39
    shadow(x,hz,1.12,1.48)
    part(x,.21,hz,.45,.15,.45,iron,round)
    damage.add('hydrant',x,.57,hz,.59,.83,.56,[[
      part(x,.61,hz,.31,.69,.31,0xc82f1b,round),
      part(x,.92,hz,.41,.13,.41,0xf9c561,round),
      part(x,1.01,hz,.38,.26,.38,0xc82f1b,dome),
      part(x,.7,hz,.22,.51,.22,0xab311d,round,plain,0,0,1.57),
      part(x,.68,hz+.18,.2,.22,.1,iron,dome)]])
    const tx=side*8.07,tz=z+(i%2?4.81:5.4)
    shadow(tx,tz,4.75,4.77)
    part(tx,.173,tz,1.53,.06,1.51,0x3c3834)
    part(tx,.48,tz,.38,.65,.38,0x46342d,round)
    const tree=[part(tx,1.42,tz,.18,1.55,.18,0x4d352b,round),
      part(tx+1,level,tz+3.3,5.8,6.85,1,0xffffff,foliage,dapple,-1.571,.302+Math.PI)]
    const color=[0xffceb1,0xd6dec6,0xfefbf6,0xd6a189][(i+side+1)%4]
    const yaw=random()*Math.PI,height=6.73+random()*1.12
    // Offset the branch planes around a solid trunk to give both eyes depth.
    for(let k=0;k<3;k++)tree.push(part(tx,height*.5+.15,tz,5.78,height,1,
      color,foliage,leaves,0,yaw+k*Math.PI/3))
    damage.add('tree',tx,1.8,tz,.49,3.21,.49,[tree],[],
      [new T.Vector3(tx,5,tz),new T.Vector3(4.21,3.71,4.22)])
  }
}

// Incursion objectives use the run's integrity. Player spells can break surrounding
// props and buildings freely without taking away the rescue reward.
export function landmarks({T,root,part,box,plane,plain,paint,shadow,shops,store,ruins,room,damage,fx,play,random}){
  return [
    ['Orchard Deli','#125346','PRODUCE    •    HOT HEROES'],
    ['Metro Books','#254265','BOOKS    •    MAPS    •    PRINTS'],
    ['Eastside Café','#85362b','COFFEE    •    PASTRIES'],
    ['City Flowers','#6d4564','FRESH CUT    •    BOUQUETS'],
    ['Star Cinema','#76273b','★    NOW SHOWING    ★'],
    ['Union Station','#1b4140','SUBWAY     4     5     6']
  ].map(([name,color,sub],i)=>{
    const z=-16*i,side=i%2?1:-1,target=new T.Vector3(side*7.85,1.7,z-6.8)
    const group=new T.Group()
    group.position.copy(target);group.rotation.y=-side*.74
    root.add(group)
    const site={name,z,target,group,hp:1,setHealth,step}
    function panel(geo,mat,w,h,d,x,y,depth){
      const m=new T.Mesh(geo,mat)
      m.scale.set(w,h,d);m.position.set(x,y,depth)
      group.add(m)
      return m
    }
    // The case and stone plinth remain after the roof falls.
    shadow(side*8.2,target.z-.46,5.1,5.3)
    function fixed(x,y,depth,w,h,d,tint){
      const p=new T.Vector3(x,y,depth).applyQuaternion(group.quaternion).add(target)
      part(p.x,p.y,p.z,w,h,d,tint,box,plain,0,group.rotation.y)
    }
    fixed(0,-.01,-1.83,3.91,2.81,.22,0x241e21)
    panel(ruins[i%4],room,3.87,2.95,1,0,0,-1.7)
    fixed(0,-1.35,-.77,4.11,.41,2.37,0x534a43)
    for(const a of [-1,1]){
      fixed(a*1.91,.13,-.89,.16,3.12,1.94,color)
      fixed(a*1.91,.13,.1,.17,3.15,.12,0x302a25)
      fixed(a*1.91,.13,.176,.04,3.15,.02,0xc7a56f)
    }
    const sign=paint(768,192,c=>{
      c.fillStyle=color;c.fillRect(0,0,768,192)
      const g=c.createLinearGradient(0,0,0,192)
      g.addColorStop(0,'#130f18ae');g.addColorStop(.6,'#ffffc610');g.addColorStop(1,'#130c1468')
      c.fillStyle=g;c.fillRect(0,0,768,192)
      c.strokeStyle='#f1cc89';c.lineWidth=3;c.strokeRect(11,11,746,170)
      c.fillStyle='#ffedc6';c.textAlign='center'
      c.shadowColor='#1b1014';c.shadowOffsetY=4
      c.font=(i===2?'italic bold ':'bold ')+'87px Georgia'
      c.fillText(name,384,102,686)
      c.font='bold 23px system-ui';c.fillText(sub,384,155,625)
      for(const x of [111,546])c.fillRect(x,146,111,2)
    })
    const wall=new T.MeshLambertMaterial({color})
    const roof=panel(box,wall,4.12,.93,2.13,0,1.72,-.79)
    const display=site.display=panel(plane,new T.MeshBasicMaterial({map:sign}),4.06,.92,1,0,1.72,.282)
    const awning=panel(box,wall,4.14,.095,.89,0,1.17,.51)
    const inside=panel(shops[i],store.clone(),3.76,2.48,1,0,.027,-.14)
    const windowMap=paint(640,416,()=>{})
    const window=panel(plane,new T.MeshBasicMaterial({map:windowMap,transparent:true}),3.79,2.46,1,0,.026,.116)
    function glazing(hp){
      const c=windowMap.image.getContext('2d')
      c.clearRect(0,0,640,416)
      for(let j=0;j<3;j++){
        const x=j*212
        c.fillStyle='#201c1a';c.fillRect(x,0,13,416);c.fillRect(x,0,212,14)
        c.fillStyle='#b09868';c.fillRect(x+9,0,2,410)
        c.fillStyle='#302c26';c.fillRect(x,345,212,71);c.fillRect(x,78,212,9)
        if(j===1&&hp<1||j===2&&hp<.54||!hp){
          c.fillStyle='#120f18eb';c.fillRect(x+13,12,199,334)
          for(let k=0;k<19;k++){
            const px=x+15+random()*174,py=k%2?14:345
            c.fillStyle='#a5bcc568';c.strokeStyle='#f7e9d3aa'
            c.beginPath();c.moveTo(px,py);c.lineTo(px+10,py+(k%2?1:-1)*(5+random()*61))
            c.lineTo(px+random()*24,py);c.fill();c.stroke()
          }
        }else{
          c.fillStyle='#e9f8ff21';c.beginPath();c.moveTo(x+13,0)
          c.lineTo(x+212,0);c.lineTo(x+13,320);c.fill()
        }
      }
      windowMap.needsUpdate=true
    }
    function setHealth(hp){
      if(hp<site.hp){
        const hit=target.clone()
        if(hp<.54&&hp>0)hit.add(new T.Vector3(1.2,0,0).applyQuaternion(group.quaternion))
        damage.burst(hit,'glass',36)
        fx.emit(hit,0xffc775,hp?25:80,.71,4,.062)
        play('break',hp?1.3:.72)
        if(!hp){
          damage.burst(target,'brick',52)
          damage.blast(target,3.55)
        }
      }
      site.hp=hp
      glazing(hp)
      inside.material.color.setScalar(.16+.84*hp)
      inside.visible=window.visible=!!hp
      wall.color.set(hp?color:0x392f31)
      awning.rotation.set(.21,0,(1-hp)*.19)
      if(hp){
        roof.position.set(0,1.72,-.79);roof.rotation.set(0,0,0)
        display.position.set(0,1.72,.282);display.rotation.set(0,0,0)
        awning.position.set(0,1.17,.51)
      }
    }
    function step(dt){
      if(site.hp)return
      const t=Math.min(1,dt*5)
      roof.position.y=Math.max(-.86,roof.position.y-dt*4)
      roof.rotation.x+=(-.36-roof.rotation.x)*t
      display.position.y=Math.max(-.57,display.position.y-dt*4.5)
      display.rotation.z+=(-.34-display.rotation.z)*t
      display.rotation.x+=(-.41-display.rotation.x)*t
      display.position.z+=(.7-display.position.z)*t
      awning.position.y=Math.max(-1.15,awning.position.y-dt*4)
      awning.rotation.x+=(.82-awning.rotation.x)*t
    }
    setHealth(1)
    return site
  })
}
