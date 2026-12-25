import {sculpt} from './sculpt.js'

// Share geometry across every summoning, including later laps. Faces point +Z.
export function familiars(T){
  const {glow,tri,spike,tube,mesh}=sculpt(T)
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
    spike([0,.59,.38],[0,hunter?.31:.11,.67],.145,ivory)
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
      if(kind==='w')wolf(body)
      else if(kind==='r')raven(body)
      else wizard(body,kind==='d')
      library.set(kind,body)
    }
    const root=library.get(kind).clone()
    const limbs=root.children.filter(o=>o.isGroup)
    return {root,pose(t){
      if(kind==='w')limbs.forEach((leg,i)=>leg.rotation.x=(i>1?-1:1)*Math.sin(t*12+(i%2)*1.83)*.69)
      if(kind==='r')limbs.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*Math.sin(t*11)*.83)
      root.rotation.z=.05*Math.sin(t*3)
    }}
  }
}
