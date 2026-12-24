export function start(T,scene,rig,hands) {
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
  const time={value:0}
  const space=new T.Mesh(new T.SphereGeometry(1400,32,24),new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, uniforms:{sky:{value:sky},hole:{value:hole},time},
    vertexShader:`varying vec3 ray;
      void main(){vec4 p=modelMatrix*vec4(position,1.);ray=p.xyz-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 ray;
    uniform sampler2D sky;
    uniform vec3 hole;
    uniform float time;
    vec3 stars(vec3 d){
      return texture2D(sky,vec2(.5+atan(d.z,d.x)/6.283,.5+asin(clamp(d.y,-1.,1.))/3.14159)).rgb;
    }
    void main(){
      vec3 d=normalize(ray), origin=cameraPosition-hole;
      float u=5./length(origin);
      vec3 a=normalize(origin);
      float mu=dot(a,d);
      vec3 b=normalize(d-a*mu);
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
    const label=new T.Sprite(new T.SpriteMaterial({map:paint(512,64,c=>{
      c.fillStyle='#a7ffea';c.font='bold 38px monospace';c.textAlign='center'
      c.fillText(name.toUpperCase()+'  /  SCANNED',256,45)
    }),transparent:true}))
    label.position.y=r*.32
    label.scale.set(4,.5,1)
    label.visible=false
    scene.add(label)
    planets.push({name,m,r,label})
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
  const scans=new Set()
  let transit=0,dived=false
  function home(){rig.position.set(0,0,0)}
  return {
    desktop:'Drag to look · W / S fly · Shift boost · Fly close to scan, then dive into the black hole',
    vr:'Look to steer · Trigger to fly · Grip to reverse · Approach planets to scan, then dive',
    reset(){scene.visible=true;home();scans.clear();transit=0;dived=false},
    step(dt,pos,forward,keys,xr){
      time.value+=dt
      space.position.copy(pos)
      const thrust=Number(keys.has('KeyW')||hands.some(h=>h.held))-Number(keys.has('KeyS')||hands.some(h=>h.grip))
      if(transit>0){
        transit-=dt
        if(transit<=0){home();scene.visible=true}
        return 'Event horizon crossed'
      }
      rig.position.addScaledVector(forward,thrust*dt*(keys.has('ShiftLeft')?40:14))
      let near=''
      for(const {m,r,name,label} of planets){
        m.rotation.y+=dt*.025
        const delta=pos.clone().sub(m.position),dist=delta.length()
        label.visible=dist<r+9 && dist>r+3
        if(label.visible)label.position.copy(m.position).addScaledVector(delta,(r+1)/dist)
        if(dist<r+9){scans.add(name);near=name+' scanned · '}
        if(dist<r+1.5)rig.position.addScaledVector(delta.normalize(),r+1.5-dist)
      }
      const pull=hole.clone().sub(pos),d=pull.length()
      if(d<35)rig.position.addScaledVector(pull.normalize(),dt*30*(1-d/35)**2)
      if(d<5.5){transit=1.2;dived=true;scene.visible=false}
      else scene.visible=true
      return near+scans.size+'/3 worlds · '+(dived?'Horizon crossed':d<24?'Gravity well':Math.round(d)+' to horizon')
    }
  }
}
