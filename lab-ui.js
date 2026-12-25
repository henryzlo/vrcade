// An audio sprite keeps the five short cues in a single, optional download.
export function cues(){
  const button=document.querySelector('#sound')
  if(!button||!window.AudioContext)return ()=>{}
  const cuts={warn:[0,.74,.5],cast:[.74,.64,.38],hit:[1.38,.69,.88],break:[2.07,1.57,.56],ward:[3.64,1.1,.54]}
  let context,buffer,enabled=true
  const last={}
  function unlock(){
    if(!context){
      context=new AudioContext()
      fetch('./impacts.wav').then(r=>r.arrayBuffer()).then(bytes=>context.decodeAudioData(bytes))
        .then(decoded=>buffer=decoded).catch(()=>button.hidden=true)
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
    const sample=buffer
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

// Combat health and end-of-run results share the same layer in both eyes.
export function labUI(T,camera,run){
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
  const bar=panel(640,122,850),banner=panel(900,155,851),menu=panel(1440,710,900)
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
  // One shared strip appears during travel or a boss fight. It never
  // covers the aiming point and never captures an input.
  function headline(xr,boss,t){
    const unlock=run.phase==='travel'&&run.lap===1&&run.unlocked&&t<4.2
    const {m,c}=banner
    m.visible=!!unlock||!!boss&&run.phase==='fight'
    if(!m.visible)return
    const w=xr?1:Math.min(1.14,camera.aspect*1.89)
    m.scale.set(w,w*155/900,1)
    m.position.y=xr?.78:.93
    m.material.opacity=unlock?Math.min(1,(4.2-t)*2.7):1
    const key=[run.number,boss?.kind,Math.ceil(boss?.hp||0)].join('/')
    if(key===banner.key)return
    banner.key=key
    c.clearRect(0,0,900,155)
    const color='#'+run.stage.hue.toString(16).padStart(6,'0')
    box(c,8,8,884,139,31,'#0b101bed','#ffffff3b')
    if(boss){
      text(c,boss.type.name,48,73,45,white)
      text(c,Math.ceil(boss.hp)+' / '+boss.type.hp+' HP',850,72,38,gold,'right')
      meter(c,48,102,802,boss.hp/boss.type.hp,'#ff8564')
    }else{
      text(c,'LEVEL '+run.number+'    /    '+run.stage.tier.toUpperCase(),450,58,32,color,'center')
      text(c,run.unlocked+' unlocked',450,114,42,white,'center',805)
    }
    banner.map.needsUpdate=true
  }
  function stats(xr,boss,t){
    headline(xr,boss,t)
    bar.m.visible=run.phase==='fight'
    if(!bar.m.visible)return
    const w=xr?.7:Math.min(.87,camera.aspect*.83)
    bar.m.scale.set(w,w*122/640,1)
    bar.m.position.set(xr?-.55:w*.5-camera.aspect*1.12,xr?-.55:-1,-1.8)
    const wave=boss?'BOSS':'WAVE '+(run.wave+1)+'/'+run.stage.waves.length
    const key=[wave,run.hp,Math.floor(run.barrier*20),run.guard,run.broken,run.flash>0].join(',')
    if(key===bar.key)return
    bar.key=key
    const c=bar.c
    c.clearRect(0,0,640,122)
    const danger=run.hp/run.max<.35||run.flash>0
    box(c,5,5,630,112,34,'#080b16e0',danger?'#ff7589':'#ffffff42')
    text(c,run.hp+' HP',34,74,40,danger?'#ff7589':white)
    const shield=run.guard||run.barrier<1
    meter(c,196,shield?37:54,209,run.hp/run.max,'#ff8196')
    if(shield)meter(c,196,71,209,run.barrier,run.broken?'#ffbb59':mint)
    text(c,wave,514,74,33,gold,'center',182)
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
    center((run.practice?'DRAGON PRACTICE':run.lap>1?'ENDLESS  '+run.number:'LEVEL '+run.number+' / 5')+'     •     '+run.site.name.toUpperCase()+'     •     '+run.score.toLocaleString()+' PTS',78,34,gold)
    center(won?'Victory · Ashwing defeated':run.practice?'Ashwing prevailed':'Run ended',202,79,won?gold:'#ff879b')
    center(run.saved+(run.saved===1?' building saved':' buildings saved')+'     •     '+run.kills+' defeated     •     '+run.parries+' parries',282,41,white)
    center(run.practice?('Union Station   '+run.integrity+'% intact'):'Personal best    '+run.best.toLocaleString(),366,43,mint)
    center(run.practice?'Practice leaves your records unchanged':'Lifetime rescues   '+run.rescues,428,32,white)
    box(c,304,475,832,112,56,gold)
    const action=run.campaignWon?'continue in Endless':'play again'
    center((xr?'Trigger':'Click or Enter')+' to '+action,549,39,ink)
    center(run.campaignWon?(xr?'Press A to start over':'Press R to start over'):run.practice?(xr?'Hold the right stick to exit VR and select Riftbound':'Select Riftbound in the top bar for the campaign'):'A new run starts at level 1',655,32,white)
    menu.map.needsUpdate=true
  }

  let locked=true
  function hide(){bar.m.visible=banner.m.visible=menu.m.visible=false}
  function dialog(xr,hands,keys){
    if(!menu.m.visible){
      locked=true
      menu.key=''
    }
    bar.m.visible=false
    const w=xr?2.18:Math.min(3.18,camera.aspect*2.25)
    menu.m.scale.set(w,w*710/1440,1)
    menu.m.visible=true
    results(xr)
    const again=run.campaignWon&&(keys.has('KeyR')||xr&&hands.some(h=>h.source?.handedness==='right'&&h.source.gamepad?.buttons[4]?.pressed))
    const pressed=again||keys.has('Enter')||hands.some(h=>h.held||h.tap)
    hands.forEach(h=>h.tap=false)
    if(!pressed)locked=false
    if(pressed&&!locked&&run.delay<=0)return run.campaignWon&&!again?'endless':'reset'
  }
  return {dialog,stats,hide}
}
