import {levels} from './run.js'
import {printSpell} from './spell-print.js'

// An audio sprite keeps the five short cues in a single, optional download.
export function cues(){
  const button=document.querySelector('#sound')
  if(!button||!window.AudioContext)return ()=>{}
  const cuts={warn:[0,.74,.5],cast:[.74,.64,.38],hit:[1.38,.69,.88],break:[2.07,1.57,.56],ward:[3.64,1.1,.54]}
  let context,buffer,deal,enabled=true
  const last={}
  function unlock(){
    if(!context){
      context=new AudioContext()
      fetch('./impacts.wav').then(r=>r.arrayBuffer()).then(bytes=>context.decodeAudioData(bytes))
        .then(decoded=>buffer=decoded).catch(()=>button.hidden=true)
      fetch('./cardFan1.ogg').then(r=>r.arrayBuffer()).then(bytes=>context.decodeAudioData(bytes))
        .then(decoded=>deal=decoded).catch(()=>{})
    }
    if(context.state==='suspended')context.resume().catch(()=>{})
  }
  for(const event of ['pointerdown','keydown'])window.addEventListener(event,unlock,{once:true})
  button.hidden=false
  button.textContent='Sound on'
  button.onclick=()=>{
    enabled=!enabled
    button.textContent=enabled?'Sound on':'Sound off'
    button.blur()
    if(enabled)play('ward')
  }
  function play(name,rate=1){
    const sample=name==='deal'?deal:buffer
    if(!sample||!enabled||context.currentTime-last[name]<.09)return
    const [start,duration,volume]=cuts[name]||[0,sample.duration,.32]
    last[name]=context.currentTime
    const src=context.createBufferSource(),gain=context.createGain()
    src.buffer=sample;src.playbackRate.value=rate
    gain.gain.value=volume
    src.connect(gain).connect(context.destination)
    src.start(0,start,duration)
  }
  return play
}

// Both eyes and the desktop camera see the same cards, at a fixed reading distance.
export function labUI(T,camera,run,play){
  const ink='#0c0a21',gold='#ffcf77',white='#fff8eb',mint='#7df5e0'
  function panel(w,h,order){
    const el=document.createElement('canvas')
    el.width=w;el.height=h
    const map=new T.CanvasTexture(el)
    map.colorSpace=T.SRGBColorSpace
    map.generateMipmaps=false;map.minFilter=T.LinearFilter
    const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
      map,transparent:true,depthTest:false,depthWrite:false,fog:false
    }))
    m.position.z=-1.8
    m.visible=false;m.renderOrder=order
    camera.add(m)
    return {m,map,c:el.getContext('2d'),key:''}
  }
  const bar=panel(544,122,850),menu=panel(1440,710,900)
  function text(c,value,x,y,size,color=white,align='left',width=1400){
    c.fillStyle=color;c.textAlign=align;c.font='bold '+size+'px system-ui'
    c.fillText(value,x,y,width)
  }
  function box(c,x,y,w,h,r,fill,stroke){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
    if(stroke){c.lineWidth=3;c.strokeStyle=stroke;c.stroke()}
  }
  function meter(c,x,y,w,ratio,color){
    box(c,x,y,w,14,7,'#393550')
    if(ratio>0)box(c,x,y,Math.max(10,w*ratio),14,7,color)
  }
  // Keep the center clear. Show ward energy only while it is in use or recovering.
  function stats(xr){
    bar.m.visible=run.phase==='fight'
    if(!bar.m.visible)return
    const w=xr?.59:Math.min(.76,camera.aspect*.79)
    bar.m.scale.set(w,w*122/544,1)
    bar.m.position.set(xr?-.55:w*.5-camera.aspect*1.12,xr?-.55:-1, -1.8)
    const key=[run.hp,run.max,Math.floor(run.barrier*20),run.guard,run.broken,run.flash>0].join(',')
    if(key===bar.key)return
    bar.key=key
    const c=bar.c
    c.clearRect(0,0,544,122)
    const danger=run.hp/run.max<.35||run.flash>0
    box(c,5,5,534,112,36,'#080b16d9',danger?'#ff7589':'#ffffff42')
    text(c,run.hp+' HP',35,74,40,danger?'#ff7589':white)
    const shield=run.guard||run.barrier<1
    meter(c,225,shield?37:54,285,run.hp/run.max,'#ff8196')
    if(shield)meter(c,225,71,285,run.barrier,run.broken?'#ffbb59':mint)
    bar.map.needsUpdate=true
  }
  function results(xr){
    const c=menu.c,won=run.phase==='won'
    const key=[run.phase,run.level,run.score,xr].join('/')
    if(key===menu.key)return
    menu.key=key
    c.clearRect(0,0,1440,710)
    box(c,7,7,1426,696,46,'#0b091ff7','#80699c')
    const center=(t,y,size,color)=>text(c,t,720,y,size,color,'center',1320)
    center((run.practice?'DRAGON PRACTICE':'LAP '+run.lap+'     •     LEVEL '+run.number)+'     •     '+run.site.name.toUpperCase()+'     •     '+run.score.toLocaleString()+' PTS',78,34,gold)
    center(won?'Victory · Ashwing defeated':run.practice?'Ashwing prevailed':'Run ended',202,79,won?gold:'#ff879b')
    center(run.saved+(run.saved===1?' building saved':' buildings saved')+'     •     '+run.kills+' defeated     •     '+run.parries+' parries',282,41,white)
    center(run.practice?('Union Station   '+run.integrity+'% intact'):'Personal best    '+run.best.toLocaleString(),366,43,mint)
    const goal=run.rescues<3?'3 for First responder':'6 for Rift walk'
    center(run.practice?'Practice leaves your records unchanged':'Lifetime rescues   '+run.rescues+(run.rescues<6?' / '+goal:'  •  All rescue rewards unlocked'),428,32,white)
    box(c,304,475,832,112,56,gold)
    center(xr?'Press trigger to play again':'Click or press Enter to play again',549,39,ink)
    center(run.practice?(xr?'Hold the right stick to exit VR and select Riftbound':'Select Riftbound in the top bar for the campaign'):'A new run starts at level 1',655,32,white)
    menu.map.needsUpdate=true
  }

  // Animated transforms only. The three ink prints stay cached while the deck moves.
  const deck=panel(1440,960,900),cards=[0,1,2].map(()=>panel(630,900,905))
  const shade=new T.Mesh(new T.PlaneGeometry(32,18),new T.MeshBasicMaterial({
    color:0x080d15,transparent:true,depthTest:false,depthWrite:false,fog:false
  }))
  shade.position.z=-1.9;shade.visible=false;shade.renderOrder=895
  camera.add(shade)
  const quiet=window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const paper='#f5e9cf',soot='#13191e',brass='#c7a975'
  const grain=document.createElement('canvas')
  grain.width=grain.height=140
  const gc=grain.getContext('2d'),pixels=gc.createImageData(140,140)
  for(let i=0;i<pixels.data.length;i+=4){
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=Math.random()>.5?255:0
    pixels.data[i+3]=Math.random()*13
  }
  gc.putImageData(pixels,0,0)
  function line(c,x,y,to,color,w=1.8){
    c.lineWidth=w;c.strokeStyle=color;c.beginPath()
    c.moveTo(x,y);c.lineTo(to,y);c.stroke()
  }
  function label(c,t,x,y,font,col,width=1400){
    c.fillStyle=col;c.font=font;c.textAlign='center';c.fillText(t,x,y,width)
  }
  function cardFace(card,p,i,on,xr){
    const key=[p.id,on,xr,run.unlocked].join('/')
    if(card.key===key)return
    card.key=key
    const c=card.c,bg=on?paper:soot,fg=on?soot:paper,edge=on?'#876438':brass
    const accent=(on?['#e48555','#6cabae','#86ac87']:['#b45134','#336876','#427357'])[p.family]
    c.save()
    c.scale(1.5,1.5)
    c.clearRect(0,0,420,600)
    function outline(d){
      const path=new Path2D()
      const r=17
      path.moveTo(d+r,d)
      for(const [x,y,start] of [[420-d,d,Math.PI],[420-d,600-d,-Math.PI/2],[d,600-d,0],[d,d,Math.PI/2]]){
        path.arc(x,y,r,start,start-Math.PI/2,true)
      }
      path.closePath()
      return path
    }
    const outer=outline(3)
    c.clip(outer)
    c.fillStyle=bg;c.fill(outer)
    c.lineWidth=4;c.strokeStyle=edge;c.stroke(outer)
    c.lineWidth=1.7;c.stroke(outline(14))
    c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,420,600)
    c.save()
    c.translate(210,172);c.scale(1.08,1.08)
    printSpell(c,p.art||p.id,bg,fg,accent)
    c.restore()
    const title=p.title.replace(/\b\w/g,l=>l.toUpperCase())
    label(c,title,210,359,'bold 46px Georgia, serif',fg,368)
    p.detail.split('\n').forEach((t,j)=>label(c,t,210,431+j*43,'500 32px system-ui',on?'#34312b':'#ded6c7',354))
    if(p.title===run.unlocked)label(c,'NEW',210,46,'bold 20px system-ui',edge)
    line(c,100,550,184,edge);line(c,236,550,320,edge)
    if(!xr)label(c,i+1,210,561,'bold 34px Georgia, serif',fg)
    else{
      c.fillStyle=edge;c.translate(210,550);c.rotate(Math.PI/4);c.fillRect(-8,-8,16,16)
    }
    c.restore()
    card.map.needsUpdate=true
  }
  const pointers=[0xffcf77,0x7df5e0].map(color=>{
    const dot=new T.Mesh(new T.CircleGeometry(.012,16),new T.MeshBasicMaterial({
      color,depthTest:false,depthWrite:false,transparent:true,fog:false
    }))
    dot.renderOrder=910;dot.visible=false
    camera.add(dot)
    return dot
  })
  let index=0,locked=true,prev='',stickHeld=false,age=0,redrawX=720
  const hovering=[-1,-1]
  function deal(xr){
    age=0
    hovering.fill(-1)
    play('deal')
    for(const card of cards)card.lift=0
    deck.key=''
    redrawX=720+(run.hp<run.max?112:0)+(xr?175:0)
  }
  function frame(xr,over,dt){
    age+=dt
    const c=deck.c,key=[xr,run.redraw,over].join('/')
    if(key!==deck.key){
      deck.key=key
      c.clearRect(0,0,1440,960)
      const learned=run.nextAbilities
      const heading=run.level===levels.length-1?'Ashwing defeated   ·   Lap '+(run.lap+1)+' begins':
        'Level '+(run.number+1)+'   ·   '+(learned?learned+' unlocked':levels[run.level+1].name)
      label(c,heading,720,51,'600 31px system-ui',brass)
      label(c,'Choose an upgrade',720,121,'54px Georgia, serif',paper)
      line(c,310,104,452,brass);line(c,988,104,1130,brass)
      const offset=run.redraw?155:0
      const hp=run.hp<run.max
      if(hp)label(c,run.hp+' / '+run.max+' HP',720-offset-(xr?175:0),895,'500 32px system-ui',paper)
      if(xr)label(c,'Trigger to pick',720-offset+(hp?112:0),895,'500 32px system-ui',paper)
      if(run.redraw){
        const color=over?white:'#ecd29e'
        c.lineWidth=2;c.strokeStyle=color;c.strokeRect(redrawX-102,856,48,50)
        label(c,xr?'B':'R',redrawX-78,893,'bold 32px system-ui',color)
        label(c,'Redraw',redrawX+31,894,'500 34px system-ui',color)
        if(over)line(c,redrawX-29,904,redrawX+91,color)
      }
      deck.map.needsUpdate=true
    }
    shade.material.opacity=quiet?.81:.81*Math.min(1,age*6)
    deck.m.material.opacity=quiet?1:Math.min(1,age*6)
    cards.forEach((card,i)=>{
      const selected=index===i,m=card.m
      cardFace(card,run.choices[i],i,selected,xr)
      const t=quiet?1:Math.min(1,Math.max(0,(age-i*.038)/.24))
      const ease=1-(1-t)**3,scale=deck.m.scale.x/1440
      card.lift=quiet?Number(selected):T.MathUtils.damp(card.lift,Number(selected),20,dt)
      const factor=1+card.lift*.028
      m.material.opacity=Math.min(1,t*2)
      m.scale.set(420*scale*factor,600*scale*factor,1)
      m.position.set((i-1)*460*scale*(.8+.2*ease),(card.lift*21-6-(1-ease)*105)*scale,-1.8)
      m.rotation.z=(1-i)*(.022*(1-card.lift)+.09*(1-ease))
      m.visible=true
    })
  }
  function hide(){
    document.body.classList.remove('pick')
    bar.m.visible=menu.m.visible=deck.m.visible=shade.visible=false
    for(const obj of cards)obj.m.visible=false
    for(const dot of pointers)dot.visible=false
  }
  function dialog(xr,hands,keys,dt=0){
    const draft=run.phase==='draft'
    const showing=draft||run.phase==='lost'||run.phase==='won'
    if(!showing){
      if(prev){hide();prev=''}
      stats(xr)
      return -1
    }
    bar.m.visible=false
    if(prev!==run.phase){
      prev=run.phase;index=xr?0:1;locked=true;stickHeld=false;menu.key=''
      if(draft)deal(xr)
    }
    menu.m.visible=!draft
    shade.visible=deck.m.visible=draft
    const plane=draft?deck.m:menu.m
    const w=xr?(draft?2.18:2.1):Math.min(3.18,camera.aspect*2.25)
    plane.scale.set(w,w*(draft?960:710)/1440,1)
    plane.updateWorldMatrix(true,false)
    const digit=[0,1,2].find(i=>keys.has('Digit'+(i+1)))
    const accept=xr&&hands.some(h=>h.source?.gamepad?.buttons[4]?.pressed)
    const reroll=keys.has('KeyR')||xr&&hands.some(h=>h.source?.handedness==='right'&&h.source.gamepad?.buttons[5]?.pressed)
    let choice=-1,over=false,redraw=reroll,hover=false
    for(const [i,h] of hands.entries()){
      const pointer=pointers[i]
      pointer.visible=false
      if(xr?(!h.source||!h.controller.visible):i!==0)continue
      const stick=h.source?.gamepad?.axes[2]||0
      if(xr&&Math.abs(stick)>.7&&!stickHeld){
        index=(index+Math.sign(stick)+3)%3;stickHeld=true
      }
      const hit=h.ray.intersectObject(plane,false)[0],press=h.held||h.tap
      if(!draft){if(press)choice=0;continue}
      const prior=hovering[i]
      hovering[i]=-1
      if(!hit)continue
      if(xr){
        pointer.position.copy(camera.worldToLocal(hit.point))
        pointer.visible=true
      }
      const x=hit.uv.x*1440,y=(1-hit.uv.y)*960
      if(run.redraw&&Math.abs(x-redrawX)<126&&Math.abs(y-881)<48){
        over=true
        if(press)redraw=true
      }
      const card=Math.round((x-260)/460)
      if(card<0||card>2||Math.abs(x-260-card*460)>213||y<162||y>787)continue
      hovering[i]=card
      hover=true
      if(!locked&&!stickHeld&&!accept&&(!xr||press||prior!==card))index=card
      if(press)choice=card
    }
    if(hands.every(h=>Math.abs(h.source?.gamepad?.axes[2]||0)<.4))stickHeld=false
    if(draft&&digit!==undefined)choice=digit
    if(accept||keys.has('Enter'))choice=index
    if(draft&&!locked&&redraw&&run.redraw&&run.delay<=0){
      run.reroll();locked=true;deal(xr)
    }
    if(draft&&!xr)document.body.classList.toggle('pick',hover||over)
    if(draft)frame(xr,over,dt)
    else results(xr)
    const released=!reroll&&!hands.some(h=>h.held||h.tap)&&!accept&&digit===undefined&&!keys.has('Enter')
    hands.forEach(h=>h.tap=false)
    if(released)locked=false
    return locked||run.delay>0?-1:choice
  }
  return {dialog,hide}
}
