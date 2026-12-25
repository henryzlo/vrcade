// The held spell and the launched bolt share one surface and corona.
export function fire(T){
  const time={value:0}
  const sphere=new T.SphereGeometry(1,20,14)
  const skin=new T.ShaderMaterial({
    uniforms:{time},
    vertexShader:`varying vec3 p;varying float face;
      void main(){
        p=position;
        vec4 eye=modelViewMatrix*vec4(position,1.);
        face=max(.0,dot(normalize(normalMatrix*normal),normalize(-eye.xyz)));
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`varying vec3 p;varying float face;uniform float time;
      void main(){
        vec3 q=p*4.+vec3(0.,-time,time*.4);
        q+=.74*sin(q.yzx*1.9+sin(q.zxy+time));
        float vein=abs(sin(q.x+sin(q.y)+q.z)*cos(q.y-q.z*.7));
        float heat=smoothstep(.04,.84,vein+.53*face*face);
        vec3 c=mix(vec3(1.,.029,.005),vec3(1.,.56,.035),heat);
        c=mix(c,vec3(1.,.99,.65),pow(heat,4.));
        c+=vec3(0.,.62,.18)*pow(1.-face,3.);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
  const el=document.createElement('canvas')
  el.width=el.height=128
  const c=el.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#ffe698');g.addColorStop(.36,'#ff6b1399')
  g.addColorStop(.52,'#ff361044');g.addColorStop(1,'#ff220000')
  c.fillStyle=g;c.fillRect(0,0,128,128)
  const glow=new T.SpriteMaterial({map:new T.CanvasTexture(el),blending:T.AdditiveBlending,depthWrite:false})
  const orbit=new T.TorusGeometry(1.23,.023,5,45,4.9)
  const hot=new T.MeshBasicMaterial({color:0xffeca7})
  function create(held=false){
    const m=new T.Mesh(sphere,skin),halo=new T.Sprite(glow)
    halo.scale.setScalar(5.6)
    m.add(halo)
    if(held){
      for(const s of [-1,1]){
        const band=new T.Mesh(orbit,hot)
        band.rotation.set(s*.84,s*.32,s*1.73)
        m.add(band)
      }
    }
    return m
  }
  function hold(h,xr,camera,dt){
    const m=h.fireball
    m.visible=true
    if(xr)h.ray.ray.at(.19+.105*h.power,m.position)
    else camera.localToWorld(m.position.set(.14*camera.aspect,-.139,-.54))
    m.rotation.z+=dt*(2+3*h.power)
    m.scale.setScalar((xr?.031:.014)*(1+3.5*h.power)*(1+.035*Math.sin(time.value*5)))
  }
  return {create,hold,step(dt){time.value+=dt*2.25}}
}
