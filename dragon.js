import {sculpt} from './sculpt.js'

// Ashwing. Build one colored mesh per moving joint so the scales, teeth and
// individual wing fingers don't each cost a draw call in both eyes.
export function dragon(T){
  const root=new T.Group(),body=new T.Group(),head=new T.Group()
  const jaw=new T.Group(),mouth=new T.Object3D()
  root.add(body);body.add(head);head.add(jaw,mouth)
  head.position.set(0,.24,.53)
  jaw.position.set(0,-.18,.28)
  mouth.position.set(0,-.22,1.55)
  const skin=0x642034,scale=0x9d3334,night=0x302137,bone=0xffda9a,black=0x160f20
  const copper=0xd46836,ember=0xff7314
  const {hide,glow,tri,tube,spike,mesh}=sculpt(T)
  // Rib cage, keeled breast and overlapping plates.
  tube([[0,-.43,-3.7,.39],[0,-.56,-2.6,.88,.77],[0,-.43,-1.55,1.06,1.1],
    [0,-.25,-.68,1.36,1.21],[0,-.27,-.06,1.05,1.14],[0,.12,.6,.63,.72]],skin,12,copper)
  for(let i=0;i<6;i++){
    const z=-.6-i*.51,y=.85-i*.12
    spike([0,y,z],[0,y+.82-i*.08,z-.38],.22,night)
  }
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=1.02-i*.085,y=-.18-i*.24,z=.86-i*.134
      const a=[0,y-.41,z],b=[s*x,y-.08,z-.4],c=[0,y+.07,z-.05]
      tri(a,b,c,i%2?0xcc5936:0xf49443)
      tri(a,b,[0,y-.48,z-.12],night)
      spike([s*x*.85,y,.12],[s*(x+.36),y-.35,-.37],.22,scale)
    }
    // Bent forelegs and a fan of hooked talons.
    tube([[s*.96,-.45,-.79,.39],[s*1.43,-.85,-.83,.32],[s*1.56,-1.33,-.46,.21],
      [s*1.37,-1.55,.14,.28],[s*1.39,-1.75,.26,.21]],skin,8,night)
    spike([s*1.54,-1.16,-.6],[s*1.99,-1.24,-1.16],.18,bone)
    for(let i=-1;i<=1;i++){
      const x=s*(1.39+i*.16)
      tube([[x,-1.6,.25,.115],[x+i*.057*s,-1.86,.46,.076],[x,-2.01,.63,.002]],bone,6)
    }
    tube([[s*.56,-.61,-2.41,.47],[s*1.1,-1.36,-2,.34],[s*.98,-1.85,-2.65,.16],
      [s*1.14,-2,-2.4,.14]],scale,8,night)
    for(let j=-1;j<2;j++)spike([s*(1.14+j*.105),-2,-2.45],[s*(1.15+j*.18),-2.21,-2],.072,bone)
  }
  mesh(body)
  const tail=new T.Group()
  tail.position.set(0,-.43,-3.62);body.add(tail)
  tube([[0,0,0,.43],[.6,-.72,-.93,.37],[1.7,-1.38,-1.57,.28],[3.1,-1.6,-1.25,.23],
    [4.11,-1.33,-.46,.19],[4.54,-.73,.76,.11],[4.6,-.24,1.45,.01]],skin,9,copper)
  for(const [x,y,z] of [[.6,-.72,-.93],[1.7,-1.38,-1.57],[3.1,-1.6,-1.25],[4.11,-1.33,-.46]]){
    spike([x,y,z],[x+.27,y+.55,z-.21],.14,night)
  }
  mesh(tail)

  // The muzzle, brow ridges and swept horns all move with the skull.
  tube([[0,.06,-.6,.52,.49],[0,.18,-.08,.84,.75],[0,.16,.49,.83,.57],
    [0,.11,.91,.53,.35],[0,.02,1.42,.46,.24],[0,.04,1.58,.38,.15]],scale,10,night)
  for(const s of [-1,1]){
    tube([[s*.48,.49,0,.29],[s*.72,.83,-.28,.223],[s*.99,1.27,-.65,.13],[s*1.12,1.78,-.83,.009]],bone)
    tube([[s*.4,.45,.21,.37],[s*.75,.83,-.26,.25],[s*.81,.98,-.39,.2]],night)
    for(let j=0;j<3;j++){
      const y=.4-.34*j
      spike([s*.63,y,.21],[s*(1.56-.12*j),y+.42-.26*j,-.7],.29,j===1?copper:skin)
    }
    tube([[s*.19,.3,1,.087],[s*.54,.53,.73,.156],[s*.96,.74,.16,.027]],skin)
    tube([[s*.36,.12,.86,.095],[s*.74,.03,.58,.15],[s*1.07,-.22,-.13,.05]],night)
    spike([s*.24,.2,1.41],[s*.27,.33,1.52],.08,black)
    for(let j=0;j<5;j++){
      const x=s*(.31+.073*j),z=1.45-j*.206
      spike([x,-.065,z],[x*.88,-(j===1?.5:.24),z+.05],j===1?.074:.052,bone)
    }
  }
  spike([0,.7,.14],[0,1.21,-.17],.21,copper)
  mesh(head)
  for(const s of [-1,1]){
    const a=[s*.31,.224,1.01],b=[s*.76,.44,.75],c=[s*.59,.17,.89]
    tri(a,b,c,0xffc02b);tri([s*.53,.33,.93],[s*.56,.21,.93],[s*.586,.35,.91],black)
    tri([s*.12,.1,1.584],[s*.32,.165,1.54],[s*.23,.03,1.595],black)
  }
  mesh(head,glow)
  tube([[0,-.04,0,.54,.21],[0,-.09,.6,.51,.15],[0,-.065,1.19,.36,.12]],skin,10,copper)
  for(const s of [-1,1])for(let i=0;i<5;i++){
    const z=.33+i*.17,x=s*(.448-i*.026)
    spike([x,-.05,z],[x*.95,.09,z+.055],.047,bone)
  }
  mesh(jaw)
  tube([[0,.035,.11,.42,.05],[0,.033,.86,.39,.036],[0,.013,1.14,.26,.018]],ember)
  mesh(jaw,glow)
  const flame=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:0xffb42d}))
  flame.position.set(0,-.19,1.05);head.add(flame)

  const wings=[]
  for(const s of [-1,1]){
    const wing=new T.Group()
    wing.position.set(s*.89,.32,-.97);body.add(wing)
    wings.push(wing)
    const elbow=[s*1.12,.58,-.45],knuckle=[s*2.72,2.49,-.14]
    const fingers=[[6.38,1.38,-1.03],[5.65,-.12,-1.68],[4.71,-1.26,-2.22],
      [3.26,-1.99,-2.39],[1.67,-1.68,-2.2],[.02,-1.01,-1.27]].map(([x,y,z])=>[s*x,y,z])
    // A curved, scalloped edge between each pair of radial wing bones.
    for(let j=0;j<fingers.length-1;j++){
      const a=fingers[j],b=fingers[j+1]
      const edge=[a,a.map((v,i)=>(v+b[i])*.35+knuckle[i]*.3),b]
      for(let k=0;k<2;k++){
        const u=edge[k],v=edge[k+1]
        const mid=u.map((n,i)=>(n+v[i])*.32+knuckle[i]*.36-(i===2?.33:0))
        tri(knuckle,u,mid,0xb83729,.92)
        tri(u,v,mid,0xe95b2c,.78)
        tri(v,knuckle,mid,0x8f1d30)
      }
    }
    tri(knuckle,elbow,fingers.at(-1),skin)
    tri([0,0,0],elbow,fingers.at(-1),skin)
    tube([[0,0,0,.33],[...elbow,.23],[...knuckle,.19],[s*4.65,2.22,-.43,.12],[...fingers[0],.012]],skin)
    for(const p of fingers.slice(1))spike(knuckle,p,.103,night)
    tri(knuckle,[s*4.65,2.22,-.43],fingers[0],scale)
    spike(knuckle,[s*2.95,3.15,.15],.176,bone)
    spike(elbow,[s*1.51,1.28,-.6],.21,copper)
    mesh(wing)
  }
  function pose(t,charge,rage,hit){
    const beat=Math.sin(t*2.45)
    wings[0].rotation.z=-beat*.29+.1
    wings[1].rotation.z=beat*.29-.1
    for(const w of wings)w.rotation.x=beat*.22
    tail.rotation.y=.3*Math.cos(t*1.67)
    body.rotation.z=.052*Math.sin(t*1.73)
    head.rotation.set(.095+charge*.12,.13*Math.sin(t*1.93),-.08*Math.sin(t*1.26))
    jaw.rotation.x=.086+.58*charge+.04*beat
    flame.scale.setScalar(.045+.325*charge)
    hide.emissive.setHex(hit?0x923a21:rage?0x300804:0x0d0308)
  }
  pose(0,0,false,false)
  return {root,mouth,pose}
}
