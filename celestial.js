// Relief is sampled both by the mesh and by the flight clearance check.
export function rockyTerrain(T,world){
  const craters=Array.from({length:78},()=>({
    center:new T.Vector3().randomDirection(),radius:.045+Math.random()**2*.19
  }))
  function height(v){
    const {x,y,z}=v
    let h=.07*Math.sin(13*x+5*y)*Math.cos(16*y-3*z)+.036*Math.cos(33*x+22*z)*Math.sin(25*y)
    for(const {center,radius} of craters){
      const d=v.distanceToSquared(center)/(radius*radius)
      if(d<2.2)h+=radius*(.46*Math.exp(-((d-1)**2)*13)-.69*Math.max(0,1-d))
    }
    return h+.017*Math.sin(79*x+31*z)*Math.sin(68*y)
  }
  const geo=new T.SphereGeometry(6,224,128)
  const p=geo.attributes.position,dir=new T.Vector3()
  const colors=[]
  for(let i=0;i<p.count;i++){
    dir.fromBufferAttribute(p,i).normalize()
    const h=height(dir)
    const shade=.85+h*1.2
    colors.push(shade,shade,shade)
    dir.multiplyScalar(6+h)
    p.setXYZ(i,dir.x,dir.y,dir.z)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  world.geometry.dispose()
  world.geometry=geo
  world.material.vertexColors=true
  world.material.flatShading=false
  return height
}

export function stellarObjects(T,scene,time,paint){
  const glow=paint(256,256,c=>{
    const g=c.createRadialGradient(128,128,0,128,128,128)
    for(const [r,a] of [[0,1],[.29,.78],[.43,.32],[.75,.06],[1,0]])
      g.addColorStop(r,'rgba(255,255,255,'+a+')')
    c.fillStyle=g;c.fillRect(0,0,256,256)
  })
  function star(x,y,z,r,color){
    const m=new T.Mesh(new T.SphereGeometry(r,48,32),new T.ShaderMaterial({
      uniforms:{time,color:{value:new T.Color(color)}},
      vertexShader:`varying vec3 p,n;
        void main(){p=position;n=normalMatrix*normal;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 p,n;uniform float time;uniform vec3 color;
        void main(){
          vec3 v=normalize(p);
          float f=sin(v.x*51.+time)*cos(v.y*37.+v.z*47.)+.45*sin(130.*v.x+49.*v.y-time)*sin(98.*v.z);
          float limb=pow(abs(normalize(n).z),1.3);
          gl_FragColor=vec4(mix(color,vec3(1.),clamp(limb*.8+f*.12,0.,1.)),1.);
          #include <colorspace_fragment>
        }`
    }))
    m.position.set(x,y,z)
    const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color,blending:T.AdditiveBlending,depthWrite:false}))
    halo.scale.setScalar(r*6.6)
    m.add(halo);scene.add(m)
    return m
  }
  const blue=star(64,21,-8,10,0x296cff)
  const quasar=star(-42,14,54,3.5,0xd098ff)
  quasar.rotation.z=-.43
  const disk=paint(512,512,c=>{
    c.translate(256,256)
    for(let i=0;i<5200;i++){
      const r=34+Math.random()*218,a=Math.random()*Math.PI*2
      c.strokeStyle='hsla('+(210+r*.45)+',100%,'+(100-r*.18)+'%,'+(.46*(1-r/256))+')'
      c.lineWidth=Math.random()*2+.5
      c.beginPath();c.arc(0,0,r,a,a+.05+Math.random()*.7);c.stroke()
    }
  })
  const flow=new T.Mesh(new T.PlaneGeometry(42,42),new T.MeshBasicMaterial({
    map:disk,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending
  }))
  flow.rotation.x=-Math.PI/2+.13
  quasar.add(flow)
  const jetMaterial=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time},
    vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 coord;uniform float time;
      void main(){
        float wave=.65+.35*sin(coord.y*50.-time*6.+sin(coord.x*31.4));
        gl_FragColor=vec4(.35,.63,1.,wave*(1.-coord.y)*.7);
      }`
  })
  for(const sign of [-1,1]){
    for(const width of [1.4,4.2]){
      const jet=new T.Mesh(new T.CylinderGeometry(width,.34,42,24,1,true),jetMaterial)
      jet.position.y=21*sign
      if(sign<0)jet.rotation.x=Math.PI
      quasar.add(jet)
    }
  }
  return {blue,quasar,flow}
}
