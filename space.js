import {sparks} from './sparks.js'
export function start(T,scene,rig,hands) {
  const fx=sparks(T,scene)
  const V = T.Vector3
  const hole = new V(0,0,-95)
  function paint(w,h,draw) {
    const c=document.createElement('canvas')
    c.width=w;c.height=h
    draw(c.getContext('2d'))
    const tex=new T.CanvasTexture(c)
    tex.wrapS=T.RepeatWrapping
    tex.colorSpace=T.SRGBColorSpace
    return tex
  }
  const sky=paint(4096,2048,c=>{
    c.fillStyle='#030612';c.fillRect(0,0,4096,2048)
    c.globalCompositeOperation='lighter'
    for(let i=0;i<43000;i++){
      const x=Math.random()*4096
      const y= i<18000 ? Math.random()*2048 : 1024+320*Math.sin(x*.003068+1)+(Math.random()+Math.random()-1)*410
      if(i<41000){
        c.fillStyle=['#d5eaff','#87afff','#ffceaa'][i%3]
        c.globalAlpha=Math.random()*.9
        const s=.6+Math.random()**6*2.8
        c.fillRect(x,y,s,s)
      }else{
        c.globalAlpha=.045
        const g=c.createRadialGradient(x,y,0,x,y,95)
        g.addColorStop(0,i%3?'#345fa5':'#a45788');g.addColorStop(1,'transparent')
        c.fillStyle=g;c.fillRect(x-95,y-95,190,190)
      }
    }
  })
  // Trace null rays in the orbital plane. u is Schwarzschild radius / distance.
  const time={value:0},warp={value:0},phase={value:0}
  const space=new T.Mesh(new T.SphereGeometry(1400,32,24),new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, uniforms:{sky:{value:sky},hole:{value:hole},time,warp,phase},
    vertexShader:`varying vec3 ray,sight;
      void main(){vec4 p=modelMatrix*vec4(position,1.);ray=p.xyz-cameraPosition;
        sight=(viewMatrix*p).xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 ray,sight;
    uniform sampler2D sky;
    uniform vec3 hole;
    uniform float time, warp, phase;
    vec3 stars(vec3 d){
      return texture2D(sky,vec2(.5+atan(d.z,d.x)/6.283,.5+asin(clamp(d.y,-1.,1.))/3.14159)).rgb;
    }
    void main(){
      vec3 d=normalize(ray), origin=cameraPosition-hole;
      float u=5./length(origin);
      vec3 a=normalize(origin);
      float mu=dot(a,d);
      vec3 b=normalize(d-a*mu+vec3(1.e-7));
      float v=-u*mu/max(.0001,length(d-a*mu));
      vec3 col=vec3(0.);
      vec3 normal=normalize(vec3(.17,1.,.14));
      float height=dot(a,normal);
      vec3 dir=a;
      if(mu>0. && u<.06) col=stars(d);
      else for(int i=0;i<64;i++){
        float prev=u;
        float acc=u*(1.5*u-1.);
        u+=.105*v+.0055125*acc;
        v+=.0525*(acc+u*(1.5*u-1.));
        float angle=float(i+1)*.105;
        vec3 next=a*cos(angle)+b*sin(angle);
        float h=dot(next,normal);
        if(h*height<0.){
          float f=height/(height-h);
          float r=1./max(.001,mix(prev,u,f));
          if(r>3. && r<12.){
            vec3 p=mix(dir,next,f);
            float phase=atan(p.z,p.x)*3.-time*6./sqrt(r);
            float bands=.68+.16*sin(r*26.+phase)+.1*sin(r*83.-phase)+.06*sin(r*165.);
            float glow=smoothstep(3.,3.35,r)*(1.-smoothstep(4.,12.,r));
            float shift=1.+.6*dot(cross(normal,p),a);
            col+=mix(vec3(1.,.14,.025),vec3(1.,.83,.55),pow(3./r,2.))*bands*glow*shift*2.4;
          }
        }
        if(u>=1.)break;
        if(u<=0.){col+=stars(normalize(mix(dir,next,prev/(prev-u))));break;}
        dir=next;height=h;
      }
      float impact=length(cross(d,a))/(5./length(origin));
      if(mu<0.)col+=vec3(1.,.59,.26)*exp(-abs(impact-2.6)*14.);
      if(phase>.5)col=col.brg;
      if(warp>0.){
        float r=length(normalize(sight).xy);
        float ring=exp(-abs(r-abs(2.*warp-1.)) * 15.);
        col=mix(col,vec3(.025,.04,.14)+vec3(.15,.72,1.)*ring,sin(warp*3.14159));
      }
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
  }))
  space.renderOrder=10
  scene.add(space)
  const sun=new T.DirectionalLight(0xffecd4,3)
  sun.position.set(-2,1,1)
  scene.add(sun,new T.AmbientLight(0x8496db,.32))
  const planets=[]
  function planet(name,x,y,z,r,colors,gas=false) {
    const map=paint(1024,512,c=>{
      const img=c.createImageData(1024,512)
      const noise=Float32Array.from({length:65536},Math.random)
      function n(x,y){
        const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j
        const at=(a,b)=>noise[(a&255)+256*(b&255)]
        return (1-g)*((1-f)*at(i,j)+f*at(i+1,j))+g*((1-f)*at(i,j+1)+f*at(i+1,j+1))
      }
      for(let i=0;i<1024*512;i++){
        const x=i%1024,y=i>>10
        let t=0
        for(let s=1;s<=64;s*=2)t+=(n(x*s/128,y*s/128)-.5)/s**.7
        const k=gas ? .5+.23*Math.sin(y*.18+t*4)+.12*Math.sin(y*.67+t*6)+.1*Math.sin(y*.05) : .5+t*.8
        const color=colors[Math.max(0,Math.min(colors.length-1,Math.floor(k*colors.length)))]
        for(let j=0;j<3;j++)img.data[i*4+j]=((color>>(16-8*j))&255)*(.88+Math.random()*.18)
        img.data[i*4+3]=255
      }
      c.putImageData(img,0,0)
    })
    const m=new T.Mesh(new T.SphereGeometry(r,64,40),new T.MeshStandardMaterial({map}))
    m.position.set(x,y,z)
    scene.add(m)
    planets.push({name,m,r,start:m.position.clone()})
    return m
  }
  const giant=planet('Halo',-32,6,-41,9,[0x845033,0xe59662,0xffdfaf,0xbc754b,0xffdaa2],true)
  const rings=paint(4,512,c=>{
    for(let i=0;i<512;i++){
      c.fillStyle='rgba(244,208,169,'+(i>358&&i<388?0:.2+Math.random()*.58)+')'
      c.fillRect(0,i,4,1)
    }
  })
  const geo=new T.RingGeometry(10.8,16,128)
  const uv=geo.attributes.uv,p=geo.attributes.position
  for(let i=0;i<p.count;i++)uv.setXY(i,0,i<129?0:1)
  const ring=new T.Mesh(geo,new T.MeshBasicMaterial({map:rings,side:T.DoubleSide,transparent:true}))
  ring.rotation.x=1.26;ring.rotation.y=.36
  giant.add(ring)
  planet('Pelagos',28,-6,-37,7,[0x092250,0x124799,0x1862ab,0x298fbc,0x578a54,0xc1bb87,0xe1f3ff,0xffffff])
  planet('Ember',16,12,44,6,[0x773820,0xac492c,0xda7241,0xf39661,0xffcd94])
  const sweep=new T.Mesh(new T.RingGeometry(.98,1,96),new T.MeshBasicMaterial({
    color:0x73ffea,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending
  }))
  sweep.visible=false
  scene.add(sweep)
  const scans=new Set()
  const dust=new T.Points(new T.BufferGeometry().setFromPoints(
    Array.from({length:1800},()=>new V().random().subScalar(.5).multiplyScalar(240))),
    new T.PointsMaterial({size:.046,color:0xc2efff,transparent:true,opacity:.58}))
  scene.add(dust)
  let transit=0,system=0,speed=0,notice='',timer=0
  function arrive(next){
    rig.position.set(0,0,0)
    speed=0
    if(next!==system)scans.clear()
    phase.value=next%2
    system=next
    planets.forEach(({m,start},i)=>{
      m.position.copy(start).applyAxisAngle(new V(0,1,0),system*1.93)
      m.material.color.set(system%2?[0x89dfff,0xd8adff,0x93ffec][i]:0xffffff)
    })
  }
  function announce(text){
    notice=text;timer=2
  }
  function course(pos,forward){
    const remaining=planets.filter(p=>!scans.has(p.name))
    const target=remaining.sort((a,b)=>a.m.position.distanceToSquared(pos)-b.m.position.distanceToSquared(pos))[0]
    const delta=(target?target.m.position:hole).clone().sub(pos)
    const distance=Math.max(0,Math.ceil(delta.length()-(target?target.r+9:5.5)))
    const yaw=Math.atan2(delta.x*forward.z-delta.z*forward.x,delta.x*forward.x+delta.z*forward.z)
    const pitch=Math.asin(delta.normalize().y)-Math.asin(T.MathUtils.clamp(forward.y,-1,1))
    const direction=Math.abs(yaw)>.15?(yaw>0?'← Left':'Right →'):Math.abs(pitch)>.13?(pitch>0?'↑ Up':'↓ Down'):'Ahead'
    return (target?target.name:'Dive')+' · '+direction+' · '+distance+' m'
  }
  return {
    title:'Deep Space',
    controls:[
      ['Look','Steer toward the next world'],
      ['Trigger • Grip','Fly forward • Reverse'],
      ['A or X','Hold to boost'],
      ['Stick sideways','Turn in 30° steps'],
      ['Fly close','Scan all three planets'],
      ['Black hole','Dive after scans to jump systems']
    ],
    mouse:[
      ['Drag','Look around'],
      ['W / S','Fly forward or reverse'],
      ['A / D','Strafe left or right'],
      ['Shift','Hold to boost'],
      ['Fly close','Scan all three planets'],
      ['Black hole','Dive after scans to jump systems']
    ],
    desktop:'Drag to steer · W/S fly · A/D strafe · Shift boost · Scan 3 planets, then dive to jump systems',
    vr:'Look to steer · Trigger fly · Grip reverse · A/X boost · Hold B to exit VR',
    reset(){fx.clear();sweep.visible=false;arrive(0);rig.rotation.y=0;scans.clear();transit=timer=warp.value=0},
    step(dt,pos,forward,keys,xr){
      fx.step(dt)
      if(sweep.visible){
        sweep.material.opacity-=dt*.85
        sweep.scale.addScalar(dt*10)
        sweep.visible=sweep.material.opacity>0
      }
      time.value+=dt
      timer-=dt
      space.position.copy(pos)
      if(transit>0){
        const old=transit
        transit=Math.max(0,transit-dt)
        warp.value=transit/1.6
        if(old>.8&&transit<=.8){
          const complete=scans.size===3
          arrive(system+Number(complete))
          announce(complete?'Jump complete · System '+(system+1):'Returned home · '+scans.size+'/3 scans saved')
        }
        return transit>.8?'Event horizon crossed':notice
      }
      for(const h of hands){
        const axis=xr?h.source?.gamepad?.axes[2]||0:0
        if(Math.abs(axis)>.75&&!h.turned)rig.rotation.y-=Math.sign(axis)*Math.PI/6
        h.turned=Math.abs(axis)>.45
      }
      const thrust=Number(keys.has('KeyW')||hands.some(h=>h.held))-Number(keys.has('KeyS')||hands.some(h=>h.grip))
      const boost=keys.has('ShiftLeft')||hands.some(h=>h.source?.gamepad?.buttons[4]?.pressed)
      speed=T.MathUtils.damp(speed,thrust*(boost?40:14),thrust?7:16,dt)
      if(Math.abs(speed)>22)fx.emit(pos.clone().addScaledVector(forward,9),0x91dfff,10,7,.5,.025,.37)
      const next=pos.clone().addScaledVector(forward,speed*dt)
      const strafe=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))
      next.addScaledVector(new V(-forward.z,0,forward.x).normalize(),strafe*dt*14)
      const pull=hole.clone().sub(next),d=pull.length()
      if(d<35)next.addScaledVector(pull.normalize(),dt*30*(1-d/35)**2)
      for(const {m,r,name} of planets){
        m.rotation.y+=dt*.025
        const delta=next.clone().sub(m.position),dist=delta.length()
        if(dist<r+9&&!scans.has(name)){
          scans.add(name)
          sweep.position.copy(m.position)
          sweep.lookAt(pos)
          sweep.scale.setScalar(r)
          sweep.material.opacity=1
          sweep.visible=true
          fx.emit(m.position,0x6affea,95,r,17,.11,1.2)
          announce(name+' scanned · '+scans.size+'/3'+(scans.size===3?' · Jump ready':''))
        }
        if(dist<r+1.5)next.addScaledVector(delta.normalize(),r+1.5-dist)
      }
      rig.position.add(next.clone().sub(pos))
      if(d<5.5)transit=1.6
      if(timer>0)return notice
      if(d<24)return 'Gravity well · '+Math.round(d-5)+' m to horizon'
      return 'System '+(system+1)+' · '+scans.size+'/3 · '+course(next,forward)
    }
  }
}
