// Coordinates are local to a creature's center. The nose points along +Z.
// Bake small details into the moving parts, then share them across all spawns.
export function bestiary(T,{hide,glow,tri,tube,spike,orb,mesh}){
  const ink=0x151226,brass=0xd99448,cream=0xffe1a6,sea=0x1d6272,mint=0x5affe0
  const tau=2*Math.PI
  function joint(root,name,x=0,y=0,z=0,side=1){
    const part=new T.Group()
    part.name=name
    part.position.set(x,y,z)
    part.scale.x=side
    root.add(part)
    return part
  }
  function hoop(x,y,z,r,w,tint,segments=24){
    const path=[]
    for(let i=0;i<=segments;i++){
      const a=tau*i/segments
      path.push([x+r*Math.cos(a),y+r*Math.sin(a),z,w])
    }
    tube(path,tint,6)
  }

  // The Watcher is a floating cuttlefish. The iris tracks the player while
  // the tentacles trail a beat behind the body.
  function watcher(root){
    const mantle=0x244369,violet=0x573974
    tube([[0,-.41,0,.31],[0,-.15,0,.58],[0,.26,-.05,.65],[0,.63,-.12,.52],
      [0,.98,-.27,.34],[0,1.29,-.46,.032]],mantle,20,sea)
    orb(0,-.04,.29,.6,.52,.37,ink,20)
    for(const s of [-1,1]){
      for(let j=0;j<5;j++){
        const a=j*.18
        tube([[s*(.27+a*.33),.87-a,-.21,.08],[s*(.68+a*.48),.7-a,-.25,.13,.18],
          [s*(.87+Math.sin(j*.9)*.36),.88-a*1.41,-.49,.015]],j%2?violet:sea,8,mantle)
      }
      tube([[s*.49,.04,.29,.105],[s*.53,.44,.2,.093],[s*.37,.68,.22,.06],[s*.11,1.09,-.1,.013]],brass,8)
    }
    mesh(root,hide,true)
    hoop(0,0,.53,.45,.043,brass)
    hoop(0,0,.561,.404,.026,cream)
    for(let j=0;j<13;j++){
      const a=j*Math.PI/12
      spike([.44*Math.cos(a),.44*Math.sin(a),.49],[.54*Math.cos(a),.55*Math.sin(a),.61],.044,brass)
    }
    mesh(root)
    for(const s of [-1,1])for(let i=0;i<4;i++)
      orb(s*(.31-.056*i),.54+i*.13,.445-.092*i,.046,.056,.04,mint,8)
    mesh(root,glow)
    const eye=joint(root,'iris',0,0,.56)
    orb(0,0,0,.39,.39,.147,0x008f95,24)
    for(let j=0;j<58;j++){
      const a=j*tau/58,x=Math.cos(a),y=Math.sin(a)
      tri([x*.12,y*.12,.148],[x*.36,y*.36,.067],[.29*x-.022*y,.29*y+.022*x,.11],j%3?mint:0xbdfafa)
    }
    orb(0,0,.125,.106,.289,.07,ink,16)
    orb(-.116,.164,.185,.069,.068,.024,0xffffff)
    orb(.067,.1,.198,.021,.021,.008,0xffffff,8)
    mesh(eye,glow)
    for(let i=-3;i<=3;i++){
      const arm=joint(root,'tendril',i*.13,-.32,.06)
      const s=i/3,end=.91-.18*Math.abs(s)
      tube([[0,0,0,.14],[.15*s,-.22,.05,.109],[s*.35,-.39,.11,.08],[s*.42,-.66,.18,.069],
        [s*.62,-end,.26,.048],[s*.75,-end+.07,.37,.01]],i%2?sea:mantle,8,0x7accc0)
      for(let k=0;k<4;k++)orb(s*(.23+k*.068),-.25-.117*k,.18+.023*k,.039,.045,.031,k%2?mint:cream,8)
      mesh(arm,hide,true)
    }
  }

  // Individual wing cells, eye spots, scalloped edges and swallowtail streamers.
  function moth(root){
    const rust=0x8a281e,gold=0xffba42
    tube([[0,-.62,-.12,.032],[0,-.19,0,.14],[0,.16,0,.18],[0,.35,.04,.13]],ink,10)
    for(let j=0;j<4;j++)orb(0,-.11-j*.125,.013-j*.02,.141-j*.02,.042,.137-j*.019,gold,10)
    orb(0,.31,.115,.19,.19,.195,0x46312e)
    for(const s of [-1,1]){
      tube([[s*.07,.39,.15,.025],[s*.14,.64,.11,.017],[s*.39,.83,.04,.031],[s*.43,.89,.02,.003]],cream,6)
      for(let j=0;j<3;j++)tube([[s*.12,.14-j*.07,.1,.029],[s*.26,.13-j*.1,.23,.021],[s*.37,-.09-j*.12,.28,.005]],ink,5)
    }
    mesh(root,hide,true)
    for(const s of [-1,1])orb(s*.126,.335,.246,.09,.107,.073,cream,10)
    mesh(root,glow)
    for(const s of [-1,1]){
      const wing=joint(root,'silk',.075*s,.08,0,s)
      const edge=[[.09,.07],[.54,.64],[1.16,1.01],[1.45,.96],[1.36,.67],[1.28,.35],
        [1.11,.11],[.82,-.04],[1.02,-.27],[.87,-.48],[.69,-.57],[.42,-.95],[.34,-.56],[.1,-.22]]
      function pt(i,f,z=0){
        const [x,y]=edge[i]
        return [x*f,y*f,z-.13*x*f]
      }
      for(let i=0;i<edge.length-1;i++){
        const a=pt(i,1),b=pt(i+1,1),u=pt(i,.76,.02),v=pt(i+1,.76,.02)
        tri([0,0,0],a,b,ink)
        tri([0,0,.022],u,v,i%2?0xff8420:0xffc341)
        tri([0,0,.04],pt(i,.42,.035),pt(i+1,.42,.035),i%2?rust:0xe45216)
        const p=pt(i,.91,.013)
        orb(...p,.035,.039,.013,cream,6)
        tube([[0,0,.037,.018],[...a,.009]],ink,5)
        tube([[...a,.017],[...b,.017]],gold,5)
      }
      for(const [x,y,r] of [[.82,.43,.184],[.48,-.23,.11]]){
        orb(x,y,-.13*x+.047,r,r,.022,ink,16)
        orb(x,y,-.13*x+.07,r*.61,r*.61,.022,0x75c7cc,12)
        orb(x,y,-.13*x+.09,r*.37,r*.37,.024,ink,10)
      }
      mesh(wing,glow)
    }
  }

  function cinder(root){
    const basalt=0x42242f,rust=0x982f1e,ember=0xff5a12
    orb(0,-.16,-.11,.52,.46,.39,basalt)
    orb(0,.16,.02,.49,.45,.47,0x642b29,16)
    for(const s of [-1,1]){
      // The bases of both ram horns are wrapped in brass.
      const curl=[[s*.32,.39,0,.17],[s*.55,.66,-.04,.18],[s*.81,.58,-.06,.146],
        [s*.91,.32,.02,.107],[s*.76,.14,.16,.073],[s*.62,.27,.28,.015]]
      tube(curl,rust,10,basalt)
      tube([[s*.4,.49,-.01,.193],[s*.46,.566,-.02,.196]],brass,10)
      spike([s*.22,.31,.35],[s*.09,.69,.29],.135,basalt)
      tube([[s*.4,.24,.27,.12],[s*.21,.23,.43,.088],[s*.025,.1,.47,.07]],ink)
      for(let i=0;i<4;i++)spike([s*.34,.1-i*.15,.14],[s*(.65-i*.037),-.04-i*.16,.29],.155,basalt)
      for(let j=0;j<3;j++)spike([s*(.071+j*.093),-.06+j*.019,.453],[s*(.054+j*.094),-.136+j*.026,.47],.038,cream)
    }
    mesh(root)
    for(const s of [-1,1]){
      tri([s*.379,.176,.404],[s*.054,.064,.491],[s*.28,.043,.443],0xffd138)
      tri([s*.37,.17,.419],[s*.114,.084,.5],[s*.25,.094,.464],0xffffff)
      for(let j=0;j<3;j++)spike([s*.08,-.31-j*.09,.281],[s*.41,-.2-j*.113,.244],.039,ember)
    }
    orb(0,-.09,.425,.25,.086,.031,ember)
    mesh(root,glow)
    const flame=joint(root,'blaze',0,.39,-.15)
    for(let i=-2;i<=2;i++){
      const h=.89-.16*Math.abs(i)
      tube([[i*.141,0,0,.16],[i*.17,.26,0,.107],[i*.19+.12,h*.65,-.07,.071],
        [i*.14-.05,h,-.18,.006]],i%2?ember:0xffac22,6,0xc3310b)
    }
    mesh(flame,glow)
    for(const s of [-1,1]){
      const claw=joint(root,'claw',s*.4,-.15,0,s)
      tube([[0,0,0,.13],[.27,-.12,.04,.16],[.36,-.33,.18,.21],[.41,-.31,.35,.17]],basalt)
      for(let j=0;j<3;j++)tube([[.285+j*.129,-.36,.34,.068],[.28+j*.125,-.485,.48,.048],[.23+j*.09,-.48,.62,.003]],ember,6,rust)
      mesh(claw)
    }
  }

  // Mender. Layered, veined petals open around a luminous pollen sac.
  function bloom(root){
    const leaf=0x256049,lime=0xc7ff59
    for(let j=0;j<3;j++){
      const x=(j-1)*.18
      tube([[x,-.15,0,.091],[x*1.41,-.56,0,.061],[x+.17,-.98,-.06,.043],[x-.09,-1.41+j*.11,.16,.009]],leaf,7,lime)
    }
    orb(0,0,0,.42,.4,.27,leaf)
    mesh(root,hide,true)
    for(let j=0;j<2;j++){
      const layer=joint(root,j?'bud':'petals')
      for(let i=0;i<9;i++){
        const a=tau*(i+j*.5)/9
        const at=(r,w,z)=>[(r*Math.cos(a)-w*Math.sin(a))*(j?.71:1),(r*Math.sin(a)+w*Math.cos(a))*(j?.71:1),z+j*.22]
        const profile=[[.08,0,0],[.39,.175,.07],[.75,.224,.21],[.99,.157,.09],[1.26,0,-.11]]
        for(const side of [-1,1])for(let k=1;k<profile.length;k++){
          const [r,w,z]=profile[k-1],[R,W,Z]=profile[k]
          const a=at(r,0,z),b=at(r,side*w,z-.101),c=at(R,side*W,Z-.101),d=at(R,0,Z)
          tri(a,b,c,j?0xf6eebc:0x398b65)
          tri(a,c,d,j?0xfff8e3:0x81c773)
          tube([[...a,.012],[...d,.006]],j?0xffaa76:lime,4)
        }
      }
      mesh(layer)
    }
    for(let j=0;j<12;j++){
      const a=tau*j/12
      orb(.38*Math.cos(a),.38*Math.sin(a),.44,.054,.054,.05,lime,8)
    }
    orb(0,0,.405,.32,.32,.17,0x064330)
    for(let i=0;i<2;i++)tube([[i?.0:-.21,i?-.21:0,.602,.063],[i?0:.21,i?.21:0,.602,.063]],lime,6)
    mesh(root,glow)
  }

  function crab(root){
    const shell=0x2c577d,steel=0x849bb7
    orb(0,.02,-.03,.79,.5,.62,0x5b3440,16)
    for(const s of [-1,1]){
      tube([[s*.23,.18,.28,.092],[s*.37,.52,.42,.081]],ink,8)
      orb(s*.37,.51,.43,.157,.143,.143,ink)
      spike([s*.24,-.02,.47],[s*.09,-.5,.69],.114,cream)
      for(let j=0;j<3;j++)spike([s*.43,.1-j*.13,.14],[s*.88,-.04-j*.12,.33],.153,shell)
    }
    mesh(root)
    for(const s of [-1,1])orb(s*.37,.516,.553,.101,.068,.053,0x95ecff,10)
    mesh(root,glow)
    const plate=joint(root,'armor')
    for(let j=0;j<4;j++){
      const y=j*.142-.26,w=.76+.104*Math.sin(j)
      tube([[-w,y,.04,.018],[-w*.62,y,.46,.114],[0,y-.127,.65,.13],[w*.62,y,.46,.114],[w,y,.04,.018]],shell,7,steel)
      spike([0,y-.08,.75],[0,y-.235,.82],.063,brass)
    }
    for(const s of [-1,1])spike([s*.51,.14,0],[s*.88,.79,.08],.253,shell)
    mesh(plate)
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){
        const leg=joint(root,'foot',s*.48,-.12,-j*.31,s)
        tube([[0,0,0,.113],[.61-j*.084,.14,-j*.13,.09],[.78-j*.04,-.21,-.15,.078],[.83-j*.12,-.72,.04,.008]],shell,7,steel)
        mesh(leg)
      }
      const claw=joint(root,'claw',s*.58,0,.1,s)
      tube([[0,0,0,.182],[.52,-.11,.26,.183],[.61,.1,.52,.219]],steel,7,shell)
      orb(.56,.23,.61,.321,.392,.256,shell)
      tube([[.675,.27,.62,.19],[.78,.65,.74,.11],[.61,.89,.83,.018]],shell,7,cream)
      tube([[.51,.32,.72,.153],[.39,.61,.78,.089],[.44,.76,.83,.015]],brass,7,cream)
      for(let j=0;j<4;j++)orb(.41+j*.091,.23+j*.063,.852,.033,.034,.025,steel,6)
      mesh(claw)
    }
  }

  function spider(root){
    const plum=0x45203b,pink=0xe44884
    orb(0,.34,-.46,.451,.472,.57,plum,16)
    orb(0,.012,.14,.43,.309,.412,ink,16)
    for(const s of [-1,1]){
      tube([[s*.224,-.07,.43,.104],[s*.255,-.22,.56,.069],[s*.114,-.35,.61,.006]],cream,7)
      for(let i=0;i<3;i++)spike([s*.086,.78-i*.125,-.31],[s*.437,.41-i*.107,-.26],.05,pink)
    }
    mesh(root,hide,true)
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const r=i?.047:.093
      orb(s*(.124+i*.103),.083+.039*i,.533-.055*i,r,r,r,0xff459d,8)
    }
    mesh(root,glow)
    for(const s of [-1,1])for(let j=0;j<4;j++){
      const leg=joint(root,'foot',s*.25,-.026,.23-.18*j,s)
      const w=.71+.29*Math.sin(j*1.06),z=.68-.48*j
      tube([[0,0,0,.079],[.37,.18,z*.35,.062],[w-.174,.49,z*.64,.077],
        [w,.18,z*.84,.055],[w+.085,-.483,z,.009]],plum,7,ink)
      tube([[w-.176,.5,z*.64,.08],[w-.109,.39,z*.71,.067]],pink,6)
      mesh(leg)
    }
  }

  function bell(root){
    const bronze=0x926044,patina=0x244d4e
    for(const s of [-1,1]){
      tube([[s*.5,.72,-.25,.25],[s*1.17,.72,-.18,.3],[s*1.41,-.14,-.18,.32],[s*1.32,-.66,.36,.41]],patina,8,bronze)
      for(let j=0;j<3;j++)tube([[s*1.19,.52+j*.168,-.12,.55-j*.08],[s*1.18,.71+j*.168,-.12,.48-j*.08]],bronze,10,brass)
      for(let j=0;j<3;j++)spike([s*(1.12+j*.22),-.55,.44],[s*(1.04+j*.22),-1.41,.55],.17,brass)
      spike([s*1.13,.95,0],[s*1.51,1.49,0],.195,patina)
    }
    mesh(root)
    const dome=joint(root,'bell')
    tube([[0,-.76,0,1.04],[0,-.64,0,1.01],[0,-.35,0,.78],[0,.31,0,.68],[0,.69,0,.63],
      [0,.9,0,.46],[0,1.02,0,.19]],bronze,28)
    for(const [y,r,h] of [[-.78,1.08,.09],[-.59,.96,.043],[-.36,.829,.031],[.34,.71,.051],[.62,.69,.067],[1.01,.32,.08]])
      tube([[0,y,0,r],[0,y+h,0,r]],brass,28)
    for(let j=0;j<18;j++){
      const a=tau*j/18,x=Math.sin(a),z=Math.cos(a)
      spike([x*.66,.29,z*.66],[x*.81,-.36,z*.81],.104,patina)
      orb(x*.92,-.56,z*.92,.048,.048,.048,cream,8)
    }
    hoop(0,1.31,0,.282,.086,brass)
    tube([[0,-.68,0,.075],[0,-1.21,0,.075]],ink)
    orb(0,-1.18,0,.197,.256,.202,brass)
    mesh(dome)
    tube([[0,.38,0,.703],[0,.52,0,.693]],0xffbd58,28)
    for(let i=0;i<9;i++){
      const a=(i-4)*.308
      spike([.72*Math.sin(a),-.07,.72*Math.cos(a)],[.844*Math.sin(a),-.29,.844*Math.cos(a)],.042,0xffb349)
    }
    mesh(dome,glow)
  }

  function tempest(root){
    const sky=0x3581a5,frost=0xabf4ff
    tube([[0,.07,-3.51,.014],[0,.46,-2.11,.092],[0,0,-1.1,.27,.18],[0,0,-.41,.83,.32],
      [0,0,.57,1.03,.44],[0,.02,1.05,.61,.24]],sky,18,frost)
    for(const s of [-1,1]){
      tube([[.69*s,0,.45,.289],[s*.82,.1,1.25,.17],[s*.65,.33,1.63,.081],[s*.44,.46,1.65,.018]],sea,8,frost)
      orb(.57*s,.169,.991,.18,.145,.12,ink)
      for(let j=0;j<5;j++)spike([s*.18,-.327,.76-j*.15],[s*.51,-.269,.62-j*.15],.036,sea)
    }
    mesh(root,hide,true)
    for(const s of [-1,1]){
      orb(s*.564,.184,1.09,.113,.077,.077,mint)
      for(let j=0;j<6;j++)orb(s*(.12+j*.07),.35,.86-j*.168,.058,.036,.053,frost,8)
    }
    mesh(root,glow)
    for(const s of [-1,1]){
      const wing=joint(root,'fin',s*.62,0,0,s)
      const span=[[0,.02,.84],[.92,.26,.54],[1.87,.43,.07],[2.81,.48,-.56],[3.44,.82,-1.27],
        [2.37,.23,-1.06],[1.49,.04,-.86],[.87,-.09,-1.02],[0,-.09,-1.45]]
      for(let i=1;i<span.length;i++){
        const a=span[i-1],b=span[i]
        tri(a,b,[.42,.41,-.01],i%2?sea:sky)
        tri(b,a,[.36,-.296,-.16],i%2?frost:0x6cb5d8)
        tube([[...a,.056],[...b,.04]],i%2?cream:brass,5)
        if(i<5)for(let j=1;j<=4;j++){
          const f=j/5
          orb(a[0]*(1-f)+b[0]*f,a[1]*(1-f)+b[1]*f,a[2]*(1-f)+b[2]*f+.039,.054,.06,.038,mint,6)
        }
      }
      mesh(wing)
    }
  }
  return {t:tempest,e:watcher,s:moth,c:cinder,h:bloom,a:crab,j:spider,m:bell}
}
