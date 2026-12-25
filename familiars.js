import {bestiary} from './bestiary.js'
import {sculpt} from './sculpt.js'

// Share geometry across every summoning, including later laps. Faces point +Z.
export function familiars(T){
  const kit=sculpt(T),models=bestiary(T,kit)
  const {glow,tri,spike,orb,tube,mesh}=kit
  const library=new Map(),ink=0x19172b,slate=0x423f59,ivory=0xffda9c
  function wizard(root,hunter){
    const cloak=hunter?0x153c38:0x332152,trim=hunter?0x54a15f:0x9361cb
    const light=hunter?0xbaff52:0xe29bff
    tube([[0,-1.16,-.18,.71,.39],[0,-.38,0,.28,.24],[0,.15,0,.54,.34],[0,.41,0,.19]],cloak,12,trim)
    tube([[0,.22,0,.34],[0,.66,0,.39],[0,.96,-.09,.26],[0,1.15,-.34,.02]],cloak)
    tube([[0,.33,.19,.12],[0,.69,.28,.264,.15],[0,.82,.25,.15]],ink)
    for(const s of [-1,1]){
      // Divided coat, shoulder plates, articulated silhouette around the staff.
      tri([s*.41,.18,.16],[0,-.38,.28],[s*.62,-1.32,.28],trim)
      spike([s*.39,.21,0],[s*.82,.57,-.16],.26,trim)
      tube([[s*.43,.16,0,.19],[s*.66,-.23,.06,.21],[s*.78,-.1,.44,.14]],cloak)
      spike([s*.29,.81,.26],[s*.12,.31,.45],.099,ivory)
      if(hunter){
        tube([[s*.18,.79,0,.11],[s*.52,1.04,0,.082],[s*.72,1.22,0,.057],[s*.78,1.57,0,.003]],ivory)
        spike([s*.49,1,0],[s*.43,1.4,.1],.074,ivory)
      }else for(let i=0;i<4;i++)spike([s*.39,.27-i*.09,-.12],[s*(1.2-i*.12),.86-i*.37,-.37],.18,i%2?trim:ink)
    }
    if(hunter){
      // Long skull mask, jaw, teeth and a layered fur mantle.
      tube([[0,.62,.34,.19],[0,.52,.52,.14],[0,.39,.69,.116]],ivory,10)
      orb(0,.41,.704,.095,.06,.043,ink)
      for(const s of [-1,1]){
        for(let i=0;i<6;i++){
          const x=s*(.08+.079*i)
          spike([x,.29,.42-i*.018],[x*1.43,-.21+i*.065,.57-i*.062],.113,i%2?0xab8363:0x705543)
        }
        spike([s*.086,.37,.631],[s*.07,.18,.68],.046,ivory)
        spike([s*.29,.66,.03],[s*.66,.86,-.02],.117,trim)
        spike([s*.654,1.16,.02],[s*1.04,1.35,.14],.064,ivory)
      }
    }else{
      tube([[0,.59,.38,.15],[0,.41,.646,.113],[0,.19,.71,.013]],ivory,6,0xb77c44)
      for(const s of [-1,1])for(let i=0;i<5;i++)
        spike([s*.29,.56-i*.109,0],[s*(.76+.14*i),.89-i*.31,-.31],.157,i%2?slate:ink)
    }
    for(let j=0;j<4;j++){
      const x=.12+j*.085
      for(const s of [-1,1]){
        tube([[s*.048,-.18,.335,.026],[s*x,-.61,.35,.018],[s*(x+.06),-1.08,.39,.012]],ivory,4)
        orb(s*x,-.605,.366,.051,.063,.035,trim,8)
      }
    }
    tube([[.79,-1.21,.44,.042],[.79,.75,.44,.046]],ivory)
    for(const s of [-1,1])spike([.79,.39,.44],[.79+s*.21,.94,.44],.068,trim)
    mesh(root)
    for(const s of [-1,1])spike([s*.19,.67,.421],[s*.04,.594,.452],.053,light)
    tube([[.79,.57,.44,.001],[.79,.82,.44,.126],[.79,1.1,.44,.001]],light,4)
    mesh(root,glow)
  }
  function raven(root){
    tube([[0,.04,-.58,.03],[0,0,-.22,.19],[0,.04,.19,.24],[0,.2,.35,.18],[0,.17,.45,.11]],ink,8,slate)
    spike([0,.19,.44],[0,.14,.76],.093,ivory)
    for(const s of [-1,1]){
      tri([s*.025,0,-.12],[s*.22,.09,-.72],[-s*.06,0,-.63],ink)
      spike([s*.112,.24,.448],[s*.057,.221,.531],.04,0xc486ff)
    }
    mesh(root)
    for(const s of [-1,1]){
      const w=new T.Group()
      w.name='wing'+s;root.add(w)
      for(let i=0;i<7;i++){
        const tip=[s*(1.25-i*.096),.22-i*.041,.09-i*.132]
        const a=[s*.08,.07,.26-i*.042],b=[s*.74,.18,.29-i*.087]
        tri(a,b,tip,i%2?ink:slate)
        tri(a,[0,0,-.39],tip,ink)
        tri(b,tip,[s*(1.15-i*.096),.18-i*.041,-.02-i*.132],i%3?slate:0x904cd4)
      }
      mesh(w)
    }
  }
  function wolf(root){
    const coat=0x5b5260,fur=0xe9c49d
    tube([[0,0,-.7,.16],[0,0,-.41,.25,.33],[0,.04,.27,.29,.36],[0,.26,.54,.27]],coat,8,fur)
    tube([[0,.29,.42,.3,.33],[0,.32,.71,.27,.22],[0,.22,.89,.14],[0,.24,1.04,.106]],coat,8,fur)
    spike([0,.28,1.05],[0,.21,1.1],.09,ink)
    tube([[0,.16,-.53,.11],[0,.33,-.93,.163],[0,.63,-1.27,.005]],coat,6,fur)
    for(const s of [-1,1]){
      spike([s*.154,.46,.59],[s*.246,.84,.45],.135,ink)
      spike([s*.16,.28,.55],[s*.42,.04,.35],.18,fur)
      spike([s*.216,.43,.799],[s*.068,.345,.865],.059,0xffb617)
      spike([s*.13,.15,.95],[s*.14,.03,.95],.038,ivory)
    }
    mesh(root)
    for(const s of [-1,1])for(const end of [-1,1]){
      const leg=new T.Group()
      leg.name='leg'+s;leg.position.set(.16*s,0,.395*end);root.add(leg)
      tube([[0,.04,0,.14],[0,-.26,-end*.085,.083],[0,-.54,0,.056],[0,-.59,.068,.093]],coat,6,fur)
      mesh(leg)
    }
  }
  return kind=>{
    if(!library.has(kind)){
      const body=new T.Group()
      if(models[kind])models[kind](body)
      else if(kind==='w')wolf(body)
      else if(kind==='r')raven(body)
      else wizard(body,kind==='d')
      library.set(kind,body)
    }
    const root=library.get(kind).clone()
    const limbs=root.children.filter(o=>o.isGroup)
    return {root,armor:root.getObjectByName('armor'),pose(t,windup=0){
      if(kind==='w')limbs.forEach((leg,i)=>leg.rotation.x=(i>1?-1:1)*Math.sin(t*12+(i%2)*1.83)*.69)
      if(kind==='r')limbs.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*Math.sin(t*11)*.83)
      for(const [i,o] of limbs.entries()){
        const s=o.scale.x
        switch(o.name){
          case 'silk':o.rotation.y=s*(.27+.69*Math.sin(t*8.8));break
          case 'iris':o.position.x=.041*Math.sin(t*2);o.scale.y=1-.84*Math.pow(Math.max(0,Math.cos(t*1.36)),138);break
          case 'tendril':o.rotation.z=.21*Math.sin(t*2.9+i*.52);o.rotation.x=.29*Math.cos(t*3+i*.43);break
          case 'claw':o.rotation.z=s*(windup*.95+Math.sin(t*3.8+i)*.16);break
          case 'blaze':o.scale.y=1+windup*.64+.17*Math.sin(t*8);o.rotation.z=Math.sin(t*5)*.12;break
          case 'fin':o.rotation.z=s*(.46*Math.sin(t*2.5)+windup*.35);break
          case 'foot':o.rotation.z=s*.135*Math.sin(t*10+i*2.86);o.rotation.y=.17*Math.cos(t*10+i*2.86);break
          case 'bell':o.rotation.z=Math.sin(t*3)*(.082+.37*windup);break
          case 'petals':o.rotation.z=-.42*t;o.scale.setScalar(.9+windup*.2);break
          case 'bud':o.rotation.z=t*.46;o.scale.setScalar(1+.12*Math.sin(t*4));break
        }
      }
      root.rotation.z=kind==='j'||kind==='a'?0:.06*Math.sin(t*3)
      root.rotation.x=-.14*windup
    }}
  }
}
